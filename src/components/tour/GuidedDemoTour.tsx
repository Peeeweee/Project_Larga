import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, X } from 'lucide-react';
import { useLarga } from '../../context/LargaContext';
import type { PageId } from '../../types/larga';

interface TourStep {
  page: PageId;
  badge: string;
  title: string;
  body: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    page: 'scan',
    badge: 'STEP 1 · OFFLINE SCANNER',
    title: '2-Stage On-Device Ticket & QR Scanner',
    body: 'Try a sample ticket or open Live QR/Barcode. Larga decodes IATA airline boarding passes & Operator-Signed QR passes instantly via zxing-wasm, falls back to thermal OCR, and rejects already-boarded tickets.',
  },
  {
    page: 'journeys',
    badge: 'STEP 2 · COMMUTER TOOLS',
    title: 'LTFRB "Tama ba singil?" & PDF Liquidation',
    body: 'Click "Log Trip" to see live LTFRB fare benchmarks and 20% Student/Senior/PWD discount tracking, or export a Reimbursement-Ready PDF Report with SHA-256 proof.',
  },
  {
    page: 'challenges',
    badge: 'STEP 3 · ENGAGEMENT',
    title: 'Byahe Bingo, Barkada Race & Soulbound Stamps',
    body: 'Switch between Paper, Kraft, and Ink themes on the 3×3 Byahe Bingo punch-card, compare with friends on the Barkada Card, and claim earned-only Soulbound stamps.',
  },
  {
    page: 'explore',
    badge: 'STEP 4 · PRIVACY-FIRST MAP',
    title: 'Exploration Map & Live GPS Check-In',
    body: 'Pin any street or tap GPS Check-In to stamp your city. Shared views automatically round to city level and mask your hidden Home & School privacy zones.',
  },
  {
    page: 'profile',
    badge: 'STEP 5 · PROOF & WRAPPED',
    title: 'Tamper-Proof Chain, Polygon Anchor & Wrapped',
    body: 'Click "Test Tamper Detection" to see the SHA-256 lie detector catch an altered fare, anchor batches to Polygon Amoy, or launch the animated Larga Wrapped story.',
  },
];

export const GuidedDemoTour: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { setActivePage } = useLarga();
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    setActivePage(TOUR_STEPS[stepIdx].page);
  }, [open, stepIdx, setActivePage]);

  if (!open) return null;

  const step = TOUR_STEPS[stepIdx];
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  return (
    <div className="fixed bottom-4 right-4 z-[900] w-[calc(100vw-2rem)] max-w-sm">
      <div className="rounded-3xl p-4 sm:p-5 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] shadow-2xl space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono-code font-bold tracking-widest uppercase opacity-75">
            <Compass className="w-3.5 h-3.5" />
            {step.badge}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guided tour"
            className="w-6 h-6 rounded-full border border-current/25 flex items-center justify-center hover:bg-current/15 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          <h3 className="font-sketch text-2xl font-bold leading-tight">{step.title}</h3>
          <p className="text-xs opacity-85 leading-relaxed">{step.body}</p>
        </div>

        {/* Step dots */}
        <div className="grid grid-cols-5 gap-1 pt-0.5">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.page}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Tour step ${idx + 1}`}
              className={`h-1 rounded-full transition-opacity cursor-pointer ${
                idx <= stepIdx ? 'bg-current opacity-100' : 'bg-current opacity-25'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 text-xs">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="px-3 py-1.5 rounded-full font-bold border border-current/30 inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 hover:bg-current/10"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Back
          </button>
          <span className="font-mono-code text-[11px] opacity-75">
            {stepIdx + 1} / {TOUR_STEPS.length}
          </span>
          {isLast ? (
            <button
              type="button"
              onClick={() => {
                setStepIdx(0);
                onClose();
              }}
              className="px-4 py-1.5 rounded-full font-bold bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] cursor-pointer"
            >
              Finish Tour
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
              className="px-3.5 py-1.5 rounded-full font-bold bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] inline-flex items-center gap-1 cursor-pointer"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
