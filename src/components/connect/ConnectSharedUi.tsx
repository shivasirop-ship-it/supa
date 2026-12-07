import { useEffect, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, X } from 'lucide-react';
import { DqrUser } from '../../types';
import { useClubTheme } from '../../utils/clubTheme';

interface ConnectAvatarProps {
  user?: Pick<DqrUser, 'fullName' | 'username' | 'photoUrl' | 'isOnline' | 'role'> | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showOnline?: boolean;
  dotBorderClassName?: string;
  avatarBorderClassName?: string;
}

export function ConnectAvatar({
  user,
  size = 'md',
  showOnline = true,
  dotBorderClassName,
  avatarBorderClassName,
}: ConnectAvatarProps) {
  const { theme } = useClubTheme();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [user?.photoUrl]);

  const dims =
    size === 'xs'
      ? 'h-7 w-7 text-[10px]'
      : size === 'sm'
        ? 'h-9 w-9 text-xs'
        : size === 'md'
          ? 'h-10 w-10 text-sm'
          : size === 'lg'
            ? 'h-12 w-12 text-base'
            : 'h-16 w-16 text-xl';

  const dotDims =
    size === 'xs' || size === 'sm'
      ? 'h-2.5 w-2.5'
      : size === 'xl'
        ? 'h-3.5 w-3.5'
        : 'h-3 w-3';

  const resolvedBorder =
    avatarBorderClassName ||
    (theme.isLight ? 'border-black/15' : 'border-white/15');
  const resolvedDotBorder =
    dotBorderClassName ||
    (theme.isLight ? 'border-white' : 'border-[#0c0e14]');

  const initials = (user?.fullName || user?.username || 'DQ')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className={`relative inline-flex shrink-0 ${dims}`}>
      {user?.photoUrl && !imgFailed ? (
        <img
          src={user.photoUrl}
          alt={user.fullName || 'Member avatar'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full rounded-full border ${resolvedBorder} object-cover ${theme.panelAltClass}`}
        />
      ) : (
        <div
          className={`flex h-full w-full items-center justify-center rounded-full border ${resolvedBorder} font-semibold ${theme.panelAltClass} ${theme.headingClass}`}
        >
          {initials || 'DQ'}
        </div>
      )}
      {showOnline && (
        <span
          title={user?.isOnline ? 'Online' : 'Offline'}
          className={`absolute right-0 bottom-0 rounded-full border-2 ${resolvedDotBorder} ${dotDims} ${
            user?.isOnline
              ? 'bg-emerald-500'
              : theme.isLight
                ? 'bg-neutral-400'
                : 'bg-neutral-500'
          }`}
        />
      )}
    </div>
  );
}

interface ImageLightboxProps {
  src: string | null;
  title?: string;
  onClose: () => void;
}

export function ConnectImageLightbox({
  src,
  title,
  onClose,
}: ImageLightboxProps) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!src) return;
    setZoom(1);
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[115] flex flex-col bg-black/92 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex items-center justify-between border-b border-white/10 bg-[#0d1018]/95 px-4 py-3 sm:px-6"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            {title || 'Image Preview'}
          </p>
          <p className="font-mono text-[11px] tabular-nums text-neutral-400">
            Zoom {Math.round(zoom * 100)}%
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-2 text-neutral-200 hover:border-white/35 hover:text-white cursor-pointer"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-2 text-neutral-200 hover:border-white/35 hover:text-white cursor-pointer"
            title="Reset Zoom"
            aria-label="Reset Zoom"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.5).toFixed(1))))}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-2 text-neutral-200 hover:border-white/35 hover:text-white cursor-pointer"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-2 text-neutral-200 hover:border-rose-400/50 hover:text-white cursor-pointer"
            title="Close"
            aria-label="Close Preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8"
      >
        <img
          src={src}
          alt={title || 'Zoomed image'}
          referrerPolicy="no-referrer"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
          }}
          onClick={() => setZoom((z) => (z >= 2.5 ? 1 : Number((z + 0.5).toFixed(1))))}
          className="max-h-[80vh] max-w-full cursor-zoom-in rounded-xl border border-white/15 object-contain shadow-2xl transition-transform duration-150"
        />
      </div>
    </div>
  );
}

export function AssignmentStatusLabel(
  status: string,
  isLight = false
): {
  label: string;
  textClass: string;
  dotClass: string;
} {
  switch (status) {
    case 'not_issued':
      return {
        label: 'Not yet issued',
        textClass: isLight ? 'text-amber-700' : 'text-amber-300',
        dotClass: isLight ? 'bg-amber-600' : 'bg-amber-400',
      };
    case 'issued':
      return {
        label: 'Issued',
        textClass: isLight ? 'text-blue-700' : 'text-blue-300',
        dotClass: isLight ? 'bg-blue-600' : 'bg-blue-400',
      };
    case 'in_progress':
      return {
        label: 'In progress',
        textClass: isLight ? 'text-cyan-700' : 'text-cyan-300',
        dotClass: isLight ? 'bg-cyan-600' : 'bg-cyan-400',
      };
    case 'submitted':
      return {
        label: 'Submitted',
        textClass: isLight ? 'text-emerald-700' : 'text-emerald-300',
        dotClass: isLight ? 'bg-emerald-600' : 'bg-emerald-400',
      };
    case 'reviewed':
      return {
        label: 'Reviewed',
        textClass: isLight ? 'text-emerald-800' : 'text-emerald-400',
        dotClass: isLight ? 'bg-emerald-700' : 'bg-emerald-500',
      };
    default:
      return {
        label: status,
        textClass: isLight ? 'text-neutral-700' : 'text-neutral-300',
        dotClass: isLight ? 'bg-neutral-500' : 'bg-neutral-400',
      };
  }
}
