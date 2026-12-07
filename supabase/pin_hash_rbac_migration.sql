-- ============================================================================
-- DQR (Dijan Quiz Rankings) — Salted PBKDF2 PIN Hashing & RBAC Migration
-- Safe & idempotent: Run once in Supabase SQL Editor on existing databases.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Upgrade dqr_users columns & relax legacy plaintext PIN / 2-role constraints
alter table public.dqr_users
  add column if not exists pin_hash text;

alter table public.dqr_users
  add column if not exists custom_permissions jsonb default '[]'::jsonb;

do $$
begin
  alter table public.dqr_users drop constraint if exists dqr_users_pin_check;
  alter table public.dqr_users drop constraint if exists dqr_users_role_check;
exception when others then
  null;
end $$;

alter table public.dqr_users
  alter column pin set default 'HASHED';

alter table public.dqr_users
  add constraint dqr_users_role_check
  check (role in ('admin', 'quizmaster', 'scorer', 'editor', 'moderator', 'member'));

-- 2. PBKDF2-HMAC-SHA256 verification helper (matches pbkdf2 + sha256 + iters + saltHex + hashHex)
create or replace function public.dqr_verify_pbkdf2_pin(p_pin text, p_stored_hash text)
returns boolean
language plpgsql
immutable
security definer
set search_path = public, extensions
as $dqr_pbkdf2$
declare
  v_parts text[];
  v_iters integer;
  v_salt bytea;
  v_expected_hex text;
  v_pass bytea;
  v_u bytea;
  v_t bytea;
  v_i integer;
  v_j integer;
  v_b1 integer;
  v_b2 integer;
  v_actual_hex text;
  v_diff integer := 0;
  v_len integer;
begin
  if p_pin is null or p_stored_hash is null then
    return false;
  end if;

  v_parts := string_to_array(trim(p_stored_hash), chr(36));
  if array_length(v_parts, 1) <> 5 then
    return false;
  end if;
  if v_parts[1] <> 'pbkdf2' or v_parts[2] <> 'sha256' then
    return false;
  end if;

  v_iters := v_parts[3]::integer;
  if v_iters < 1000 or v_iters > 500000 then
    return false;
  end if;

  v_salt := decode(v_parts[4], 'hex');
  v_expected_hex := lower(v_parts[5]);
  v_pass := convert_to(trim(p_pin), 'UTF8');

  v_u := hmac(v_salt || decode('00000001', 'hex'), v_pass, 'sha256');
  v_t := v_u;

  for v_i in 2..v_iters loop
    v_u := hmac(v_u, v_pass, 'sha256');
    for v_j in 0..(octet_length(v_t) - 1) loop
      v_b1 := get_byte(v_t, v_j);
      v_b2 := get_byte(v_u, v_j);
      v_t := set_byte(v_t, v_j, v_b1 # v_b2);
    end loop;
  end loop;

  v_actual_hex := lower(encode(v_t, 'hex'));
  if length(v_actual_hex) <> length(v_expected_hex) then
    return false;
  end if;

  v_len := length(v_actual_hex);
  for v_i in 1..v_len loop
    v_diff := v_diff | (ascii(substr(v_actual_hex, v_i, 1)) # ascii(substr(v_expected_hex, v_i, 1)));
  end loop;

  return v_diff = 0;
exception when others then
  return false;
end;
$dqr_pbkdf2$;

-- 3. Unified server-side credential check (accepts verified pin_hash token OR raw PIN verified via PBKDF2 / legacy fallback)
create or replace function public.dqr_verify_pin_credential(p_user_id text, p_cred text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $dqr_cred$
declare
  v_role text;
  v_pin text;
  v_pin_hash text;
  v_prefix text := 'pbkdf2' || chr(36) || 'sha256' || chr(36) || '%';
begin
  select u.role, u.pin, u.pin_hash
  into v_role, v_pin, v_pin_hash
  from public.dqr_users u
  where u.id = p_user_id
  limit 1;

  if not found or p_cred is null or trim(p_cred) = '' then
    return null;
  end if;

  if v_pin_hash is not null and v_pin_hash like v_prefix then
    if trim(p_cred) = v_pin_hash then
      return v_role;
    end if;
    if public.dqr_verify_pbkdf2_pin(p_cred, v_pin_hash) then
      return v_role;
    end if;
    return null;
  end if;

  if v_pin is not null and v_pin <> 'HASHED' and trim(p_cred) = trim(v_pin) then
    return v_role;
  end if;

  return null;
end;
$dqr_cred$;

-- 4. Server-side Login RPC (returns user JSON with redacted plaintext pin field)
create or replace function public.dqr_verify_login(p_username text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $dqr_login$
declare
  v_pin text;
  v_pin_hash text;
  v_user_json jsonb;
  v_ok boolean := false;
  v_prefix text := 'pbkdf2' || chr(36) || 'sha256' || chr(36) || '%';
begin
  select u.pin, u.pin_hash, jsonb_set(to_jsonb(u), '{pin}', '""'::jsonb)
  into v_pin, v_pin_hash, v_user_json
  from public.dqr_users u
  where lower(u.username) = lower(trim(p_username))
  limit 1;

  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;

  if v_pin_hash is not null and v_pin_hash like v_prefix then
    v_ok := public.dqr_verify_pbkdf2_pin(p_pin, v_pin_hash);
  elsif v_pin is not null and v_pin <> 'HASHED' then
    v_ok := (trim(p_pin) = trim(v_pin));
  end if;

  if not v_ok then
    return jsonb_build_object('status', 'invalid');
  end if;

  return jsonb_build_object(
    'status', 'ok',
    'user', v_user_json
  );
end;
$dqr_login$;

-- 5. Helper to verify staff permission on Connect / Moderation RPCs
create or replace function public.dqr_user_has_permission(p_user_id text, p_perm text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_custom jsonb;
begin
  select role, coalesce(custom_permissions, '[]'::jsonb)
  into v_role, v_custom
  from public.dqr_users
  where id = p_user_id;

  if v_role is null then
    return false;
  end if;
  if v_role = 'admin' then
    return true;
  end if;
  if v_custom ? p_perm then
    return true;
  end if;

  if v_role = 'quizmaster' and p_perm in ('admin.live_quiz', 'admin.written_round', 'admin.duel_bank', 'admin.territories', 'ota.bypass_hidden_tabs') then
    return true;
  elsif v_role = 'scorer' and p_perm in ('admin.hall_of_fame', 'admin.ascension', 'admin.system', 'connect.manage_assignments', 'ota.bypass_hidden_tabs') then
    return true;
  elsif v_role = 'editor' and p_perm in ('admin.introduction', 'admin.newspaper', 'admin.year_end', 'admin.live_updates') then
    return true;
  elsif v_role = 'moderator' and p_perm in ('community.moderate', 'connect.moderate_chats', 'admin.live_updates') then
    return true;
  end if;

  return false;
end;
$$;

-- 6. Update Connect RPCs (only if connect_migration.sql tables are already installed)
do $do_connect_rpcs$
begin
  if to_regclass('public.connect_assignments') is not null
     and to_regclass('public.connect_conversations') is not null
     and to_regclass('public.connect_messages') is not null then
    execute $fn_sql$
create or replace function public.connect_mark_assignment_given(
  p_admin_id text,
  p_admin_pin text,
  p_assignment_id text,
  p_xp_delta integer default 0,
  p_streak_delta integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_role text;
  v_assignment public.connect_assignments%rowtype;
  v_issued_at timestamptz := now();
  v_due_at timestamptz := now() + interval '25 hours';
begin
  v_admin_role := public.dqr_verify_pin_credential(p_admin_id, p_admin_pin);

  if v_admin_role is null or not public.dqr_user_has_permission(p_admin_id, 'connect.manage_assignments') then
    raise exception 'Unauthorized: Assignment permission verification failed';
  end if;

  select * into v_assignment
  from public.connect_assignments
  where id = p_assignment_id
  for update;

  if not found then
    raise exception 'Assignment not found';
  end if;

  if v_assignment.status <> 'not_issued' then
    return jsonb_build_object(
      'already_issued', true,
      'assignment', to_jsonb(v_assignment)
    );
  end if;

  update public.connect_assignments
  set
    status = 'issued',
    issued_at = v_issued_at,
    due_at = v_due_at,
    issued_by = p_admin_id
  where id = v_assignment.id
  returning * into v_assignment;

  insert into public.connect_progression_audit (
    id, user_id, assignment_id, action_type, xp_delta, streak_delta, questions_delta,
    previous_value, new_value, note, actor_id
  )
  values (
    'aud-' || replace(gen_random_uuid()::text, '-', ''),
    v_assignment.user_id,
    v_assignment.id,
    'assignment_issued',
    0,
    0,
    0,
    'not_issued',
    'issued',
    'Marked questions as given (rewards pending completion): ' || v_assignment.title,
    p_admin_id
  );

  return jsonb_build_object(
    'already_issued', false,
    'assignment', to_jsonb(v_assignment)
  );
end;
$$;

create or replace function public.connect_complete_assignment_rewards(
  p_actor_id text,
  p_actor_pin text,
  p_assignment_id text,
  p_next_status text default 'submitted',
  p_xp_delta integer default 0,
  p_streak_delta integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_role text;
  v_assignment public.connect_assignments%rowtype;
  v_member public.dqr_users%rowtype;
  v_tx_id text;
  v_prev_qs integer;
  v_next_qs integer;
  v_status text;
begin
  v_actor_role := public.dqr_verify_pin_credential(p_actor_id, p_actor_pin);

  if v_actor_role is null then
    raise exception 'Unauthorized: Account verification failed';
  end if;

  select * into v_assignment
  from public.connect_assignments
  where id = p_assignment_id
  for update;

  if not found then
    raise exception 'Assignment not found';
  end if;

  if not public.dqr_user_has_permission(p_actor_id, 'connect.manage_assignments')
     and v_assignment.user_id <> p_actor_id then
    raise exception 'Unauthorized: Cannot complete another member assignment';
  end if;

  v_status := case
    when p_next_status in ('submitted', 'reviewed') then p_next_status
    else 'submitted'
  end;

  if v_assignment.reward_tx_id is not null then
    update public.connect_assignments
    set status = v_status
    where id = v_assignment.id
    returning * into v_assignment;

    return jsonb_build_object(
      'already_awarded', true,
      'assignment', to_jsonb(v_assignment)
    );
  end if;

  v_tx_id := 'reward-tx-' || v_assignment.id;

  select * into v_member
  from public.dqr_users
  where id = v_assignment.user_id
  for update;

  if not found then
    raise exception 'Target member not found';
  end if;

  v_prev_qs := coalesce(
    nullif(regexp_replace(coalesce(v_member.report_card->>'totalQuestionsStudied', '0'), '[^0-9]', '', 'g'), '')::integer,
    0
  );
  v_next_qs := v_prev_qs + v_assignment.question_count;

  update public.dqr_users
  set
    xp = greatest(0, xp + greatest(0, p_xp_delta)),
    streak = greatest(0, streak + greatest(0, p_streak_delta)),
    report_card = jsonb_set(
      jsonb_set(
        coalesce(report_card, '{}'::jsonb),
        '{totalQuestionsStudied}',
        to_jsonb(to_char(v_next_qs, 'FM999,999,999'))
      ),
      '{updatedAt}',
      to_jsonb(to_char(now(), 'Mon FMDD, YYYY'))
    )
  where id = v_member.id;

  update public.connect_assignments
  set
    status = v_status,
    xp_awarded = greatest(0, p_xp_delta),
    streak_delta = greatest(0, p_streak_delta),
    reward_tx_id = v_tx_id
  where id = v_assignment.id
  returning * into v_assignment;

  insert into public.connect_progression_audit (
    id, user_id, assignment_id, action_type, xp_delta, streak_delta, questions_delta,
    previous_value, new_value, note, actor_id, idempotency_key
  )
  values (
    'aud-' || replace(gen_random_uuid()::text, '-', ''),
    v_member.id,
    v_assignment.id,
    'assignment_completed',
    greatest(0, p_xp_delta),
    greatest(0, p_streak_delta),
    v_assignment.question_count,
    v_prev_qs::text,
    v_next_qs::text,
    'Completed daily questions: ' || v_assignment.title,
    p_actor_id,
    v_tx_id
  )
  on conflict (idempotency_key) do nothing;

  return jsonb_build_object(
    'already_awarded', false,
    'assignment', to_jsonb(v_assignment),
    'new_total_questions', v_next_qs
  );
end;
$$;

create or replace function public.connect_send_message(
  p_sender_id text,
  p_sender_pin text,
  p_message_id text,
  p_conversation_id text,
  p_body text default '',
  p_reply_to_id text default null,
  p_image_path text default null,
  p_image_url text default null,
  p_image_width integer default null,
  p_image_height integer default null,
  p_image_size_bytes integer default null
)
returns public.connect_messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_role text;
  v_conv public.connect_conversations%rowtype;
  v_is_participant boolean;
  v_other_id text;
  v_blocked boolean;
  v_exp_hours integer := 72;
  v_msg public.connect_messages%rowtype;
begin
  v_sender_role := public.dqr_verify_pin_credential(p_sender_id, p_sender_pin);

  if v_sender_role is null then
    raise exception 'Unauthorized sender';
  end if;

  select * into v_conv
  from public.connect_conversations
  where id = p_conversation_id;

  if not found then
    raise exception 'Conversation not found';
  end if;

  select exists(
    select 1 from public.connect_participants
    where conversation_id = p_conversation_id
      and user_id = p_sender_id
      and removed_at is null
  ) into v_is_participant;

  if not v_is_participant then
    raise exception 'You are not an active participant in this conversation';
  end if;

  if v_conv.type in ('direct', 'admin_dm') then
    select user_id into v_other_id
    from public.connect_participants
    where conversation_id = p_conversation_id
      and user_id <> p_sender_id
    limit 1;

    if v_other_id is not null then
      select exists(
        select 1 from public.connect_blocks
        where (blocker_id = p_sender_id and blocked_id = v_other_id)
           or (blocker_id = v_other_id and blocked_id = p_sender_id)
      ) into v_blocked;

      if v_blocked then
        raise exception 'Messaging blocked between these members';
      end if;
    end if;
  end if;

  select coalesce(message_expiration_hours, 72) into v_exp_hours
  from public.connect_settings
  where id = 'global';

  insert into public.connect_messages (
    id, conversation_id, sender_id, reply_to_id, body,
    image_path, image_url, image_width, image_height, image_size_bytes,
    created_at, expires_at
  )
  values (
    p_message_id, p_conversation_id, p_sender_id, p_reply_to_id, coalesce(p_body, ''),
    p_image_path, p_image_url, p_image_width, p_image_height, p_image_size_bytes,
    now(), now() + make_interval(hours => greatest(1, v_exp_hours))
  )
  returning * into v_msg;

  update public.connect_conversations
  set
    last_message_at = v_msg.created_at,
    last_message_preview = case
      when char_length(trim(v_msg.body)) > 0 then left(trim(v_msg.body), 90)
      else '[Image]'
    end
  where id = p_conversation_id;

  update public.connect_participants
  set last_read_at = v_msg.created_at
  where conversation_id = p_conversation_id and user_id = p_sender_id;

  return v_msg;
end;
$$;

create or replace function public.connect_admin_delete_message(
  p_admin_id text,
  p_admin_pin text,
  p_message_id text
)
returns boolean
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_role text;
  v_img_path text;
begin
  v_role := public.dqr_verify_pin_credential(p_admin_id, p_admin_pin);
  if v_role is null or not public.dqr_user_has_permission(p_admin_id, 'connect.moderate_chats') then
    raise exception 'Unauthorized';
  end if;

  select image_path into v_img_path from public.connect_messages where id = p_message_id;
  delete from public.connect_messages where id = p_message_id;

  if v_img_path is not null then
    delete from storage.objects where bucket_id = 'connect-images' and name = v_img_path;
  end if;

  return true;
end;
$$;

create or replace function public.connect_admin_clear_conversation(
  p_admin_id text,
  p_admin_pin text,
  p_conversation_id text
)
returns integer
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_role text;
  v_paths text[];
  v_count integer := 0;
begin
  v_role := public.dqr_verify_pin_credential(p_admin_id, p_admin_pin);
  if v_role is null or not public.dqr_user_has_permission(p_admin_id, 'connect.moderate_chats') then
    raise exception 'Unauthorized';
  end if;

  select array_agg(image_path) into v_paths
  from public.connect_messages
  where conversation_id = p_conversation_id and image_path is not null;

  delete from public.connect_messages where conversation_id = p_conversation_id;
  get diagnostics v_count = row_count;

  if v_paths is not null and array_length(v_paths, 1) > 0 then
    delete from storage.objects where bucket_id = 'connect-images' and name = any(v_paths);
  end if;

  update public.connect_conversations
  set last_message_preview = '', last_message_at = null
  where id = p_conversation_id;

  return v_count;
end;
$$;
    $fn_sql$;
  end if;
end
$do_connect_rpcs$;
