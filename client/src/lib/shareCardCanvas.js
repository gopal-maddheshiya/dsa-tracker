const SHARE_SITE_URL = 'https://dsa-tracker-gopal.vercel.app';

/**
 * Pure helper generating concise social sharing caption & URLs from user metrics.
 */
export function buildShareSummaryText(stats = {}) {
  const solved = Number(stats.solvedCount) || 0;
  const total = Number(stats.totalProblems) || 0;
  const streak = Number(stats.streak) || 0;
  const accuracy = stats.accuracy ? `${stats.accuracy}%` : null;
  const hours = stats.totalHours && Number(stats.totalHours) > 0 ? `${stats.totalHours}h` : null;

  const parts = [
    total > 0 ? `${solved}/${total} DSA problems solved` : `${solved} DSA problems solved`,
    streak > 0 ? `${streak}-day streak` : null,
    accuracy ? `${accuracy} solve accuracy` : null,
    hours ? `${hours} focused practice` : null,
  ].filter(Boolean);

  return `Tracking my coding interview prep on DSA Tracker: ${parts.join(' · ')}. Built around spaced repetition & topic analytics. ${SHARE_SITE_URL}`;
}

export function buildTwitterShareUrl(stats = {}) {
  const text = buildShareSummaryText(stats);
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

export function buildLinkedInShareUrl() {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SHARE_SITE_URL)}`;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawEmblem(ctx, x, y, size) {
  // Gradient ember rim
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, '#f59e0b');
  grad.addColorStop(0.55, '#ea580c');
  grad.addColorStop(1, '#9a3412');

  drawRoundedRect(ctx, x, y, size, size, Math.round(size * 0.28));
  ctx.fillStyle = grad;
  ctx.fill();

  const pad = Math.max(2, Math.round(size * 0.06));
  drawRoundedRect(ctx, x + pad, y + pad, size - pad * 2, size - pad * 2, Math.round(size * 0.22));
  ctx.fillStyle = '#121316';
  ctx.fill();

  // < ⚡ > vectors scaled cleanly from 32x32 viewBox
  const s = (size - pad * 2) / 32;
  const ox = x + pad;
  const oy = y + pad;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = Math.max(2, 2.35 * s);
  ctx.beginPath();
  ctx.moveTo(ox + 10.5 * s, oy + 10.5 * s);
  ctx.lineTo(ox + 5.5 * s, oy + 16 * s);
  ctx.lineTo(ox + 10.5 * s, oy + 21.5 * s);
  ctx.moveTo(ox + 21.5 * s, oy + 10.5 * s);
  ctx.lineTo(ox + 26.5 * s, oy + 16 * s);
  ctx.lineTo(ox + 21.5 * s, oy + 21.5 * s);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, 2.1 * s);
  ctx.beginPath();
  ctx.moveTo(ox + 18.2 * s, oy + 8.8 * s);
  ctx.lineTo(ox + 13.4 * s, oy + 15.4 * s);
  ctx.lineTo(ox + 18.2 * s, oy + 15.4 * s);
  ctx.lineTo(ox + 13.8 * s, oy + 23.2 * s);
  ctx.stroke();
}

/**
 * Renders a crisp 1200x630 (2x high-DPI) Shareable Progress Card onto a Canvas element
 * and returns both dataUrl and PNG Blob.
 */
export async function renderProgressCard({
  name = 'Developer',
  targetRole = '',
  preferredLanguage = '',
  handles = [],
  solvedCount = 0,
  totalProblems = 0,
  totalAttempted = 0,
  streak = 0,
  accuracy = null,
  totalHours = '0.0',
  difficultyMix = '',
  theme = 'dark',
  includeIdentity = true,
} = {}) {
  const width = 1200;
  const height = 630;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const isLight = theme === 'light';
  const palette = isLight
    ? {
        bg: '#f6f7f9',
        card: '#ffffff',
        cardSubtle: '#eef0f4',
        border: '#d8dce4',
        text: '#111827',
        secondary: '#4b5563',
        muted: '#6b7280',
        accent: '#ea580c',
        emerald: '#059669',
        amber: '#d97706',
        sky: '#0284c7',
      }
    : {
        bg: '#0b0c0f',
        card: '#12141a',
        cardSubtle: '#191c24',
        border: '#232732',
        text: '#f3f4f6',
        secondary: '#9ca3af',
        muted: '#6b7280',
        accent: '#f97316',
        emerald: '#10b981',
        amber: '#f59e0b',
        sky: '#38bdf8',
      };

  // Base Canvas Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle top-right studio radial glow
  const glow = ctx.createRadialGradient(width - 140, 80, 10, width - 140, 80, 480);
  glow.addColorStop(0, isLight ? 'rgba(234, 88, 12, 0.12)' : 'rgba(249, 115, 22, 0.16)');
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer Studio Frame
  const framePad = 36;
  const frameW = width - framePad * 2;
  const frameH = height - framePad * 2;
  drawRoundedRect(ctx, framePad, framePad, frameW, frameH, 24);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  const innerX = framePad + 48;
  const innerRight = width - framePad - 48;

  // Header Row: Emblem + Title + Domain Pill
  drawEmblem(ctx, innerX, framePad + 42, 44);

  ctx.fillStyle = palette.text;
  ctx.font = '700 22px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.fillText('DSA Tracker', innerX + 58, framePad + 63);

  ctx.fillStyle = palette.secondary;
  ctx.font = '500 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('SPACED REPETITION SNAPSHOT', innerX + 58, framePad + 83);

  // Domain Pill on Right
  const domainText = 'dsa-tracker-gopal.vercel.app';
  ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
  const domainW = ctx.measureText(domainText).width + 28;
  drawRoundedRect(ctx, innerRight - domainW, framePad + 46, domainW, 34, 10);
  ctx.fillStyle = palette.cardSubtle;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.fillText(domainText, innerRight - domainW + 14, framePad + 68);

  // Divider
  ctx.beginPath();
  ctx.moveTo(innerX, framePad + 112);
  ctx.lineTo(innerRight, framePad + 112);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.stroke();

function fitCanvasText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (!maxWidth || ctx.measureText(str).width <= maxWidth) return str;
  const ellipsis = '…';
  let lo = 0;
  let hi = str.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(str.slice(0, mid) + ellipsis).width <= maxWidth) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return str.slice(0, lo) + ellipsis;
}

  // Developer Identity Section
  const heroY = framePad + 162;
  const maxTextWidth = innerRight - innerX;
  const displayTitle = includeIdentity && name ? `${name}’s DSA Progress` : 'DSA Practice Snapshot';
  ctx.fillStyle = palette.text;
  ctx.font = '700 40px "Space Grotesk", "Inter", system-ui, sans-serif';
  ctx.fillText(fitCanvasText(ctx, displayTitle, maxTextWidth), innerX, heroY);

  const subParts = [];
  if (includeIdentity && targetRole) subParts.push(targetRole);
  if (includeIdentity && preferredLanguage) subParts.push(`${preferredLanguage} Track`);
  if (includeIdentity && Array.isArray(handles)) {
    const shortLabels = { LeetCode: 'LC', Codeforces: 'CF', GeeksforGeeks: 'GFG', HackerRank: 'HR', GitHub: 'GH' };
    handles.slice(0, 5).forEach((h) => {
      if (h?.handle) {
        const tag = shortLabels[h.name] || h.name;
        subParts.push(`${tag}: @${h.handle}`);
      }
    });
  }
  if (difficultyMix) subParts.push(`Mix: ${difficultyMix}`);

  const subtitle =
    subParts.length > 0
      ? subParts.join('  ·  ')
      : 'Deterministic spaced repetition, topic mastery & interview readiness';
  ctx.fillStyle = palette.secondary;
  ctx.font = '500 16px "Inter", system-ui, sans-serif';
  ctx.fillText(fitCanvasText(ctx, subtitle, maxTextWidth), innerX, heroY + 34);

  // 4 Unified Metric Tiles
  const tileGap = 18;
  const tileY = framePad + 236;
  const tileH = 182;
  const tileW = (innerRight - innerX - tileGap * 3) / 4;

  const accValue =
    accuracy !== null && accuracy !== undefined
      ? `${accuracy}%`
      : totalAttempted > 0
        ? `${Math.round((solvedCount / totalAttempted) * 100)}%`
        : '—';

  const metrics = [
    {
      label: 'SOLVED PROBLEMS',
      value: String(solvedCount),
      sub: totalProblems > 0 ? `of ${totalProblems} tracked` : 'Cumulative solved',
      color: palette.emerald,
    },
    {
      label: 'CURRENT STREAK',
      value: `${streak}d`,
      sub: streak > 0 ? 'Active daily cadence' : 'Ready to build',
      color: palette.accent,
    },
    {
      label: 'SOLVE ACCURACY',
      value: accValue,
      sub: totalAttempted > 0 ? `${totalAttempted} logged sessions` : 'Verified attempts',
      color: palette.amber,
    },
    {
      label: 'FOCUS TIME',
      value: `${totalHours || '0.0'}h`,
      sub: 'Deliberate coding time',
      color: palette.sky,
    },
  ];

  metrics.forEach((m, idx) => {
    const tx = innerX + idx * (tileW + tileGap);
    drawRoundedRect(ctx, tx, tileY, tileW, tileH, 16);
    ctx.fillStyle = palette.cardSubtle;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = palette.border;
    ctx.stroke();

    // Accent top stripe
    drawRoundedRect(ctx, tx + 20, tileY + 20, 32, 4, 2);
    ctx.fillStyle = m.color;
    ctx.fill();

    ctx.fillStyle = palette.secondary;
    ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(m.label, tx + 20, tileY + 52);

    ctx.fillStyle = palette.text;
    ctx.font = '700 44px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(m.value, tx + 20, tileY + 114);

    ctx.fillStyle = palette.muted;
    ctx.font = '500 13px "Inter", system-ui, sans-serif';
    ctx.fillText(m.sub, tx + 20, tileY + 150);
  });

  // Footer Row
  const footerY = framePad + frameH - 40;
  const dateStamp = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  ctx.fillStyle = palette.secondary;
  ctx.font = '500 14px "Inter", system-ui, sans-serif';
  ctx.fillText('Patterns over memorization. Tracked with Leitner spaced repetition.', innerX, footerY);

  ctx.fillStyle = palette.muted;
  ctx.font = '500 13px "JetBrains Mono", ui-monospace, monospace';
  const dateW = ctx.measureText(dateStamp).width;
  ctx.fillText(dateStamp, innerRight - dateW, footerY);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

  return { dataUrl, blob };
}
