import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Castle,
  Clock,
  Compass,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { DqrUser, Territory } from '../types';
import {
  computeTerritoryDefenseStats,
  DethroneAlert,
  getFastestTerritoryRecord,
} from '../utils/territoryHelpers';
import { useClubTheme } from '../utils/clubTheme';

interface TerritoryConstellationMapProps {
  territories: Territory[];
  currentUser: DqrUser;
  dethroneAlerts: DethroneAlert[];
  onInspectTerritory: (territory: Territory) => void;
  onStartQuiz: (territory: Territory, practice?: boolean) => void;
}

const FACTION_PALETTE = [
  { name: 'Imperial Gold', hex: '#d4af37', soft: 'rgba(212,175,55,0.22)' },
  { name: 'Crimson Ember', hex: '#f43f5e', soft: 'rgba(244,63,94,0.22)' },
  { name: 'Astral Sapphire', hex: '#38bdf8', soft: 'rgba(56,189,248,0.22)' },
  { name: 'Sylvan Emerald', hex: '#10b981', soft: 'rgba(16,185,129,0.22)' },
  { name: 'Royal Amethyst', hex: '#a78bfa', soft: 'rgba(167,139,250,0.22)' },
  { name: 'Solar Amber', hex: '#f59e0b', soft: 'rgba(245,158,11,0.22)' },
  { name: 'Celadon Teal', hex: '#2dd4bf', soft: 'rgba(45,212,191,0.22)' },
  { name: 'Rose Quartz', hex: '#fb7185', soft: 'rgba(251,113,133,0.22)' },
];

const UNCLAIMED_FACTION = {
  name: 'Unclaimed Frontier',
  hex: '#94a3b8',
  soft: 'rgba(148,163,184,0.18)',
};

// Precomputed sacred constellation coordinates inside 900x560 viewBox
const HEX_POSITIONS = [
  { x: 450, y: 84 },
  { x: 720, y: 185 },
  { x: 705, y: 390 },
  { x: 450, y: 476 },
  { x: 195, y: 390 },
  { x: 180, y: 185 },
];

function getNodePosition(index: number, total: number): { x: number; y: number } {
  if (total === 6 && index < HEX_POSITIONS.length) {
    return HEX_POSITIONS[index];
  }
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(1, total);
  const rx = 285;
  const ry = 196;
  return {
    x: 450 + Math.cos(angle) * rx,
    y: 280 + Math.sin(angle) * ry,
  };
}

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TerritoryConstellationMap({
  territories,
  currentUser,
  dethroneAlerts,
  onInspectTerritory,
  onStartQuiz,
}: TerritoryConstellationMapProps) {
  const { theme } = useClubTheme();
  const shouldReduceMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>(
    territories[0]?.id || ''
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [highlightedHolderId, setHighlightedHolderId] = useState<string | null>(
    null
  );

  // Assign deterministic faction colors to active territory holders
  const factionByHolder = useMemo(() => {
    const map = new Map<
      string,
      {
        holderId: string;
        holderName: string;
        color: { name: string; hex: string; soft: string };
        count: number;
      }
    >();
    let colorIdx = 0;
    for (const ter of territories) {
      if (!ter.currentHolderUserId || !ter.currentHolderName) continue;
      const existing = map.get(ter.currentHolderUserId);
      if (existing) {
        existing.count += 1;
      } else {
        const isCurrent = ter.currentHolderUserId === currentUser.id;
        const chosen = isCurrent
          ? FACTION_PALETTE[0]
          : FACTION_PALETTE[(colorIdx % (FACTION_PALETTE.length - 1)) + 1];
        if (!isCurrent) colorIdx += 1;
        map.set(ter.currentHolderUserId, {
          holderId: ter.currentHolderUserId,
          holderName: ter.currentHolderName,
          color: chosen,
          count: 1,
        });
      }
    }
    return map;
  }, [territories, currentUser.id]);

  const nodes = useMemo(() => {
    return territories.map((ter, idx) => {
      const pos = getNodePosition(idx, territories.length);
      const defense = computeTerritoryDefenseStats(ter);
      const isRecentlyDethroned = dethroneAlerts.some(
        (a) => a.territoryId === ter.id
      );
      const underSiege =
        Boolean(ter.currentHolderName) &&
        (isRecentlyDethroned ||
          (defense.defendedCount === 0 &&
            (ter.history.length > 1 || ter.attemptedUserIds.length >= 2)));
      const siegeState: 'siege' | 'defended' | 'open' | 'idle' = !ter.currentHolderName
        ? 'open'
        : underSiege
          ? 'siege'
          : defense.defendedCount >= 1
            ? 'defended'
            : 'idle';

      const faction = ter.currentHolderUserId
        ? factionByHolder.get(ter.currentHolderUserId)?.color ||
          FACTION_PALETTE[0]
        : UNCLAIMED_FACTION;

      return {
        ter,
        idx,
        x: pos.x,
        y: pos.y,
        leftPct: (pos.x / 900) * 100,
        topPct: (pos.y / 560) * 100,
        defense,
        siegeState,
        faction,
      };
    });
  }, [territories, dethroneAlerts, factionByHolder]);

  // Perimeter edges + cross-star ley lines + same-faction alliance conduits
  const allianceEdges = useMemo(() => {
    const edges: {
      key: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      hex: string;
      holderId: string;
    }[] = [];
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        if (
          a.ter.currentHolderUserId &&
          a.ter.currentHolderUserId === b.ter.currentHolderUserId
        ) {
          edges.push({
            key: `ally-${a.ter.id}-${b.ter.id}`,
            x1: a.x,
            y1: a.y,
            x2: b.x,
            y2: b.y,
            hex: a.faction.hex,
            holderId: a.ter.currentHolderUserId,
          });
        }
      }
    }
    return edges;
  }, [nodes]);

  const activeNode =
    nodes.find((n) => n.ter.id === (hoveredId || selectedId)) || nodes[0];
  const hoveredPreviewNode = hoveredId
    ? nodes.find((n) => n.ter.id === hoveredId) || null
    : null;
  const lockedNode = nodes.find((n) => n.ter.id === selectedId) || nodes[0];
  const displayNode = lockedNode;

  const starSeeds = useMemo(
    () =>
      Array.from({ length: 42 }, (_, idx) => ({
        id: idx,
        cx: ((idx * 173 + 41) % 860) + 20,
        cy: ((idx * 109 + 29) % 520) + 20,
        r: idx % 5 === 0 ? 1.7 : idx % 2 === 0 ? 1.15 : 0.75,
        delay: (idx % 7) * 0.45,
      })),
    []
  );

  const canvasSurfaceClass =
    theme.id === 'apple'
      ? 'border-[#d2d2d7] bg-[#111113] text-[#ffffff] shadow-[0_24px_60px_rgba(0,0,0,0.12)]'
      : theme.id === 'chesscom'
        ? 'border-[#81b64c]/35 bg-gradient-to-br from-[#262522] via-[#21201d] to-[#1a1917] text-[#ffffff] shadow-[0_24px_65px_rgba(0,0,0,0.55)]'
        : theme.isLight
          ? 'border-[#9a6b16]/35 bg-gradient-to-br from-[#182132] via-[#121928] to-[#0b101b] text-[#f4f1ea] shadow-[0_24px_65px_rgba(45,32,12,0.22)]'
          : theme.id === 'emerald'
            ? 'border-[#34d399]/35 bg-gradient-to-br from-[#061c15] via-[#071813] to-[#040d0a] text-[#eef6f1] shadow-[0_24px_65px_rgba(2,20,14,0.7)]'
            : 'border-[#d4af37]/35 bg-gradient-to-br from-[#0d1220] via-[#090c16] to-[#06080f] text-[#f4f1ea] shadow-[0_24px_65px_rgba(0,0,0,0.75)]';

  const inspectorSurfaceClass =
    theme.id === 'apple'
      ? 'border-[#d2d2d7] bg-[#ffffff] text-[#1d1d1f] shadow-[0_12px_36px_rgba(0,0,0,0.06)]'
      : theme.id === 'chesscom'
        ? 'border-white/15 bg-[#262522] text-[#ffffff] shadow-[0_20px_50px_rgba(0,0,0,0.48)]'
        : theme.isLight
          ? 'border-[#9a6b16]/35 bg-[#fcf8ef] text-[#1f1810] shadow-[0_18px_45px_rgba(48,34,12,0.12)]'
          : theme.id === 'emerald'
            ? 'border-[#34d399]/30 bg-[#082018] text-[#eef6f1] shadow-[0_20px_50px_rgba(0,0,0,0.55)]'
            : 'border-[#d4af37]/35 bg-[#0d111d] text-[#f4f1ea] shadow-[0_20px_50px_rgba(0,0,0,0.65)]';

  const selectedFastest = displayNode
    ? getFastestTerritoryRecord(displayNode.ter)
    : null;
  const selectedAttempted = displayNode
    ? displayNode.ter.attemptedUserIds.includes(currentUser.id)
    : false;
  const selectedIsHolder = displayNode
    ? displayNode.ter.currentHolderUserId === currentUser.id
    : false;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* ================= CONSTELLATION CANVAS ================= */}
        <div
          className={`relative overflow-hidden rounded-3xl border p-4 sm:p-5 lg:col-span-8 ${canvasSurfaceClass}`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#f5dc82] uppercase">
                Celestial Dominion Atlas
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                Select any citadel node to inspect siege status, faction links &
                challenge controls.
              </p>
            </div>
            {highlightedHolderId && (
              <button
                type="button"
                onClick={() => setHighlightedHolderId(null)}
                className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                Show All Factions
              </button>
            )}
          </div>

          <div className="relative mx-auto aspect-[900/560] w-full min-h-[340px] select-none overflow-hidden rounded-2xl border border-white/10 bg-[#050811]/75">
            {/* SVG Starfield, Astrolabe Rings, Compass & Animated Ley Lines */}
            <svg
              viewBox="0 0 900 560"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <radialGradient id="nexusGlow" cx="50%" cy="50%" r="50%">
                  <stop
                    offset="0%"
                    stopColor={
                      theme.id === 'emerald' ? '#34d399' : '#d4af37'
                    }
                    stopOpacity="0.28"
                  />
                  <stop
                    offset="60%"
                    stopColor={
                      theme.id === 'emerald' ? '#10b981' : '#d4af37'
                    }
                    stopOpacity="0.06"
                  />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
              </defs>

              <circle cx="450" cy="280" r="245" fill="url(#nexusGlow)" />

              {/* Twinkling Starfield */}
              {starSeeds.map((star) => (
                <motion.circle
                  key={star.id}
                  cx={star.cx}
                  cy={star.cy}
                  r={star.r}
                  fill="#f8fafc"
                  animate={
                    shouldReduceMotion
                      ? { opacity: 0.45 }
                      : { opacity: [0.18, 0.72, 0.18] }
                  }
                  transition={
                    shouldReduceMotion
                      ? undefined
                      : {
                          duration: 3.4 + (star.id % 3),
                          delay: star.delay,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                  }
                />
              ))}

              {/* Concentric Astrolabe Rings */}
              <circle
                cx="450"
                cy="280"
                r="230"
                fill="none"
                stroke="#d4af37"
                strokeOpacity="0.14"
                strokeWidth="1"
                strokeDasharray="4 7"
              />
              <circle
                cx="450"
                cy="280"
                r="142"
                fill="none"
                stroke={theme.id === 'emerald' ? '#34d399' : '#d4af37'}
                strokeOpacity="0.18"
                strokeWidth="1"
              />
              <circle
                cx="450"
                cy="280"
                r="42"
                fill="none"
                stroke="#f5dc82"
                strokeOpacity="0.26"
                strokeWidth="1.2"
                strokeDasharray="3 5"
              />

              {/* Cardinal Compass Ticks */}
              <text
                x="450"
                y="24"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="10"
                fontFamily="monospace"
                letterSpacing="2"
              >
                N
              </text>
              <text
                x="450"
                y="546"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="10"
                fontFamily="monospace"
                letterSpacing="2"
              >
                S
              </text>
              <text
                x="24"
                y="284"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="10"
                fontFamily="monospace"
              >
                W
              </text>
              <text
                x="876"
                y="284"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="10"
                fontFamily="monospace"
              >
                E
              </text>

              {/* Perimeter Constellation Ring Between Adjacent Landmarks */}
              {nodes.map((node, i) => {
                const next = nodes[(i + 1) % nodes.length];
                if (!next) return null;
                return (
                  <line
                    key={`ring-${node.ter.id}-${next.ter.id}`}
                    x1={node.x}
                    y1={node.y}
                    x2={next.x}
                    y2={next.y}
                    stroke="#94a3b8"
                    strokeOpacity="0.22"
                    strokeWidth="1.2"
                    strokeDasharray="5 6"
                  />
                );
              })}

              {/* Radial Ley Lines From Center Nexus to Each Citadel */}
              {nodes.map((node) => {
                const isActive =
                  activeNode?.ter.id === node.ter.id ||
                  (highlightedHolderId &&
                    node.ter.currentHolderUserId === highlightedHolderId);
                return (
                  <g key={`spoke-${node.ter.id}`}>
                    <line
                      x1="450"
                      y1="280"
                      x2={node.x}
                      y2={node.y}
                      stroke={node.faction.hex}
                      strokeOpacity={isActive ? 0.65 : 0.22}
                      strokeWidth={isActive ? 2 : 1.1}
                    />
                    {/* Traveling Pulse Along Ley Line */}
                    {!shouldReduceMotion && (
                      <motion.circle
                        r={isActive ? 3.4 : 2.2}
                        fill={node.faction.hex}
                        animate={{
                          cx: [450, node.x],
                          cy: [280, node.y],
                          opacity: [0, 0.95, 0],
                        }}
                        transition={{
                          duration: node.siegeState === 'siege' ? 2.1 : 3.6,
                          delay: node.idx * 0.45,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                    )}

                    {/* Concentric Capture-Wave & Siege Ripples Around Node */}
                    {(node.ter.currentHolderUserId || isActive) &&
                      !shouldReduceMotion && (
                        <>
                          <motion.circle
                            cx={node.x}
                            cy={node.y}
                            fill="none"
                            stroke={
                              node.siegeState === 'siege'
                                ? '#f43f5e'
                                : node.faction.hex
                            }
                            strokeWidth={isActive ? 1.8 : 1.1}
                            initial={{ r: 22, opacity: 0.65 }}
                            animate={{
                              r: isActive ? [22, 54] : [22, 42],
                              opacity: [isActive ? 0.65 : 0.35, 0],
                            }}
                            transition={{
                              duration: node.siegeState === 'siege' ? 1.8 : 3.1,
                              delay: node.idx * 0.35,
                              repeat: Infinity,
                              ease: 'easeOut',
                            }}
                          />
                          {isActive && (
                            <motion.circle
                              cx={node.x}
                              cy={node.y}
                              fill="none"
                              stroke={
                                node.siegeState === 'siege'
                                  ? '#fda4af'
                                  : '#fde68a'
                              }
                              strokeWidth="1.2"
                              initial={{ r: 22, opacity: 0.55 }}
                              animate={{
                                r: [22, 54],
                                opacity: [0.55, 0],
                              }}
                              transition={{
                                duration: node.siegeState === 'siege' ? 1.8 : 3.1,
                                delay:
                                  (node.siegeState === 'siege' ? 0.9 : 1.55) +
                                  node.idx * 0.35,
                                repeat: Infinity,
                                ease: 'easeOut',
                              }}
                            />
                          )}
                        </>
                      )}
                  </g>
                );
              })}

              {/* Same-Sovereign Faction Alliance Beams */}
              {allianceEdges.map((edge) => {
                const dimmed =
                  highlightedHolderId &&
                  highlightedHolderId !== edge.holderId;
                return (
                  <motion.line
                    key={edge.key}
                    x1={edge.x1}
                    y1={edge.y1}
                    x2={edge.x2}
                    y2={edge.y2}
                    stroke={edge.hex}
                    strokeOpacity={dimmed ? 0.12 : 0.78}
                    strokeWidth={dimmed ? 1.5 : 2.6}
                    strokeDasharray="8 6"
                    animate={
                      shouldReduceMotion ? undefined : { strokeDashoffset: [0, -28] }
                    }
                    transition={
                      shouldReduceMotion
                        ? undefined
                        : {
                            duration: 1.8,
                            repeat: Infinity,
                            ease: 'linear',
                          }
                    }
                  />
                );
              })}

              {/* Central Sovereign Nexus Emblem */}
              <g>
                <circle
                  cx="450"
                  cy="280"
                  r="24"
                  fill="#0b101d"
                  stroke={theme.id === 'emerald' ? '#34d399' : '#d4af37'}
                  strokeWidth="1.5"
                />
                <text
                  x="450"
                  y="277"
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  DQR
                </text>
                <text
                  x="450"
                  y="289"
                  textAnchor="middle"
                  fill={theme.id === 'emerald' ? '#6ee7b7' : '#f5dc82'}
                  fontSize="7"
                  fontFamily="monospace"
                >
                  NEXUS
                </text>
              </g>
            </svg>

            {/* Interactive Citadel Nodes Overlay */}
            {nodes.map((node) => {
              const isSelected = displayNode?.ter.id === node.ter.id;
              const isDimmed =
                highlightedHolderId !== null &&
                node.ter.currentHolderUserId !== highlightedHolderId;
              const Icon =
                node.ter.iconType === 'observatory'
                  ? Sparkles
                  : node.ter.iconType === 'sanctum'
                    ? Crown
                    : node.ter.iconType === 'spire'
                      ? Flame
                      : node.ter.iconType === 'vault'
                        ? Shield
                        : Castle;

              const siegeRingColor =
                node.siegeState === 'siege'
                  ? '#f43f5e'
                  : node.siegeState === 'defended'
                    ? '#d4af37'
                    : node.faction.hex;

              return (
                <button
                  key={node.ter.id}
                  type="button"
                  onClick={() => setSelectedId(node.ter.id)}
                  onMouseEnter={() => setHoveredId(node.ter.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(node.ter.id)}
                  onBlur={() => setHoveredId(null)}
                  style={{
                    left: `${node.leftPct}%`,
                    top: `${node.topPct}%`,
                  }}
                  className={`group absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#f5dc82] cursor-pointer ${
                    isDimmed ? 'opacity-35 scale-95' : 'opacity-100'
                  } ${isSelected ? 'scale-110 z-20' : 'hover:scale-105'}`}
                >
                  {/* Node Orbital Crest */}
                  <div className="relative flex h-12 w-12 items-center justify-center sm:h-14 sm:w-14">
                    {/* Siege/Faction Halo */}
                    <span
                      style={{
                        backgroundColor: node.faction.hex,
                        opacity: isSelected ? 0.36 : 0.18,
                      }}
                      className="pointer-events-none absolute -inset-1 rounded-full blur-md transition-opacity group-hover:opacity-40"
                    />
                    {/* Rotating Siege Ring */}
                    <motion.svg
                      viewBox="0 0 64 64"
                      aria-hidden="true"
                      animate={shouldReduceMotion ? undefined : { rotate: 360 }}
                      transition={
                        shouldReduceMotion
                          ? undefined
                          : {
                              duration: node.siegeState === 'siege' ? 10 : 22,
                              repeat: Infinity,
                              ease: 'linear',
                            }
                      }
                      className="pointer-events-none absolute -inset-1 h-[calc(100%+8px)] w-[calc(100%+8px)]"
                    >
                      <circle
                        cx="32"
                        cy="32"
                        r="29"
                        fill="none"
                        stroke={siegeRingColor}
                        strokeWidth={isSelected ? '2.2' : '1.4'}
                        strokeDasharray={
                          node.siegeState === 'siege'
                            ? '6 3 2 3'
                            : node.siegeState === 'open'
                              ? '4 6'
                              : '12 4'
                        }
                      />
                    </motion.svg>

                    {node.ter.customIconUrl ? (
                      <img
                        src={node.ter.customIconUrl}
                        alt={node.ter.name}
                        referrerPolicy="no-referrer"
                        style={{
                          borderColor: isSelected
                            ? '#fde68a'
                            : node.faction.hex,
                        }}
                        className="relative z-10 h-10 w-10 rounded-full border-2 object-cover shadow-lg sm:h-11 sm:w-11"
                      />
                    ) : (
                      <div
                        style={{
                          borderColor: isSelected
                            ? '#fde68a'
                            : node.faction.hex,
                          color: node.faction.hex,
                        }}
                        className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 bg-[#0b101d] shadow-lg sm:h-11 sm:w-11"
                      >
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                    )}

                    {/* Siege Status Corner Glyph */}
                    {node.siegeState === 'siege' && (
                      <span
                        title="Under Siege"
                        className="absolute -top-0.5 -right-0.5 z-20 flex h-4 w-4 items-center justify-center rounded-full border border-rose-300 bg-rose-600 text-white shadow"
                      >
                        <Flame className="h-2.5 w-2.5" />
                      </span>
                    )}
                    {node.siegeState === 'defended' && (
                      <span
                        title={`Defended ×${node.defense.defendedCount}`}
                        className="absolute -top-0.5 -right-0.5 z-20 flex h-4 w-4 items-center justify-center rounded-full border border-amber-200 bg-[#d4af37] text-[#08080a] shadow"
                      >
                        <Shield className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>

                  {/* Clean Star-Map Label (No Pill Clutter) */}
                  <div
                    className={`mt-1.5 max-w-[126px] rounded-lg border px-2 py-1 backdrop-blur-sm transition-colors ${
                      isSelected
                        ? 'border-[#fde68a]/80 bg-[#0b101d]/95 text-white shadow-lg'
                        : 'border-white/15 bg-[#070b14]/85 text-slate-200 group-hover:border-white/35'
                    }`}
                  >
                    <p className="truncate font-display text-[11px] font-bold leading-tight sm:text-xs">
                      {node.ter.name}
                    </p>
                    <p
                      style={{ color: node.faction.hex }}
                      className="mt-0.5 truncate font-mono text-[9px] font-semibold"
                    >
                      {node.ter.currentHolderName
                        ? `${node.ter.currentHolderName} · ${node.ter.highestScore}/${node.ter.questions.length}`
                        : 'Open Frontier'}
                    </p>
                  </div>
                </button>
              );
            })}

            {/* Instant Hover / Keyboard-Focus Telemetry Preview HUD */}
            <AnimatePresence>
              {hoveredPreviewNode && (() => {
                const fastest = getFastestTerritoryRecord(hoveredPreviewNode.ter);
                const attempted = hoveredPreviewNode.ter.attemptedUserIds.includes(
                  currentUser.id
                );
                const holding =
                  hoveredPreviewNode.ter.currentHolderUserId === currentUser.id;
                const statusLabel = holding
                  ? 'You Hold Citadel'
                  : attempted
                    ? 'Cooldown Active'
                    : 'Open to Challenge';
                return (
                  <motion.div
                    key={hoveredPreviewNode.ter.id}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    transition={{ duration: 0.15 }}
                    className="pointer-events-none absolute bottom-3 left-3 right-3 z-30 hidden sm:flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/20 bg-[#060913]/92 px-3.5 py-2 text-xs text-slate-100 shadow-2xl backdrop-blur-md"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        style={{ backgroundColor: hoveredPreviewNode.faction.hex }}
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-display font-bold text-white">
                            {hoveredPreviewNode.ter.name}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {hoveredPreviewNode.ter.code}
                          </span>
                          {hoveredPreviewNode.defense.defendedCount >= 1 && (
                            <span className="rounded border border-amber-300/40 bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                              Defended ×{hoveredPreviewNode.defense.defendedCount}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] text-slate-300">
                          Holder:{' '}
                          <strong className="text-white">
                            {hoveredPreviewNode.ter.currentHolderName || 'Unclaimed Frontier'}
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
                      <span className="inline-flex items-center gap-1 text-[#fde68a]">
                        <Trophy className="h-3.5 w-3.5" />
                        {hoveredPreviewNode.ter.highestScore}/
                        {hoveredPreviewNode.ter.questions.length}
                      </span>
                      {fastest && (
                        <span className="inline-flex items-center gap-1 text-sky-300">
                          <Zap className="h-3.5 w-3.5" />
                          {formatDuration(fastest.completionSeconds)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <Clock className="h-3.5 w-3.5" />
                        {hoveredPreviewNode.ter.durationMinutes}m
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          holding
                            ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                            : attempted
                              ? 'border-slate-500/45 bg-slate-700/40 text-slate-300'
                              : 'border-[#f5dc82]/50 bg-[#d4af37]/20 text-[#fde68a]'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                  </motion.div>
                );
              })()}
            </AnimatePresence>
          </div>

          {/* Sovereign Faction Legend Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Sovereign Factions:
              </span>
              {Array.from(factionByHolder.values()).map((fac) => {
                const activeFilter = highlightedHolderId === fac.holderId;
                return (
                  <button
                    key={fac.holderId}
                    type="button"
                    onClick={() =>
                      setHighlightedHolderId((prev) =>
                        prev === fac.holderId ? null : fac.holderId
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                      activeFilter
                        ? 'border-white/60 bg-white/15 text-white'
                        : 'border-white/15 bg-black/30 text-slate-300 hover:border-white/35'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: fac.color.hex }}
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                    />
                    <span className="truncate max-w-[110px]">
                      {fac.holderName}
                    </span>
                    <span className="font-mono text-[10px] opacity-75">
                      ({fac.count})
                    </span>
                  </button>
                );
              })}
              {nodes.some((n) => !n.ter.currentHolderUserId) && (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span
                    style={{ backgroundColor: UNCLAIMED_FACTION.hex }}
                    className="h-2 w-2 rounded-full"
                  />
                  <span>Open Frontier</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1 text-rose-300">
                <Flame className="h-3 w-3" /> Under Siege
              </span>
              <span className="inline-flex items-center gap-1 text-[#fde68a]">
                <Shield className="h-3 w-3" /> Defended
              </span>
            </div>
          </div>
        </div>

        {/* ================= TACTICAL CITADEL INSPECTOR ================= */}
        {displayNode && (
          <div
            className={`flex flex-col justify-between rounded-3xl border p-6 lg:col-span-4 ${inspectorSurfaceClass}`}
          >
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-current/10 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider">
                    <span
                      style={{ color: displayNode.faction.hex }}
                      className="inline-flex items-center gap-1"
                    >
                      {displayNode.siegeState === 'siege' ? (
                        <Flame className="h-3.5 w-3.5" />
                      ) : displayNode.siegeState === 'defended' ? (
                        <Shield className="h-3.5 w-3.5" />
                      ) : (
                        <Compass className="h-3.5 w-3.5" />
                      )}
                      {displayNode.siegeState === 'siege'
                        ? 'Under Siege'
                        : displayNode.siegeState === 'defended'
                          ? `Defended ×${displayNode.defense.defendedCount}`
                          : displayNode.siegeState === 'open'
                            ? 'Open Frontier'
                            : 'Idle Garrison'}
                    </span>
                    <span className="opacity-45">·</span>
                    <span className="opacity-70">{displayNode.ter.code}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-2xl font-bold leading-tight">
                    {displayNode.ter.name}
                  </h2>
                </div>
                <span
                  style={{
                    backgroundColor: displayNode.faction.soft,
                    borderColor: displayNode.faction.hex,
                    color: displayNode.faction.hex,
                  }}
                  className="shrink-0 rounded-xl border px-2.5 py-1 font-mono text-[11px] font-bold"
                >
                  100 PWR
                </span>
              </div>

              <p className={`mt-4 text-xs leading-relaxed ${theme.bodyTextClass}`}>
                {displayNode.ter.description}
              </p>

              {/* Telemetry Grid */}
              <div
                className={`mt-5 grid grid-cols-2 gap-3 rounded-2xl border p-4 text-xs ${theme.cardAltClass}`}
              >
                <div>
                  <span className={`text-[11px] ${theme.mutedTextClass}`}>
                    Current Sovereign
                  </span>
                  <p className="mt-0.5 flex items-center gap-1.5 font-semibold truncate">
                    <span
                      style={{ backgroundColor: displayNode.faction.hex }}
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                    />
                    <span className="truncate">
                      {displayNode.ter.currentHolderName || 'Unclaimed'}
                    </span>
                  </p>
                </div>
                <div>
                  <span className={`text-[11px] ${theme.mutedTextClass}`}>
                    Score to Beat
                  </span>
                  <p
                    className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${theme.accentTextClass}`}
                  >
                    {displayNode.ter.highestScore}/
                    {displayNode.ter.questions.length}
                  </p>
                </div>
                <div>
                  <span className={`text-[11px] ${theme.mutedTextClass}`}>
                    Captured On
                  </span>
                  <p className="mt-0.5 font-mono text-[11px]">
                    {displayNode.ter.wonOn || '—'}
                  </p>
                </div>
                <div>
                  <span className={`text-[11px] ${theme.mutedTextClass}`}>
                    Quiz Timer
                  </span>
                  <p className="mt-0.5 font-mono text-[11px]">
                    {displayNode.ter.durationMinutes} min ·{' '}
                    {displayNode.ter.questions.length} Qs
                  </p>
                </div>

                {selectedFastest && (
                  <div className="col-span-2 border-t border-current/10 pt-2.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-sky-400">
                      <Zap className="h-3.5 w-3.5" />
                      Speed Record: {formatDuration(selectedFastest.completionSeconds)}
                    </span>
                    <span className="truncate opacity-80">
                      {selectedFastest.holderName}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Tactical Actions */}
            <div className="mt-6 space-y-2.5">
              {selectedIsHolder ? (
                <div
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold ${theme.secondaryCtaClass}`}
                >
                  <Shield className="h-4 w-4" />
                  <span>You Hold This Citadel</span>
                </div>
              ) : selectedAttempted ? (
                <div
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium opacity-75 ${theme.cardAltClass}`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Cooldown Active (Attempt Used)</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onStartQuiz(displayNode.ter, false)}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-transform hover:-translate-y-0.5 cursor-pointer ${theme.primaryCtaClass}`}
                >
                  <Swords className="h-4 w-4" />
                  <span>Challenge Territory</span>
                </button>
              )}

              {(selectedIsHolder || selectedAttempted) &&
                displayNode.ter.questions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onStartQuiz(displayNode.ter, true)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors cursor-pointer ${theme.secondaryCtaClass}`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Practice & Review (Unranked)</span>
                  </button>
                )}

              <button
                type="button"
                onClick={() => onInspectTerritory(displayNode.ter)}
                className={`flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors cursor-pointer ${theme.cardAltClass}`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Inspect Full Ownership History</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
