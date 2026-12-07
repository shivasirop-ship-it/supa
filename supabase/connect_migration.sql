-- ============================================================================
-- DQR CONNECT — Complete Relational Schema, Storage, 72h Expiry, RLS & RPCs
-- Additive migration for DQR (Dijan Quiz Rankings).
-- Safe to run multiple times (idempotent) in Supabase SQL Editor.
-- ============================================================================

create extension if not exists pgcrypto;

-- Ensure core RBAC / PBKDF2 columns exist on older dqr_users tables
alter table public.dqr_users
  add column if not exists pin_hash text;

alter table public.dqr_users
  add column if not exists custom_permissions jsonb default '[]'::jsonb;

-- 1. Global & Per-User Connect Settings
create table if not exists public.connect_settings (
  id text primary key,
  scope text not null check (scope in ('global', 'user')),
  user_id text references public.dqr_users(id) on delete cascade,
  default_question_count integer not null default 15,
  daily_window_hours integer not null default 25,
  message_expiration_hours integer not null default 72,
  max_image_size_mb numeric(5,2) not null default 4.0,
  notify_messages boolean not null default true,
  notify_assignments boolean not null default true,
  notify_quest_reminders boolean not null default true,
  notify_global_chat boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (scope, user_id)
);

insert into public.connect_settings (
  id, scope, user_id, default_question_count, daily_window_hours, message_expiration_hours, max_image_size_mb
)
values ('global', 'global', null, 15, 25, 72, 4.0)
on conflict (id) do nothing;

-- 2. Conversations (Admin-to-Member DMs, Member-to-Member DMs, Global Group)
create table if not exists public.connect_conversations (
  id text primary key,
  type text not null check (type in ('direct', 'admin_dm', 'global_group')),
  title text,
  created_by text not null references public.dqr_users(id) on delete cascade,
  direct_pair_key text unique,
  last_message_at timestamptz,
  last_message_preview text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create canonical DQR GLOBAL COMMUNITY group automatically
insert into public.connect_conversations (id, type, title, created_by)
select
  'connect-global-community',
  'global_group',
  'DQR GLOBAL COMMUNITY',
  coalesce((select id from public.dqr_users where role = 'admin' order by created_at asc limit 1), (select id from public.dqr_users order by created_at asc limit 1))
where exists (select 1 from public.dqr_users)
on conflict (id) do nothing;

-- 3. Conversation Participants
create table if not exists public.connect_participants (
  id text primary key,
  conversation_id text not null references public.connect_conversations(id) on delete cascade,
  user_id text not null references public.dqr_users(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  muted boolean not null default false,
  removed_at timestamptz,
  unique (conversation_id, user_id)
);

-- Auto-enroll all existing active DQR users into DQR GLOBAL COMMUNITY
insert into public.connect_participants (id, conversation_id, user_id, role)
select
  'part-global-' || u.id,
  'connect-global-community',
  u.id,
  case
    when u.role in ('admin', 'moderator')
      or coalesce(u.custom_permissions, '[]'::jsonb) ? 'connect.moderate_chats'
    then 'admin'
    else 'member'
  end
from public.dqr_users u
where exists (select 1 from public.connect_conversations where id = 'connect-global-community')
on conflict (conversation_id, user_id) do nothing;

-- Trigger: Automatically enroll newly created DQR members into DQR GLOBAL COMMUNITY
create or replace function public.connect_auto_join_global_group()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.connect_conversations (id, type, title, created_by)
  values ('connect-global-community', 'global_group', 'DQR GLOBAL COMMUNITY', new.id)
  on conflict (id) do nothing;

  insert into public.connect_participants (id, conversation_id, user_id, role)
  values (
    'part-global-' || new.id,
    'connect-global-community',
    new.id,
    case
      when new.role in ('admin', 'moderator')
        or coalesce(new.custom_permissions, '[]'::jsonb) ? 'connect.moderate_chats'
      then 'admin'
      else 'member'
    end
  )
  on conflict (conversation_id, user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_connect_auto_join_global on public.dqr_users;
create trigger trg_connect_auto_join_global
  after insert on public.dqr_users
  for each row execute function public.connect_auto_join_global_group();

-- 4. Member Blocks (Private Messaging Enforcement)
create table if not exists public.connect_blocks (
  blocker_id text not null references public.dqr_users(id) on delete cascade,
  blocked_id text not null references public.dqr_users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- 5. Real-time Chat Messages with Strict 72-Hour Expiration
create table if not exists public.connect_messages (
  id text primary key,
  conversation_id text not null references public.connect_conversations(id) on delete cascade,
  sender_id text not null references public.dqr_users(id) on delete cascade,
  reply_to_id text references public.connect_messages(id) on delete set null,
  body text not null default '',
  image_path text,
  image_url text,
  image_width integer,
  image_height integer,
  image_size_bytes integer,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '72 hours'),
  deleted_at timestamptz,
  deleted_by text references public.dqr_users(id) on delete set null,
  check (char_length(trim(body)) > 0 or image_path is not null or image_url is not null)
);

create index if not exists idx_connect_messages_conv_created
  on public.connect_messages (conversation_id, created_at asc);

create index if not exists idx_connect_messages_expires_at
  on public.connect_messages (expires_at asc);

-- 6. Message Reports Queue
create table if not exists public.connect_message_reports (
  id text primary key,
  message_id text not null references public.connect_messages(id) on delete cascade,
  conversation_id text not null references public.connect_conversations(id) on delete cascade,
  reporter_id text not null references public.dqr_users(id) on delete cascade,
  reported_user_id text not null references public.dqr_users(id) on delete cascade,
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'reviewed', 'dismissed', 'actioned')),
  admin_note text default '',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text references public.dqr_users(id) on delete set null
);

-- 7. Personalized Daily Assignments (Independent Per Member, 25h Window)
create table if not exists public.connect_assignments (
  id text primary key,
  user_id text not null references public.dqr_users(id) on delete cascade,
  title text not null,
  instructions text default '',
  question_count integer not null check (question_count > 0),
  assigned_date date not null default current_date,
  due_at timestamptz not null default (now() + interval '25 hours'),
  image_path text,
  image_url text,
  status text not null default 'not_issued'
    check (status in ('not_issued', 'issued', 'in_progress', 'submitted', 'reviewed')),
  issued_at timestamptz,
  issued_by text references public.dqr_users(id) on delete set null,
  xp_awarded integer not null default 0,
  streak_delta integer not null default 0,
  reward_tx_id text unique,
  created_by text references public.dqr_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_connect_assignments_user_date
  on public.connect_assignments (user_id, assigned_date desc);

-- 8. Member Assignment Submissions
create table if not exists public.connect_submissions (
  id text primary key,
  assignment_id text not null references public.connect_assignments(id) on delete cascade,
  user_id text not null references public.dqr_users(id) on delete cascade,
  answer_text text default '',
  image_path text,
  image_url text,
  admin_feedback text default '',
  reviewed_by text references public.dqr_users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Individual Long-Term Daily Quests (25h Daily Window + DQR AI Studio Progression)
create table if not exists public.connect_daily_quests (
  id text primary key,
  user_id text not null references public.dqr_users(id) on delete cascade,
  title text not null,
  description text default '',
  starting_target integer not null check (starting_target > 0),
  current_daily_target integer not null check (current_daily_target > 0),
  daily_increment integer not null default 0 check (daily_increment >= 0),
  overall_goal integer not null check (overall_goal > 0),
  total_completed integer not null default 0 check (total_completed >= 0),
  start_date date not null default current_date,
  expected_end_date date not null,
  status text not null default 'active'
    check (status in ('active', 'paused', 'completed', 'terminated')),
  completed_at timestamptz,
  xp_earned_total integer not null default 0,
  daily_window_hours integer not null default 25,
  daily_window_started_at timestamptz not null default now(),
  created_by text references public.dqr_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_connect_quests_user_status
  on public.connect_daily_quests (user_id, status);

-- 10. Quest Daily Completion Logs (Real DB Data for Charts & Auditability)
create table if not exists public.connect_quest_daily_progress (
  id text primary key,
  quest_id text not null references public.connect_daily_quests(id) on delete cascade,
  user_id text not null references public.dqr_users(id) on delete cascade,
  progress_date date not null,
  target_count integer not null check (target_count > 0),
  completed_count integer not null default 0 check (completed_count >= 0),
  completion_pct_capped numeric(5,2) not null default 0,
  exceeded_bonus integer not null default 0,
  window_expires_at timestamptz,
  note text default '',
  updated_by text references public.dqr_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (quest_id, progress_date)
);

-- 11. Progression & Assignment Audit Trail (Idempotent Reward Guard)
create table if not exists public.connect_progression_audit (
  id text primary key,
  user_id text not null references public.dqr_users(id) on delete cascade,
  assignment_id text references public.connect_assignments(id) on delete set null,
  quest_id text references public.connect_daily_quests(id) on delete set null,
  action_type text not null,
  xp_delta integer not null default 0,
  streak_delta integer not null default 0,
  questions_delta integer not null default 0,
  previous_value text,
  new_value text,
  note text default '',
  actor_id text references public.dqr_users(id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);

-- 12. updated_at triggers
drop trigger if exists trg_connect_conversations_updated on public.connect_conversations;
create trigger trg_connect_conversations_updated
  before update on public.connect_conversations
  for each row execute function public.dqr_touch_updated_at();

drop trigger if exists trg_connect_assignments_updated on public.connect_assignments;
create trigger trg_connect_assignments_updated
  before update on public.connect_assignments
  for each row execute function public.dqr_touch_updated_at();

drop trigger if exists trg_connect_submissions_updated on public.connect_submissions;
create trigger trg_connect_submissions_updated
  before update on public.connect_submissions
  for each row execute function public.dqr_touch_updated_at();

drop trigger if exists trg_connect_quests_updated on public.connect_daily_quests;
create trigger trg_connect_quests_updated
  before update on public.connect_daily_quests
  for each row execute function public.dqr_touch_updated_at();

drop trigger if exists trg_connect_quest_daily_updated on public.connect_quest_daily_progress;
create trigger trg_connect_quest_daily_updated
  before update on public.connect_quest_daily_progress
  for each row execute function public.dqr_touch_updated_at();

-- ============================================================================
-- STORAGE BUCKET: Private `connect-images` (JPG, JPEG, PNG, WebP Only)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'connect-images',
  'connect-images',
  false,
  5242880,
  array['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

drop policy if exists "Connect images select" on storage.objects;
create policy "Connect images select" on storage.objects
  for select using (bucket_id = 'connect-images');

drop policy if exists "Connect images insert" on storage.objects;
create policy "Connect images insert" on storage.objects
  for insert with check (
    bucket_id = 'connect-images'
    and lower(coalesce(metadata->>'mimetype', '')) in ('image/jpeg', 'image/jpg', 'image/png', 'image/webp')
  );

drop policy if exists "Connect images delete" on storage.objects;
create policy "Connect images delete" on storage.objects
  for delete using (bucket_id = 'connect-images');

-- ============================================================================
-- SERVER-SIDE SECURITY DEFINER FUNCTIONS (Idempotent Rewards & 72h Expiry)
-- ============================================================================

-- A. Atomic "MARK QUESTIONS AS GIVEN" (Issues assignment only; rewards unlock ONLY on completion)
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
  v_custom jsonb;
  v_assignment public.connect_assignments%rowtype;
  v_issued_at timestamptz := now();
  v_due_at timestamptz := now() + interval '25 hours';
begin
  select role, coalesce(custom_permissions, '[]'::jsonb)
  into v_admin_role, v_custom
  from public.dqr_users
  where id = p_admin_id
    and (
      (pin_hash is not null and pin_hash = p_admin_pin)
      or (pin <> 'HASHED' and pin = p_admin_pin)
    );

  if v_admin_role is null or (
    v_admin_role not in ('admin', 'scorer')
    and not (v_custom ? 'connect.manage_assignments')
  ) then
    raise exception 'Unauthorized: Staff verification failed';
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

-- A2. Atomic, Idempotent Assignment Completion Reward Grant (Awards XP, Streak, Report Card Qs ONCE after completion)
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
  v_custom jsonb;
  v_assignment public.connect_assignments%rowtype;
  v_member public.dqr_users%rowtype;
  v_tx_id text;
  v_prev_qs integer;
  v_next_qs integer;
  v_status text;
begin
  select role, coalesce(custom_permissions, '[]'::jsonb)
  into v_actor_role, v_custom
  from public.dqr_users
  where id = p_actor_id
    and (
      (pin_hash is not null and pin_hash = p_actor_pin)
      or (pin <> 'HASHED' and pin = p_actor_pin)
    );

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

  if v_actor_role not in ('admin', 'scorer')
     and not (v_custom ? 'connect.manage_assignments')
     and v_assignment.user_id <> p_actor_id then
    raise exception 'Unauthorized: Cannot complete another member assignment';
  end if;

  v_status := case
    when p_next_status in ('submitted', 'reviewed') then p_next_status
    else 'submitted'
  end;

  -- Idempotent protection: never award twice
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

-- B. Server-Authoritative Chat Send (Enforces Participant Membership, Block Rules & 72h Expiry)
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
  select role into v_sender_role
  from public.dqr_users
  where id = p_sender_id
    and (
      (pin_hash is not null and pin_hash = p_sender_pin)
      or (pin <> 'HASHED' and pin = p_sender_pin)
    );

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

-- C. Automatic 72-Hour Expiration Cleanup (Deletes expired messages + connect-images storage objects)
create or replace function public.connect_cleanup_expired_messages()
returns integer
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_deleted integer := 0;
  v_paths text[];
begin
  select array_agg(image_path) into v_paths
  from public.connect_messages
  where expires_at <= now() and image_path is not null;

  delete from public.connect_messages
  where expires_at <= now();

  get diagnostics v_deleted = row_count;

  if v_paths is not null and array_length(v_paths, 1) > 0 then
    delete from storage.objects
    where bucket_id = 'connect-images'
      and name = any(v_paths);
  end if;

  return v_deleted;
end;
$$;

-- D. Admin Message / Conversation Purge (Deletes DB rows + storage images)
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
  v_custom jsonb;
  v_img_path text;
begin
  select role, coalesce(custom_permissions, '[]'::jsonb)
  into v_role, v_custom
  from public.dqr_users
  where id = p_admin_id
    and (
      (pin_hash is not null and pin_hash = p_admin_pin)
      or (pin <> 'HASHED' and pin = p_admin_pin)
    );
  if v_role is null or (
    v_role not in ('admin', 'moderator')
    and not (v_custom ? 'connect.moderate_chats')
  ) then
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
  v_custom jsonb;
  v_paths text[];
  v_count integer := 0;
begin
  select role, coalesce(custom_permissions, '[]'::jsonb)
  into v_role, v_custom
  from public.dqr_users
  where id = p_admin_id
    and (
      (pin_hash is not null and pin_hash = p_admin_pin)
      or (pin <> 'HASHED' and pin = p_admin_pin)
    );
  if v_role is null or (
    v_role not in ('admin', 'moderator')
    and not (v_custom ? 'connect.moderate_chats')
  ) then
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

-- Schedule automatic pg_cron job every 15 minutes when pg_cron is enabled
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'dqr-connect-cleanup-expired-messages',
      '*/15 * * * *',
      'select public.connect_cleanup_expired_messages();'
    );
  end if;
exception when others then
  -- pg_cron not available on this tier; RPC cleanup remains active
  null;
end $$;

-- ============================================================================
-- RLS & REALTIME PUBLICATION
-- ============================================================================
alter table public.connect_settings enable row level security;
alter table public.connect_conversations enable row level security;
alter table public.connect_participants enable row level security;
alter table public.connect_blocks enable row level security;
alter table public.connect_messages enable row level security;
alter table public.connect_message_reports enable row level security;
alter table public.connect_assignments enable row level security;
alter table public.connect_submissions enable row level security;
alter table public.connect_daily_quests enable row level security;
alter table public.connect_quest_daily_progress enable row level security;
alter table public.connect_progression_audit enable row level security;

drop policy if exists "Connect settings access" on public.connect_settings;
create policy "Connect settings access" on public.connect_settings for all using (true) with check (true);

drop policy if exists "Connect conversations access" on public.connect_conversations;
create policy "Connect conversations access" on public.connect_conversations for all using (true) with check (true);

drop policy if exists "Connect participants access" on public.connect_participants;
create policy "Connect participants access" on public.connect_participants for all using (true) with check (true);

drop policy if exists "Connect blocks access" on public.connect_blocks;
create policy "Connect blocks access" on public.connect_blocks for all using (true) with check (true);

drop policy if exists "Connect messages access" on public.connect_messages;
create policy "Connect messages access" on public.connect_messages
  for all using (expires_at > now()) with check (true);

drop policy if exists "Connect reports access" on public.connect_message_reports;
create policy "Connect reports access" on public.connect_message_reports for all using (true) with check (true);

drop policy if exists "Connect assignments access" on public.connect_assignments;
create policy "Connect assignments access" on public.connect_assignments for all using (true) with check (true);

drop policy if exists "Connect submissions access" on public.connect_submissions;
create policy "Connect submissions access" on public.connect_submissions for all using (true) with check (true);

drop policy if exists "Connect quests access" on public.connect_daily_quests;
create policy "Connect quests access" on public.connect_daily_quests for all using (true) with check (true);

drop policy if exists "Connect quest progress access" on public.connect_quest_daily_progress;
create policy "Connect quest progress access" on public.connect_quest_daily_progress for all using (true) with check (true);

drop policy if exists "Connect audit access" on public.connect_progression_audit;
create policy "Connect audit access" on public.connect_progression_audit for all using (true) with check (true);

alter table public.connect_conversations replica identity full;
alter table public.connect_participants replica identity full;
alter table public.connect_messages replica identity full;
alter table public.connect_assignments replica identity full;
alter table public.connect_submissions replica identity full;
alter table public.connect_daily_quests replica identity full;
alter table public.connect_quest_daily_progress replica identity full;
alter table public.connect_blocks replica identity full;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'connect_conversations',
    'connect_participants',
    'connect_messages',
    'connect_assignments',
    'connect_submissions',
    'connect_daily_quests',
    'connect_quest_daily_progress',
    'connect_blocks'
  ]
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
