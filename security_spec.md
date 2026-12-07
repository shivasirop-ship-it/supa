# DQR Firestore Security Specification (Phase 0)

## 1. Core Data Invariants
1. **Master Auth & Email Verification Gate**: No unauthenticated reads or writes are permitted on any collection (`request.auth != null && request.auth.token.email_verified == true` required).
2. **PII & Credential Isolation**: Email addresses (`/firebase_users/{uid}`) and hashed club PINs (`/dqr_user_auth/{userId}`) are strictly separated from public leaderboard profiles (`/dqr_users/{userId}`) and only readable by the verified owner (`uid` / `ownerUid`) or an administrator (`bhattaraidijan80@gmail.com` or `/admins/{uid}`).
3. **Self-Role Escalation Prevention**: Only verified admins may create `/admins/{uid}` grants or alter `role` / `customPermissions` on `/dqr_users/{userId}` or `/dqr_user_auth/{userId}`.
4. **Master Gate for Subcollections**: Every write/read in `/dqr_live_rooms/{roomId}/events/{eventId}` validates parent room existence and active state via `get(/databases/$(database)/documents/dqr_live_rooms/$(roomId))`.
5. **Immutable Identity & Server Time Integrity**: `createdAt`, `uid`, `id`, and `ownerUid` cannot be forged or mutated after creation; all timestamps strictly validate against `request.time`.
6. **Terminal State Lock**: Reviewed Connect assignments (`status == 'reviewed'`) cannot be reverted or modified by non-admin users.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: `POST /dqr_users/u-1` with `auth: null` -> `PERMISSION_DENIED`.
2. **Unverified Email Admin Spoof**: `auth.token.email = "bhattaraidijan80@gmail.com"`, `email_verified = false` -> `PERMISSION_DENIED`.
3. **Self-Assigned Admin Grant**: Member creates `/admins/{theirUid}` -> `PERMISSION_DENIED`.
4. **Cross-User PII Snooping**: Member A reads `/firebase_users/{memberBUid}` -> `PERMISSION_DENIED`.
5. **Credential Hash Exfiltration**: Member A reads `/dqr_user_auth/{memberBId}` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection on Create**: Create `/dqr_users/u-9` including extra field `isSuperAdmin: true` -> rejected by `keys().hasOnly(...)`.
7. **Shadow Field Injection on Update**: Member updates own `/dqr_users/{id}` changing `role: 'admin'` -> rejected by `affectedKeys().hasOnly(...)` & `incoming().role == existing().role`.
8. **ID Poisoning**: Write `/dqr_quizzes/` with 200-char doc ID or invalid chars (`../hack`) -> rejected by `isValidId()`.
9. **Denial-of-Wallet Oversized String**: Create `/connect_messages/m-1` with `body` > 4000 chars -> rejected by `data.body.size() <= 4000`.
10. **Client Timestamp Forgery**: Create `/dqr_system_messages/msg-1` with client timestamp instead of `request.time` -> rejected by `incoming().createdAt == request.time`.
11. **Terminal State Bypass**: Member updates `/connect_assignments/asg-1` where `existing().status == 'reviewed'` -> rejected.
12. **Blanket List Query Scraping**: Client queries `/dqr_system_messages` without matching `ownerUid == request.auth.uid` filter (non-admin) -> rejected by rule-side `allow list`.
