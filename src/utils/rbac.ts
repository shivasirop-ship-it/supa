import type { AdminSubTab, ClubPermission, DqrUser, UserRole } from '../types';

export interface RoleDefinition {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  chipClass: string;
  defaultPermissions: ClubPermission[];
}

export const ALL_USER_ROLES: UserRole[] = [
  'admin',
  'quizmaster',
  'scorer',
  'editor',
  'moderator',
  'member',
];

export const CLUB_PERMISSION_GROUPS: {
  group: string;
  items: { id: ClubPermission; label: string; description: string }[];
}[] = [
  {
    group: 'Live Competitions & Banks',
    items: [
      {
        id: 'admin.live_quiz',
        label: 'Live Quiz Studio',
        description: 'Build, edit, and launch live quiz shows and stage presets.',
      },
      {
        id: 'admin.written_round',
        label: 'Written Round',
        description: 'Create and print written selection worksheets.',
      },
      {
        id: 'admin.duel_bank',
        label: '1v1 Duel Bank',
        description: 'Approve, flag, add, and manage 1v1 duel questions.',
      },
      {
        id: 'admin.territories',
        label: 'Territories',
        description: 'Configure territory realms, question pools, and cooldown resets.',
      },
    ],
  },
  {
    group: 'Scores, Progression & Connect',
    items: [
      {
        id: 'admin.hall_of_fame',
        label: 'Hall of Fame',
        description: 'Add/edit competition records, MVPs, ratings, and B.S. years.',
      },
      {
        id: 'admin.ascension',
        label: 'Ascension Path',
        description: 'Award XP, manage ranks, levels, titles, auctions, and report cards.',
      },
      {
        id: 'admin.system',
        label: 'System & Claims',
        description: 'Review challenge claims, verdicts, challenges, and system replies.',
      },
      {
        id: 'connect.manage_assignments',
        label: 'Connect Assignments & Quests',
        description: 'Create, issue, review, and delete member assignments & quests.',
      },
    ],
  },
  {
    group: 'Editorial & Moderation',
    items: [
      {
        id: 'admin.introduction',
        label: 'Introduction & Soundtrack',
        description: 'Edit founder introduction, club story, and audio playlist.',
      },
      {
        id: 'admin.newspaper',
        label: 'Newspaper & Archive',
        description: 'Publish club editions, polls, and chronicle archives.',
      },
      {
        id: 'admin.year_end',
        label: 'Year-End Letters',
        description: 'Configure Dec 31 personalized letters and year summaries.',
      },
      {
        id: 'admin.live_updates',
        label: 'Live Updates & Broadcasts',
        description: 'Publish site-wide notices and scheduled OTA updates.',
      },
      {
        id: 'community.moderate',
        label: 'Community Moderation',
        description: 'Answer/pin/delete Q&A board posts and verify daily quotes.',
      },
      {
        id: 'connect.moderate_chats',
        label: 'Connect Chat Moderation',
        description: 'Moderate global community chat, inspect reports, and manage members.',
      },
    ],
  },
  {
    group: 'Commander Administration',
    items: [
      {
        id: 'admin.users',
        label: 'Accounts, Roles & Security',
        description: 'Create accounts, assign roles/permissions, reset PINs, kick sessions.',
      },
      {
        id: 'ota.bypass_hidden_tabs',
        label: 'Access Maintenance Tabs',
        description: 'View tabs temporarily hidden from general members.',
      },
    ],
  },
];

const ALL_PERMISSIONS: ClubPermission[] = CLUB_PERMISSION_GROUPS.flatMap((g) =>
  g.items.map((item) => item.id)
);

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  admin: {
    id: 'admin',
    label: 'Club Commander',
    shortLabel: 'Admin',
    description: 'Full access to accounts, roles, security, and every studio.',
    badgeClass: 'border-[#d4af37]/45 bg-[#d4af37]/20 text-[#fde68a]',
    chipClass: 'border-[#d4af37]/40 bg-[#d4af37]/15 text-[#fde68a]',
    defaultPermissions: ALL_PERMISSIONS,
  },
  quizmaster: {
    id: 'quizmaster',
    label: 'Quizmaster',
    shortLabel: 'Quizmaster',
    description: 'Hosts Live Quiz Studio, Written Rounds, 1v1 Bank & Territories.',
    badgeClass: 'border-rose-400/45 bg-rose-500/20 text-rose-200',
    chipClass: 'border-rose-400/40 bg-rose-500/15 text-rose-200',
    defaultPermissions: [
      'admin.live_quiz',
      'admin.written_round',
      'admin.duel_bank',
      'admin.territories',
      'ota.bypass_hidden_tabs',
    ],
  },
  scorer: {
    id: 'scorer',
    label: 'Official Scorer',
    shortLabel: 'Scorer',
    description: 'Manages Hall of Fame results, XP, claims & Connect assignments.',
    badgeClass: 'border-sky-400/45 bg-sky-500/20 text-sky-200',
    chipClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    defaultPermissions: [
      'admin.hall_of_fame',
      'admin.ascension',
      'admin.system',
      'connect.manage_assignments',
      'ota.bypass_hidden_tabs',
    ],
  },
  editor: {
    id: 'editor',
    label: 'Club Editor',
    shortLabel: 'Editor',
    description: 'Publishes Newspaper, Introduction, Live Updates & Year-End Letters.',
    badgeClass: 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200',
    chipClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    defaultPermissions: [
      'admin.introduction',
      'admin.newspaper',
      'admin.year_end',
      'admin.live_updates',
    ],
  },
  moderator: {
    id: 'moderator',
    label: 'Community Moderator',
    shortLabel: 'Moderator',
    description: 'Moderates Community Q&A, Quote Approvals & Connect Chats.',
    badgeClass: 'border-violet-400/45 bg-violet-500/20 text-violet-200',
    chipClass: 'border-violet-400/40 bg-violet-500/15 text-violet-200',
    defaultPermissions: [
      'community.moderate',
      'connect.moderate_chats',
      'admin.live_updates',
    ],
  },
  member: {
    id: 'member',
    label: 'Club Member',
    shortLabel: 'Member',
    description: 'Standard competitor access across duels, territories, and Connect.',
    badgeClass: 'border-white/15 bg-white/10 text-neutral-300',
    chipClass: 'border-white/15 bg-white/10 text-neutral-300',
    defaultPermissions: [],
  },
};

export const ADMIN_TAB_PERMISSION_MAP: Record<AdminSubTab, ClubPermission> = {
  introduction: 'admin.introduction',
  'hall-of-fame': 'admin.hall_of_fame',
  ascension: 'admin.ascension',
  territories: 'admin.territories',
  newspaper: 'admin.newspaper',
  'year-end': 'admin.year_end',
  system: 'admin.system',
  'duel-bank': 'admin.duel_bank',
  'live-quiz': 'admin.live_quiz',
  'written-round': 'admin.written_round',
  'live-updates': 'admin.live_updates',
  users: 'admin.users',
  'audit-log': 'admin.users',
};

export const ADMIN_TAB_ORDER: AdminSubTab[] = [
  'hall-of-fame',
  'live-quiz',
  'written-round',
  'duel-bank',
  'territories',
  'ascension',
  'system',
  'newspaper',
  'introduction',
  'year-end',
  'live-updates',
  'users',
  'audit-log',
];

export function normalizeUserRole(raw: unknown): UserRole {
  if (
    raw === 'admin' ||
    raw === 'quizmaster' ||
    raw === 'scorer' ||
    raw === 'editor' ||
    raw === 'moderator' ||
    raw === 'member'
  ) {
    return raw;
  }
  return 'member';
}

export function isStaffRole(role?: UserRole | null): boolean {
  return Boolean(role && role !== 'member');
}

export function getRoleBadgeMeta(role?: UserRole | null): RoleDefinition {
  return ROLE_DEFINITIONS[normalizeUserRole(role)];
}

export function getEffectivePermissions(
  user?: Pick<DqrUser, 'role' | 'customPermissions'> | null
): Set<ClubPermission> {
  if (!user) return new Set();
  const role = normalizeUserRole(user.role);
  if (role === 'admin') {
    return new Set(ALL_PERMISSIONS);
  }
  const perms = new Set<ClubPermission>(ROLE_DEFINITIONS[role].defaultPermissions);
  if (Array.isArray(user.customPermissions)) {
    for (const p of user.customPermissions) {
      perms.add(p);
    }
  }
  return perms;
}

export function hasPermission(
  user: Pick<DqrUser, 'role' | 'customPermissions'> | null | undefined,
  permission: ClubPermission
): boolean {
  if (!user) return false;
  if (normalizeUserRole(user.role) === 'admin') return true;
  return getEffectivePermissions(user).has(permission);
}

export function hasAnyPermission(
  user: Pick<DqrUser, 'role' | 'customPermissions'> | null | undefined,
  permissions: ClubPermission[]
): boolean {
  return permissions.some((p) => hasPermission(user, p));
}

export function getPermittedAdminTabs(
  user?: Pick<DqrUser, 'role' | 'customPermissions'> | null
): AdminSubTab[] {
  if (!user) return [];
  return ADMIN_TAB_ORDER.filter((tab) =>
    hasPermission(user, ADMIN_TAB_PERMISSION_MAP[tab])
  );
}

export function canOpenAdminPanel(
  user?: Pick<DqrUser, 'role' | 'customPermissions'> | null
): boolean {
  return getPermittedAdminTabs(user).length > 0;
}
