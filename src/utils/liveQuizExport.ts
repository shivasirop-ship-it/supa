import { LiveQuizProjectorTeam } from './liveQuizProjector';

function triggerDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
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

export function resolveShowStats(
  rankedTeams: LiveQuizProjectorTeam[],
  rounds: { id: string; name: string }[]
) {
  const champion = rankedTeams[0] || null;
  let bestRoundTeam = '';
  let bestRoundName = '';
  let bestRoundScore = -Infinity;

  for (const team of rankedTeams) {
    for (const r of rounds) {
      const s = team.roundScores[r.id] || 0;
      if (s > bestRoundScore) {
        bestRoundScore = s;
        bestRoundTeam = team.name;
        bestRoundName = r.name;
      }
    }
  }

  return {
    champion,
    bestRoundHighlight:
      bestRoundScore > 0
        ? `${bestRoundTeam} (${bestRoundName}: +${bestRoundScore} pts)`
        : champion
          ? `${champion.name} (${champion.total} pts)`
          : '—',
  };
}

export function downloadLiveMatchReportPng({
  quizName,
  subtitle,
  rounds,
  rankedTeams,
}: {
  quizName: string;
  subtitle?: string;
  rounds: { id: string; name: string }[];
  rankedTeams: LiveQuizProjectorTeam[];
}) {
  const width = 1600;
  const rowHeight = 68;
  const visibleRounds = rounds.slice(0, 8);
  const height = Math.max(980, 470 + rankedTeams.length * rowHeight + 130);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep royal navy backdrop gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#070a1c');
  bg.addColorStop(0.5, '#130e2e');
  bg.addColorStop(1, '#061520');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle gold frame border
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 24);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 42, 42, width - 84, height - 84, 18);
  ctx.stroke();

  // Header label
  ctx.fillStyle = '#d4af37';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('OFFICIAL LIVE QUIZ MATCH SUMMARY REPORT', 80, 98);

  // Date
  const dateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px monospace';
  ctx.fillText(dateLabel, width - 80, 98);
  ctx.textAlign = 'left';

  // Quiz title
  ctx.fillStyle = '#f8f5ec';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(quizName.slice(0, 48), 80, 162);

  if (subtitle) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '24px sans-serif';
    ctx.fillText(subtitle.slice(0, 72), 80, 202);
  }

  // Highlight Summary Boxes
  const { champion, bestRoundHighlight } = resolveShowStats(
    rankedTeams,
    rounds
  );

  // Box 1: Champion
  ctx.fillStyle = 'rgba(212, 175, 55, 0.14)';
  drawRoundedRect(ctx, 80, 232, 700, 110, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 230, 160, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f8e6a0';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('CHAMPION TEAM', 108, 266);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(
    champion ? `${champion.name} — ${champion.total} pts` : 'No Teams',
    108,
    314
  );

  // Box 2: Peak Round Performance
  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  drawRoundedRect(ctx, 820, 232, 700, 110, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('TOP ROUND PERFORMANCE', 848, 266);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(bestRoundHighlight.slice(0, 42), 848, 314);

  // Standings Table Header
  const tableTop = 382;
  ctx.fillStyle = 'rgba(30, 41, 82, 0.85)';
  drawRoundedRect(ctx, 80, tableTop, width - 160, 56, 12);
  ctx.fill();

  const teamColW = 310;
  const totalColW = 130;
  const roundAvailW = width - 160 - 90 - teamColW - totalColW;
  const perRoundW =
    visibleRounds.length > 0 ? roundAvailW / visibleRounds.length : 0;

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('RANK', 104, tableTop + 34);
  ctx.fillText('TEAM', 190, tableTop + 34);

  ctx.textAlign = 'right';
  visibleRounds.forEach((r, i) => {
    const colX = 190 + teamColW + (i + 1) * perRoundW - 16;
    const shortName =
      r.name.length > 10 ? `${r.name.slice(0, 9)}…` : r.name.toUpperCase();
    ctx.fillText(shortName, colX, tableTop + 34);
  });

  ctx.fillStyle = '#f8e6a0';
  ctx.fillText('TOTAL', width - 104, tableTop + 34);
  ctx.textAlign = 'left';

  // Rows
  rankedTeams.forEach((team, idx) => {
    const rowY = tableTop + 64 + idx * rowHeight;
    ctx.fillStyle =
      idx === 0
        ? 'rgba(212, 175, 55, 0.14)'
        : idx % 2 === 0
          ? 'rgba(255, 255, 255, 0.04)'
          : 'rgba(255, 255, 255, 0.02)';
    drawRoundedRect(ctx, 80, rowY, width - 160, rowHeight - 8, 10);
    ctx.fill();

    ctx.fillStyle =
      idx === 0
        ? '#facc15'
        : idx === 1
          ? '#7dd3fc'
          : idx === 2
            ? '#fda4af'
            : '#94a3b8';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`#${idx + 1}`, 104, rowY + 40);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(team.name.slice(0, 22), 190, rowY + 40);

    ctx.textAlign = 'right';
    ctx.font = '20px monospace';
    visibleRounds.forEach((r, rIdx) => {
      const val = team.roundScores[r.id] || 0;
      const colX = 190 + teamColW + (rIdx + 1) * perRoundW - 16;
      ctx.fillStyle =
        val > 0 ? '#6ee7b7' : val < 0 ? '#fda4af' : '#64748b';
      ctx.fillText(String(val), colX, rowY + 40);
    });

    ctx.fillStyle = '#f8e6a0';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(String(team.total), width - 104, rowY + 40);
    ctx.textAlign = 'left';
  });

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '16px monospace';
  ctx.fillText(
    `Generated by DQR Live Quiz Slideshow Arena · ${rounds.length} Rounds`,
    80,
    height - 62
  );

  const safeSlug = quizName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  triggerDownload(
    canvas.toDataURL('image/png'),
    `${safeSlug || 'live-quiz'}-match-report.png`
  );
}

export function downloadLiveWinnerCertificatePng({
  quizName,
  subtitle,
  teamName,
  rank,
  totalScore,
}: {
  quizName: string;
  subtitle?: string;
  teamName: string;
  rank: 1 | 2 | 3;
  totalScore: number;
}) {
  const width = 1600;
  const height = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Royal Obsidian & Gold Parchment Backdrop
  const bg = ctx.createRadialGradient(
    width / 2,
    height / 2,
    120,
    width / 2,
    height / 2,
    920
  );
  bg.addColorStop(0, '#171329');
  bg.addColorStop(0.65, '#0b0d1b');
  bg.addColorStop(1, '#05060c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const primaryColor =
    rank === 1 ? '#facc15' : rank === 2 ? '#7dd3fc' : '#fb7185';
  const accentColor =
    rank === 1 ? '#d4af37' : rank === 2 ? '#38bdf8' : '#f43f5e';
  const rankTitle =
    rank === 1
      ? 'GRAND CHAMPION · 1ST PLACE'
      : rank === 2
        ? 'SILVER RUNNER-UP · 2ND PLACE'
        : 'BRONZE HONOREE · 3RD PLACE';

  // Double Imperial Borders
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  // Corner ornaments
  const corners = [
    [56, 56],
    [width - 56, 56],
    [56, height - 56],
    [width - 56, height - 56],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.textAlign = 'center';

  // Header Subtitle
  ctx.fillStyle = primaryColor;
  ctx.font = 'bold 24px monospace';
  ctx.fillText('CERTIFICATE OF QUIZ EXCELLENCE', width / 2, 165);

  // Main Certificate Heading
  ctx.fillStyle = '#f8f5ec';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(quizName.slice(0, 42), width / 2, 245);

  if (subtitle) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText(subtitle.slice(0, 64), width / 2, 295);
  }

  // Divider line
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 260, 340);
  ctx.lineTo(width / 2 + 260, 340);
  ctx.stroke();

  // Presented to label
  ctx.fillStyle = '#94a3b8';
  ctx.font = '24px sans-serif';
  ctx.fillText('THIS OFFICIAL HONOR IS PROUDLY PRESENTED TO', width / 2, 415);

  // Recipient Team Name
  ctx.fillStyle = primaryColor;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText(teamName.slice(0, 26), width / 2, 535);

  // Underline under name
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 380, 568);
  ctx.lineTo(width / 2 + 380, 568);
  ctx.stroke();

  // Rank Badge Pill
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  drawRoundedRect(ctx, width / 2 - 300, 615, 600, 74, 37);
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(rankTitle, width / 2, 662);

  // Score Statement
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '30px Georgia, serif';
  ctx.fillText(
    `For outstanding knowledge, speed, and teamwork with a final score of ${totalScore} points.`,
    width / 2,
    770
  );

  // Wax Seal Crest in bottom center
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(width / 2, 920, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(width / 2, 920, 50, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#090b16';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`#${rank}`, width / 2, 916);
  ctx.font = 'bold 13px monospace';
  ctx.fillText('OFFICIAL', width / 2, 942);

  // Left & Right Footer Signatures
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px monospace';
  ctx.fillText(`DATE: ${dateStr}`, 130, 955);

  ctx.textAlign = 'right';
  ctx.fillText('QUIZMASTER OFFICIAL SEAL', width - 130, 955);

  const safeTeam = teamName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  triggerDownload(
    canvas.toDataURL('image/png'),
    `${safeTeam || 'winner'}-rank-${rank}-certificate.png`
  );
}

function escapeCsvCell(val: string | number | undefined | null): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadLiveAuditCsv({
  quizName,
  entries,
}: {
  quizName: string;
  entries: import('../types').LiveQuizAuditEntry[];
}) {
  const headers = [
    '#',
    'Time',
    'Round',
    'Round Type',
    'Q#',
    'Question',
    'Official Answer',
    'Team',
    'Outcome',
    'Points Delta',
    'Duration (s)',
    'Pass Trail',
    'Reaction (ms)',
    'Gambling Tier',
    'Chosen Option',
    'Lifelines Used',
  ];

  const rows = entries.map((e, idx) => [
    idx + 1,
    new Date(e.timestamp).toLocaleTimeString(),
    e.roundName,
    e.roundType,
    e.questionNumber,
    e.questionText,
    e.officialAnswer,
    e.teamName,
    e.status.toUpperCase(),
    e.pointsDelta > 0 ? `+${e.pointsDelta}` : e.pointsDelta,
    e.timeTakenSec,
    e.passTrail?.join(' -> ') || '',
    typeof e.reactionMs === 'number' ? e.reactionMs : '',
    e.gamblingTier || '',
    e.chosenOptionLabel || '',
    e.lifelinesUsed?.join(', ') || '',
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const safeSlug = quizName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  triggerDownload(url, `${safeSlug || 'live-quiz'}-audit-log.csv`);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

