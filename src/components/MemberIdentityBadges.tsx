import type { ReactNode } from 'react';
import {
  Award,
  Crown,
  Feather,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DqrUser, RankDef, UserRole } from '../types';
import { getRoleBadgeMeta, normalizeUserRole } from '../utils/rbac';

const ROLE_CREST_STYLES: Record<
  UserRole,
  {
    darkClass: string;
    lightClass: string;
    icon: typeof Shield;
  }
> = {
  admin: {
    darkClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    lightClass: 'border-amber-700/35 bg-amber-100 text-amber-950',
    icon: Crown,
  },
  quizmaster: {
    darkClass: 'border-violet-400/50 bg-violet-500/15 text-violet-200',
    lightClass: 'border-violet-700/35 bg-violet-100 text-violet-950',
    icon: Sparkles,
  },
  scorer: {
    darkClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
    lightClass: 'border-emerald-700/35 bg-emerald-100 text-emerald-950',
    icon: Award,
  },
  editor: {
    darkClass: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
    lightClass: 'border-sky-700/35 bg-sky-100 text-sky-950',
    icon: Feather,
  },
  moderator: {
    darkClass: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    lightClass: 'border-rose-700/35 bg-rose-100 text-rose-950',
    icon: ShieldCheck,
  },
  member: {
    darkClass: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
    lightClass: 'border-slate-400/60 bg-slate-100 text-slate-800',
    icon: Shield,
  },
};

interface RoleCrestBadgeProps {
  role?: UserRole | string;
  isLight?: boolean;
  compact?: boolean;
  className?: string;
}

export function RoleCrestBadge({
  role,
  isLight = false,
  compact = false,
  className = '',
}: RoleCrestBadgeProps) {
  const normalized = normalizeUserRole(role);
  const meta = getRoleBadgeMeta(normalized);
  const style = ROLE_CREST_STYLES[normalized];
  const Icon = style.icon;

  return (
    <span
      title={meta.description}
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border font-mono font-bold tracking-wide ${
        compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
      } ${isLight ? style.lightClass : style.darkClass} ${className}`}
    >
      <Icon className={compact ? 'h-2.5 w-2.5 shrink-0' : 'h-3 w-3 shrink-0'} />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}

interface MemberIdentityRowProps {
  user: Pick<
    DqrUser,
    'fullName' | 'username' | 'role' | 'isOnline' | 'level' | 'xp'
  >;
  rank?: RankDef | null;
  isLight?: boolean;
  showXp?: boolean;
  showOnline?: boolean;
  compact?: boolean;
  nameClassName?: string;
  metaClassName?: string;
  rightSlot?: ReactNode;
}

export function MemberIdentityRow({
  user,
  rank,
  isLight = false,
  showXp = true,
  showOnline = true,
  compact = false,
  nameClassName,
  metaClassName,
  rightSlot,
}: MemberIdentityRowProps) {
  const headingCls =
    nameClassName || (isLight ? 'text-neutral-900' : 'text-white');
  const subCls =
    metaClassName || (isLight ? 'text-neutral-600' : 'text-neutral-400');

  return (
    <div className="flex min-w-0 items-start justify-between gap-2.5">
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {showOnline && (
            <span
              title={user.isOnline ? 'Online' : 'Offline'}
              className={`h-2 w-2 shrink-0 rounded-full ${
                user.isOnline
                  ? 'bg-emerald-500'
                  : isLight
                    ? 'bg-neutral-400'
                    : 'bg-neutral-600'
              }`}
            />
          )}
          <span
            className={`min-w-0 truncate font-display font-bold ${
              compact ? 'text-sm' : 'text-base'
            } ${headingCls}`}
          >
            {user.fullName}
          </span>
          <RoleCrestBadge
            role={user.role}
            isLight={isLight}
            compact={compact}
          />
          {rank && (
            <span
              style={{
                borderColor: `${rank.color}55`,
                color: isLight ? undefined : rank.color,
              }}
              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                isLight ? 'bg-black/5 text-neutral-800' : 'bg-black/25'
              }`}
            >
              {rank.name}
            </span>
          )}
        </div>
        <div
          className={`mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] tabular-nums ${subCls}`}
        >
          <span className="truncate">@{user.username}</span>
          {showXp && (
            <span>
              Lv.{user.level} · {user.xp.toLocaleString()} XP
            </span>
          )}
        </div>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}
