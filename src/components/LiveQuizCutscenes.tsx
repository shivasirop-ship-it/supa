import { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  LiveQuizCutsceneId,
  LiveQuizIconPreset,
  LiveQuizRoundType,
  LiveQuizThemeId,
} from '../types';
import { getThemeMeta } from './LiveQuizThemes';

export function formatRoundStakesSummary(round: {
  type: LiveQuizRoundType;
  ownMarks: number;
  passMarks: number;
  wrongDeduction: number;
  rapidFireSec?: number;
}): string {
  if (round.type === 'rapid-fire') {
    return `${round.rapidFireSec || 60}s Blitz · +${round.ownMarks} Right${
      round.wrongDeduction > 0 ? ` · -${round.wrongDeduction} Wrong` : ''
    }`;
  }
  if (round.type === 'gambling') {
    return 'High-Stakes Tiered Wager · Silver / Gold / Diamond';
  }
  if (round.type === 'buzzer' || round.type === 'hint-buzzer') {
    return `Fastest Finger · +${round.ownMarks} Strike${
      round.wrongDeduction > 0 ? ` · -${round.wrongDeduction} Penalty` : ''
    }`;
  }
  if (round.type === 'do-or-die') {
    return `High-Risk Lock-In · +${round.ownMarks} Right · -${round.wrongDeduction} Wrong`;
  }
  if (round.type === 'group-question') {
    return `All-Teams Simultaneous · +${round.ownMarks} Marks · Non-Passable`;
  }
  const parts = [`+${round.ownMarks} Own`];
  if (round.passMarks > 0) parts.push(`+${round.passMarks} Pass`);
  if (round.wrongDeduction > 0) parts.push(`-${round.wrongDeduction} Wrong`);
  return parts.join(' · ');
}

export function resolveDefaultIconForRound(
  type: LiveQuizRoundType
): LiveQuizIconPreset {
  switch (type) {
    case 'audio-visual':
      return 'tv';
    case 'do-or-die':
      return 'crosshair';
    case 'buzzer':
      return 'buzzer';
    case 'hint-buzzer':
      return 'clue-buzzer';
    case 'rapid-fire':
      return 'bullets';
    case 'gambling':
      return 'three-aces';
    case 'choose-your-own':
      return 'vote-ballot';
    case 'group-question':
      return 'group-dance';
    case 'general':
    default:
      return 'book';
  }
}

export function resolveDefaultCutsceneForRound(
  type: LiveQuizRoundType
): LiveQuizCutsceneId {
  switch (type) {
    case 'audio-visual':
      return 'audio-visual';
    case 'do-or-die':
      return 'do-or-die';
    case 'buzzer':
      return 'buzzer';
    case 'hint-buzzer':
      return 'hint-buzzer';
    case 'rapid-fire':
      return 'rapid-fire';
    case 'gambling':
      return 'gambling';
    case 'choose-your-own':
      return 'choose-your-own';
    case 'group-question':
      return 'group-question';
    case 'general':
    default:
      return 'science';
  }
}

export function MinecraftTierIcon({
  tier,
  size = 56,
}: {
  tier: 'silver' | 'gold' | 'diamond';
  size?: number;
}) {
  if (tier === 'silver') {
    // Classic pixel-stepped Minecraft Iron Ingot
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        style={{ filter: 'drop-shadow(0 0 12px rgba(226,232,240,0.45))' }}
      >
        <path
          d="M9 9 H23 V11 H26 V18 H23 V22 H9 V20 H6 V13 H9 Z"
          fill="#334155"
        />
        <rect x="10" y="10" width="12" height="3" fill="#f8fafc" />
        <rect x="8" y="13" width="14" height="4" fill="#cbd5e1" />
        <rect x="10" y="17" width="13" height="3" fill="#94a3b8" />
        <rect x="7" y="15" width="3" height="4" fill="#64748b" />
        <rect x="22" y="12" width="3" height="5" fill="#e2e8f0" />
        <rect x="12" y="11" width="5" height="2" fill="#ffffff" />
      </svg>
    );
  }
  if (tier === 'gold') {
    // Classic pixel-stepped Minecraft Gold Ingot
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        style={{ filter: 'drop-shadow(0 0 14px rgba(250,204,21,0.55))' }}
      >
        <path
          d="M9 9 H23 V11 H26 V18 H23 V22 H9 V20 H6 V13 H9 Z"
          fill="#78350f"
        />
        <rect x="10" y="10" width="12" height="3" fill="#fef08a" />
        <rect x="8" y="13" width="14" height="4" fill="#facc15" />
        <rect x="10" y="17" width="13" height="3" fill="#eab308" />
        <rect x="7" y="15" width="3" height="4" fill="#b45309" />
        <rect x="22" y="12" width="3" height="5" fill="#fde047" />
        <rect x="12" y="11" width="5" height="2" fill="#ffffff" />
      </svg>
    );
  }
  // Classic pixel-stepped Minecraft Diamond Gem
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      style={{ filter: 'drop-shadow(0 0 16px rgba(56,189,248,0.68))' }}
    >
      <path
        d="M11 6 H21 V8 H25 V11 H27 V19 H25 V23 H21 V26 H11 V23 H7 V19 H5 V11 H7 V8 H11 Z"
        fill="#0c4a6e"
      />
      <rect x="11" y="7" width="10" height="3" fill="#e0f2fe" />
      <rect x="8" y="10" width="16" height="4" fill="#38bdf8" />
      <rect x="7" y="14" width="18" height="5" fill="#22d3ee" />
      <rect x="9" y="19" width="14" height="4" fill="#0ea5e9" />
      <rect x="12" y="23" width="8" height="2" fill="#0284c7" />
      <rect x="10" y="11" width="4" height="4" fill="#ffffff" />
      <rect x="14" y="9" width="3" height="2" fill="#bae6fd" />
    </svg>
  );
}

interface EmblemProps {
  preset: LiveQuizIconPreset;
  customEmoji?: string;
  size?: number;
  glowColor?: string;
}

/**
 * Pure icon-shaped sculpted glowing emblem (zero rectangular boxes or card outlines).
 */
export function LiveRoundEmblem({
  preset,
  customEmoji,
  size = 112,
  glowColor,
}: EmblemProps) {
  if (preset === 'custom' && customEmoji && customEmoji.trim()) {
    return (
      <div
        style={{
          width: size,
          height: size,
          filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(212,175,55,0.55)'})`,
        }}
        className="flex items-center justify-center select-none text-6xl transition-transform duration-300 group-hover:scale-110"
      >
        {customEmoji.trim()}
      </div>
    );
  }

  const s = size;
  switch (preset) {
    case 'buzzer':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(239,68,68,0.62)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <defs>
            <radialGradient id="bz-dome" cx="42%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="38%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
            <linearGradient id="bz-base" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8e6a0" />
              <stop offset="55%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#785b18" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="88" rx="46" ry="15" fill="url(#bz-base)" />
          <ellipse cx="60" cy="83" rx="42" ry="12" fill="#18181f" stroke="#d4af37" strokeWidth="1.5" />
          <path d="M26 78 C26 42, 94 42, 94 78 Z" fill="url(#bz-dome)" stroke="#fca5a5" strokeWidth="1.5" />
          <ellipse cx="47" cy="56" rx="11" ry="5" transform="rotate(-22 47 56)" fill="white" fillOpacity="0.45" />
          <path d="M22 36 Q14 26 24 18 M98 36 Q106 26 96 18 M60 22 V10" stroke="#f8e6a0" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'clue-buzzer':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(245,158,11,0.6)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <defs>
            <radialGradient id="cbz-dome" cx="42%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#78350f" />
            </radialGradient>
          </defs>
          <ellipse cx="54" cy="90" rx="38" ry="12" fill="#d4af37" />
          <ellipse cx="54" cy="85" rx="34" ry="10" fill="#17171f" stroke="#f8e6a0" strokeWidth="1.2" />
          <path d="M26 81 C26 49, 82 49, 82 81 Z" fill="url(#cbz-dome)" />
          <circle cx="77" cy="41" r="20" fill="#0f172a" fillOpacity="0.88" stroke="#f8e6a0" strokeWidth="3" />
          <line x1="91" y1="55" x2="106" y2="70" stroke="#d4af37" strokeWidth="5.5" strokeLinecap="round" />
          <text x="77" y="48" textAnchor="middle" fill="#fde68a" fontSize="22" fontWeight="800" fontFamily="serif">
            ?
          </text>
        </svg>
      );

    case 'tv':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(56,189,248,0.58)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <path d="M40 16 L60 34 L82 14" stroke="#f8e6a0" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="40" cy="15" r="3.5" fill="#38bdf8" />
          <circle cx="82" cy="14" r="3.5" fill="#f8e6a0" />
          <path d="M18 36 C18 31, 22 28, 28 28 H92 C98 28, 102 31, 102 36 V88 C102 93, 98 96, 92 96 H28 C22 96, 18 93, 18 88 Z" fill="#181b24" stroke="#d4af37" strokeWidth="2.8" />
          <rect x="26" y="36" width="54" height="50" rx="8" fill="#0b1320" stroke="#38bdf8" strokeWidth="1.8" />
          <polygon points="48,49 48,73 68,61" fill="#f8e6a0" />
          <circle cx="90" cy="48" r="4" fill="#d4af37" />
          <circle cx="90" cy="62" r="4" fill="#38bdf8" />
          <line x1="86" y1="74" x2="94" y2="74" stroke="#f8e6a0" strokeWidth="2" strokeLinecap="round" />
          <line x1="86" y1="80" x2="94" y2="80" stroke="#f8e6a0" strokeWidth="2" strokeLinecap="round" />
          <line x1="34" y1="96" x2="28" y2="106" stroke="#d4af37" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="86" y1="96" x2="92" y2="106" stroke="#d4af37" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'bullets':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(250,204,21,0.62)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <defs>
            <linearGradient id="blt-gold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#92400e" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
          </defs>
          {/* Speed lines */}
          <line x1="8" y1="34" x2="36" y2="34" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="14" y1="60" x2="46" y2="60" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
          <line x1="8" y1="86" x2="36" y2="86" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
          {/* 3 streamlined bullets */}
          {[34, 60, 86].map((cy, idx) => (
            <g key={cy} transform={`translate(${idx === 1 ? 10 : 0}, 0)`}>
              <rect x="42" y={cy - 8} width="32" height="16" rx="2" fill="url(#blt-gold)" stroke="#fef3c7" strokeWidth="1.2" />
              <path d={`M74 ${cy - 8} Q98 ${cy - 6} 104 ${cy} Q98 ${cy + 6} 74 ${cy + 8} Z`} fill="#fde047" />
              <line x1="50" y1={cy - 7} x2="50" y2={cy + 7} stroke="#78350f" strokeWidth="2" />
            </g>
          ))}
        </svg>
      );

    case 'crosshair':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(244,63,94,0.62)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <circle cx="60" cy="60" r="38" stroke="#f43f5e" strokeWidth="3" />
          <circle cx="60" cy="60" r="24" stroke="#f8e6a0" strokeWidth="1.8" strokeDasharray="5 4" />
          <circle cx="60" cy="60" r="6" fill="#f43f5e" />
          <line x1="60" y1="10" x2="60" y2="34" stroke="#f8e6a0" strokeWidth="3" strokeLinecap="round" />
          <line x1="60" y1="86" x2="60" y2="110" stroke="#f8e6a0" strokeWidth="3" strokeLinecap="round" />
          <line x1="10" y1="60" x2="34" y2="60" stroke="#f8e6a0" strokeWidth="3" strokeLinecap="round" />
          <line x1="86" y1="60" x2="110" y2="60" stroke="#f8e6a0" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'atom':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(52,211,153,0.58)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(30 60 60)" stroke="#34d399" strokeWidth="2.6" />
          <ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(-30 60 60)" stroke="#f8e6a0" strokeWidth="2.6" />
          <ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(90 60 60)" stroke="#6ee7b7" strokeWidth="2.2" />
          <circle cx="60" cy="60" r="9" fill="#f8e6a0" />
          <circle cx="24" cy="40" r="4" fill="#34d399" />
          <circle cx="96" cy="80" r="4" fill="#f8e6a0" />
        </svg>
      );

    case 'sigma':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(129,140,248,0.58)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <circle cx="60" cy="60" r="42" stroke="#818cf8" strokeWidth="2.5" strokeDasharray="6 4" />
          <path d="M84 32 H38 L64 60 L38 88 H84" stroke="#f8e6a0" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'lotus':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(251,191,36,0.6)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <path d="M60 20 C72 40, 74 62, 60 80 C46 62, 48 40, 60 20 Z" fill="#f8e6a0" fillOpacity="0.92" />
          <path d="M60 80 C40 68, 28 50, 30 34 C44 42, 54 58, 60 80 Z" fill="#d4af37" fillOpacity="0.85" />
          <path d="M60 80 C80 68, 92 50, 90 34 C76 42, 66 58, 60 80 Z" fill="#d4af37" fillOpacity="0.85" />
          <path d="M60 82 C34 80, 18 68, 14 54 C32 58, 48 68, 60 82 Z" fill="#f59e0b" fillOpacity="0.72" />
          <path d="M60 82 C86 80, 102 68, 106 54 C88 58, 72 68, 60 82 Z" fill="#f59e0b" fillOpacity="0.72" />
          <ellipse cx="60" cy="92" rx="34" ry="5" fill="#f8e6a0" fillOpacity="0.35" />
        </svg>
      );

    case 'quill':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(248,230,160,0.58)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <path d="M96 18 C70 22, 46 46, 36 82 L24 102 L44 90 C78 80, 94 52, 96 18 Z" fill="#d4af37" fillOpacity="0.88" stroke="#fef3c7" strokeWidth="1.8" />
          <path d="M24 102 L90 26" stroke="#18181f" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M20 104 Q54 96 92 104" stroke="#f8e6a0" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'globe':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(56,189,248,0.55)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <circle cx="60" cy="60" r="40" fill="#0c4a6e" fillOpacity="0.55" stroke="#38bdf8" strokeWidth="2.6" />
          <ellipse cx="60" cy="60" rx="18" ry="40" stroke="#f8e6a0" strokeWidth="2" />
          <line x1="20" y1="60" x2="100" y2="60" stroke="#f8e6a0" strokeWidth="2" />
          <path d="M26 40 H94 M26 80 H94" stroke="#38bdf8" strokeWidth="1.6" />
        </svg>
      );

    case 'sword':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(212,175,55,0.58)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <path d="M26 94 L88 22 L96 24 L98 32 L34 94" stroke="#f8e6a0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M94 94 L32 22 L24 24 L22 32 L86 94" stroke="#d4af37" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="22" y1="78" x2="40" y2="96" stroke="#f8e6a0" strokeWidth="4" strokeLinecap="round" />
          <line x1="98" y1="78" x2="80" y2="96" stroke="#f8e6a0" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'sports':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(250,204,21,0.58)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <path d="M36 26 H84 V48 C84 66, 72 76, 60 76 C48 76, 36 66, 36 48 Z" fill="#d4af37" stroke="#fef3c7" strokeWidth="2.2" />
          <path d="M36 32 H20 C20 52, 28 58, 36 58" stroke="#f8e6a0" strokeWidth="3" strokeLinecap="round" />
          <path d="M84 32 H100 C100 52, 92 58, 84 58" stroke="#f8e6a0" strokeWidth="3" strokeLinecap="round" />
          <line x1="60" y1="76" x2="60" y2="96" stroke="#f8e6a0" strokeWidth="5" />
          <rect x="40" y="94" width="40" height="8" rx="3" fill="#f8e6a0" />
        </svg>
      );

    case 'bolt-heart':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(244,63,94,0.62)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          {/* Left Lightning Bolt curving into left half of heart */}
          <path
            d="M60 100 C32 82, 16 64, 18 42 C20 26, 36 22, 50 32 L40 54 L54 54 L46 76 L60 100 Z"
            fill="#fb7185"
            stroke="#fde047"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Right Lightning Bolt curving into right half of heart */}
          <path
            d="M60 100 C88 82, 104 64, 102 42 C100 26, 84 22, 70 32 L80 54 L66 54 L74 76 L60 100 Z"
            fill="#f43f5e"
            stroke="#f8e6a0"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon points="60,26 54,48 64,48 58,72 68,46 58,46" fill="#fef08a" />
        </svg>
      );

    case 'classroom':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(52,211,153,0.58)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          {/* Chalkboard */}
          <rect x="20" y="34" width="80" height="48" rx="6" fill="#064e3b" stroke="#f8e6a0" strokeWidth="3" />
          <path d="M32 50 H68 M32 62 H56" stroke="#a7f3d0" strokeWidth="2.6" strokeLinecap="round" />
          {/* Graduation Mortarboard perched top-right */}
          <polygon points="82,16 108,26 82,36 56,26" fill="#f8e6a0" stroke="#78350f" strokeWidth="1.5" />
          <path d="M68 31 V40 C68 44, 96 44, 96 40 V31" fill="#d4af37" />
          {/* Classroom podium desk base */}
          <path d="M36 96 H84 L80 82 H40 Z" fill="#78350f" stroke="#d4af37" strokeWidth="2" />
        </svg>
      );

    case 'three-aces':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 24px ${glowColor || 'rgba(244,63,94,0.62)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          {/* Left Ace of Diamonds (tilted -16 deg) */}
          <g transform="rotate(-16 60 80)">
            <rect x="34" y="22" width="46" height="68" rx="6" fill="#f8f5ec" stroke="#d4af37" strokeWidth="2" />
            <text x="40" y="36" fill="#dc2626" fontSize="13" fontWeight="900" fontFamily="serif">A</text>
            <polygon points="57,46 64,56 57,66 50,56" fill="#dc2626" />
          </g>
          {/* Right Ace of Hearts (tilted +16 deg) */}
          <g transform="rotate(16 60 80)">
            <rect x="40" y="22" width="46" height="68" rx="6" fill="#f8f5ec" stroke="#d4af37" strokeWidth="2" />
            <text x="46" y="36" fill="#e11d48" fontSize="13" fontWeight="900" fontFamily="serif">A</text>
            <path d="M63 63 C54 57, 52 48, 57 45 C60 43, 63 46, 63 49 C63 46, 66 43, 69 45 C74 48, 72 57, 63 63 Z" fill="#e11d48" />
          </g>
          {/* Center Hero Ace of Spades */}
          <rect x="37" y="18" width="46" height="72" rx="6" fill="#ffffff" stroke="#f8e6a0" strokeWidth="2.6" />
          <text x="43" y="33" fill="#111827" fontSize="14" fontWeight="900" fontFamily="serif">A</text>
          <path d="M60 42 C67 51, 70 57, 65 62 C62 64, 60 61, 60 61 C60 61, 58 64, 55 62 C50 57, 53 51, 60 42 Z" fill="#111827" />
          <path d="M60 58 L56 68 H64 Z" fill="#111827" />
          <text x="72" y="83" fill="#111827" fontSize="12" fontWeight="900" fontFamily="serif">A</text>
        </svg>
      );

    case 'computer':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(56,189,248,0.62)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <rect x="18" y="22" width="84" height="54" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.8" />
          <rect x="25" y="29" width="70" height="40" rx="4" fill="#082f49" />
          <text x="60" y="54" textAnchor="middle" fill="#38bdf8" fontSize="18" fontWeight="900" fontFamily="monospace">
            &lt;/&gt;
          </text>
          <rect x="52" y="76" width="16" height="10" fill="#94a3b8" />
          <path d="M22 92 H98 L106 102 H14 Z" fill="#1e293b" stroke="#f8e6a0" strokeWidth="2" />
          <line x1="32" y1="97" x2="88" y2="97" stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 4" />
        </svg>
      );

    case 'vote-ballot':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(167,139,250,0.62)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <rect x="22" y="54" width="76" height="48" rx="10" fill="#1e1b4b" stroke="#f8e6a0" strokeWidth="2.6" />
          <rect x="38" y="61" width="44" height="6" rx="3" fill="#090d20" stroke="#a78bfa" strokeWidth="1.5" />
          <g transform="rotate(-8 60 40)">
            <rect x="44" y="18" width="32" height="44" rx="5" fill="#fffdf7" stroke="#d4af37" strokeWidth="2" />
            <path d="M53 38 L58 43 L68 31" stroke="#10b981" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'group-dance':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(52,211,153,0.62)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          {/* Left Dancer */}
          <circle cx="32" cy="40" r="9" fill="#38bdf8" />
          <path d="M18 58 Q32 48 44 62 L38 88 H24 Z" fill="#0ea5e9" />
          {/* Right Dancer */}
          <circle cx="88" cy="40" r="9" fill="#f472b6" />
          <path d="M76 62 Q88 48 102 58 L96 88 H82 Z" fill="#ec4899" />
          {/* Center Star Dancer */}
          <circle cx="60" cy="30" r="10.5" fill="#f8e6a0" />
          <path d="M40 50 Q60 40 80 50 L72 92 H48 Z" fill="#d4af37" />
          <path d="M22 26 Q28 18 32 24 M88 22 Q95 16 98 24" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'book':
    default:
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 120 120"
          fill="none"
          style={{
            filter: `drop-shadow(0 0 22px ${glowColor || 'rgba(212,175,55,0.58)'})`,
          }}
          className="transition-transform duration-300 group-hover:scale-110"
        >
          <path d="M18 32 C34 26, 48 28, 60 36 C72 28, 86 26, 102 32 V88 C86 82, 72 84, 60 92 C48 84, 34 82, 18 88 Z" fill="#181822" stroke="#f8e6a0" strokeWidth="3" strokeLinejoin="round" />
          <line x1="60" y1="36" x2="60" y2="92" stroke="#d4af37" strokeWidth="2.6" />
          <path d="M28 46 Q42 42 52 47 M28 58 Q42 54 52 59 M28 70 Q42 66 52 71" stroke="#f8e6a0" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          <path d="M68 47 Q78 42 92 46 M68 59 Q78 54 92 58 M68 71 Q78 66 92 70" stroke="#f8e6a0" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
  }
}

interface CutsceneProps {
  cutscene: LiveQuizCutsceneId;
  roundName: string;
  roundTypeLabel: string;
  customMediaUrl?: string;
  customMediaType?: 'video' | 'image';
  roundNumber?: number;
  totalRounds?: number;
  themeId?: LiveQuizThemeId;
  accentHex?: string;
  stakesSummary?: string;
  headingFontClass?: string;
  onComplete: () => void;
}

interface StingerParticleSpec {
  id: number;
  tx: number;
  ty: number;
  rot: number;
  scale: number;
  delay: number;
  duration: number;
  shape: 'shard' | 'diamond' | 'spark';
  toneIndex: 0 | 1 | 2;
}

const STINGER_PARTICLES: StingerParticleSpec[] = Array.from(
  { length: 28 },
  (_, idx) => {
    const angle = (idx / 28) * Math.PI * 2 + (idx % 3) * 0.14;
    const dist = 175 + ((idx * 53) % 210);
    return {
      id: idx,
      tx: Math.round(Math.cos(angle) * dist),
      ty: Math.round(Math.sin(angle) * dist * 0.72),
      rot: Math.round((angle * 180) / Math.PI) + (idx % 2 === 0 ? 45 : -30),
      scale: 0.75 + ((idx * 17) % 10) / 12,
      delay: 0.04 + (idx % 5) * 0.035,
      duration: 0.95 + (idx % 4) * 0.18,
      shape: idx % 3 === 0 ? 'shard' : idx % 3 === 1 ? 'diamond' : 'spark',
      toneIndex: (idx % 3) as 0 | 1 | 2,
    };
  }
);

export function LiveQuizCutsceneOverlay({
  cutscene,
  roundName,
  roundTypeLabel,
  customMediaUrl,
  customMediaType,
  roundNumber,
  totalRounds,
  themeId,
  accentHex,
  stakesSummary,
  headingFontClass,
  onComplete,
}: CutsceneProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const durationMs = customMediaUrl ? 3400 : 2750;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, durationMs);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onComplete, durationMs]);

  const cleanMedia = customMediaUrl?.trim();
  const isVideo =
    Boolean(cleanMedia) &&
    (customMediaType === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(cleanMedia || ''));

  const resolvedThemeId: LiveQuizThemeId | undefined =
    themeId || (cutscene !== 'none' ? (cutscene as LiveQuizThemeId) : 'obsidian');
  const themeMeta = resolvedThemeId ? getThemeMeta(resolvedThemeId) : null;
  const accent = accentHex || themeMeta?.accentHex || '#d4af37';
  const secondaryAccent = themeMeta?.swatchB || accent;
  const particlePalette = [accent, secondaryAccent, '#f8f5ec'] as const;

  const formattedIndex =
    typeof roundNumber === 'number' && roundNumber > 0
      ? String(roundNumber).padStart(2, '0')
      : null;
  const formattedTotal =
    typeof totalRounds === 'number' && totalRounds > 0
      ? String(totalRounds).padStart(2, '0')
      : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      onClick={onComplete}
      className="fixed inset-0 z-[10010] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#050508] text-white select-none"
    >
      {/* Full-bleed theme gradient atmosphere */}
      {themeMeta?.bgGradient && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-80"
          style={{ background: themeMeta.bgGradient }}
        />
      )}

      {/* Theme-tinted theatrical radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 44%, ${accent}30 0%, rgba(10,10,16,0.58) 46%, rgba(0,0,0,0.96) 85%)`,
        }}
      />

      {/* Kinetic diagonal broadcast sheen sweep */}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          initial={{ x: '-120%', opacity: 0 }}
          animate={{ x: '130%', opacity: [0, 0.35, 0] }}
          transition={{ duration: 1.15, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-y-0 w-1/2 skew-x-[-18deg] will-change-transform"
          style={{
            background: `linear-gradient(90deg, transparent, ${accent}38, transparent)`,
          }}
        />
      )}

      {/* Expanding top & bottom letterbox accent hairlines */}
      <motion.div
        aria-hidden="true"
        initial={prefersReducedMotion ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-center"
        style={{
          background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
        }}
      />
      <motion.div
        aria-hidden="true"
        initial={prefersReducedMotion ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center"
        style={{
          background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
        }}
      />

      {/* Architectural corner L-bracket framing */}
      <motion.div
        aria-hidden="true"
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.06 }}
        animate={{ opacity: 0.72, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-4 sm:inset-7"
      >
        <span
          className="absolute left-0 top-0 h-7 w-7 border-l-2 border-t-2"
          style={{ borderColor: accent }}
        />
        <span
          className="absolute right-0 top-0 h-7 w-7 border-r-2 border-t-2"
          style={{ borderColor: accent }}
        />
        <span
          className="absolute bottom-0 left-0 h-7 w-7 border-b-2 border-l-2"
          style={{ borderColor: accent }}
        />
        <span
          className="absolute bottom-0 right-0 h-7 w-7 border-b-2 border-r-2"
          style={{ borderColor: accent }}
        />
      </motion.div>

      {/* Monumental watermark ghost round numeral */}
      {formattedIndex && (
        <motion.span
          aria-hidden="true"
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.86 }}
          animate={{ opacity: 0.075, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className={`pointer-events-none absolute inset-0 flex items-center justify-center ${
            headingFontClass || 'font-display'
          } text-[36vw] leading-none font-black tracking-tighter tabular-nums sm:text-[260px]`}
          style={{ color: accent }}
        >
          {formattedIndex}
        </motion.span>
      )}

      {/* Theme-coordinated shockwave rings + GPU-composited particle burst */}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <motion.div
            initial={{ scale: 0.22, opacity: 0.85 }}
            animate={{ scale: 2.1, opacity: 0 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            className="absolute h-56 w-56 rounded-full border-2 will-change-transform"
            style={{ borderColor: accent }}
          />
          <motion.div
            initial={{ scale: 0.18, opacity: 0.65 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ duration: 1.15, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="absolute h-56 w-56 rounded-full border will-change-transform"
            style={{ borderColor: secondaryAccent }}
          />
          {STINGER_PARTICLES.map((p) => {
            const pColor = particlePalette[p.toneIndex];
            return (
              <motion.span
                key={p.id}
                initial={{ x: 0, y: 0, scale: 0.25, opacity: 0, rotate: 0 }}
                animate={{
                  x: p.tx,
                  y: p.ty,
                  scale: [0.35, p.scale, 0.15],
                  opacity: [0, 0.95, 0],
                  rotate: p.rot,
                }}
                transition={{
                  duration: p.duration,
                  delay: p.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`absolute will-change-transform ${
                  p.shape === 'shard'
                    ? 'h-1 w-4 rounded-full'
                    : p.shape === 'diamond'
                      ? 'h-2.5 w-2.5 rotate-45 rounded-[2px]'
                      : 'h-2 w-2 rounded-full'
                }`}
                style={{
                  backgroundColor: pColor,
                  boxShadow: `0 0 12px ${pColor}`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* Bespoke Animation Artwork or Custom Uploaded GIF/MP4 */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex h-60 w-full max-w-2xl items-center justify-center px-6 sm:h-68"
      >
        {cleanMedia ? (
          isVideo ? (
            <motion.video
              src={cleanMedia}
              autoPlay
              muted
              loop
              playsInline
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{
                borderColor: `${accent}99`,
                boxShadow: `0 0 55px ${accent}55`,
              }}
              className="max-h-60 sm:max-h-68 max-w-full rounded-2xl border-2 object-contain"
            />
          ) : (
            <motion.img
              src={cleanMedia}
              alt={roundName}
              referrerPolicy="no-referrer"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{
                borderColor: `${accent}99`,
                boxShadow: `0 0 55px ${accent}55`,
              }}
              className="max-h-60 sm:max-h-68 max-w-full rounded-2xl border-2 object-contain"
            />
          )
        ) : (
          renderCutsceneVisual(cutscene)
        )}
      </motion.div>

      {/* Full-Bleed Typographic Title Card Reveal */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 mt-1 w-full max-w-5xl px-6 text-center"
      >
        <p
          className="font-mono text-xs font-bold tracking-[0.28em] uppercase tabular-nums sm:text-sm"
          style={{ color: accent }}
        >
          {formattedIndex
            ? `ROUND ${formattedIndex}${formattedTotal ? ` / ${formattedTotal}` : ''} · `
            : ''}
          {roundTypeLabel}
        </p>

        <h2
          className={`mt-2 ${
            headingFontClass || 'font-display'
          } text-4xl font-black tracking-tight text-[#f8f5ec] sm:text-6xl lg:text-7xl [text-wrap:balance]`}
          style={{
            textShadow: `0 8px 36px ${accent}45, 0 2px 12px rgba(0,0,0,0.85)`,
          }}
        >
          {roundName}
        </h2>

        <motion.div
          initial={prefersReducedMotion ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.65, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mt-4 h-[2px] w-56 origin-center sm:w-72"
          style={{
            background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
          }}
        />

        {stakesSummary && (
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.34 }}
            className="mt-3 font-mono text-xs font-semibold tracking-[0.16em] text-neutral-300 uppercase tabular-nums sm:text-sm"
          >
            {stakesSummary}
          </motion.p>
        )}
      </motion.div>

      {/* Bottom stinger timer bar + skip hint */}
      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 flex flex-col items-center gap-2 px-6">
        {!prefersReducedMotion && (
          <div className="h-[2px] w-40 overflow-hidden rounded-full bg-white/15">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: durationMs / 1000, ease: 'linear' }}
              className="h-full w-full origin-left will-change-transform"
              style={{ backgroundColor: accent }}
            />
          </div>
        )}
        <p className="font-mono text-[11px] tracking-widest text-neutral-400 uppercase">
          Click or press Space to continue
        </p>
      </div>
    </motion.div>
  );
}

function renderCutsceneVisual(cutscene: LiveQuizCutsceneId) {
  switch (cutscene) {
    case 'science':
      // Einstein reading + orbiting atomic rings
      return (
        <div className="relative flex h-64 w-64 items-center justify-center">
          <motion.svg
            viewBox="0 0 240 240"
            className="absolute inset-0 h-full w-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
          >
            <ellipse cx="120" cy="120" rx="102" ry="38" transform="rotate(28 120 120)" stroke="#34d399" strokeWidth="2" strokeOpacity="0.65" fill="none" />
            <ellipse cx="120" cy="120" rx="102" ry="38" transform="rotate(-28 120 120)" stroke="#f8e6a0" strokeWidth="2" strokeOpacity="0.65" fill="none" />
            <circle cx="212" cy="92" r="5" fill="#34d399" />
            <circle cx="28" cy="148" r="5" fill="#f8e6a0" />
          </motion.svg>
          <motion.svg
            viewBox="0 0 180 180"
            className="relative z-10 h-44 w-44"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1, y: [0, -5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
          >
            {/* Iconic Einstein hair + brow + moustache */}
            <path d="M46 68 C32 48, 48 22, 72 28 C82 14, 108 16, 114 30 C138 26, 148 52, 134 70 C142 84, 132 96, 122 92 C116 112, 64 112, 58 92 C48 96, 38 84, 46 68 Z" fill="#e5e7eb" />
            <circle cx="90" cy="70" r="24" fill="#d6d3d1" />
            {/* Moustache */}
            <path d="M72 82 Q90 74 108 82 Q98 92 90 88 Q82 92 72 82 Z" fill="#f3f4f6" />
            {/* Reading eyes looking down */}
            <path d="M76 66 Q82 70 86 66 M94 66 Q100 70 104 66" stroke="#1f2937" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            {/* Open illuminated science manuscript */}
            <path d="M36 112 C56 104, 74 108, 90 118 C106 108, 124 104, 144 112 V154 C124 146, 106 150, 90 160 C74 150, 56 146, 36 154 Z" fill="#111827" stroke="#f8e6a0" strokeWidth="2.5" />
            <line x1="90" y1="118" x2="90" y2="160" stroke="#d4af37" strokeWidth="2" />
            <text x="56" y="136" fill="#34d399" fontSize="11" fontFamily="monospace">E=mc²</text>
            <path d="M104 130 H130 M104 140 H124" stroke="#f8e6a0" strokeWidth="2" strokeLinecap="round" />
          </motion.svg>
        </div>
      );

    case 'maths':
      // Drifting mathematical symbols
      return (
        <div className="relative h-64 w-full max-w-lg overflow-hidden">
          {[
            { sym: 'π', x: '14%', y: '24%', delay: 0, dx: 24, dy: -16, size: 'text-5xl', color: 'text-[#f8e6a0]' },
            { sym: '∑', x: '34%', y: '56%', delay: 0.15, dx: -18, dy: -22, size: 'text-6xl', color: 'text-indigo-300' },
            { sym: '∫', x: '54%', y: '20%', delay: 0.08, dx: 16, dy: 20, size: 'text-6xl', color: 'text-[#d4af37]' },
            { sym: '∞', x: '74%', y: '48%', delay: 0.2, dx: -22, dy: -14, size: 'text-5xl', color: 'text-emerald-300' },
            { sym: '√', x: '22%', y: '72%', delay: 0.12, dx: 20, dy: -18, size: 'text-4xl', color: 'text-sky-300' },
            { sym: 'Δ', x: '66%', y: '74%', delay: 0.25, dx: -16, dy: -20, size: 'text-4xl', color: 'text-[#f8e6a0]' },
            { sym: 'φ', x: '86%', y: '22%', delay: 0.18, dx: -24, dy: 16, size: 'text-4xl', color: 'text-amber-300' },
          ].map((item, idx) => (
            <motion.span
              key={idx}
              style={{ left: item.x, top: item.y }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{
                opacity: [0, 1, 0.9],
                scale: [0.7, 1.12, 1],
                x: [0, item.dx],
                y: [0, item.dy],
                rotate: [0, idx % 2 === 0 ? 12 : -12],
              }}
              transition={{ duration: 2.3, delay: item.delay, ease: 'easeOut' }}
              className={`absolute font-display font-bold ${item.size} ${item.color}`}
            >
              {item.sym}
            </motion.span>
          ))}
        </div>
      );

    case 'religion':
      // Buddha silhouette floating over glowing golden lotus
      return (
        <div className="relative flex h-64 w-64 items-center justify-center">
          <motion.div
            animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.35, 0.7, 0.35] }}
            transition={{ duration: 2.4, repeat: Infinity }}
            className="absolute h-44 w-44 rounded-full border-2 border-[#f8e6a0]/50"
            style={{ boxShadow: '0 0 45px rgba(251,191,36,0.35)' }}
          />
          <motion.svg
            viewBox="0 0 180 180"
            className="relative z-10 h-52 w-52"
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: [-6, -18, -6], opacity: 1 }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Halo */}
            <circle cx="90" cy="56" r="28" stroke="#f8e6a0" strokeWidth="2" strokeOpacity="0.6" fill="#d4af37" fillOpacity="0.12" />
            {/* Ushnisha & Head */}
            <circle cx="90" cy="34" r="7" fill="#f8e6a0" />
            <circle cx="90" cy="54" r="15" fill="#f8e6a0" />
            {/* Meditating Seated Torso & Crossed Legs */}
            <path d="M62 114 C62 82, 74 70, 90 70 C106 70, 118 82, 118 114 Z" fill="#d4af37" />
            <path d="M40 124 C40 108, 66 106, 90 112 C114 106, 140 108, 140 124 C140 134, 40 134, 40 124 Z" fill="#f8e6a0" />
            {/* Lotus Base */}
            <path d="M46 146 Q90 132 134 146 Q112 162 90 162 Q68 162 46 146 Z" fill="#f59e0b" fillOpacity="0.82" />
          </motion.svg>
        </div>
      );

    case 'literature':
      // Shakespeare & Laxmi Prasad Devkota shaking hands with rising quills
      return (
        <div className="relative flex h-64 w-full max-w-lg items-center justify-center">
          <svg viewBox="0 0 360 200" className="h-56 w-full">
            {/* Rising golden sparkles/quills */}
            <motion.path
              d="M180 42 L195 16 M165 38 L155 14"
              stroke="#f8e6a0"
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: [0, 1, 0.8], y: -8 }}
              transition={{ duration: 1.6, delay: 0.4 }}
            />
            {/* Left Figure: William Shakespeare */}
            <motion.g
              initial={{ x: -34, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <circle cx="110" cy="60" r="19" fill="#e7e5e4" />
              {/* Beard + Elizabethan collar ruff */}
              <path d="M101 74 Q110 86 119 74" fill="#9ca3af" />
              <ellipse cx="110" cy="84" rx="22" ry="7" fill="#fef3c7" stroke="#d4af37" strokeWidth="1.5" />
              <path d="M84 152 L92 90 H128 L136 152 Z" fill="#312e81" stroke="#d4af37" strokeWidth="1.8" />
              {/* Extending Right Arm to handshake */}
              <path d="M126 102 L176 112" stroke="#e7e5e4" strokeWidth="9" strokeLinecap="round" />
              <text x="110" y="176" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontFamily="serif">
                Shakespeare
              </text>
            </motion.g>

            {/* Right Figure: Mahakavi Laxmi Prasad Devkota (Dhaka Topi + Shawl) */}
            <motion.g
              initial={{ x: 34, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <circle cx="250" cy="60" r="19" fill="#d6d3d1" />
              {/* Nepali Dhaka Topi */}
              <path d="M233 50 L238 30 L264 34 L267 50 Z" fill="#b91c1c" stroke="#f8e6a0" strokeWidth="1.4" />
              <path d="M238 42 L264 44" stroke="#f8e6a0" strokeWidth="2" strokeDasharray="3 2" />
              {/* Daura Suruwal & Coat/Shawl */}
              <path d="M224 152 L232 90 H268 L276 152 Z" fill="#78350f" stroke="#f8e6a0" strokeWidth="1.8" />
              {/* Extending Left Arm to handshake */}
              <path d="M234 102 L184 112" stroke="#d6d3d1" strokeWidth="9" strokeLinecap="round" />
              <text x="250" y="176" textAnchor="middle" fill="#f8e6a0" fontSize="11" fontFamily="serif">
                Laxmi P. Devkota
              </text>
            </motion.g>

            {/* Handshake Golden Clasp Glow */}
            <motion.circle
              cx="180"
              cy="112"
              r="14"
              fill="#f8e6a0"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0.4, 1.35, 1], opacity: [0, 0.9, 0.55] }}
              transition={{ duration: 0.7, delay: 0.65 }}
            />
          </svg>
        </div>
      );

    case 'geography':
      // Earth spinning
      return (
        <div className="relative flex h-64 w-64 items-center justify-center">
          <motion.svg
            viewBox="0 0 180 180"
            className="h-52 w-52"
            animate={{ rotate: 360 }}
            transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="90" cy="90" r="68" fill="#082f49" stroke="#38bdf8" strokeWidth="3" />
            <ellipse cx="90" cy="90" rx="34" ry="68" stroke="#7dd3fc" strokeWidth="1.8" fill="none" />
            <ellipse cx="90" cy="90" rx="56" ry="68" stroke="#0284c7" strokeWidth="1.5" fill="none" />
            <line x1="22" y1="90" x2="158" y2="90" stroke="#f8e6a0" strokeWidth="2" />
            <path d="M32 56 H148 M32 124 H148" stroke="#38bdf8" strokeWidth="1.4" />
            <path d="M64 46 Q88 38 106 58 Q96 86 70 80 Z" fill="#10b981" fillOpacity="0.55" />
            <path d="M104 94 Q128 88 134 118 Q112 134 98 112 Z" fill="#34d399" fillOpacity="0.5" />
          </motion.svg>
        </div>
      );

    case 'history':
      // Alexander the Great riding a horse across bronze horizon
      return (
        <div className="relative flex h-64 w-full max-w-lg items-center justify-center overflow-hidden">
          <div className="absolute bottom-8 h-[2px] w-3/4 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent" />
          <motion.svg
            viewBox="0 0 260 180"
            className="h-52 w-72"
            initial={{ x: -80, opacity: 0 }}
            animate={{ x: [ -60, 12 ], opacity: 1, y: [0, -6, 0] }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Horse Silhouette */}
            <path
              d="M52 146 L72 112 L58 106 L94 94 L126 88 L152 60 L170 64 L162 82 L182 96 L212 80 L218 88 L192 112 L166 112 L184 148 L172 150 L152 118 L112 122 L92 150 L80 148 L96 118 L66 148 Z"
              fill="#d4af37"
            />
            {/* Horse mane/tail */}
            <path d="M58 106 Q36 114 34 134" stroke="#f8e6a0" strokeWidth="4" strokeLinecap="round" fill="none" />
            {/* Alexander Rider + Flowing Cape + Plumed Helm + Spear */}
            <path d="M116 90 L122 52 L138 52 L144 88 Z" fill="#f8e6a0" />
            <path d="M118 58 Q88 64 76 84" stroke="#ef4444" strokeWidth="6" strokeLinecap="round" fill="none" />
            <circle cx="132" cy="40" r="9" fill="#f8e6a0" />
            <path d="M124 34 Q132 20 144 30" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" fill="none" />
            <line x1="100" y1="84" x2="188" y2="28" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" />
          </motion.svg>
        </div>
      );

    case 'sports':
      // 2 people playing quiz at opposing podiums
      return (
        <div className="relative flex h-64 w-full max-w-lg items-center justify-center">
          <svg viewBox="0 0 320 180" className="h-52 w-full">
            {/* Arena beam */}
            <polygon points="160,8 90,154 230,154" fill="#d4af37" fillOpacity="0.09" />
            {/* Player 1 */}
            <motion.g
              initial={{ x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.6 }}
            >
              <circle cx="88" cy="68" r="14" fill="#38bdf8" />
              <path d="M68 114 C68 92, 108 92, 108 114 Z" fill="#0284c7" />
              <rect x="64" y="114" width="48" height="40" rx="6" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
              <circle cx="102" cy="110" r="6" fill="#ef4444" />
            </motion.g>
            {/* Player 2 */}
            <motion.g
              initial={{ x: 24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.6 }}
            >
              <circle cx="232" cy="68" r="14" fill="#f8e6a0" />
              <path d="M212 114 C212 92, 252 92, 252 114 Z" fill="#b45309" />
              <rect x="208" y="114" width="48" height="40" rx="6" fill="#1e293b" stroke="#f8e6a0" strokeWidth="2" />
              <circle cx="218" cy="110" r="6" fill="#ef4444" />
            </motion.g>
            {/* Central VS lightning bolt */}
            <motion.path
              d="M164 50 L148 84 H164 L154 114 L178 76 H162 Z"
              fill="#fde047"
              animate={{ scale: [0.85, 1.15, 1] }}
              transition={{ duration: 0.9, repeat: Infinity, repeatType: 'mirror' }}
            />
          </svg>
        </div>
      );

    case 'current-affairs':
      // 2 lightning bolts striking inward to form a pulsing glowing heart
      return (
        <div className="relative flex h-64 w-full max-w-lg items-center justify-center">
          <svg viewBox="0 0 260 200" className="h-56 w-72">
            {/* Electric Shockwave Halo */}
            <motion.circle
              cx="130"
              cy="102"
              r="58"
              stroke="#fb7185"
              strokeWidth="2.5"
              fill="none"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.4, 1.35], opacity: [0.9, 0] }}
              transition={{ duration: 1.1, delay: 0.55, repeat: Infinity }}
            />
            {/* Left Bolt forming Left Heart Lobe */}
            <motion.path
              d="M130 164 C84 134, 58 106, 62 70 C65 44, 92 38, 114 56 L98 92 L120 92 L106 128 L130 164 Z"
              fill="#fb7185"
              stroke="#fde047"
              strokeWidth="3"
              strokeLinejoin="round"
              initial={{ x: -64, y: -36, opacity: 0, scale: 0.85 }}
              animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            />
            {/* Right Bolt forming Right Heart Lobe */}
            <motion.path
              d="M130 164 C176 134, 202 106, 198 70 C195 44, 168 38, 146 56 L162 92 L140 92 L154 128 L130 164 Z"
              fill="#f43f5e"
              stroke="#f8e6a0"
              strokeWidth="3"
              strokeLinejoin="round"
              initial={{ x: 64, y: -36, opacity: 0, scale: 0.85 }}
              animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            />
            {/* Center Arc Flash */}
            <motion.polygon
              points="130,52 121,84 136,84 126,120 143,78 128,78"
              fill="#fef08a"
              initial={{ opacity: 0, scale: 0.3 }}
              animate={{ opacity: [0, 1, 0.85], scale: [0.4, 1.25, 1] }}
              transition={{ duration: 0.6, delay: 0.55 }}
            />
          </svg>
        </div>
      );

    case 'academic':
      // Classroom being taught: Chalkboard + Teacher with pointer + Student desks
      return (
        <div className="relative flex h-64 w-full max-w-lg items-center justify-center">
          <svg viewBox="0 0 340 200" className="h-56 w-full">
            {/* Classroom Chalkboard */}
            <motion.g
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
            >
              <rect x="64" y="20" width="212" height="96" rx="8" fill="#064e3b" stroke="#d4af37" strokeWidth="4" />
              <line x1="84" y1="46" x2="176" y2="46" stroke="#a7f3d0" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="84" y1="64" x2="148" y2="64" stroke="#f8e6a0" strokeWidth="2" strokeLinecap="round" />
              <text x="200" y="64" fill="#fde68a" fontSize="14" fontFamily="serif">a²+b²=c²</text>
              <line x1="84" y1="84" x2="220" y2="84" stroke="#6ee7b7" strokeWidth="2" strokeDasharray="5 4" />
            </motion.g>

            {/* Teacher standing on left with animated pointing arm */}
            <motion.g
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.2 }}
            >
              <circle cx="52" cy="84" r="14" fill="#f8e6a0" />
              <path d="M32 150 C32 110, 72 110, 72 150 Z" fill="#1e293b" stroke="#f8e6a0" strokeWidth="1.8" />
              <motion.line
                x1="64"
                y1="114"
                x2="122"
                y2="78"
                stroke="#fde68a"
                strokeWidth="3.5"
                strokeLinecap="round"
                animate={{ y2: [78, 62, 82, 78] }}
                transition={{ duration: 1.6, repeat: Infinity }}
              />
            </motion.g>

            {/* Attentive Students at Desks */}
            {[146, 206, 266].map((cx, i) => (
              <motion.g
                key={cx}
                initial={{ y: 16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.35 + i * 0.1 }}
              >
                <circle cx={cx} cy="134" r="10" fill="#cbd5e1" />
                <path d={`M${cx - 14} 162 C${cx - 14} 146, ${cx + 14} 146, ${cx + 14} 162 Z`} fill="#334155" />
                <rect x={cx - 18} y="160" width="36" height="12" rx="3" fill="#92400e" stroke="#d4af37" strokeWidth="1.2" />
              </motion.g>
            ))}
          </svg>
        </div>
      );

    case 'audio-visual':
      // 2 people clicking photos with flash bursts
      return (
        <div className="relative flex h-64 w-full max-w-lg items-center justify-center">
          <svg viewBox="0 0 320 180" className="h-52 w-full">
            {/* Left Photographer */}
            <motion.g
              initial={{ x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <circle cx="80" cy="68" r="14" fill="#e2e8f0" />
              <path d="M60 132 C60 96, 100 96, 100 132 Z" fill="#334155" />
              <rect x="92" y="72" width="28" height="20" rx="4" fill="#f8e6a0" />
              <circle cx="114" cy="82" r="5" fill="#0f172a" />
            </motion.g>
            {/* Right Photographer */}
            <motion.g
              initial={{ x: 24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <circle cx="240" cy="68" r="14" fill="#e2e8f0" />
              <path d="M220 132 C220 96, 260 96, 260 132 Z" fill="#334155" />
              <rect x="200" y="72" width="28" height="20" rx="4" fill="#38bdf8" />
              <circle cx="206" cy="82" r="5" fill="#0f172a" />
            </motion.g>
            {/* Center Shutter Flash Burst */}
            <motion.circle
              cx="160"
              cy="82"
              r="34"
              fill="#fef08a"
              initial={{ scale: 0.1, opacity: 0 }}
              animate={{ scale: [0.1, 1.4, 0.2], opacity: [0, 0.95, 0] }}
              transition={{ duration: 0.85, repeat: Infinity, repeatDelay: 0.4 }}
            />
            <motion.polygon
              points="160,36 168,72 204,82 168,92 160,128 152,92 116,82 152,72"
              fill="#ffffff"
              animate={{ scale: [0.4, 1.15, 0.4], opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 0.85, repeat: Infinity, repeatDelay: 0.4 }}
            />
          </svg>
        </div>
      );

    case 'do-or-die':
      // High-drama crosshair lock & decisive shot flash on target silhouette
      return (
        <div className="relative flex h-64 w-64 items-center justify-center">
          <svg viewBox="0 0 200 200" className="h-56 w-56">
            {/* Target silhouette */}
            <circle cx="100" cy="72" r="18" fill="#334155" />
            <path d="M62 158 C62 108, 138 108, 138 158 Z" fill="#1e293b" />
            {/* Tracking crosshair */}
            <motion.g
              initial={{ x: -35, y: -25, scale: 1.35 }}
              animate={{ x: 0, y: 0, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            >
              <circle cx="100" cy="96" r="46" stroke="#f43f5e" strokeWidth="3" fill="none" />
              <circle cx="100" cy="96" r="24" stroke="#f8e6a0" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
              <line x1="100" y1="34" x2="100" y2="158" stroke="#f43f5e" strokeWidth="2" />
              <line x1="38" y1="96" x2="162" y2="96" stroke="#f43f5e" strokeWidth="2" />
            </motion.g>
            {/* Decisive shot flash at lock */}
            <motion.circle
              cx="100"
              cy="96"
              r="28"
              fill="#f43f5e"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 1.7, 0.1], opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.55, delay: 0.95 }}
            />
          </svg>
        </div>
      );

    case 'buzzer':
      // Hand slamming down onto glowing buzzer dome + shockwave
      return (
        <div className="relative flex h-64 w-64 items-center justify-center">
          <svg viewBox="0 0 200 200" className="h-56 w-56">
            <motion.circle
              cx="100"
              cy="126"
              r="58"
              stroke="#ef4444"
              strokeWidth="3"
              fill="none"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.4, 1.45], opacity: [0.95, 0] }}
              transition={{ duration: 0.9, delay: 0.55, repeat: Infinity, repeatDelay: 0.6 }}
            />
            {/* Buzzer dome */}
            <ellipse cx="100" cy="148" rx="64" ry="18" fill="#d4af37" />
            <path d="M52 140 C52 94, 148 94, 148 140 Z" fill="#ef4444" stroke="#fca5a5" strokeWidth="2" />
            {/* Animated pressing hand */}
            <motion.g
              initial={{ y: -56 }}
              animate={{ y: [-56, 4, -8, 4] }}
              transition={{ duration: 1.1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            >
              <rect x="82" y="28" width="36" height="58" rx="14" fill="#f8e6a0" />
              <ellipse cx="100" cy="88" rx="22" ry="12" fill="#fde68a" />
            </motion.g>
          </svg>
        </div>
      );

    case 'hint-buzzer':
      // Sequential clue cards lighting up + magnifying beam
      return (
        <div className="relative flex h-64 w-80 items-center justify-center">
          <div className="grid grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((num, idx) => (
              <motion.div
                key={num}
                initial={{ opacity: 0.18, y: 12, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.35, delay: idx * 0.32 }}
                className="flex h-24 w-16 flex-col items-center justify-center rounded-xl border border-[#f59e0b]/60 bg-[#171411]"
              >
                <span className="font-mono text-xs text-amber-400">CLUE</span>
                <span className="font-display text-3xl font-extrabold text-[#f8e6a0]">
                  {num}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      );

    case 'rapid-fire':
      // Twin golden bullets streaking across a dial
      return (
        <div className="relative flex h-64 w-80 items-center justify-center overflow-hidden">
          <motion.div
            initial={{ x: -240, opacity: 0 }}
            animate={{ x: [ -200, 220 ], opacity: [0, 1, 0] }}
            transition={{ duration: 0.75, repeat: Infinity, repeatDelay: 0.3 }}
            className="absolute top-16 flex items-center gap-2"
          >
            <div className="h-1 w-28 rounded-full bg-gradient-to-r from-transparent to-amber-400" />
            <div className="h-4 w-10 rounded-r-full bg-yellow-300 shadow-[0_0_20px_#fde047]" />
          </motion.div>
          <motion.div
            initial={{ x: -240, opacity: 0 }}
            animate={{ x: [ -220, 220 ], opacity: [0, 1, 0] }}
            transition={{ duration: 0.75, delay: 0.35, repeat: Infinity, repeatDelay: 0.3 }}
            className="absolute bottom-16 flex items-center gap-2"
          >
            <div className="h-1 w-28 rounded-full bg-gradient-to-r from-transparent to-amber-500" />
            <div className="h-4 w-10 rounded-r-full bg-amber-300 shadow-[0_0_20px_#f59e0b]" />
          </motion.div>
          <span className="font-mono text-6xl font-extrabold tracking-tight text-[#f8e6a0] tabular-nums">
            60s
          </span>
        </div>
      );

    case 'gambling':
      // 3 Aces fanning over spinning Roulette rim & UNO wild flash
      return (
        <div className="relative flex h-64 w-full max-w-lg items-center justify-center">
          {/* Spinning Russian Roulette / Casino Wheel Ring */}
          <motion.svg
            viewBox="0 0 220 220"
            className="absolute h-60 w-60 opacity-65"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="110" cy="110" r="96" stroke="#d4af37" strokeWidth="4" strokeDasharray="16 8" fill="none" />
            <circle cx="110" cy="110" r="78" stroke="#ef4444" strokeWidth="3" strokeDasharray="10 10" fill="none" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <circle
                key={deg}
                cx={110 + 62 * Math.cos((deg * Math.PI) / 180)}
                cy={110 + 62 * Math.sin((deg * Math.PI) / 180)}
                r="7"
                fill={deg === 0 ? '#facc15' : '#1e293b'}
                stroke="#f8e6a0"
                strokeWidth="2"
              />
            ))}
          </motion.svg>

          {/* UNO Wild +4 Card floating left */}
          <motion.div
            initial={{ x: -50, opacity: 0, rotate: -25 }}
            animate={{ x: -95, y: 12, opacity: 1, rotate: -18 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="absolute flex h-24 w-16 flex-col items-center justify-center rounded-xl border-2 border-white bg-[#111827] shadow-2xl"
          >
            <div className="grid h-10 w-10 grid-cols-2 overflow-hidden rounded-full rotate-12 border border-white/50">
              <div className="bg-rose-500" />
              <div className="bg-sky-500" />
              <div className="bg-amber-400" />
              <div className="bg-emerald-500" />
            </div>
            <span className="mt-1 font-mono text-[10px] font-extrabold text-white">
              +4 WILD
            </span>
          </motion.div>

          {/* 3 Fanned Aces in the Center */}
          <div className="relative z-10 flex items-center justify-center">
            {[
              { suit: '♦', color: '#dc2626', rot: -18, tx: -34, delay: 0.1 },
              { suit: '♠', color: '#0f172a', rot: 0, tx: 0, delay: 0.22 },
              { suit: '♥', color: '#e11d48', rot: 18, tx: 34, delay: 0.34 },
            ].map((card, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 28, rotate: 0, x: 0 }}
                animate={{ opacity: 1, y: i === 1 ? -8 : 0, rotate: card.rot, x: card.tx }}
                transition={{ duration: 0.7, delay: card.delay, ease: [0.16, 1, 0.3, 1] }}
                className="absolute flex h-32 w-22 flex-col justify-between rounded-xl border-2 border-[#d4af37] bg-[#fffdf7] p-2 shadow-2xl"
                style={{ color: card.color }}
              >
                <span className="font-serif text-base font-black leading-none">
                  A{card.suit}
                </span>
                <span className="self-center text-4xl leading-none">{card.suit}</span>
                <span className="self-end font-serif text-base font-black leading-none rotate-180">
                  A{card.suit}
                </span>
              </motion.div>
            ))}
          </div>

          {/* Minecraft Diamond & Gold Chip sparkling right */}
          <motion.div
            initial={{ x: 50, opacity: 0, scale: 0.7 }}
            animate={{ x: 105, y: -12, opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="absolute"
          >
            <MinecraftTierIcon tier="diamond" size={56} />
          </motion.div>
        </div>
      );

    case 'it':
      // Student coding at glowing desktop computer with floating code sparks
      return (
        <div className="relative flex h-64 w-full max-w-md items-center justify-center">
          <svg viewBox="0 0 320 190" className="h-56 w-80">
            {/* Ambient screen glow */}
            <motion.ellipse
              cx="198"
              cy="90"
              rx="66"
              ry="46"
              fill="#38bdf8"
              animate={{ opacity: [0.12, 0.3, 0.12] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            {/* Desk */}
            <rect x="40" y="144" width="240" height="10" rx="5" fill="#334155" />
            {/* Monitor */}
            <rect x="148" y="46" width="102" height="72" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
            <rect x="156" y="54" width="86" height="54" rx="4" fill="#082f49" />
            <rect x="192" y="118" width="14" height="26" fill="#64748b" />
            <rect x="174" y="138" width="50" height="6" rx="3" fill="#94a3b8" />
            {/* Animated typing code lines on screen */}
            <motion.rect
              x="166"
              y="66"
              width="48"
              height="5"
              rx="2.5"
              fill="#38bdf8"
              animate={{ width: [14, 56, 48] }}
              transition={{ duration: 1.1, repeat: Infinity }}
            />
            <motion.rect
              x="166"
              y="78"
              width="62"
              height="5"
              rx="2.5"
              fill="#f8e6a0"
              animate={{ width: [24, 66, 36] }}
              transition={{ duration: 1.25, delay: 0.2, repeat: Infinity }}
            />
            <motion.rect
              x="166"
              y="90"
              width="38"
              height="5"
              rx="2.5"
              fill="#34d399"
              animate={{ width: [10, 52, 32] }}
              transition={{ duration: 0.95, delay: 0.35, repeat: Infinity }}
            />
            {/* Student sitting at keyboard */}
            <motion.g
              animate={{ y: [0, 2, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="96" cy="70" r="18" fill="#f8e6a0" />
              <path d="M72 144 C72 100, 120 100, 120 144 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
              {/* Typing arm */}
              <motion.path
                d="M108 116 L154 138"
                stroke="#f8e6a0"
                strokeWidth="8"
                strokeLinecap="round"
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 0.32, repeat: Infinity }}
              />
            </motion.g>
          </svg>
          <motion.span
            animate={{ y: [-6, -20, -6], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="absolute right-8 top-4 font-mono text-lg font-extrabold text-cyan-300"
          >
            01 &lt;/&gt;
          </motion.span>
        </div>
      );

    case 'choose-your-own':
      // Voting Ballot Box + Spinning Topic Selector Cards
      return (
        <div className="relative flex h-64 w-full max-w-md items-center justify-center">
          {['History', 'Geo', 'Sci', 'Sports'].map((topic, idx) => (
            <motion.div
              key={topic}
              initial={{ y: -44, x: (idx - 1.5) * 62, opacity: 0, rotate: (idx - 1.5) * 10 }}
              animate={{
                y: [ -36, 18 ],
                x: [ (idx - 1.5) * 62, (idx - 1.5) * 18 ],
                opacity: [0, 1, 0.9],
              }}
              transition={{ duration: 0.9, delay: idx * 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="absolute top-6 rounded-xl border border-[#f8e6a0]/70 bg-[#1e1b4b] px-3 py-1.5 font-mono text-xs font-bold text-[#f8e6a0] shadow-xl"
            >
              {topic}
            </motion.div>
          ))}
          <motion.div
            initial={{ scale: 0.85, y: 24 }}
            animate={{ scale: 1, y: 28 }}
            transition={{ duration: 0.55 }}
            className="relative z-10 flex h-28 w-44 flex-col items-center justify-center rounded-2xl border-2 border-[#f8e6a0] bg-gradient-to-b from-[#312e81] to-[#0f172a] shadow-[0_0_45px_rgba(167,139,250,0.45)]"
          >
            <div className="h-2.5 w-24 rounded-full bg-black/85 border border-violet-300/60" />
            <span className="mt-3 font-mono text-xs font-extrabold tracking-widest text-violet-200 uppercase">
              PLAYER VOTE
            </span>
          </motion.div>
        </div>
      );

    case 'group-question':
      // Group of joyful silhouettes dancing together with floating music beats
      return (
        <div className="relative flex h-64 w-full max-w-md items-center justify-center">
          <svg viewBox="0 0 300 180" className="h-56 w-80">
            {/* Disco Stage Floor */}
            <ellipse cx="150" cy="158" rx="115" ry="14" fill="rgba(52,211,153,0.22)" />
            {/* Left Dancer */}
            <motion.g
              animate={{ y: [0, -14, 0], rotate: [-6, 6, -6] }}
              transition={{ duration: 0.72, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '78px 130px' }}
            >
              <circle cx="78" cy="64" r="14" fill="#38bdf8" />
              <path d="M58 140 C58 92, 98 92, 98 140 Z" fill="#0284c7" />
              <path d="M56 102 L40 76 M98 102 L114 78" stroke="#38bdf8" strokeWidth="7" strokeLinecap="round" />
            </motion.g>
            {/* Right Dancer */}
            <motion.g
              animate={{ y: [0, -14, 0], rotate: [6, -6, 6] }}
              transition={{ duration: 0.72, delay: 0.18, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '222px 130px' }}
            >
              <circle cx="222" cy="64" r="14" fill="#f472b6" />
              <path d="M202 140 C202 92, 242 92, 242 140 Z" fill="#db2777" />
              <path d="M202 102 L186 78 M242 102 L260 76" stroke="#f472b6" strokeWidth="7" strokeLinecap="round" />
            </motion.g>
            {/* Center Lead Dancer */}
            <motion.g
              animate={{ y: [-4, -20, -4], scale: [1, 1.05, 1] }}
              transition={{ duration: 0.68, delay: 0.09, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '150px 130px' }}
            >
              <circle cx="150" cy="52" r="16" fill="#f8e6a0" />
              <path d="M126 144 C126 88, 174 88, 174 144 Z" fill="#d4af37" />
              <path d="M126 98 L106 66 M174 98 L194 66" stroke="#f8e6a0" strokeWidth="8" strokeLinecap="round" />
            </motion.g>
          </svg>
          <motion.span
            animate={{ y: [0, -12, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 0.9, repeat: Infinity }}
            className="absolute left-8 top-4 text-3xl text-emerald-300"
          >
            ♪
          </motion.span>
          <motion.span
            animate={{ y: [0, -14, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.05, delay: 0.3, repeat: Infinity }}
            className="absolute right-8 top-6 text-3xl text-amber-300"
          >
            ♫
          </motion.span>
        </div>
      );

    case 'none':
    default:
      return <LiveRoundEmblem preset="book" size={128} />;
  }
}
