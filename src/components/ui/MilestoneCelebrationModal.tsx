import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import {
  Confetti as JigConfetti,
  Pin as JigPin,
  Star as JigStar,
  Trophy as JigTrophy,
} from 'jiggicons-react';
import { useLarga } from '../../context/LargaContext';
import { evaluateByaheBingo } from '../../utils/engagement';
import { formatDistance, formatMoney } from '../../utils/format';
import type { PageId } from '../../types/larga';

interface CelebrationPayload {
  kind: 'bingo' | 'destination' | 'trip';
  badgeLabel: string;
  headline: string;
  subline: string;
  highlights: string[];
  ctaLabel: string;
  ctaPage: PageId;
}

/**
 * Watches live Larga state and pops a congratulatory Milestone Celebration Card
 * whenever the user logs a new trip, stamps a new destination, or punches a new
 * Byahe Bingo square / line / Full Card.
 * Never fires on initial page load or account switch.
 */
export const MilestoneCelebrationModal: React.FC = () => {
  const { state, currentAccount, setActivePage } = useLarga();
  const [celebration, setCelebration] = useState<CelebrationPayload | null>(null);

  const snapshotRef = useRef<{
    accountId: string;
    journeyIds: Set<string>;
    visitedIds: Set<string>;
    bingoCellIds: Set<string>;
    bingoLinesCount: number;
  } | null>(null);

  useEffect(() => {
    const accountId = currentAccount?.id || 'default';
    const currentJourneyIds = new Set(state.journeys.map((j) => j.id));
    const currentVisitedIds = new Set(
      state.destinations.filter((d) => d.visited).map((d) => d.id)
    );
    const bingo = evaluateByaheBingo(state);
    const currentBingoCellIds = new Set(
      bingo.cells.filter((c) => c.completed).map((c) => c.template.id)
    );
    const currentBingoLines = bingo.completedLines.length;

    const prev = snapshotRef.current;
    // Initial mount or account switch: record baseline silently without popping a modal
    if (!prev || prev.accountId !== accountId) {
      snapshotRef.current = {
        accountId,
        journeyIds: currentJourneyIds,
        visitedIds: currentVisitedIds,
        bingoCellIds: currentBingoCellIds,
        bingoLinesCount: currentBingoLines,
      };
      return;
    }

    const newJourneys = state.journeys.filter((j) => !prev.journeyIds.has(j.id));
    const newDestinations = state.destinations.filter(
      (d) => d.visited && !prev.visitedIds.has(d.id)
    );
    const newBingoCells = bingo.cells.filter(
      (c) => c.completed && !prev.bingoCellIds.has(c.template.id)
    );
    const newLinesGained = Math.max(0, currentBingoLines - prev.bingoLinesCount);

    // Update snapshot immediately
    snapshotRef.current = {
      accountId,
      journeyIds: currentJourneyIds,
      visitedIds: currentVisitedIds,
      bingoCellIds: currentBingoCellIds,
      bingoLinesCount: currentBingoLines,
    };

    if (
      newJourneys.length === 0 &&
      newDestinations.length === 0 &&
      newBingoCells.length === 0 &&
      newLinesGained === 0
    ) {
      return;
    }

    const currency = state.settings.currency;
    const highlights: string[] = [];

    if (newJourneys.length > 0) {
      const latest = newJourneys[0];
      highlights.push(
        `Ride logged: ${latest.originName} → ${latest.destinationName} (${formatDistance(
          latest.distanceKm
        )} · ${formatMoney(latest.farePhp, currency)})`
      );
    }
    if (newDestinations.length > 0) {
      const names = newDestinations.map((d) => d.name).slice(0, 2).join(', ');
      highlights.push(`Passport city stamped: ${names}`);
    }
    if (newBingoCells.length > 0) {
      const cellNames = newBingoCells.map((c) => c.template.shortLabel).join(', ');
      highlights.push(`Byahe Bingo punched: ${cellNames} (${bingo.completedCount}/9)`);
    }
    if (newLinesGained > 0) {
      highlights.push(
        bingo.isFullCard
          ? 'FULL CARD BLACKOUT! All 8 Bingo lines complete!'
          : `Completed ${currentBingoLines}/8 weekly Bingo ${currentBingoLines === 1 ? 'line' : 'lines'}!`
      );
    }

    // Pick the highest-celebration headline
    if (newLinesGained > 0 || newBingoCells.length > 0) {
      setCelebration({
        kind: 'bingo',
        badgeLabel: bingo.isFullCard
          ? 'BYAHE BINGO · FULL CARD BLACKOUT'
          : newLinesGained > 0
          ? 'BYAHE BINGO LINE COMPLETE'
          : 'BYAHE BINGO SQUARE PUNCHED',
        headline: bingo.isFullCard
          ? 'Full Card Blackout!'
          : newLinesGained > 0
          ? `Bingo Line #${currentBingoLines} Unlocked!`
          : `Punched "${newBingoCells[0].template.shortLabel}"!`,
        subline:
          'Your commuter punch-card updated automatically and your progress is sealed on your SHA-256 Travel Chain.',
        highlights,
        ctaLabel: 'Open Byahe Bingo',
        ctaPage: 'challenges',
      });
    } else if (newDestinations.length > 0) {
      const place = newDestinations[0];
      setCelebration({
        kind: 'destination',
        badgeLabel: 'NEW DESTINATION STAMPED',
        headline: `Welcome to ${place.name}!`,
        subline: `${place.province || place.country} is now permanently stamped on your Larga Travel Passport.`,
        highlights,
        ctaLabel: 'View Travel Passport',
        ctaPage: 'profile',
      });
    } else if (newJourneys.length > 0) {
      const trip = newJourneys[0];
      setCelebration({
        kind: 'trip',
        badgeLabel: 'TRIP ACCOMPLISHED',
        headline: `${trip.originName} → ${trip.destinationName}`,
        subline: 'Another verified ride sealed into your travel logbook, budget tracker, and SHA-256 chain.',
        highlights,
        ctaLabel: 'View My Trips',
        ctaPage: 'journeys',
      });
    }
  }, [state, currentAccount?.id]);

  if (!celebration) return null;

  return (
    <div
      className="fixed inset-0 z-[1400] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setCelebration(null)}
    >
      <style>{`
        @keyframes larga-cel-pop {
          0% { opacity: 0; transform: scale(0.9) translateY(18px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes larga-cel-stamp {
          0% { opacity: 0; transform: scale(1.6) rotate(-14deg); }
          100% { opacity: 1; transform: scale(1) rotate(-6deg); }
        }
        .larga-cel-pop { animation: larga-cel-pop 0.35s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .larga-cel-stamp { animation: larga-cel-stamp 0.45s cubic-bezier(0.22, 1, 0.36, 1) 0.12s both; }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        className="larga-cel-pop relative w-full max-w-md rounded-[28px] overflow-hidden bg-[var(--bg-surface)] text-[var(--text-primary)] border-2 border-[var(--border-strong)] shadow-2xl"
      >
        {/* Top Inverted Celebration Masthead */}
        <div className="bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] px-6 py-5 relative overflow-hidden">
          <button
            type="button"
            onClick={() => setCelebration(null)}
            aria-label="Close milestone celebration"
            className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full border border-current/25 flex items-center justify-center hover:bg-current/15 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono-code font-bold tracking-[0.18em] uppercase opacity-80">
            {celebration.kind === 'bingo' ? (
              <JigTrophy size={15} animate="mount" />
            ) : celebration.kind === 'destination' ? (
              <JigPin size={15} animate="mount" />
            ) : (
              <JigConfetti size={15} animate="mount" />
            )}
            <span>{celebration.badgeLabel}</span>
          </div>

          <h2 className="font-sketch text-3xl sm:text-4xl font-bold leading-tight mt-2 pr-6">
            {celebration.headline}
          </h2>

          {/* Rotated Rubber Stamp Seal */}
          <div
            aria-hidden="true"
            className="larga-cel-stamp pointer-events-none absolute -right-3 -bottom-3 w-20 h-20 rounded-full border-2 border-dashed border-current/35 flex flex-col items-center justify-center"
          >
            <JigStar size={16} />
            <span className="text-[8px] font-mono-code font-extrabold tracking-widest mt-0.5">
              STAMPED
            </span>
          </div>
        </div>

        {/* Perforated Tear Divider */}
        <div className="relative h-4 flex items-center bg-[var(--bg-surface)]">
          <span className="absolute -left-2.5 w-5 h-5 rounded-full bg-black/40 border border-[var(--border-strong)]" />
          <div className="w-full border-t-2 border-dashed border-[var(--border-hairline)] mx-4" />
          <span className="absolute -right-2.5 w-5 h-5 rounded-full bg-black/40 border border-[var(--border-strong)]" />
        </div>

        {/* Body & Highlights */}
        <div className="px-6 pb-6 pt-2 space-y-4 text-xs">
          <p className="text-[var(--text-secondary)] leading-relaxed">{celebration.subline}</p>

          <div className="space-y-2">
            {celebration.highlights.map((item, idx) => (
              <div
                key={idx}
                className="larga-elevated rounded-2xl px-3.5 py-2.5 flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
                <span className="font-semibold text-[var(--text-primary)]">{item}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono-code text-[var(--text-muted)]">
              <ShieldCheck className="w-3.5 h-3.5" /> SHA-256 Sealed
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const page = celebration.ctaPage;
                  setCelebration(null);
                  setActivePage(page);
                }}
                className="larga-btn-secondary px-3.5 py-2 rounded-full font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {celebration.ctaLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCelebration(null)}
                className="larga-btn-primary px-4 py-2 rounded-full font-bold cursor-pointer"
              >
                Awesome!
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
