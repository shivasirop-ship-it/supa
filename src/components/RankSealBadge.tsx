import { motion } from 'motion/react';
import { RankDef } from '../types';

interface RankSealBadgeProps {
  rank: RankDef;
  variant?: 'hero' | 'compact';
  className?: string;
}

export function RankSealBadge({
  rank,
  variant = 'hero',
  className = '',
}: RankSealBadgeProps) {
  const tier = Math.max(1, rank.order || 11);
  const isApex = tier <= 4; // Supreme, Special, Semi-Special, Grade 0.5
  const isSenior = tier >= 5 && tier <= 8; // Grade 1 .. 2.5

  if (variant === 'compact') {
    return (
      <div
        style={{
          borderColor: `${rank.color}70`,
          backgroundColor: rank.bgTint || '#1a1026',
          color: rank.color,
          boxShadow: isApex ? `0 0 16px ${rank.color}33` : undefined,
        }}
        className={`relative inline-flex items-center gap-1.5 overflow-hidden rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold shrink-0 ${className}`}
      >
        <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
          <motion.svg
            viewBox="0 0 24 24"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{
              duration: isApex ? 12 : isSenior ? 18 : 26,
              repeat: Infinity,
              ease: 'linear',
            }}
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              fill="none"
              stroke={rank.color}
              strokeWidth={isApex ? '1.6' : '1.2'}
              strokeDasharray={isApex ? '4 2.5' : '6 4'}
              strokeOpacity="0.8"
            />
          </motion.svg>
          <span className="relative z-10 text-[10px] leading-none">
            {rank.emblem}
          </span>
        </span>
        <span className="whitespace-nowrap">{rank.name}</span>
      </div>
    );
  }

  return (
    <motion.div
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      style={{
        borderColor: `${rank.color}88`,
        backgroundColor: rank.bgTint || '#1a1026',
        boxShadow: isApex
          ? `0 12px 34px ${rank.color}30, inset 0 0 18px ${rank.color}18`
          : `0 10px 26px rgba(0,0,0,0.45)`,
      }}
      className={`relative flex items-center gap-3.5 overflow-hidden rounded-2xl border px-4 py-3 shrink-0 ${className}`}
    >
      {/* Ambient Radial Aura Flare */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.3, 0.72, 0.3], scale: [0.95, 1.08, 0.95] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          background: `radial-gradient(circle, ${rank.color}40 0%, transparent 72%)`,
        }}
        className="pointer-events-none absolute -left-4 -top-4 h-24 w-24 rounded-full blur-md"
      />

      {/* Animated Rotating Filigree Seal Medallion */}
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
        {/* Outer rotating orbital ring */}
        <motion.svg
          viewBox="0 0 48 48"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{
            duration: isApex ? 14 : isSenior ? 20 : 28,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <circle
            cx="24"
            cy="24"
            r="21"
            fill="none"
            stroke={rank.color}
            strokeWidth={isApex ? '1.6' : '1.2'}
            strokeDasharray={isApex ? '5 3 1.5 3' : '7 5'}
            strokeOpacity="0.85"
          />
          {isApex && (
            <>
              <circle cx="24" cy="3" r="1.5" fill={rank.color} />
              <circle cx="24" cy="45" r="1.5" fill={rank.color} />
            </>
          )}
        </motion.svg>

        {/* Inner counter-rotating filigree ring for Top & Senior tiers */}
        {(isApex || isSenior) && (
          <motion.svg
            viewBox="0 0 48 48"
            className="absolute inset-1 h-[calc(100%-8px)] w-[calc(100%-8px)]"
            aria-hidden="true"
            animate={{ rotate: -360 }}
            transition={{
              duration: isApex ? 10 : 16,
              repeat: Infinity,
              ease: 'linear',
            }}
          >
            <circle
              cx="24"
              cy="24"
              r="18"
              fill="none"
              stroke={rank.color}
              strokeWidth="1"
              strokeDasharray="2 4"
              strokeOpacity="0.6"
            />
          </motion.svg>
        )}

        {/* Inner Emblem Core */}
        <div
          style={{
            borderColor: `${rank.color}66`,
            backgroundColor: 'rgba(10, 8, 16, 0.72)',
            color: rank.color,
          }}
          className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border text-lg shadow-inner"
        >
          {rank.emblem}
        </div>
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-1.5">
          <p className="font-mono text-[10px] font-semibold tracking-wider text-white/70 uppercase">
            Ascension Seal
          </p>
          {isApex && (
            <span
              style={{ color: rank.color, borderColor: `${rank.color}55` }}
              className="rounded border px-1 py-0.2 font-mono text-[8px] font-bold uppercase"
            >
              Apex
            </span>
          )}
        </div>
        <p
          style={{ color: rank.color }}
          className="font-display text-base font-bold leading-tight whitespace-nowrap"
        >
          {rank.name}
        </p>
      </div>
    </motion.div>
  );
}
