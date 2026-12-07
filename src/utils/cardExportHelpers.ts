import {
  AvatarFrameItem,
  DqrUser,
  NewspaperEdition,
  QuizRecord,
  RankDef,
  ShowcaseBannerDef,
  ShowcasePatternId,
  ShowcaseStatKey,
  TitleItem,
} from '../types';

export interface ShowcaseStatDisplay {
  key: ShowcaseStatKey;
  label: string;
  value: string;
}

export interface PlayerMvpStreakInfo {
  playerKey: string;
  totalMvps: number;
  currentMvpStreak: number;
  bestMvpStreak: number;
  isTripleCrown: boolean;
}

export function resolveQuizMvp(quiz: QuizRecord): string | null {
  const players = (quiz.players || []).map((p) => p.trim()).filter(Boolean);
  if (players.length === 0) return null;

  if (quiz.mvpPlayer && quiz.mvpPlayer.trim()) {
    const explicit = quiz.mvpPlayer.trim();
    const matched = players.find(
      (p) => p.toLowerCase() === explicit.toLowerCase()
    );
    if (matched) return matched;
  }

  let bestPlayer = players[0];
  let bestScore = -1;

  for (const player of players) {
    let rating = quiz.rating || 8;
    if (quiz.playerRatings) {
      const exact = quiz.playerRatings[player];
      if (typeof exact === 'number' && !Number.isNaN(exact)) {
        rating = exact;
      } else {
        const lower = player.toLowerCase();
        for (const [k, v] of Object.entries(quiz.playerRatings)) {
          if (
            k.trim().toLowerCase() === lower &&
            typeof v === 'number' &&
            !Number.isNaN(v)
          ) {
            rating = v;
            break;
          }
        }
      }
    }
    if (rating > bestScore) {
      bestScore = rating;
      bestPlayer = player;
    }
  }

  return bestPlayer;
}

export function computeQuizMvpStreaks(
  quizzes: QuizRecord[]
): Record<string, PlayerMvpStreakInfo> {
  const ordered = [...quizzes].sort((a, b) => {
    const tA = a.createdAt || 0;
    const tB = b.createdAt || 0;
    return tA - tB;
  });

  const stats: Record<
    string,
    { totalMvps: number; running: number; best: number }
  > = {};

  for (const quiz of ordered) {
    const mvp = resolveQuizMvp(quiz);
    const mvpKey = mvp ? mvp.trim().toLowerCase() : null;
    const seenInQuiz = new Set<string>();

    for (const rawPlayer of quiz.players || []) {
      const pKey = rawPlayer.trim().toLowerCase();
      if (!pKey || seenInQuiz.has(pKey)) continue;
      seenInQuiz.add(pKey);

      if (!stats[pKey]) {
        stats[pKey] = { totalMvps: 0, running: 0, best: 0 };
      }

      if (mvpKey && pKey === mvpKey) {
        stats[pKey].totalMvps += 1;
        stats[pKey].running += 1;
        if (stats[pKey].running > stats[pKey].best) {
          stats[pKey].best = stats[pKey].running;
        }
      } else {
        stats[pKey].running = 0;
      }
    }
  }

  const out: Record<string, PlayerMvpStreakInfo> = {};
  for (const [k, s] of Object.entries(stats)) {
    out[k] = {
      playerKey: k,
      totalMvps: s.totalMvps,
      currentMvpStreak: s.running,
      bestMvpStreak: s.best,
      isTripleCrown: s.totalMvps >= 3 || s.best >= 3,
    };
  }
  return out;
}

function loadCorsSafeImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';

  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) {
    lines.push(line);
  }
  if (lines.length === maxLines && words.length > 0) {
    const last = lines[maxLines - 1];
    if (last.length > 3 && text.length > lines.join(' ').length) {
      lines[maxLines - 1] = `${last.slice(0, -1)}…`;
    }
  }
  return lines;
}

export async function downloadShowcaseCardPng(params: {
  user: DqrUser;
  rank: RankDef;
  title?: TitleItem;
  frame?: AvatarFrameItem | null;
  banner?: ShowcaseBannerDef | null;
  pattern: ShowcasePatternId;
  accentHex: string;
  levelProgressRatio: number;
  pinnedStats: ShowcaseStatDisplay[];
  achievementTitles: string[];
}): Promise<boolean> {
  try {
    const W = 920;
    const H = params.user.spotlightPin ? 644 : 590;
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.scale(scale, scale);

    // Background base
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    if (params.pattern === 'crimson-silk') {
      bgGrad.addColorStop(0, '#1A0B12');
      bgGrad.addColorStop(0.55, '#26111B');
      bgGrad.addColorStop(1, '#100B10');
    } else if (params.pattern === 'gold-lattice') {
      bgGrad.addColorStop(0, '#16120B');
      bgGrad.addColorStop(0.55, '#1D170E');
      bgGrad.addColorStop(1, '#0D0B09');
    } else {
      bgGrad.addColorStop(0, '#120D1A');
      bgGrad.addColorStop(0.55, '#1A1125');
      bgGrad.addColorStop(1, '#0B0810');
    }
    drawRoundedRect(ctx, 0, 0, W, H, 28);
    ctx.fillStyle = bgGrad;
    ctx.fill();

    // Custom Banner Header Band & Pattern Overlay
    ctx.save();
    drawRoundedRect(ctx, 0, 0, W, H, 28);
    ctx.clip();

    if (params.banner) {
      const banGrad = ctx.createLinearGradient(0, 0, W, 92);
      banGrad.addColorStop(0, params.banner.hexA);
      banGrad.addColorStop(0.6, params.banner.hexB);
      banGrad.addColorStop(1, params.banner.hexA);
      ctx.fillStyle = banGrad;
      ctx.fillRect(0, 0, W, 80);

      ctx.strokeStyle = `${params.banner.accentHex}66`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 80);
      ctx.lineTo(W, 80);
      ctx.stroke();
    }

    ctx.strokeStyle =
      params.pattern === 'gold-lattice'
        ? 'rgba(212, 175, 55, 0.11)'
        : params.pattern === 'crimson-silk'
          ? 'rgba(230, 57, 70, 0.12)'
          : 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let i = -H; i < W + H; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
      if (params.pattern !== 'crimson-silk') {
        ctx.beginPath();
        ctx.moveTo(i + H, 0);
        ctx.lineTo(i, H);
        ctx.stroke();
      }
    }

    // Glow halo
    const radial = ctx.createRadialGradient(W - 140, 80, 10, W - 140, 80, 320);
    radial.addColorStop(0, `${params.banner?.accentHex || params.accentHex}38`);
    radial.addColorStop(1, 'transparent');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Outer metallic border
    drawRoundedRect(ctx, 10, 10, W - 20, H - 20, 22);
    ctx.strokeStyle = `${params.banner?.accentHex || params.accentHex}85`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header badge
    ctx.fillStyle = params.banner?.accentHex || '#D4AF37';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(
      params.banner
        ? `DIJAN QUIZ RANKINGS · ${params.banner.name.toUpperCase()}`
        : 'DIJAN QUIZ RANKINGS · OFFICIAL MEMBER DOSSIER',
      44,
      50
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = params.rank.color || '#FDE68A';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(
      `${params.rank.emblem} ${params.rank.name.toUpperCase()}`,
      W - 44,
      50
    );
    ctx.textAlign = 'left';

    // Avatar + Circular XP Level Ring + Equipped Frame
    const cx = 128;
    const cy = 174;
    const radius = 64;

    if (params.frame) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
      ctx.strokeStyle = params.frame.ringColorHex;
      ctx.lineWidth = 5;
      ctx.shadowColor = params.frame.ringColorHex;
      ctx.shadowBlur = 18;
      ctx.stroke();
      ctx.restore();
    }

    // Level Progress Track
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Level Progress Active Arc
    const ratio = Math.max(0.05, Math.min(1, params.levelProgressRatio));
    ctx.beginPath();
    ctx.arc(
      cx,
      cy,
      radius + 4,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * ratio
    );
    ctx.strokeStyle = params.frame?.ringColorHex || params.accentHex;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Avatar circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#1E1236';
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    const img = params.user.photoUrl
      ? await loadCorsSafeImage(params.user.photoUrl)
      : null;
    if (img) {
      ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
    } else {
      ctx.fillStyle = '#FDE68A';
      ctx.font = 'bold 48px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(params.user.fullName.charAt(0).toUpperCase(), cx, cy + 2);
    }
    ctx.restore();

    // Name, Handle, Title, Bio
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(params.user.fullName, 224, 140);

    ctx.fillStyle = '#D4D4D8';
    ctx.font = '14px monospace';
    ctx.fillText(
      `@${params.user.username}  ·  Level ${params.user.level}  ·  Joined ${params.user.createdAt}`,
      224,
      166
    );

    if (params.title) {
      ctx.save();
      drawRoundedRect(ctx, 224, 180, 290, 32, 10);
      ctx.fillStyle = params.title.bgColor || '#24073B';
      ctx.fill();
      ctx.strokeStyle = params.title.borderColor || '#D4AF37';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = params.title.textColor || '#FDE68A';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`★ ${params.title.name}`, 238, 201);
      ctx.restore();
    }

    ctx.fillStyle = '#E5E7EB';
    ctx.font = 'italic 14px Georgia, serif';
    const bioLines = wrapCanvasText(
      ctx,
      params.user.tagline || params.user.bio || 'Focused on steady mastery.',
      640,
      2
    );
    bioLines.forEach((line, idx) => {
      ctx.fillText(line, 224, (params.title ? 236 : 206) + idx * 20);
    });

    // 3 Pinned Highlight Stats
    const statStartY = 286;
    const cardW = 266;
    const gap = 16;
    params.pinnedStats.slice(0, 3).forEach((stat, idx) => {
      const sx = 44 + idx * (cardW + gap);
      drawRoundedRect(ctx, sx, statStartY, cardW, 114, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = params.accentHex;
      ctx.font = 'bold 11px monospace';
      ctx.fillText(stat.label.toUpperCase(), sx + 18, statStartY + 34);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 30px monospace';
      ctx.fillText(stat.value, sx + 18, statStartY + 82);
    });

    // Achievements Bar
    drawRoundedRect(ctx, 44, 424, W - 88, 86, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
    ctx.stroke();

    ctx.fillStyle = '#D4AF37';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('EQUIPPED BADGES & HONORS', 62, 452);

    ctx.fillStyle = '#F5F2EB';
    ctx.font = '600 15px sans-serif';
    const achText =
      params.achievementTitles.length > 0
        ? params.achievementTitles.map((a) => `◆ ${a}`).join('     ')
        : 'Chasing Ascension Honors';
    ctx.fillText(achText, 62, 484);

    // Custom Motto Footer Marquee
    const motto = (params.user.mottoText || '').trim();
    if (motto) {
      drawRoundedRect(ctx, 44, 524, W - 88, 36, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.fillStyle = params.banner?.accentHex || '#FDE68A';
      ctx.font = 'italic 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`“${motto.slice(0, 72)}”`, W / 2, 547);
      ctx.textAlign = 'left';
    }

    // Custom Career Spotlight Pin
    if (params.user.spotlightPin) {
      const spY = motto ? 572 : 528;
      drawRoundedRect(ctx, 44, spY, W - 88, 48, 12);
      ctx.fillStyle = 'rgba(212, 175, 55, 0.1)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#F5DC82';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(
        params.user.spotlightPin.kind === 'territory'
          ? 'TERRITORY SPOTLIGHT'
          : 'CAREER SPOTLIGHT',
        62,
        spY + 19
      );
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText(
        `${params.user.spotlightPin.title}  ·  ${params.user.spotlightPin.subtitle}`.slice(
          0,
          76
        ),
        62,
        spY + 38
      );
    }

    // Download
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `dqr-card-${params.user.username}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export async function downloadNewspaperEditionPng(
  edition: NewspaperEdition
): Promise<boolean> {
  try {
    const W = 1040;
    const H = 1280;
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.scale(scale, scale);

    const paperBg = edition.paperBg || '#F4EFE4';
    const ink = edition.inkColor || '#171411';
    const accent = edition.accentColor || '#8A1C1C';

    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, W, H);

    // Outer & inner editorial frames
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.lineWidth = 1;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // Meta line
    ctx.fillStyle = ink;
    ctx.font = 'bold 12px monospace';
    ctx.fillText((edition.volumeLabel || 'EDITION').toUpperCase(), 52, 66);
    ctx.textAlign = 'right';
    ctx.fillText((edition.dateLabel || '').toUpperCase(), W - 52, 66);
    ctx.textAlign = 'left';

    // Masthead
    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText(edition.masthead || 'The DQR Chronicle', W / 2, 130);

    // Double rule
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(52, 152);
    ctx.lineTo(W - 52, 152);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(52, 159);
    ctx.lineTo(W - 52, 159);
    ctx.stroke();

    // Headline
    ctx.fillStyle = accent;
    ctx.font = 'bold 34px Georgia, serif';
    const headLines = wrapCanvasText(ctx, edition.headline, W - 120, 2);
    headLines.forEach((l, i) => ctx.fillText(l, W / 2, 206 + i * 42));

    const afterHeadlineY = 206 + headLines.length * 42 + 6;
    ctx.fillStyle = ink;
    ctx.font = 'italic 18px Georgia, serif';
    const subLines = wrapCanvasText(ctx, edition.subheadline, W - 140, 2);
    subLines.forEach((l, i) => ctx.fillText(l, W / 2, afterHeadlineY + i * 24));

    const contentTop = afterHeadlineY + subLines.length * 24 + 22;

    // Featured Image Box
    const imgBoxW = 540;
    const imgBoxH = 320;
    ctx.fillStyle = 'rgba(23,20,17,0.08)';
    ctx.fillRect(52, contentTop, imgBoxW, imgBoxH);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, contentTop, imgBoxW, imgBoxH);

    const img = edition.featuredImageUrl
      ? await loadCorsSafeImage(edition.featuredImageUrl)
      : null;
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(52, contentTop, imgBoxW, imgBoxH);
      ctx.clip();
      ctx.drawImage(img, 52, contentTop, imgBoxW, imgBoxH);
      ctx.restore();
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = 'bold 22px Georgia, serif';
      ctx.fillText('DIJAN QUIZ RANKINGS ARCHIVE', 52 + imgBoxW / 2, contentTop + 165);
    }

    // Sidebar Column
    ctx.textAlign = 'left';
    const sideX = 620;
    const sideW = W - sideX - 52;
    ctx.fillStyle = 'rgba(138, 28, 28, 0.07)';
    ctx.fillRect(sideX, contentTop, sideW, 420);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sideX, contentTop, sideW, 420);

    ctx.fillStyle = accent;
    ctx.font = 'bold 18px Georgia, serif';
    const sideHead = wrapCanvasText(ctx, edition.sideTitle || 'Briefs', sideW - 36, 2);
    sideHead.forEach((l, i) => ctx.fillText(l, sideX + 18, contentTop + 36 + i * 24));

    ctx.fillStyle = ink;
    ctx.font = '15px Georgia, serif';
    const sideLines = wrapCanvasText(ctx, edition.sideBody || '', sideW - 36, 12);
    sideLines.forEach((l, i) =>
      ctx.fillText(l, sideX + 18, contentTop + 98 + i * 24)
    );

    // Lead Story Under Image
    const leadTop = contentTop + imgBoxH + 34;
    ctx.fillStyle = accent;
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`BY ${(edition.leadAuthor || 'DQR EDITORIAL').toUpperCase()}`, 52, leadTop);

    ctx.fillStyle = ink;
    ctx.font = '16px Georgia, serif';
    const leadLines = wrapCanvasText(ctx, edition.leadBody || '', imgBoxW, 13);
    leadLines.forEach((l, i) => ctx.fillText(l, 52, leadTop + 28 + i * 25));

    // Quote Pullout Bottom
    const quoteTop = H - 200;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, quoteTop);
    ctx.lineTo(W - 52, quoteTop);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    ctx.font = 'italic 20px Georgia, serif';
    const quoteLines = wrapCanvasText(
      ctx,
      `"${edition.quoteText || ''}"`,
      W - 140,
      3
    );
    quoteLines.forEach((l, i) => ctx.fillText(l, W / 2, quoteTop + 44 + i * 28));

    ctx.fillStyle = accent;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(
      `— ${edition.quoteAuthor || 'DQR Archive'}`,
      W / 2,
      quoteTop + 44 + quoteLines.length * 28 + 14
    );

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `dqr-chronicle-${(edition.volumeLabel || 'edition')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export interface SeasonYearbookPayload {
  seasonLabel: string;
  fileSlug: string;
  totals: {
    quizzes: number;
    first: number;
    second: number;
    third: number;
    qualified: number;
    qualRate: number;
    podiumRate: number;
  };
  standingsTop: {
    rank: number;
    player: string;
    points: number;
    first: number;
    second: number;
    third: number;
    mvps: number;
    qualRate: number;
    isTripleCrown: boolean;
    bestStreak: number;
  }[];
  awards: {
    goldSovereign: string;
    clutchQualifier: string;
    podiumRegularity: string;
    mvpLeader: string;
  };
  topSynergies: {
    pair: string;
    podiums: number;
    wins: number;
    qualRate: number;
    shared: number;
  }[];
  highlights: {
    quizName: string;
    yearBS: string;
    position: string;
    host: string;
    mvp: string | null;
    rating: number;
  }[];
  photoUrls: string[];
}

export async function downloadSeasonYearbookPng(
  data: SeasonYearbookPayload
): Promise<boolean> {
  try {
    const W = 1600;
    const H = 2050;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Deep Academic Navy & Obsidian Cover
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#071324');
    bgGrad.addColorStop(0.45, '#09090d');
    bgGrad.addColorStop(1, '#140f08');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial spotlight
    const glow = ctx.createRadialGradient(W / 2, 220, 40, W / 2, 220, 680);
    glow.addColorStop(0, 'rgba(212, 175, 55, 0.2)');
    glow.addColorStop(1, 'rgba(212, 175, 55, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Double brass frame
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.strokeStyle = 'rgba(212,175,55,0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    // Header Masthead
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d4af37';
    ctx.font = '700 22px monospace';
    ctx.fillText('DISTRICT QUIZ ROYALE · OFFICIAL ARCHIVE EDITION', W / 2, 114);

    ctx.fillStyle = '#f8e6a0';
    ctx.font = '700 64px Georgia, serif';
    ctx.fillText(`${data.seasonLabel} Yearbook`, W / 2, 188, W - 180);

    // Gold separator rule
    ctx.strokeStyle = 'rgba(212,175,55,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, 222);
    ctx.lineTo(W - 140, 222);
    ctx.stroke();

    // Summary 6-tile Strip
    const stats = [
      { label: 'QUIZZES', value: String(data.totals.quizzes), color: '#ffffff' },
      { label: '1ST GOLD', value: String(data.totals.first), color: '#f8e6a0' },
      { label: '2ND SILVER', value: String(data.totals.second), color: '#e2e8f0' },
      { label: '3RD BRONZE', value: String(data.totals.third), color: '#fdba74' },
      { label: 'QUAL RATE', value: `${data.totals.qualRate}%`, color: '#6ee7b7' },
      { label: 'PODIUM %', value: `${data.totals.podiumRate}%`, color: '#7dd3fc' },
    ];
    const tileW = 224;
    const tileGap = 16;
    const startX = (W - (stats.length * tileW + (stats.length - 1) * tileGap)) / 2;
    stats.forEach((st, idx) => {
      const tx = startX + idx * (tileW + tileGap);
      drawRoundedRect(ctx, tx, 250, tileW, 110, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212,175,55,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#9ca3af';
      ctx.font = '700 15px monospace';
      ctx.fillText(st.label, tx + tileW / 2, 290);
      ctx.fillStyle = st.color;
      ctx.font = '700 38px monospace';
      ctx.fillText(st.value, tx + tileW / 2, 338);
    });

    // Left Column: Top Standings Leaderboard + Triple Crown Badges
    const leftX = 90;
    const colW = 690;
    drawRoundedRect(ctx, leftX, 392, colW, 560, 20);
    ctx.fillStyle = 'rgba(212,175,55,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f5dc82';
    ctx.font = '700 20px monospace';
    ctx.fillText('CHAMPIONSHIP PODIUM & STANDINGS', leftX + 28, 438);

    if (data.standingsTop.length === 0) {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '20px sans-serif';
      ctx.fillText('No standings recorded for this season.', leftX + 28, 495);
    } else {
      data.standingsTop.slice(0, 6).forEach((row, idx) => {
        const ry = 468 + idx * 78;
        drawRoundedRect(ctx, leftX + 24, ry, colW - 48, 66, 12);
        ctx.fillStyle =
          idx === 0
            ? 'rgba(212,175,55,0.18)'
            : idx === 1
              ? 'rgba(226,232,240,0.09)'
              : idx === 2
                ? 'rgba(184,107,53,0.12)'
                : 'rgba(255,255,255,0.03)';
        ctx.fill();
        ctx.strokeStyle =
          idx === 0 ? 'rgba(248,230,160,0.55)' : 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#d4af37';
        ctx.font = '700 22px monospace';
        ctx.fillText(`#${row.rank}`, leftX + 42, ry + 41);

        const tags = [
          row.isTripleCrown ? '👑3×' : '',
          row.bestStreak >= 2 ? `🔥${row.bestStreak}` : '',
        ]
          .filter(Boolean)
          .join(' ');
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 23px Georgia, serif';
        ctx.fillText(
          `${row.player}${tags ? `  ${tags}` : ''}`,
          leftX + 106,
          ry + 33,
          360
        );

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 15px monospace';
        ctx.fillText(
          `${row.first}G · ${row.second}S · ${row.third}B · ${row.qualRate}% Qual · ${row.mvps} MVP`,
          leftX + 106,
          ry + 55,
          360
        );

        ctx.textAlign = 'right';
        ctx.fillStyle = '#f8e6a0';
        ctx.font = '700 25px monospace';
        ctx.fillText(`${row.points} pts`, leftX + colW - 42, ry + 41);
        ctx.textAlign = 'left';
      });
    }

    // Right Column Top: Season Honor Roll
    const rightX = 820;
    drawRoundedRect(ctx, rightX, 392, colW, 270, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.38)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f5dc82';
    ctx.font = '700 20px monospace';
    ctx.fillText('SEASON HONOR ROLL', rightX + 28, 438);

    const awardRows = [
      { label: 'GOLD SOVEREIGN', val: data.awards.goldSovereign, color: '#f8e6a0' },
      { label: 'CLUTCH QUALIFIER', val: data.awards.clutchQualifier, color: '#6ee7b7' },
      { label: 'PODIUM REGULARITY', val: data.awards.podiumRegularity, color: '#e2e8f0' },
      { label: 'QUIZ MVP LEADER', val: data.awards.mvpLeader, color: '#fca5a5' },
    ];
    awardRows.forEach((aw, i) => {
      const ay = 472 + i * 44;
      ctx.fillStyle = '#9ca3af';
      ctx.font = '700 14px monospace';
      ctx.fillText(aw.label, rightX + 28, ay);
      ctx.textAlign = 'right';
      ctx.fillStyle = aw.color;
      ctx.font = '700 19px Georgia, serif';
      ctx.fillText(aw.val || '—', rightX + colW - 28, ay, 360);
      ctx.textAlign = 'left';
    });

    // Right Column Bottom: Top Team Synergies
    drawRoundedRect(ctx, rightX, 682, colW, 270, 20);
    ctx.fillStyle = 'rgba(16,185,129,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52,211,153,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '700 20px monospace';
    ctx.fillText('TOP SQUAD SYNERGIES', rightX + 28, 728);

    if (data.topSynergies.length === 0) {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '18px sans-serif';
      ctx.fillText('No team pairings recorded.', rightX + 28, 780);
    } else {
      data.topSynergies.slice(0, 4).forEach((syn, idx) => {
        const sy = 762 + idx * 45;
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 20px Georgia, serif';
        ctx.fillText(syn.pair, rightX + 28, sy, 330);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#a7f3d0';
        ctx.font = '600 16px monospace';
        ctx.fillText(
          `${syn.podiums} Top-3 · ${syn.wins}W · ${syn.qualRate}% (${syn.shared}Q)`,
          rightX + colW - 28,
          sy,
          300
        );
        ctx.textAlign = 'left';
      });
    }

    // Middle-Bottom Panel: Signature Competitions Ledger
    drawRoundedRect(ctx, leftX, 982, W - 180, 440, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f5dc82';
    ctx.font = '700 20px monospace';
    ctx.fillText('NOTABLE TOURNAMENTS & EXTERNAL WINS', leftX + 28, 1028);

    if (data.highlights.length === 0) {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '18px sans-serif';
      ctx.fillText('No external quizzes recorded for this season.', leftX + 28, 1082);
    } else {
      data.highlights.slice(0, 5).forEach((qz, idx) => {
        const qy = 1054 + idx * 68;
        drawRoundedRect(ctx, leftX + 24, qy, W - 228, 56, 12);
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle =
          qz.position === '1st'
            ? '#f8e6a0'
            : qz.position === '2nd'
              ? '#e2e8f0'
              : qz.position === '3rd'
                ? '#fdba74'
                : '#7dd3fc';
        ctx.font = '700 18px monospace';
        ctx.fillText(qz.position.toUpperCase(), leftX + 44, qy + 35, 130);

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 21px Georgia, serif';
        ctx.fillText(qz.quizName, leftX + 185, qy + 34, 620);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 16px monospace';
        ctx.fillText(
          `${qz.yearBS} B.S. · ${qz.host}${qz.mvp ? ` · MVP: ${qz.mvp}` : ''} · ${qz.rating}/10`,
          W - leftX - 44,
          qy + 34,
          560
        );
        ctx.textAlign = 'left';
      });
    }

    // Bottom Gallery Collage Strip
    drawRoundedRect(ctx, leftX, 1448, W - 180, 440, 20);
    ctx.fillStyle = 'rgba(212,175,55,0.04)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f5dc82';
    ctx.font = '700 20px monospace';
    ctx.fillText('YEARBOOK GALLERY MEMORIES', leftX + 28, 1494);

    const loadedImgs = await Promise.all(
      data.photoUrls.slice(0, 3).map((u) => loadCorsSafeImage(u))
    );
    const frameW = 428;
    const frameH = 310;
    const frameGap = 32;
    for (let i = 0; i < 3; i++) {
      const fx = leftX + 34 + i * (frameW + frameGap);
      const fy = 1524;
      drawRoundedRect(ctx, fx, fy, frameW, frameH, 14);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212,175,55,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      const img = loadedImgs[i];
      if (img) {
        ctx.save();
        drawRoundedRect(ctx, fx + 4, fy + 4, frameW - 8, frameH - 8, 12);
        ctx.clip();
        ctx.drawImage(img, fx + 4, fy + 4, frameW - 8, frameH - 8);
        ctx.restore();
      } else {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(212,175,55,0.55)';
        ctx.font = '700 18px Georgia, serif';
        ctx.fillText('DQR ARCHIVE FRAME', fx + frameW / 2, fy + frameH / 2);
        ctx.textAlign = 'left';
      }
    }

    // Footer Seal
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d4af37';
    ctx.font = '700 20px monospace';
    ctx.fillText(
      'DISTRICT QUIZ ROYALE · PERMANENT ACADEMIC YEARBOOK EDITION',
      W / 2,
      1958
    );

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `DQR-Yearbook-${data.fileSlug}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}
