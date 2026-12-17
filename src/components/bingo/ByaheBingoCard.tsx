import React, { useEffect, useState } from 'react';
import {
  Bus,
  Check,
  Route,
  ShieldCheck,
  Sparkles,
  TrainFront,
} from 'lucide-react';
import {
  Confetti as JigConfetti,
  Globe as JigGlobe,
  Handshake as JigHandshake,
  Leaf as JigLeaf,
  Money as JigMoney,
  Pin as JigPin,
  Receipt as JigReceipt,
  Sailboat as JigSailboat,
  Star as JigStar,
} from 'jiggicons-react';
import type { ByaheBingoState, BingoCellResult } from '../../utils/engagement';
import type { PageId } from '../../types/larga';

type BingoCardTheme = 'paper' | 'midnight' | 'kraft';

interface ByaheBingoCardProps {
  bingo: ByaheBingoState;
  passportId: string;
  appTheme: 'light' | 'dark';
  stampingCode: string | null;
  onClaimSoulbound: (code: string, label: string) => void;
  onNavigate?: (page: PageId) => void;
}

const STAMP_ROTATIONS = [-6, 4, -4, 5, -3, 6, -5, 3, -6];

// SVG line endpoints in a 300x300 coordinate space for all 8 Bingo lines
const LINE_COORDS: Record<string, { x1: number; y1: number; x2: number; y2: number }> = {
  '0,1,2': { x1: 24, y1: 50, x2: 276, y2: 50 },
  '3,4,5': { x1: 24, y1: 150, x2: 276, y2: 150 },
  '6,7,8': { x1: 24, y1: 250, x2: 276, y2: 250 },
  '0,3,6': { x1: 50, y1: 24, x2: 50, y2: 276 },
  '1,4,7': { x1: 150, y1: 24, x2: 150, y2: 276 },
  '2,5,8': { x1: 250, y1: 24, x2: 250, y2: 276 },
  '0,4,8': { x1: 26, y1: 26, x2: 274, y2: 274 },
  '2,4,6': { x1: 274, y1: 26, x2: 26, y2: 274 },
};

function getTemplateIcon(id: string): React.ReactNode {
  const cls = 'w-4 h-4';
  switch (id) {
    case 'tpl-new-route':
      return <Route className={cls} />;
    case 'tpl-under-budget':
      return <JigMoney size={16} />;
    case 'tpl-ferry':
      return <JigSailboat size={16} />;
    case 'tpl-ejeep':
      return <Bus className={cls} />;
    case 'tpl-new-city':
      return <JigPin size={16} />;
    case 'tpl-friend-ride':
      return <JigHandshake size={16} />;
    case 'tpl-bus-express':
      return <Bus className={cls} />;
    case 'tpl-urban-rail':
      return <TrainFront className={cls} />;
    case 'tpl-verified-ticket':
      return <JigReceipt size={16} />;
    case 'tpl-multimodal':
      return <JigGlobe size={16} />;
    case 'tpl-eco-saver':
      return <JigLeaf size={16} />;
    case 'tpl-thrifty-ride':
      return <JigMoney size={16} />;
    default:
      return <ShieldCheck className={cls} />;
  }
}

function getActionForTemplate(id: string): { label: string; page: PageId } {
  if (id === 'tpl-new-city') return { label: 'Explore Map', page: 'explore' };
  if (id === 'tpl-friend-ride') return { label: 'Plan Barkada Trip', page: 'friends' };
  if (id === 'tpl-verified-ticket') return { label: 'Scan Ticket', page: 'scan' };
  if (id === 'tpl-under-budget') return { label: 'View Budget', page: 'analytics' };
  return { label: 'Log a Ride', page: 'journeys' };
}

export const ByaheBingoCard: React.FC<ByaheBingoCardProps> = ({
  bingo,
  passportId,
  appTheme,
  stampingCode,
  onClaimSoulbound,
  onNavigate,
}) => {
  const [cardTheme, setCardTheme] = useState<BingoCardTheme>(
    appTheme === 'dark' ? 'midnight' : 'paper'
  );
  const [selectedCell, setSelectedCell] = useState<BingoCellResult | null>(bingo.cells[0] || null);

  // React automatically whenever the user switches global Light / Dark mode
  useEffect(() => {
    setCardTheme(appTheme === 'dark' ? 'midnight' : 'paper');
  }, [appTheme]);

  const themeStyles: Record<
    BingoCardTheme,
    {
      shell: string;
      headerBand: string;
      cellDone: string;
      cellOpen: string;
      stampRing: string;
      lineStroke: string;
      notchBg: string;
    }
  > = {
    paper: {
      shell:
        'bg-[#fbfaf6] text-[#141414] border-2 border-[#141414] shadow-[4px_5px_0px_#141414]',
      headerBand: 'bg-[#141414] text-[#fbfaf6]',
      cellDone:
        'bg-[#f2efe6] text-[#141414] border-2 border-[#141414] shadow-[2px_2px_0px_#141414]',
      cellOpen:
        'bg-white/80 text-[#141414] border-[1.5px] border-dashed border-[#141414]/40 hover:border-[#141414]',
      stampRing: 'border-[#141414] text-[#141414]',
      lineStroke: '#141414',
      notchBg: 'bg-[var(--bg-canvas)] border-[#141414]',
    },
    midnight: {
      shell:
        'bg-[#121211] text-[#f5f5f0] border-2 border-[#f5f5f0]/80 shadow-[4px_5px_0px_rgba(255,255,255,0.18)]',
      headerBand: 'bg-[#f5f5f0] text-[#121211]',
      cellDone:
        'bg-[#1e1e1c] text-[#f5f5f0] border-2 border-[#f5f5f0] shadow-[2px_2px_0px_rgba(245,245,240,0.3)]',
      cellOpen:
        'bg-[#171715] text-[#f5f5f0] border-[1.5px] border-dashed border-[#f5f5f0]/30 hover:border-[#f5f5f0]/75',
      stampRing: 'border-[#f5f5f0] text-[#f5f5f0]',
      lineStroke: '#f5f5f0',
      notchBg: 'bg-[var(--bg-canvas)] border-[#f5f5f0]/80',
    },
    kraft: {
      shell:
        'bg-[#f2e6cf] text-[#2b1f14] border-2 border-[#2b1f14] shadow-[4px_5px_0px_#2b1f14]',
      headerBand: 'bg-[#2b1f14] text-[#f2e6cf]',
      cellDone:
        'bg-[#e7d4b1] text-[#2b1f14] border-2 border-[#2b1f14] shadow-[2px_2px_0px_#2b1f14]',
      cellOpen:
        'bg-[#f8f0df] text-[#2b1f14] border-[1.5px] border-dashed border-[#2b1f14]/40 hover:border-[#2b1f14]',
      stampRing: 'border-[#7c2d12] text-[#7c2d12]',
      lineStroke: '#7c2d12',
      notchBg: 'bg-[var(--bg-canvas)] border-[#2b1f14]',
    },
  };

  const st = themeStyles[cardTheme];
  const claimCode = bingo.isFullCard
    ? `BINGO-${bingo.weekKey}-FULL`
    : `BINGO-${bingo.weekKey}-L${bingo.completedLines.length}`;
  const claimLabel = bingo.isFullCard
    ? 'Rare Full-Card Bingo Soulbound NFT'
    : `Weekly Bingo Line #${bingo.completedLines.length} Soulbound Stamp`;

  return (
    <div
      className={`relative rounded-[28px] overflow-hidden transition-colors duration-200 ${st.shell}`}
      style={{
        backgroundImage:
          'radial-gradient(currentColor 0.55px, transparent 0.55px)',
        backgroundSize: '18px 18px',
        backgroundPosition: '0 0',
      }}
    >
      {/* Top Vintage Ticket Masthead Band */}
      <div className={`px-5 sm:px-6 py-4 ${st.headerBand}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono-code text-[10px] font-bold tracking-[0.22em] uppercase px-2.5 py-1 rounded-full border border-current/35">
              NO. {bingo.weekKey}
            </span>
            <span className="font-mono-code text-[10px] tracking-[0.16em] uppercase opacity-75 hidden sm:inline">
              COMMUTER PUNCH CARD · {passportId}
            </span>
          </div>

          {/* Card Theme Customizer Pills */}
          <div className="inline-flex items-center gap-1 p-0.5 rounded-full border border-current/30 text-[10px] font-bold">
            {(
              [
                { id: 'paper', label: 'Paper' },
                { id: 'kraft', label: 'Kraft' },
                { id: 'midnight', label: 'Ink' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCardTheme(opt.id)}
                className={`px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                  cardTheme === opt.id
                    ? 'bg-current text-transparent relative'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                <span
                  className={
                    cardTheme === opt.id
                      ? cardTheme === 'midnight'
                        ? 'text-[#f5f5f0] mix-blend-difference'
                        : 'text-white mix-blend-difference'
                      : ''
                  }
                >
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Iconic B-Y-A-H-E Letter Columns */}
        <div className="mt-3 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              {['B', 'Y', 'A', 'H', 'E'].map((letter, idx) => (
                <span
                  key={letter + idx}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border-[1.5px] border-current/45 flex items-center justify-center font-sketch text-2xl sm:text-3xl font-bold leading-none"
                >
                  {letter}
                </span>
              ))}
              <span className="font-sketch text-2xl sm:text-3xl font-bold tracking-wide ml-1">
                BINGO
              </span>
            </div>
            <p className="text-[11px] opacity-80 mt-1.5">
              Auto-punched from verified trips · Safe daytime, saving &amp; eco rides only.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right font-mono-code">
              <div className="text-lg font-extrabold leading-none">
                {bingo.completedCount}/9
              </div>
              <div className="text-[10px] opacity-75 mt-0.5">
                {bingo.completedLines.length}/8 LINES
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Perforated Ticket Tear-Line with Side Notches */}
      <div className="relative h-5 flex items-center">
        <span
          aria-hidden="true"
          className={`absolute -left-3 w-6 h-6 rounded-full border-2 ${st.notchBg}`}
        />
        <div className="w-full border-t-2 border-dashed border-current/30 mx-4" />
        <span
          aria-hidden="true"
          className={`absolute -right-3 w-6 h-6 rounded-full border-2 ${st.notchBg}`}
        />
      </div>

      {/* Full-Card Blackout Collector Banner */}
      {bingo.isFullCard && (
        <div className="mx-5 sm:mx-6 mb-3 px-4 py-2.5 rounded-2xl border-2 border-current bg-current/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide">
            <JigConfetti size={17} className="shrink-0" />
            <span>FULL CARD BLACKOUT — ALL 8 BINGO LINES COMPLETE</span>
            <JigStar size={14} className="shrink-0 hidden sm:inline" />
          </div>
          <button
            type="button"
            disabled={Boolean(stampingCode)}
            onClick={() => onClaimSoulbound(claimCode, claimLabel)}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer shrink-0 disabled:opacity-50 ${st.headerBand}`}
          >
            {stampingCode === claimCode ? 'Stamping...' : 'Claim Rare Soulbound NFT'}
          </button>
        </div>
      )}

      {/* 3x3 Custom Transit Punch-Card Grid + Live Bingo Strike-Through SVG Overlay */}
      <div className="px-5 sm:px-6 pb-5 pt-1">
        <div className="relative">
          {/* SVG Completed Bingo Lines Overlay */}
          {bingo.completedLines.length > 0 && (
            <svg
              viewBox="0 0 300 300"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full z-10 opacity-25"
            >
              {bingo.completedLines.map((line) => {
                const key = line.join(',');
                const c = LINE_COORDS[key];
                if (!c) return null;
                return (
                  <line
                    key={key}
                    x1={c.x1}
                    y1={c.y1}
                    x2={c.x2}
                    y2={c.y2}
                    stroke={st.lineStroke}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="10 6"
                  />
                );
              })}
            </svg>
          )}

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 relative z-20">
            {bingo.cells.map((cell) => {
              const rot = STAMP_ROTATIONS[cell.index % STAMP_ROTATIONS.length];
              const isSelected = selectedCell?.index === cell.index;

              return (
                <button
                  key={cell.template.id}
                  type="button"
                  onClick={() => setSelectedCell(cell)}
                  className={`group relative rounded-2xl p-3 sm:p-3.5 text-left flex flex-col justify-between min-h-[118px] sm:min-h-[126px] transition-all cursor-pointer overflow-hidden ${
                    cell.completed ? st.cellDone : st.cellOpen
                  } ${isSelected ? 'ring-2 ring-current ring-offset-2 ring-offset-transparent' : ''}`}
                >
                  {/* Top Row: Transit Icon + Category Tag */}
                  <div className="flex items-center justify-between gap-1 relative z-10">
                    <span className="w-7 h-7 rounded-xl border border-current/25 bg-current/5 flex items-center justify-center shrink-0">
                      {getTemplateIcon(cell.template.id)}
                    </span>
                    <span className="text-[9px] font-mono-code font-bold uppercase tracking-wider opacity-65 truncate">
                      {cell.template.safetyTag.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Center Title */}
                  <div className="relative z-10 mt-2">
                    <div className="font-sketch text-lg sm:text-xl font-bold leading-tight">
                      {cell.template.shortLabel}
                    </div>
                  </div>

                  {/* Bottom Progress Pill */}
                  <div className="relative z-10 flex items-center justify-between gap-1 mt-2 pt-1.5 border-t border-dashed border-current/20">
                    <span className="text-[10px] font-mono-code font-bold opacity-80 truncate">
                      {cell.progressText}
                    </span>
                    {cell.completed ? (
                      <span className="w-4 h-4 rounded-full bg-current/15 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-dashed border-current/45 shrink-0" />
                    )}
                  </div>

                  {/* Authentic Rotated Circular Rubber Passport Stamp on Completed Squares */}
                  {cell.completed && (
                    <div
                      aria-hidden="true"
                      style={{ transform: `rotate(${rot}deg)` }}
                      className={`pointer-events-none absolute -right-2 -bottom-2 w-16 h-16 rounded-full border-2 border-dashed flex flex-col items-center justify-center opacity-25 group-hover:opacity-40 transition-opacity ${st.stampRing}`}
                    >
                      <div className="w-12 h-12 rounded-full border border-current flex flex-col items-center justify-center">
                        <span className="text-[7px] font-mono-code font-extrabold tracking-widest uppercase">
                          LARGA
                        </span>
                        <span className="text-[8px] font-mono-code font-extrabold">✓ DONE</span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Selected Square Footer + Line Claim Action */}
        <div className="mt-4 pt-3.5 border-t border-dashed border-current/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          {selectedCell ? (
            <div className="min-w-0">
              <div className="font-bold flex items-center gap-1.5 flex-wrap">
                <span>{selectedCell.template.title}</span>
                <span className="text-[10px] font-mono-code uppercase px-2 py-0.5 rounded-full border border-current/25 opacity-80">
                  {selectedCell.completed ? 'Stamped ✓' : selectedCell.progressText}
                </span>
              </div>
              <p className="text-[11px] opacity-75 mt-0.5">{selectedCell.template.description}</p>
            </div>
          ) : (
            <div className="text-[11px] opacity-75">Tap any square to inspect its mission.</div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {selectedCell && !selectedCell.completed && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate(getActionForTemplate(selectedCell.template.id).page)}
                className="px-3.5 py-1.5 rounded-full text-[11px] font-bold border-[1.5px] border-current cursor-pointer hover:opacity-80"
              >
                {getActionForTemplate(selectedCell.template.id).label} →
              </button>
            )}
            {bingo.completedLines.length > 0 && !bingo.isFullCard && (
              <button
                type="button"
                disabled={Boolean(stampingCode)}
                onClick={() => onClaimSoulbound(claimCode, claimLabel)}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${st.headerBand}`}
              >
                <Sparkles className="w-3 h-3" />
                {stampingCode === claimCode
                  ? 'Stamping...'
                  : `Stamp Line (${bingo.completedLines.length})`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
