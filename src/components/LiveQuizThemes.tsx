import { motion } from 'motion/react';
import {
  LiveQuizCutsceneId,
  LiveQuizRound,
  LiveQuizRoundType,
  LiveQuizThemeId,
} from '../types';

export interface LiveQuizThemeMeta {
  id: LiveQuizThemeId;
  name: string;
  tagline: string;
  bgGradient: string;
  accentHex: string;
  swatchA: string;
  swatchB: string;
}

export const LIVE_QUIZ_THEMES: LiveQuizThemeMeta[] = [
  {
    id: 'science',
    name: 'Science Cosmos',
    tagline: 'Rotating sun, drifting planets & floating lab instruments',
    bgGradient: 'linear-gradient(145deg, #021319 0%, #062b30 50%, #031521 100%)',
    accentHex: '#34d399',
    swatchA: '#062b30',
    swatchB: '#34d399',
  },
  {
    id: 'maths',
    name: 'Mathematics Blueprint',
    tagline: 'Indigo grid with drifting π, ∑, ∫ & geometric polyhedra',
    bgGradient: 'linear-gradient(145deg, #060b24 0%, #101b4a 55%, #070d26 100%)',
    accentHex: '#818cf8',
    swatchA: '#101b4a',
    swatchB: '#818cf8',
  },
  {
    id: 'religion',
    name: 'Sacred Saffron Lotus',
    tagline: 'Turning Dharma mandala, glowing lanterns & lotus embers',
    bgGradient: 'linear-gradient(145deg, #1b0d05 0%, #361909 52%, #190c05 100%)',
    accentHex: '#fbbf24',
    swatchA: '#361909',
    swatchB: '#fbbf24',
  },
  {
    id: 'literature',
    name: 'Candlelit Library',
    tagline: 'Warm mahogany glow, rising parchment pages & feather quills',
    bgGradient: 'linear-gradient(145deg, #19090d 0%, #34131a 52%, #17090d 100%)',
    accentHex: '#f8e6a0',
    swatchA: '#34131a',
    swatchB: '#f8e6a0',
  },
  {
    id: 'geography',
    name: 'Azure Globe & Aurora',
    tagline: 'Rotating meridian world sphere, compass arcs & northern lights',
    bgGradient: 'linear-gradient(145deg, #031528 0%, #083354 55%, #031729 100%)',
    accentHex: '#38bdf8',
    swatchA: '#083354',
    swatchB: '#38bdf8',
  },
  {
    id: 'history',
    name: 'Imperial Bronze Horizon',
    tagline: 'Classical temple columns, golden laurels & rising torch sparks',
    bgGradient: 'linear-gradient(145deg, #191007 0%, #36220c 52%, #180f07 100%)',
    accentHex: '#f59e0b',
    swatchA: '#36220c',
    swatchB: '#f59e0b',
  },
  {
    id: 'sports',
    name: 'Championship Stadium',
    tagline: 'Floodlit emerald turf beams & soaring victory stars',
    bgGradient: 'linear-gradient(145deg, #031910 0%, #093622 52%, #041910 100%)',
    accentHex: '#4ade80',
    swatchA: '#093622',
    swatchB: '#4ade80',
  },
  {
    id: 'current-affairs',
    name: 'Current Affairs & Satire Sky',
    tagline: 'Politicians flying with briefcases, drifting slogans & news arcs',
    bgGradient: 'linear-gradient(145deg, #0a0f29 0%, #2b0d24 55%, #0b132b 100%)',
    accentHex: '#fb7185',
    swatchA: '#2b0d24',
    swatchB: '#fb7185',
  },
  {
    id: 'academic',
    name: 'Ivy Lecture Hall',
    tagline: 'Chalkboard green wash with floating formulas & mortarboards',
    bgGradient: 'linear-gradient(145deg, #071913 0%, #0f3226 52%, #081a14 100%)',
    accentHex: '#6ee7b7',
    swatchA: '#0f3226',
    swatchB: '#6ee7b7',
  },
  {
    id: 'audio-visual',
    name: 'Cinema Projection Studio',
    tagline: 'Sweeping projector beams, drifting film reels & lens bokeh',
    bgGradient: 'linear-gradient(145deg, #0c0722 0%, #20124d 55%, #0c0924 100%)',
    accentHex: '#38bdf8',
    swatchA: '#20124d',
    swatchB: '#38bdf8',
  },
  {
    id: 'do-or-die',
    name: 'Crimson Duel Chamber',
    tagline: 'High-stakes crimson pulse, drifting crosshairs & sparks',
    bgGradient: 'linear-gradient(145deg, #1d0409 0%, #3d0914 52%, #190408 100%)',
    accentHex: '#f43f5e',
    swatchA: '#3d0914',
    swatchB: '#f43f5e',
  },
  {
    id: 'buzzer',
    name: 'Electric Violet Arena',
    tagline: 'Radiating buzzer soundwaves & sweeping amethyst beams',
    bgGradient: 'linear-gradient(145deg, #130728 0%, #2b1056 52%, #130726 100%)',
    accentHex: '#c084fc',
    swatchA: '#2b1056',
    swatchB: '#c084fc',
  },
  {
    id: 'hint-buzzer',
    name: 'Noir Detective Spotlight',
    tagline: 'Sweeping golden searchlights & floating mystery clue cards',
    bgGradient: 'linear-gradient(145deg, #161006 0%, #30220b 52%, #140f05 100%)',
    accentHex: '#fbbf24',
    swatchA: '#30220b',
    swatchB: '#fbbf24',
  },
  {
    id: 'rapid-fire',
    name: 'Solar Velocity Streak',
    tagline: 'High-energy diagonal light streaks & spinning stopwatch dials',
    bgGradient: 'linear-gradient(145deg, #1d0e04 0%, #3b1c07 52%, #1a0d04 100%)',
    accentHex: '#facc15',
    swatchA: '#3b1c07',
    swatchB: '#facc15',
  },
  {
    id: 'gambling',
    name: 'High-Stakes Poker, Roulette & UNO',
    tagline: 'Spinning roulette chamber, flying Aces & wild UNO chaos mixed',
    bgGradient: 'linear-gradient(145deg, #062116 0%, #2d0917 50%, #0a142c 100%)',
    accentHex: '#f8e6a0',
    swatchA: '#2d0917',
    swatchB: '#facc15',
  },
  {
    id: 'power-48',
    name: '48 Laws of Power',
    tagline: 'Deep royal blue, sovereign crimson & drifting gilded law crests',
    bgGradient:
      'linear-gradient(145deg, #050d24 0%, #111b44 42%, #3a0915 78%, #071026 100%)',
    accentHex: '#f5d061',
    swatchA: '#0b1c47',
    swatchB: '#dc2626',
  },
  {
    id: 'war-33',
    name: 'Iron Tactician',
    tagline: 'Matte tactical iron, crimson campaign arcs & bone strategy plates',
    bgGradient:
      'linear-gradient(145deg, #100c0c 0%, #241212 45%, #3b0b0e 78%, #141110 100%)',
    accentHex: '#e8dcc2',
    swatchA: '#c81e1e',
    swatchB: '#e8dcc2',
  },
  {
    id: 'atelier',
    name: 'Bronze Atelier',
    tagline: 'Burnished copper compasses, Vitruvian rings & Renaissance ivory',
    bgGradient:
      'linear-gradient(145deg, #120d08 0%, #2a180a 46%, #0f2428 80%, #140f0a 100%)',
    accentHex: '#f6d594',
    swatchA: '#d97706',
    swatchB: '#f3e5cc',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Gold Velvet',
    tagline: 'Classic dark velvet arena with gentle drifting gold motes',
    bgGradient: 'linear-gradient(145deg, #09090d 0%, #16141e 55%, #08080b 100%)',
    accentHex: '#d4af37',
    swatchA: '#16141e',
    swatchB: '#d4af37',
  },
];

export function resolveThemeForRound(round: LiveQuizRound): LiveQuizThemeId {
  if (round.theme) return round.theme;
  const c: LiveQuizCutsceneId = round.cutscene;
  if (c && c !== 'none') return c as LiveQuizThemeId;
  const t: LiveQuizRoundType = round.type;
  if (t === 'audio-visual') return 'audio-visual';
  if (t === 'do-or-die') return 'do-or-die';
  if (t === 'buzzer') return 'buzzer';
  if (t === 'hint-buzzer') return 'hint-buzzer';
  if (t === 'rapid-fire') return 'rapid-fire';
  if (t === 'gambling') return 'gambling';
  return 'science';
}

export function getThemeMeta(themeId: LiveQuizThemeId): LiveQuizThemeMeta {
  return (
    LIVE_QUIZ_THEMES.find((t) => t.id === themeId) || LIVE_QUIZ_THEMES[0]
  );
}

export function LiveQuizThemeBackdrop({
  themeId,
}: {
  themeId: LiveQuizThemeId;
}) {
  const meta = getThemeMeta(themeId);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{ background: meta.bgGradient }}
    >
      {/* Theme-specific continuous GPU-animated vector scenery */}
      {renderThemeScenery(themeId)}

      {/* Subtle center contrast vignette so question text always reads at 100% clarity */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 72% 60% at 50% 50%, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0.16) 72%, rgba(0,0,0,0.45) 100%)',
        }}
      />
    </div>
  );
}

function renderThemeScenery(themeId: LiveQuizThemeId) {
  switch (themeId) {
    case 'science':
      // Rotating sun + drifting ringed planet + floating flasks/atoms
      return (
        <>
          {/* Glowing Rotating Sun top-right */}
          <motion.svg
            viewBox="0 0 220 220"
            className="absolute -right-12 -top-12 h-72 w-72 opacity-55"
            animate={{ rotate: 360 }}
            transition={{ duration: 38, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="110" cy="110" r="46" fill="#f59e0b" fillOpacity="0.65" />
            <circle cx="110" cy="110" r="68" stroke="#fde047" strokeWidth="2" strokeDasharray="10 8" fill="none" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="110"
                y1="20"
                x2="110"
                y2="34"
                stroke="#fde047"
                strokeWidth="3"
                strokeLinecap="round"
                transform={`rotate(${deg} 110 110)`}
              />
            ))}
          </motion.svg>

          {/* Drifting Ringed Planet bottom-left */}
          <motion.svg
            viewBox="0 0 180 120"
            className="absolute bottom-14 left-10 h-40 w-56 opacity-45"
            animate={{ x: [0, 36, 0], y: [0, -18, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          >
            <circle cx="90" cy="60" r="30" fill="#10b981" fillOpacity="0.45" stroke="#6ee7b7" strokeWidth="2" />
            <ellipse cx="90" cy="60" rx="68" ry="15" transform="rotate(-14 90 60)" stroke="#f8e6a0" strokeWidth="2.4" fill="none" />
          </motion.svg>

          {/* Floating Beaker / Lab Flask */}
          <motion.svg
            viewBox="0 0 80 90"
            className="absolute left-[14%] top-[20%] h-24 w-24 opacity-35"
            animate={{ y: [0, -22, 0], rotate: [-8, 8, -8] }}
            transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M30 12 H50 M34 12 V34 L16 74 C14 78, 18 82, 24 82 H56 C62 82, 66 78, 64 74 L46 34 V12" stroke="#34d399" strokeWidth="3" fill="#10b981" fillOpacity="0.18" />
          </motion.svg>

          {/* Floating Telescope / Orbit Atom */}
          <motion.svg
            viewBox="0 0 100 100"
            className="absolute bottom-[22%] right-[14%] h-28 w-28 opacity-35"
            animate={{ y: [0, 20, 0], rotate: [0, 180, 360] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
          >
            <ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(35 50 50)" stroke="#6ee7b7" strokeWidth="2" fill="none" />
            <ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(-35 50 50)" stroke="#fde047" strokeWidth="2" fill="none" />
            <circle cx="50" cy="50" r="6" fill="#fde047" />
          </motion.svg>
        </>
      );

    case 'current-affairs':
      // Politicians flying away with briefcases + drifting news slogans
      return (
        <>
          {/* Breaking News Radar Arcs */}
          <motion.div
            animate={{ scale: [0.95, 1.08, 0.95], opacity: [0.18, 0.35, 0.18] }}
            transition={{ duration: 5, repeat: Infinity }}
            className="absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-rose-400/25"
          />

          {/* Flying Politician #1 carrying briefcase across sky */}
          <motion.svg
            viewBox="0 0 140 90"
            className="absolute top-[16%] h-24 w-36 opacity-35"
            initial={{ x: '-15vw' }}
            animate={{ x: '110vw', y: [0, -18, 8, -12] }}
            transition={{ duration: 19, repeat: Infinity, ease: 'linear' }}
          >
            {/* Capeless suited figure gliding */}
            <circle cx="88" cy="24" r="9" fill="#f8e6a0" />
            <path d="M56 36 L82 32 L78 52 L34 56 Z" fill="#1e293b" stroke="#fb7185" strokeWidth="1.5" />
            <path d="M76 34 L94 40" stroke="#f8e6a0" strokeWidth="4" strokeLinecap="round" />
            {/* Flying Tie */}
            <path d="M74 36 L58 30" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
            {/* Briefcase */}
            <rect x="92" y="42" width="22" height="16" rx="2" fill="#d4af37" />
          </motion.svg>

          {/* Flying Politician #2 opposite direction */}
          <motion.svg
            viewBox="0 0 140 90"
            className="absolute bottom-[20%] h-24 w-36 opacity-30"
            initial={{ x: '108vw' }}
            animate={{ x: '-18vw', y: [0, 14, -10, 0] }}
            transition={{ duration: 24, delay: 4, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="52" cy="24" r="9" fill="#cbd5e1" />
            <path d="M84 36 L58 32 L62 52 L106 56 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <rect x="28" y="42" width="20" height="15" rx="2" fill="#fb7185" />
          </motion.svg>

          {/* Drifting Campaign / Civic Slogans */}
          {[
            { text: 'JUSTICE FOR ALL', top: '28%', delay: 0, dur: 22 },
            { text: 'POWER TO THE PEOPLE', top: '66%', delay: 6, dur: 26 },
            { text: 'VOICE OF YOUTH · TRUTH PREVAILS', top: '46%', delay: 11, dur: 25 },
            { text: 'UNITY & PROGRESS', top: '80%', delay: 2, dur: 20 },
          ].map((s, idx) => (
            <motion.div
              key={idx}
              style={{ top: s.top }}
              initial={{ x: idx % 2 === 0 ? '-30vw' : '110vw' }}
              animate={{ x: idx % 2 === 0 ? '110vw' : '-40vw' }}
              transition={{
                duration: s.dur,
                delay: s.delay,
                repeat: Infinity,
                ease: 'linear',
              }}
              className="absolute whitespace-nowrap rounded-full border border-rose-400/20 bg-rose-500/10 px-5 py-1.5 font-mono text-xs font-bold tracking-[0.22em] text-rose-200/45 uppercase"
            >
              {s.text}
            </motion.div>
          ))}
        </>
      );

    case 'academic':
      // Chalkboard equations + floating mortarboards & open notebooks
      return (
        <>
          {[
            { txt: 'E = mc²', left: '10%', top: '22%', dur: 11 },
            { txt: 'a² + b² = c²', left: '78%', top: '18%', dur: 13 },
            { txt: 'H₂O + CO₂', left: '14%', top: '72%', dur: 14 },
            { txt: 'F = G·m₁m₂/r²', left: '74%', top: '74%', dur: 12 },
          ].map((f, i) => (
            <motion.span
              key={i}
              style={{ left: f.left, top: f.top }}
              animate={{ y: [0, -16, 0], opacity: [0.18, 0.36, 0.18] }}
              transition={{ duration: f.dur, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute font-mono text-xl font-bold text-emerald-200/40"
            >
              {f.txt}
            </motion.span>
          ))}
          <motion.svg
            viewBox="0 0 100 80"
            className="absolute right-[12%] top-[42%] h-24 w-24 opacity-25"
            animate={{ y: [0, -18, 0], rotate: [-6, 6, -6] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          >
            <polygon points="50,12 88,28 50,44 12,28" fill="#6ee7b7" />
            <path d="M28 36 V52 C28 58, 72 58, 72 52 V36" fill="#34d399" fillOpacity="0.6" />
          </motion.svg>
        </>
      );

    case 'maths':
      return (
        <>
          <div
            className="absolute inset-0 opacity-[0.09]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #818cf8 1px, transparent 1px), linear-gradient(to bottom, #818cf8 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          {['π', '∑', '∫', '∞', '√', 'Δ'].map((sym, i) => (
            <motion.span
              key={sym}
              style={{
                left: `${10 + ((i * 15) % 80)}%`,
                top: `${16 + ((i * 23) % 68)}%`,
              }}
              animate={{ y: [0, -24, 0], rotate: [0, 15, 0], opacity: [0.2, 0.42, 0.2] }}
              transition={{ duration: 9 + i * 1.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute font-display text-5xl font-bold text-indigo-300/35"
            >
              {sym}
            </motion.span>
          ))}
        </>
      );

    case 'religion':
      return (
        <>
          <motion.svg
            viewBox="0 0 240 240"
            className="absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 opacity-20"
            animate={{ rotate: 360 }}
            transition={{ duration: 55, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="120" cy="120" r="95" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="8 6" fill="none" />
            <circle cx="120" cy="120" r="64" stroke="#f59e0b" strokeWidth="1.5" fill="none" />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <line
                key={deg}
                x1="120"
                y1="25"
                x2="120"
                y2="215"
                stroke="#fbbf24"
                strokeWidth="1"
                strokeOpacity="0.45"
                transform={`rotate(${deg} 120 120)`}
              />
            ))}
          </motion.svg>
        </>
      );

    case 'geography':
      return (
        <>
          <motion.svg
            viewBox="0 0 220 220"
            className="absolute -bottom-16 -right-12 h-80 w-80 opacity-25"
            animate={{ rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="110" cy="110" r="92" stroke="#38bdf8" strokeWidth="2" fill="none" />
            <ellipse cx="110" cy="110" rx="44" ry="92" stroke="#7dd3fc" strokeWidth="1.5" fill="none" />
            <ellipse cx="110" cy="110" rx="74" ry="92" stroke="#38bdf8" strokeWidth="1.2" fill="none" />
            <line x1="18" y1="110" x2="202" y2="110" stroke="#f8e6a0" strokeWidth="1.5" />
          </motion.svg>
        </>
      );

    case 'history':
      return (
        <>
          {/* Ancient Temple Columns framing left/right */}
          <svg viewBox="0 0 120 300" className="absolute bottom-0 left-8 h-72 w-28 opacity-20">
            <rect x="20" y="30" width="80" height="16" fill="#d4af37" />
            <rect x="30" y="46" width="16" height="240" fill="#f59e0b" />
            <rect x="74" y="46" width="16" height="240" fill="#f59e0b" />
          </svg>
          <svg viewBox="0 0 120 300" className="absolute bottom-0 right-8 h-72 w-28 opacity-20">
            <rect x="20" y="30" width="80" height="16" fill="#d4af37" />
            <rect x="30" y="46" width="16" height="240" fill="#f59e0b" />
            <rect x="74" y="46" width="16" height="240" fill="#f59e0b" />
          </svg>
        </>
      );

    case 'literature':
      return (
        <>
          {[14, 78].map((leftPct, i) => (
            <motion.svg
              key={leftPct}
              viewBox="0 0 80 80"
              style={{ left: `${leftPct}%`, top: i === 0 ? '26%' : '60%' }}
              className="absolute h-20 w-20 opacity-25"
              animate={{ y: [0, -20, 0], rotate: [-10, 10, -10] }}
              transition={{ duration: 10 + i * 2, repeat: Infinity }}
            >
              <path d="M68 10 C42 16, 26 36, 18 68 L30 62 C52 54, 64 34, 68 10 Z" fill="#f8e6a0" />
            </motion.svg>
          ))}
        </>
      );

    case 'sports':
      return (
        <>
          <motion.div
            animate={{ rotate: [-12, 12, -12] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-24 left-1/4 h-[120vh] w-40 origin-top bg-gradient-to-b from-emerald-300/15 to-transparent blur-xl"
          />
          <motion.div
            animate={{ rotate: [12, -12, 12] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-24 right-1/4 h-[120vh] w-40 origin-top bg-gradient-to-b from-[#f8e6a0]/15 to-transparent blur-xl"
          />
        </>
      );

    case 'audio-visual':
      return (
        <>
          <motion.div
            animate={{ opacity: [0.12, 0.26, 0.12], scale: [1, 1.06, 1] }}
            transition={{ duration: 6, repeat: Infinity }}
            className="absolute -top-20 left-1/2 h-[95vh] w-[65vw] -translate-x-1/2 origin-top bg-gradient-to-b from-sky-400/20 via-indigo-400/10 to-transparent blur-2xl"
          />
        </>
      );

    case 'do-or-die':
      return (
        <>
          <motion.div
            animate={{ scale: [0.96, 1.08, 0.96], opacity: [0.15, 0.3, 0.15] }}
            transition={{ duration: 3.5, repeat: Infinity }}
            className="absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-rose-500/25"
          />
        </>
      );

    case 'buzzer':
      return (
        <>
          {[0, 1, 2].map((ring) => (
            <motion.div
              key={ring}
              animate={{ scale: [0.4, 1.6], opacity: [0.35, 0] }}
              transition={{ duration: 4.5, delay: ring * 1.4, repeat: Infinity }}
              className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-purple-400/40"
            />
          ))}
        </>
      );

    case 'hint-buzzer':
      return (
        <>
          <motion.div
            animate={{ rotate: [-18, 18, -18] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-10 left-1/2 h-[110vh] w-56 -translate-x-1/2 origin-top bg-gradient-to-b from-amber-300/15 to-transparent blur-xl"
          />
        </>
      );

    case 'rapid-fire':
      return (
        <>
          {[18, 42, 68, 84].map((topPct, i) => (
            <motion.div
              key={topPct}
              style={{ top: `${topPct}%` }}
              initial={{ x: '-25vw' }}
              animate={{ x: '115vw' }}
              transition={{
                duration: 2.6 + i * 0.4,
                delay: i * 0.5,
                repeat: Infinity,
                ease: 'linear',
              }}
              className="absolute h-[2px] w-48 bg-gradient-to-r from-transparent via-amber-400/45 to-yellow-200/70"
            />
          ))}
        </>
      );

    case 'gambling':
      // Poker Aces + Russian Roulette rotating cylinder + UNO wild cards mixed!
      return (
        <>
          {/* Rotating Russian Roulette / Casino Wheel Cylinder */}
          <motion.svg
            viewBox="0 0 260 260"
            className="absolute -right-16 -bottom-16 h-80 w-80 opacity-30"
            animate={{ rotate: 360 }}
            transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="130" cy="130" r="112" stroke="#d4af37" strokeWidth="4" strokeDasharray="14 8" fill="none" />
            <circle cx="130" cy="130" r="88" stroke="#f43f5e" strokeWidth="2.5" fill="none" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <circle
                key={deg}
                cx={130 + 66 * Math.cos((deg * Math.PI) / 180)}
                cy={130 + 66 * Math.sin((deg * Math.PI) / 180)}
                r="14"
                fill={deg === 60 ? '#facc15' : '#0f172a'}
                stroke="#f8e6a0"
                strokeWidth="2"
              />
            ))}
          </motion.svg>

          {/* Drifting Poker Aces */}
          {[
            { label: 'A♠', color: '#f8fafc', left: '7%', top: '18%', rot: -14, dur: 11 },
            { label: 'A♥', color: '#fb7185', left: '84%', top: '22%', rot: 16, dur: 13 },
            { label: 'A♦', color: '#fca5a5', left: '12%', top: '72%', rot: 12, dur: 12 },
          ].map((c, i) => (
            <motion.div
              key={i}
              style={{ left: c.left, top: c.top, color: c.color }}
              animate={{ y: [0, -20, 0], rotate: [c.rot, c.rot + 8, c.rot] }}
              transition={{ duration: c.dur, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute flex h-24 w-16 items-center justify-center rounded-xl border border-[#f8e6a0]/35 bg-black/45 font-serif text-2xl font-black opacity-40 shadow-xl"
            >
              {c.label}
            </motion.div>
          ))}

          {/* Drifting UNO Wild / +4 / Reverse Cards */}
          {[
            { txt: '+4', bg: 'linear-gradient(135deg, #e11d48, #2563eb)', left: '74%', top: '68%', dur: 14 },
            { txt: 'UNO', bg: 'linear-gradient(135deg, #16a34a, #eab308)', left: '22%', top: '42%', dur: 15 },
          ].map((u, idx) => (
            <motion.div
              key={idx}
              style={{ left: u.left, top: u.top, background: u.bg }}
              animate={{ y: [0, 18, 0], rotate: [-12, 12, -12], opacity: [0.22, 0.38, 0.22] }}
              transition={{ duration: u.dur, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute flex h-20 w-14 items-center justify-center rounded-xl border-2 border-white/60 font-display text-sm font-black italic text-white shadow-xl"
            >
              {u.txt}
            </motion.div>
          ))}
        </>
      );

    case 'power-48':
      return (
        <>
          {/* Crimson & Deep Royal Blue Dual Aura Glows */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 20% 22%, rgba(220,38,38,0.22), transparent 48%), radial-gradient(circle at 82% 76%, rgba(29,78,216,0.28), transparent 52%)',
            }}
          />

          {/* Rotating Sovereign Crest & Compass Ring */}
          <motion.svg
            viewBox="0 0 260 260"
            className="absolute -right-14 -top-14 h-80 w-80 opacity-35"
            animate={{ rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="130"
              cy="130"
              r="110"
              stroke="#d4af37"
              strokeWidth="2.5"
              strokeDasharray="12 8"
              fill="none"
            />
            <circle
              cx="130"
              cy="130"
              r="86"
              stroke="#dc2626"
              strokeWidth="2"
              fill="none"
            />
            <polygon
              points="130,36 146,84 196,84 156,114 170,164 130,134 90,164 104,114 64,84 114,84"
              fill="none"
              stroke="#f5d061"
              strokeWidth="2"
            />
          </motion.svg>

          {/* Sovereign Chess King / Crown Crest Bottom-Left */}
          <motion.svg
            viewBox="0 0 180 180"
            className="absolute bottom-10 left-10 h-44 w-44 opacity-30"
            animate={{ y: [0, -14, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M35 128 L24 62 L62 88 L90 42 L118 88 L156 62 L145 128 Z"
              fill="#b91c1c"
              fillOpacity="0.55"
              stroke="#f5d061"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <rect
              x="35"
              y="134"
              width="110"
              height="14"
              rx="4"
              fill="#d4af37"
              fillOpacity="0.7"
            />
          </motion.svg>

          {/* Floating Law Numerals */}
          {[
            { txt: 'LAW I', left: '10%', top: '20%', rot: -6, dur: 12 },
            { txt: 'LAW XV', left: '78%', top: '28%', rot: 5, dur: 14 },
            { txt: 'LAW XLVIII', left: '72%', top: '74%', rot: -4, dur: 13 },
          ].map((law, idx) => (
            <motion.div
              key={idx}
              style={{ left: law.left, top: law.top }}
              animate={{
                y: [0, -18, 0],
                rotate: [law.rot, law.rot + 4, law.rot],
                opacity: [0.22, 0.42, 0.22],
              }}
              transition={{ duration: law.dur, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute rounded-xl border border-[#d4af37]/40 bg-[#0b1635]/70 px-4 py-2 font-display text-sm font-black tracking-[0.22em] text-[#fbe393] shadow-xl"
            >
              {law.txt}
            </motion.div>
          ))}
        </>
      );

    case 'war-33':
      return (
        <>
          {/* Tactical War-Room Coordinate Grid & Crimson Flank Aura */}
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #e8dcc2 1px, transparent 1px), linear-gradient(to bottom, #e8dcc2 1px, transparent 1px)',
              backgroundSize: '56px 56px',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 22% 24%, rgba(200,30,30,0.24), transparent 50%), radial-gradient(circle at 80% 78%, rgba(201,156,69,0.16), transparent 52%)',
            }}
          />

          {/* Rotating Tactical Reticle & Strategic Compass */}
          <motion.svg
            viewBox="0 0 260 260"
            className="absolute -right-14 -top-14 h-80 w-80 opacity-35"
            animate={{ rotate: 360 }}
            transition={{ duration: 54, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="130"
              cy="130"
              r="112"
              stroke="#e8dcc2"
              strokeWidth="2"
              strokeDasharray="16 8"
              fill="none"
            />
            <circle
              cx="130"
              cy="130"
              r="84"
              stroke="#c81e1e"
              strokeWidth="2.5"
              fill="none"
            />
            <line x1="130" y1="8" x2="130" y2="252" stroke="#c99c45" strokeWidth="1.5" strokeDasharray="6 6" />
            <line x1="8" y1="130" x2="252" y2="130" stroke="#c99c45" strokeWidth="1.5" strokeDasharray="6 6" />
            <polygon
              points="130,38 148,112 222,130 148,148 130,222 112,148 38,130 112,112"
              fill="none"
              stroke="#e8dcc2"
              strokeWidth="1.8"
            />
          </motion.svg>

          {/* Tactical Chess Knight / Shield Silhouette Bottom-Left */}
          <motion.svg
            viewBox="0 0 180 180"
            className="absolute bottom-10 left-10 h-44 w-44 opacity-30"
            animate={{ y: [0, -14, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M90 22 L144 44 V94 C144 128 118 152 90 162 C62 152 36 128 36 94 V44 Z"
              fill="#7f1d1d"
              fillOpacity="0.55"
              stroke="#e8dcc2"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M66 118 L114 64 M114 118 L66 64"
              stroke="#c99c45"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </motion.svg>

          {/* Floating Strategy Plates */}
          {[
            { txt: 'FLANKING MANEUVER', left: '9%', top: '20%', rot: -5, dur: 12 },
            { txt: 'TACTICAL INTELLIGENCE', left: '72%', top: '28%', rot: 4, dur: 14 },
            { txt: 'TOTAL INITIATIVE', left: '66%', top: '76%', rot: -3, dur: 13 },
          ].map((plate, idx) => (
            <motion.div
              key={idx}
              style={{ left: plate.left, top: plate.top }}
              animate={{
                y: [0, -16, 0],
                rotate: [plate.rot, plate.rot + 3, plate.rot],
                opacity: [0.22, 0.42, 0.22],
              }}
              transition={{ duration: plate.dur, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute border-l-4 border-[#c81e1e] border-y border-r border-y-[#e8dcc2]/30 border-r-[#e8dcc2]/30 bg-[#181211]/80 px-4 py-2 font-display text-xs font-black tracking-[0.2em] text-[#f4e6c8] shadow-xl uppercase"
            >
              {plate.txt}
            </motion.div>
          ))}
        </>
      );

    case 'atelier':
      return (
        <>
          {/* Burnished Copper & Prussian Teal Renaissance Aura */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 22% 24%, rgba(217,119,6,0.22), transparent 50%), radial-gradient(circle at 80% 76%, rgba(15,118,110,0.22), transparent 52%)',
            }}
          />

          {/* Rotating Vitruvian Proportion Rings */}
          <motion.svg
            viewBox="0 0 280 280"
            className="absolute -right-14 -top-14 h-84 w-84 opacity-35"
            animate={{ rotate: 360 }}
            transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="140"
              cy="140"
              r="116"
              stroke="#d97706"
              strokeWidth="2"
              strokeDasharray="10 6"
              fill="none"
            />
            <rect
              x="58"
              y="58"
              width="164"
              height="164"
              stroke="#f3e5cc"
              strokeWidth="1.6"
              fill="none"
            />
            <circle
              cx="140"
              cy="140"
              r="82"
              stroke="#f6d594"
              strokeWidth="1.8"
              fill="none"
            />
            <polygon
              points="140,36 226,188 54,188"
              fill="none"
              stroke="#d97706"
              strokeWidth="1.6"
            />
          </motion.svg>

          {/* Precision Architect's Dividers & Brass Gear Bottom-Left */}
          <motion.svg
            viewBox="0 0 180 180"
            className="absolute bottom-10 left-10 h-44 w-44 opacity-30"
            animate={{ y: [0, -14, 0], rotate: [-4, 4, -4] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          >
            <circle cx="90" cy="40" r="14" stroke="#f6d594" strokeWidth="3" fill="#92400e" fillOpacity="0.45" />
            <path
              d="M84 52 L48 152 M96 52 L132 152"
              stroke="#f3e5cc"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M62 114 Q90 128 118 114"
              stroke="#d97706"
              strokeWidth="2.5"
              fill="none"
            />
          </motion.svg>

          {/* Drifting Atelier Discipline Plates */}
          {[
            { txt: 'DEEP OBSERVATION', left: '9%', top: '22%', rot: -5, dur: 12 },
            { txt: 'APPRENTICESHIP', left: '74%', top: '28%', rot: 5, dur: 14 },
            { txt: 'CREATIVE SYNTHESIS', left: '68%', top: '75%', rot: -4, dur: 13 },
          ].map((item, idx) => (
            <motion.div
              key={idx}
              style={{ left: item.left, top: item.top }}
              animate={{
                y: [0, -16, 0],
                rotate: [item.rot, item.rot + 3, item.rot],
                opacity: [0.22, 0.42, 0.22],
              }}
              transition={{ duration: item.dur, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute rounded-lg border border-[#d97706]/45 bg-[#1a130c]/80 px-4 py-2 font-display text-xs font-black tracking-[0.2em] text-[#f6d594] shadow-xl uppercase"
            >
              {item.txt}
            </motion.div>
          ))}
        </>
      );

    case 'obsidian':
    default:
      return (
        <motion.div
          animate={{ opacity: [0.15, 0.3, 0.15] }}
          transition={{ duration: 6, repeat: Infinity }}
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 25%, rgba(212,175,55,0.12) 0%, transparent 65%)',
          }}
        />
      );
  }
}
