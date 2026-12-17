import type { CurrencyCode } from '../types/larga';
import { formatDistance, formatMoney } from './format';

export interface WeeklyReceiptCardData {
  weekKey: string;
  travelerName: string;
  username: string;
  passportId: string;
  ridesThisWeek: number;
  distanceKmThisWeek: number;
  spentThisWeekPhp: number;
  spentLastWeekPhp: number;
  bingoSquares: number;
  bingoLines: number;
  underBudgetDays: number;
  currency: CurrencyCode;
  verifyCode: string;
  verifyUrl: string;
}

/**
 * Generates a tactile thermal-paper Weekly Commute Receipt PNG (640x980)
 * showing rides, total spent, saved vs. last week, bingo lines, and verification code.
 */
export function downloadWeeklyReceiptPng(data: WeeklyReceiptCardData): void {
  const W = 640;
  const H = 980;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Outer canvas backdrop
  ctx.fillStyle = '#141414';
  ctx.fillRect(0, 0, W, H);

  // Paper receipt body
  const padX = 48;
  const padY = 44;
  const paperW = W - padX * 2;
  const paperH = H - padY * 2;

  ctx.fillStyle = '#faf8f2';
  ctx.fillRect(padX, padY, paperW, paperH);

  // Perforated zigzag edges (top and bottom)
  ctx.fillStyle = '#141414';
  const teeth = 28;
  const toothW = paperW / teeth;
  for (let i = 0; i < teeth; i++) {
    const x = padX + i * toothW;
    ctx.beginPath();
    ctx.moveTo(x, padY);
    ctx.lineTo(x + toothW / 2, padY + 9);
    ctx.lineTo(x + toothW, padY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, padY + paperH);
    ctx.lineTo(x + toothW / 2, padY + paperH - 9);
    ctx.lineTo(x + toothW, padY + paperH);
    ctx.closePath();
    ctx.fill();
  }

  const ink = '#141414';
  const muted = '#5c5c57';
  const left = padX + 36;
  const right = padX + paperW - 36;

  // Header
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = '800 34px "Nunito", system-ui, sans-serif';
  ctx.fillText('LARGA!', W / 2, padY + 68);

  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillStyle = muted;
  ctx.fillText('WEEKLY COMMUTE & BYAHE RECEIPT', W / 2, padY + 94);
  ctx.fillText(`WEEK ${data.weekKey}  ·  ${data.passportId}`, W / 2, padY + 116);

  const drawDashed = (y: number) => {
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#c8c6be';
    ctx.stroke();
    ctx.restore();
  };

  drawDashed(padY + 140);

  // Traveler info
  ctx.textAlign = 'left';
  ctx.fillStyle = muted;
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('TRAVELER', left, padY + 174);
  ctx.fillStyle = ink;
  ctx.font = '700 18px "Nunito", system-ui, sans-serif';
  ctx.fillText(`${data.travelerName} (${data.username})`, left, padY + 200);

  drawDashed(padY + 224);

  // Line items
  const savedDelta = data.spentLastWeekPhp - data.spentThisWeekPhp;
  const savedLabel =
    savedDelta >= 0
      ? `SAVED ${formatMoney(savedDelta, data.currency)}`
      : `+${formatMoney(Math.abs(savedDelta), data.currency)} vs last wk`;

  const rows: [string, string][] = [
    ['RIDES LOGGED', `${data.ridesThisWeek} ${data.ridesThisWeek === 1 ? 'trip' : 'trips'}`],
    ['DISTANCE', formatDistance(data.distanceKmThisWeek)],
    ['BYAHE BINGO', `${data.bingoSquares}/9 squares (${data.bingoLines} lines)`],
    ['UNDER-BUDGET STREAK', `${data.underBudgetDays} days`],
    ['VS. LAST WEEK', savedLabel],
  ];

  let y = padY + 266;
  rows.forEach(([k, v]) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText(k, left, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(v, right, y);
    y += 44;
  });

  drawDashed(y + 6);

  // Total Spent Hero
  y += 56;
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.fillText('TOTAL SPENT', left, y);

  ctx.textAlign = 'right';
  ctx.font = '800 34px "JetBrains Mono", monospace';
  ctx.fillText(formatMoney(data.spentThisWeekPhp, data.currency), right, y + 4);

  drawDashed(y + 34);

  // Verification Barcode / QR-style Stamp Box
  const boxY = y + 60;
  ctx.fillStyle = '#141414';
  ctx.fillRect(left, boxY, right - left, 136);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#a3a39b';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('SHA-256 TAMPER-PROOF VERIFICATION REF', left + 20, boxY + 34);

  ctx.fillStyle = '#faf8f2';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillText(data.verifyCode.slice(0, 32), left + 20, boxY + 66);

  ctx.fillStyle = '#c8c6be';
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillText('Verify online via Larga Public Proof Verifier:', left + 20, boxY + 96);
  ctx.fillStyle = '#faf8f2';
  ctx.fillText(data.verifyUrl.slice(0, 44), left + 20, boxY + 116);

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = muted;
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText('THANK YOU FOR RIDING WITH LARGA', W / 2, padY + paperH - 36);

  const link = document.createElement('a');
  link.download = `larga-weekly-receipt-${data.weekKey}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
