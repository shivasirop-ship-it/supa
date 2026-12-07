import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Moon, Palette, Sun, Sunrise, Sunset } from 'lucide-react';
import { CLUB_THEMES, ClubThemeId, TimeOfDayPhase, useClubTheme } from '../utils/clubTheme';

const ORDERED_THEME_IDS: ClubThemeId[] = [
  'obsidian',
  'parchment',
  'emerald',
  'sovereign',
  'strategist',
  'atelier',
  'apple',
  'chesscom',
];

function getCompactThemeName(id: ClubThemeId, fullName: string): string {
  switch (id) {
    case 'strategist':
      return 'Tactician';
    case 'atelier':
      return 'Atelier';
    case 'apple':
      return 'Apple B&W';
    case 'chesscom':
      return 'Chess.com';
    default:
      return fullName.split(' ')[0];
  }
}

function TimePhaseIcon({ phase, className = 'h-3.5 w-3.5' }: { phase: TimeOfDayPhase; className?: string }) {
  if (phase === 'morning') return <Sunrise className={className} />;
  if (phase === 'afternoon') return <Sun className={className} />;
  if (phase === 'dusk') return <Sunset className={className} />;
  return <Moon className={className} />;
}

export function ClubThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const {
    themeId,
    theme,
    setThemeId,
    autoLightingEnabled,
    setAutoLightingEnabled,
    timeLighting,
  } = useClubTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  if (compact) {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] font-bold tracking-wider opacity-70 uppercase">
            Club Aesthetic Theme
          </p>
          <button
            type="button"
            onClick={() => setAutoLightingEnabled(!autoLightingEnabled)}
            title={`Time Lighting: ${timeLighting.label} (${timeLighting.subtitle})`}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
              autoLightingEnabled
                ? theme.switcherSelectedClass
                : theme.switcherUnselectedClass
            }`}
          >
            <TimePhaseIcon phase={timeLighting.phase} className="h-3 w-3" />
            <span>{autoLightingEnabled ? timeLighting.label : 'Static Glow'}</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {ORDERED_THEME_IDS.map((id) => {
            const t = CLUB_THEMES[id];
            const active = id === themeId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setThemeId(id)}
                className={`flex min-h-[44px] flex-col items-start justify-center gap-1 rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition-all cursor-pointer ${
                  active
                    ? theme.switcherSelectedClass
                    : theme.switcherUnselectedClass
                }`}
              >
                <span className="flex items-center gap-1">
                  {t.swatches.map((hex) => (
                    <span
                      key={hex}
                      style={{ backgroundColor: hex }}
                      className="h-2.5 w-2.5 rounded-full border border-black/25"
                    />
                  ))}
                </span>
                <span className="truncate w-full">
                  {getCompactThemeName(id, t.name)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={`Club Theme: ${theme.name}${autoLightingEnabled ? ` · ${timeLighting.label} Lighting` : ''}`}
        aria-label="Switch club aesthetic theme"
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 hover:-translate-y-px whitespace-nowrap shrink-0 cursor-pointer ${theme.soundBtnOffClass}`}
      >
        <Palette className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden xl:inline max-w-[104px] truncate">
          {theme.name}
        </span>
        <span className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
          {theme.swatches.slice(1).map((hex) => (
            <span
              key={hex}
              style={{ backgroundColor: hex }}
              className="h-2 w-2 rounded-full border border-black/25"
            />
          ))}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className={`absolute right-0 top-12 z-[80] w-[23rem] max-w-[calc(100vw-1.5rem)] rounded-2xl p-3.5 text-left backdrop-blur-md ${theme.popoverClass}`}
          >
            <div className="mb-2.5 flex items-center justify-between px-1">
              <span className="font-mono text-[10px] font-bold tracking-wider uppercase opacity-80">
                Club Aesthetic Theme
              </span>
              <span className="font-mono text-[10px] opacity-60">
                {ORDERED_THEME_IDS.length} Palettes
              </span>
            </div>

            <div className="grid max-h-[62vh] grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
              {ORDERED_THEME_IDS.map((id) => {
                const option = CLUB_THEMES[id];
                const isSelected = id === themeId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setThemeId(id);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? theme.switcherSelectedClass
                        : theme.switcherUnselectedClass
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="flex items-center gap-1 shrink-0">
                          {option.swatches.map((hex) => (
                            <span
                              key={hex}
                              style={{ backgroundColor: hex }}
                              className="h-3 w-3 rounded-full border border-black/30 shadow-xs"
                            />
                          ))}
                        </span>
                        <span className="truncate font-display text-xs font-bold">
                          {option.name}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[10px] opacity-70">
                        {option.tagline}
                      </p>
                    </div>
                    {isSelected && (
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${theme.switcherCheckClass}`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Dynamic Time-of-Day Club Lighting Toggle */}
            <div className="mt-3 border-t border-current/15 pt-3">
              <button
                type="button"
                onClick={() => setAutoLightingEnabled(!autoLightingEnabled)}
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                  autoLightingEnabled
                    ? theme.switcherSelectedClass
                    : theme.switcherUnselectedClass
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/15"
                    style={{ color: autoLightingEnabled ? timeLighting.accentHex : undefined }}
                  >
                    <TimePhaseIcon phase={timeLighting.phase} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">
                      Time-of-Day Lighting
                    </p>
                    <p className="truncate text-[10px] opacity-75">
                      {autoLightingEnabled
                        ? `${timeLighting.label} · ${timeLighting.subtitle}`
                        : 'Paused (base palette only)'}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase ${
                    autoLightingEnabled
                      ? theme.switcherCheckClass
                      : 'bg-current/15 opacity-70'
                  }`}
                >
                  {autoLightingEnabled ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
