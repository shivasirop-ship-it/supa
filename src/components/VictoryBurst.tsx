import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface VictoryBurstProps {
  /** Incrementing integer that triggers a one-shot micro-particle burst when > 0 */
  triggerKey: number;
  /** 'gold' for Level-Up celebrations, 'ember' for Territory Captures */
  tone?: 'gold' | 'ember';
  className?: string;
}

interface BurstParticle {
  id: number;
  angleDeg: number;
  distance: number;
  size: number;
  rotate: number;
  delay: number;
  shape: 'diamond' | 'spark' | 'dot';
  colorIndex: 0 | 1 | 2;
}

const BURST_PARTICLES: BurstParticle[] = [
  { id: 0, angleDeg: -90, distance: 84, size: 10, rotate: 45, delay: 0, shape: 'spark', colorIndex: 0 },
  { id: 1, angleDeg: -68, distance: 108, size: 7, rotate: 20, delay: 0.02, shape: 'diamond', colorIndex: 1 },
  { id: 2, angleDeg: -45, distance: 92, size: 9, rotate: 60, delay: 0.03, shape: 'spark', colorIndex: 2 },
  { id: 3, angleDeg: -22, distance: 118, size: 6, rotate: 15, delay: 0.01, shape: 'dot', colorIndex: 0 },
  { id: 4, angleDeg: 0, distance: 98, size: 9, rotate: 45, delay: 0.04, shape: 'diamond', colorIndex: 1 },
  { id: 5, angleDeg: 24, distance: 112, size: 7, rotate: -30, delay: 0.02, shape: 'spark', colorIndex: 0 },
  { id: 6, angleDeg: 48, distance: 82, size: 6, rotate: 25, delay: 0.05, shape: 'dot', colorIndex: 2 },
  { id: 7, angleDeg: 74, distance: 66, size: 8, rotate: 40, delay: 0.03, shape: 'diamond', colorIndex: 1 },
  { id: 8, angleDeg: 105, distance: 64, size: 7, rotate: -20, delay: 0.02, shape: 'dot', colorIndex: 0 },
  { id: 9, angleDeg: 135, distance: 86, size: 9, rotate: 50, delay: 0.04, shape: 'spark', colorIndex: 2 },
  { id: 10, angleDeg: 160, distance: 110, size: 7, rotate: 10, delay: 0.01, shape: 'diamond', colorIndex: 1 },
  { id: 11, angleDeg: 185, distance: 96, size: 8, rotate: -45, delay: 0.03, shape: 'spark', colorIndex: 0 },
  { id: 12, angleDeg: 210, distance: 116, size: 6, rotate: 35, delay: 0.02, shape: 'dot', colorIndex: 2 },
  { id: 13, angleDeg: 236, distance: 90, size: 10, rotate: 45, delay: 0.04, shape: 'diamond', colorIndex: 0 },
  { id: 14, angleDeg: 256, distance: 114, size: 8, rotate: -15, delay: 0.01, shape: 'spark', colorIndex: 1 },
  { id: 15, angleDeg: -115, distance: 62, size: 5, rotate: 30, delay: 0.05, shape: 'dot', colorIndex: 1 },
  { id: 16, angleDeg: -10, distance: 68, size: 6, rotate: 15, delay: 0.04, shape: 'diamond', colorIndex: 2 },
  { id: 17, angleDeg: 195, distance: 66, size: 5, rotate: -35, delay: 0.05, shape: 'dot', colorIndex: 1 },
];

const PALETTES: Record<'gold' | 'ember', [string, string, string]> = {
  gold: ['#f8e6a0', '#d4af37', '#fde047'],
  ember: ['#f5dc82', '#f97316', '#ef4444'],
};

export function VictoryBurst({
  triggerKey,
  tone = 'gold',
  className = '',
}: VictoryBurstProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeKey, setActiveKey] = useState<number | null>(null);

  useEffect(() => {
    if (triggerKey <= 0 || prefersReducedMotion) return;
    setActiveKey(triggerKey);
    const timer = window.setTimeout(() => {
      setActiveKey((prev) => (prev === triggerKey ? null : prev));
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [triggerKey, prefersReducedMotion]);

  if (prefersReducedMotion || activeKey === null) return null;

  const palette = PALETTES[tone];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible select-none ${className}`}
    >
      <AnimatePresence mode="popLayout">
        <motion.div
          key={activeKey}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="relative h-0 w-0"
        >
          {/* Expanding inner halo ring (GPU transform + opacity only) */}
          <motion.span
            initial={{ scale: 0.25, opacity: 0.75 }}
            animate={{ scale: 2.35, opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            style={{ borderColor: palette[0] }}
            className="absolute -left-10 -top-10 h-20 w-20 rounded-full border-2"
          />

          {BURST_PARTICLES.map((p) => {
            const rad = (p.angleDeg * Math.PI) / 180;
            const targetX = Math.round(Math.cos(rad) * p.distance);
            const targetY = Math.round(Math.sin(rad) * p.distance);
            const color = palette[p.colorIndex];

            return (
              <motion.span
                key={p.id}
                initial={{
                  x: 0,
                  y: 0,
                  scale: 0.2,
                  rotate: 0,
                  opacity: 0.98,
                }}
                animate={{
                  x: targetX,
                  y: targetY,
                  scale: [0.2, 1.15, 0.45],
                  rotate: p.rotate,
                  opacity: [0.98, 1, 0],
                }}
                transition={{
                  duration: 0.85,
                  delay: p.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  marginLeft: -p.size / 2,
                  marginTop: -p.size / 2,
                  width: p.size,
                  height: p.size,
                }}
                className="absolute left-0 top-0 block"
              >
                {p.shape === 'spark' ? (
                  <svg
                    viewBox="0 0 16 16"
                    width={p.size}
                    height={p.size}
                    fill="none"
                  >
                    <path
                      d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2L8 0Z"
                      fill={color}
                    />
                  </svg>
                ) : p.shape === 'diamond' ? (
                  <svg
                    viewBox="0 0 12 12"
                    width={p.size}
                    height={p.size}
                    fill="none"
                  >
                    <polygon points="6,0 12,6 6,12 0,6" fill={color} />
                  </svg>
                ) : (
                  <span
                    style={{ backgroundColor: color }}
                    className="block h-full w-full rounded-full"
                  />
                )}
              </motion.span>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
