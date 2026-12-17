import type { TransportMode } from '../types/larga';
import { formatDistance, TRANSPORT_MODE_META } from './format';

export interface PassportCardData {
  name: string;
  username: string;
  homeCity: string;
  passportId: string;
  memberSince: string;
  explorerRank: string;
  totalTrips: number;
  totalDistanceKm: number;
  destinationsVisited: number;
  destinationsTotal: number;
  explorationPercent: number;
  mostUsedMode: TransportMode;
  badgesUnlocked: number;
  chainBlocksCount: number;
  chainHeadHash?: string;
  darkTheme?: boolean;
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

/**
 * Renders a crisp 1200×630 monochrome ink-sketch Larga Travel Passport card
 * on an offscreen HTML5 Canvas and triggers a PNG download.
 */
export function downloadPassportCardPng(data: PassportCardData): void {
  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isDark = data.darkTheme !== false;
  const bg = isDark ? '#0e0e0e' : '#faf9f5';
  const cardBg = isDark ? '#171717' : '#ffffff';
  const fg = isDark ? '#f5f5f2' : '#141414';
  const muted = isDark ? '#9a9a94' : '#666660';
  const border = isDark ? '#3a3a37' : '#141414';
  const subtle = isDark ? '#272725' : '#e6e4dc';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer passport double hairline border
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 28);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = border;
  ctx.stroke();

  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 20);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = subtle;
  ctx.stroke();

  // Top Masthead
  ctx.fillStyle = muted;
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('LARGA DIGITAL TRAVEL PASSPORT  ·  VERIFIED EXPLORER RECORD', 76, 86);

  // Right passport badge pill
  drawRoundedRect(ctx, W - 296, 62, 220, 34, 17);
  ctx.fillStyle = fg;
  ctx.fill();
  ctx.fillStyle = bg;
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(data.passportId, W - 186, 84);
  ctx.textAlign = 'left';

  // Traveler Name & Handle
  ctx.fillStyle = fg;
  ctx.font = '800 54px "Nunito", system-ui, sans-serif';
  ctx.fillText(data.name.slice(0, 26), 76, 162);

  ctx.fillStyle = muted;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(
    `${data.username}  ·  ${data.homeCity}  ·  ${data.explorerRank}`,
    76,
    198
  );

  // Dashed perforated divider
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(76, 232);
  ctx.lineTo(W - 76, 232);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = subtle;
  ctx.stroke();
  ctx.restore();

  // 4 Stat Tiles
  const stats = [
    {
      label: 'DISTANCE TRAVELED',
      value: formatDistance(data.totalDistanceKm),
      sub: `${data.totalTrips} logged ${data.totalTrips === 1 ? 'trip' : 'trips'}`,
    },
    {
      label: 'PLACES STAMPED',
      value: `${data.destinationsVisited}/${data.destinationsTotal}`,
      sub: `${data.explorationPercent}% explored`,
    },
    {
      label: 'TOP TRANSPORT',
      value: TRANSPORT_MODE_META[data.mostUsedMode]?.label || 'Bus',
      sub: `${data.badgesUnlocked} badges earned`,
    },
    {
      label: 'TRAVEL CHAIN',
      value: `${data.chainBlocksCount} blocks`,
      sub: 'SHA-256 tamper-evident',
    },
  ];

  const tileW = 248;
  const tileH = 158;
  const gap = 18;
  const startX = 76;
  const startY = 266;

  stats.forEach((s, idx) => {
    const x = startX + idx * (tileW + gap);
    drawRoundedRect(ctx, x, startY, tileW, tileH, 20);
    ctx.fillStyle = isDark ? '#1f1f1d' : '#f4f3ee';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = subtle;
    ctx.stroke();

    ctx.fillStyle = muted;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(s.label, x + 22, startY + 38);

    ctx.fillStyle = fg;
    ctx.font = '800 32px "JetBrains Mono", monospace';
    ctx.fillText(s.value, x + 22, startY + 94);

    ctx.fillStyle = muted;
    ctx.font = '600 14px "Nunito", system-ui, sans-serif';
    ctx.fillText(s.sub, x + 22, startY + 130);
  });

  // Bottom Verification Strip
  drawRoundedRect(ctx, 76, 460, W - 152, 92, 18);
  ctx.fillStyle = isDark ? '#111110' : '#141414';
  ctx.fill();

  ctx.fillStyle = '#a6a69e';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('CRYPTOGRAPHIC CHAIN HEAD FINGERPRINT', 102, 492);

  ctx.fillStyle = '#f5f5f2';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  const headText = data.chainHeadHash
    ? `${data.chainHeadHash.slice(0, 48)}...`
    : 'GENESIS-VERIFIED · LOCAL SHA-256 PASSPORT';
  ctx.fillText(headText, 102, 524);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#f5f5f2';
  ctx.font = '800 22px "Nunito", system-ui, sans-serif';
  ctx.fillText('LARGA!', W - 102, 508);
  ctx.fillStyle = '#a6a69e';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText(`Member since ${data.memberSince}`, W - 102, 532);
  ctx.textAlign = 'left';

  // Trigger download
  const safeHandle = data.username.replace(/[^a-z0-9_-]/gi, '') || 'traveler';
  const link = document.createElement('a');
  link.download = `larga-passport-${safeHandle}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
