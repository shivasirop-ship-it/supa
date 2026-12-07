/**
 * Phase 0 Dirty Dozen Security Test Suite (Firestore Rules Verification Spec).
 * Run with @firebase/rules-unit-testing against local Firebase Emulator when testing rules locally.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_SECURITY_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile write',
    collectionPath: 'dqr_users/u-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Requires verified Firebase Auth token.',
  },
  {
    id: 2,
    name: 'Unverified admin email spoof',
    collectionPath: 'dqr_store/dqr_v2_sys_config',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Requires request.auth.token.email_verified == true.',
  },
  {
    id: 3,
    name: 'Self-assigned admin privilege',
    collectionPath: 'admins/attacker_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only existing verified admins may write /admins/{uid}.',
  },
  {
    id: 4,
    name: 'Cross-user PII read on firebase_users',
    collectionPath: 'firebase_users/victim_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Owner or admin only.',
  },
  {
    id: 5,
    name: 'Credential hash read on dqr_user_auth',
    collectionPath: 'dqr_user_auth/u-2',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Pin hashes are isolated to ownerUid or admin.',
  },
  {
    id: 6,
    name: 'Shadow field injection on user create',
    collectionPath: 'firebase_users/u-9',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Enforced by data.keys().hasOnly(...) in validation helper.',
  },
  {
    id: 7,
    name: 'Role escalation via user update',
    collectionPath: 'dqr_users/u-2',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Members cannot mutate role or customPermissions.',
  },
  {
    id: 8,
    name: 'Oversized or malformed document ID poisoning',
    collectionPath: 'dqr_quizzes/' + 'a'.repeat(180),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Blocked by isValidId(quizId) length & regex check.',
  },
  {
    id: 9,
    name: 'Denial-of-wallet oversized message body',
    collectionPath: 'connect_messages/msg-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Blocked by data.body.size() <= 4000.',
  },
  {
    id: 10,
    name: 'Forged client createdAt timestamp',
    collectionPath: 'dqr_system_messages/sm-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Must equal server request.time.',
  },
  {
    id: 11,
    name: 'Mutation of terminally reviewed assignment',
    collectionPath: 'connect_assignments/asg-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Terminal reviewed status locked for non-admins.',
  },
  {
    id: 12,
    name: 'Unfiltered list scrape of system messages',
    collectionPath: 'dqr_system_messages',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'Rule enforces resource.data.ownerUid == request.auth.uid || isAdmin().',
  },
];
