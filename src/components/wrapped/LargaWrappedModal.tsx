import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Pause,
  Play,
  Route,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Campfire as JigCampfire,
  Confetti as JigConfetti,
  Leaf as JigLeaf,
  Money as JigMoney,
  Pin as JigPin,
  Star as JigStar,
} from 'jiggicons-react';
import { useLarga } from '../../context/LargaContext';
import {
  CO2_KG_PER_PASSENGER_KM,
  formatDistance,
  formatMoney,
  PRIVATE_CAR_CO2_KG_PER_KM,
  TRANSPORT_MODE_META,
} from '../../utils/format';
import { downloadPassportCardPng } from '../../utils/passportCardExport';
import {
  computeCommuterStreaks,
  computeRouteRegulars,
  evaluateByaheBingo,
} from '../../utils/engagement';
import { mintBadgeOnPolygon, requestSponsoredGaslessMint } from '../../utils/polygonClient';
import { mintSimulatedTicketProof } from '../../utils/blockchain';
import type { Address } from 'viem';

const SLIDE_DURATION_MS = 5500;
const TOTAL_SLIDES = 5;

function useCountUp(target: number, active: boolean, durationMs = 950): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) {
      setVal(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      // easeOutExpo
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setVal(target * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, active, durationMs]);
  return val;
}

export const LargaWrappedModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { state, metrics, pushToast } = useLarga();
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mintingWrapped, setMintingWrapped] = useState(false);

  const currency = state.settings.currency;
  const year = new Date().getFullYear();

  const wrapped = useMemo(() => {
    const totalSpentPhp = state.journeys.reduce((acc, j) => acc + j.farePhp, 0);
    let co2SavedKg = 0;
    for (const j of state.journeys) {
      if (j.mode === 'bus' || j.mode === 'jeepney' || j.mode === 'train' || j.mode === 'ferry') {
        const factor = CO2_KG_PER_PASSENGER_KM[j.mode] ?? 0.11;
        co2SavedKg += Math.max(0, j.distanceKm * (PRIVATE_CAR_CO2_KG_PER_KM - factor));
      }
    }
    const regulars = computeRouteRegulars(state.journeys);
    const streaks = computeCommuterStreaks(state);
    const bingo = evaluateByaheBingo(state);

    const persona =
      co2SavedKg >= 40
        ? { title: 'Eco-Transit Vanguard', tag: 'LOW-CARBON COMMUTER' }
        : metrics.totalDestinationsVisited >= 6
        ? { title: 'Archipelago Voyager', tag: 'ISLAND EXPLORER' }
        : streaks.daysUnderBudgetStreak >= 7
        ? { title: 'Budget Strategist', tag: 'SMART SAVER' }
        : { title: 'Everyday Pathfinder', tag: 'CITY NAVIGATOR' };

    return {
      totalSpentPhp,
      co2SavedKg: Number(co2SavedKg.toFixed(1)),
      topRoute: regulars[0] || null,
      streaks,
      bingo,
      persona,
      blocksCount: (state.ledgerBlocks || []).length,
      badgesCount: Object.keys(state.unlockedAchievementDates).length,
    };
  }, [state, metrics.totalDestinationsVisited]);

  // Reset to Slide 0 when opened
  useEffect(() => {
    if (open) {
      setSlide(0);
      setProgress(0);
      setPaused(false);
    }
  }, [open]);

  // Auto-advancing Spotify Wrapped story progress timer
  useEffect(() => {
    if (!open || paused || slide >= TOTAL_SLIDES - 1) return;
    let raf = 0;
    let last = performance.now();
    let acc = progress * SLIDE_DURATION_MS;

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      acc += dt;
      if (acc >= SLIDE_DURATION_MS) {
        setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1));
        setProgress(0);
        return;
      }
      setProgress(acc / SLIDE_DURATION_MS);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, paused, slide]);

  // Keyboard navigation (Arrows / Space / Esc)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') {
        setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1));
        setProgress(0);
      } else if (e.key === 'ArrowLeft') {
        setSlide((s) => Math.max(0, s - 1));
        setProgress(0);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const animKm = useCountUp(metrics.totalDistanceKm, open && slide === 0, 1000);
  const animSpent = useCountUp(wrapped.totalSpentPhp, open && slide === 3, 950);
  const animCities = useCountUp(metrics.totalDestinationsVisited, open && slide === 3, 850);
  const animCo2 = useCountUp(wrapped.co2SavedKg, open && slide === 3, 1050);

  if (!open) return null;

  const goTo = (idx: number) => {
    setSlide(Math.max(0, Math.min(TOTAL_SLIDES - 1, idx)));
    setProgress(0);
  };

  const handleDownloadWrappedPng = () => {
    const blocks = state.ledgerBlocks || [];
    downloadPassportCardPng({
      name: `${state.profile.name} · ${year} Wrapped`,
      username: state.profile.username,
      homeCity: state.profile.homeCity,
      passportId: state.profile.passportId,
      memberSince: state.profile.memberSince,
      explorerRank: `Lvl ${metrics.explorerLevel} · ${metrics.explorerTitle}`,
      totalTrips: metrics.totalJourneys,
      totalDistanceKm: metrics.totalDistanceKm,
      destinationsVisited: metrics.totalDestinationsVisited,
      destinationsTotal: metrics.totalDestinationsCount,
      explorationPercent: metrics.explorationPercent,
      mostUsedMode: metrics.mostUsedMode,
      badgesUnlocked: wrapped.badgesCount,
      chainBlocksCount: blocks.length,
      chainHeadHash: blocks.length > 0 ? blocks[blocks.length - 1].blockHash : undefined,
      darkTheme: true,
    });
    pushToast({
      title: `Larga Wrapped ${year} PNG downloaded`,
      variant: 'success',
    });
  };

  const handleCopyPublicLink = () => {
    const handle = state.profile.username.replace(/^@/, '');
    const url = `${window.location.origin}${window.location.pathname}?passport=${encodeURIComponent(handle)}`;
    void navigator.clipboard?.writeText(url);
    pushToast({
      title: 'Public Passport link copied',
      description: url,
      variant: 'info',
    });
  };

  const handleMintWrappedNft = async () => {
    if (mintingWrapped) return;
    setMintingWrapped(true);
    const wrappedCode = `LARGA-WRAPPED-${year}-${state.profile.homeCity.split(',')[0].trim().toUpperCase()}`;
    try {
      const res = await requestSponsoredGaslessMint(state.profile.walletAddress, wrappedCode);
      pushToast({
        title: `Larga Wrapped ${year} Soulbound NFT minted gasless!`,
        description: `Sponsored Polygon tx: ${res.txHash.slice(0, 16)}...`,
        variant: 'success',
      });
    } catch {
      try {
        const res = await mintBadgeOnPolygon(state.profile.walletAddress as Address, wrappedCode);
        pushToast({
          title: `Larga Wrapped ${year} Soulbound NFT minted!`,
          description: `Polygon Amoy tx: ${res.txHash.slice(0, 16)}...`,
          variant: 'success',
        });
      } catch {
        const localProof = mintSimulatedTicketProof(
          wrappedCode,
          state.profile.walletAddress,
          new Date().toISOString()
        );
        pushToast({
          title: `Larga Wrapped ${year} sealed as Soulbound stamp`,
          description: `Optional non-transferable stamp ${localProof.tokenId} (city-level metadata only).`,
          variant: 'info',
        });
      }
    } finally {
      setMintingWrapped(false);
    }
  };

  // Distinct editorial Spotify-Wrapped-inspired palette per slide (matching Larga's bold graphic style)
  const slidePalettes = [
    'bg-[#0f0f0e] text-[#faf8f2]', // Slide 0: Obsidian Kinetic Opener
    'bg-[#faf6eb] text-[#141414]', // Slide 1: Editorial Cream Transit Route
    'bg-[#181410] text-[#f5e9d3]', // Slide 2: Vintage Kraft Midnight Persona
    'bg-[#111915] text-[#ecfdf5]', // Slide 3: Deep Forest Eco & Budget
    'bg-[#0d0d0d] text-[#ffffff]', // Slide 4: Verified Monochrome Finale
  ];

  return (
    <div
      className="fixed inset-0 z-[1500] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <style>{`
        @keyframes wrap-rise {
          0% { opacity: 0; transform: translateY(28px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes wrap-slam {
          0% { opacity: 0; transform: scale(1.65) rotate(-14deg); }
          70% { opacity: 1; transform: scale(0.95) rotate(-4deg); }
          100% { opacity: 1; transform: scale(1) rotate(-5deg); }
        }
        @keyframes wrap-dash {
          0% { stroke-dashoffset: 260; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes wrap-spin-slow {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes wrap-marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes wrap-float {
          0%, 100% { transform: translateY(0px); opacity: 0.45; }
          50% { transform: translateY(-14px); opacity: 0.9; }
        }
        .wrap-rise-1 { animation: wrap-rise 0.55s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .wrap-rise-2 { animation: wrap-rise 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.14s both; }
        .wrap-rise-3 { animation: wrap-rise 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both; }
        .wrap-slam { animation: wrap-slam 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.25s both; }
        .wrap-dash { stroke-dasharray: 260; animation: wrap-dash 1.2s ease-out 0.2s both; }
        .wrap-spin { animation: wrap-spin-slow 18s linear infinite; }
        .wrap-marquee { animation: wrap-marquee 14s linear infinite; }
        .wrap-float { animation: wrap-float 3.4s ease-in-out infinite; }
      `}</style>

      {/* Spotify-Wrapped Style Vertical Story Frame */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[440px] h-[640px] max-h-[90vh] rounded-[32px] overflow-hidden border-2 border-white/20 shadow-2xl flex flex-col justify-between transition-colors duration-500 ${slidePalettes[slide]}`}
      >
        {/* Top Story Progress Bars + Controls */}
        <div className="relative z-30 px-5 pt-4 pb-2 space-y-3">
          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
              const fillPct =
                idx < slide
                  ? 100
                  : idx === slide
                  ? slide === TOTAL_SLIDES - 1
                    ? 100
                    : Math.round(progress * 100)
                  : 0;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className="h-1 rounded-full bg-current/25 overflow-hidden cursor-pointer"
                >
                  <div
                    className="h-full bg-current transition-[width] duration-75"
                    style={{ width: `${fillPct}%` }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono-code">
            <span className="font-bold tracking-widest uppercase opacity-80">
              LARGA WRAPPED · {year}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                title={paused ? 'Resume story' : 'Pause story'}
                className="w-7 h-7 rounded-full border border-current/25 flex items-center justify-center hover:bg-current/10 cursor-pointer"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                title="Close Wrapped"
                className="w-7 h-7 rounded-full border border-current/25 flex items-center justify-center hover:bg-current/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Animated Kinetic Background Layer per Slide */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
          {slide === 0 && (
            <>
              <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full border border-dashed border-current/15 wrap-spin" />
              <div className="absolute -left-20 bottom-20 w-56 h-56 rounded-full border border-current/10 wrap-spin" />
              <div className="absolute bottom-24 left-0 right-0 overflow-hidden opacity-[0.06] whitespace-nowrap font-sketch text-7xl font-bold">
                <div className="inline-block wrap-marquee">
                  LARGA · BYAHE · {year} · VERIFIED · LARGA · BYAHE · {year} · VERIFIED ·&nbsp;
                </div>
              </div>
            </>
          )}
          {slide === 1 && (
            <svg viewBox="0 0 400 600" className="w-full h-full opacity-15">
              <path
                d="M -20 460 C 90 380, 140 240, 220 260 C 300 280, 320 140, 420 90"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                className="wrap-dash"
              />
            </svg>
          )}
          {slide === 2 && (
            <div className="absolute inset-0 flex items-center justify-center opacity-10">
              <div className="w-80 h-80 rounded-full border-2 border-dashed border-current wrap-spin" />
            </div>
          )}
          {slide === 3 && (
            <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-emerald-400/15 to-transparent" />
          )}
          {slide === 4 && (
            <>
              {[18, 76, 32, 85, 52].map((leftPct, i) => (
                <Sparkles
                  key={i}
                  style={{
                    left: `${leftPct}%`,
                    top: `${16 + i * 14}%`,
                    animationDelay: `${i * 0.45}s`,
                  }}
                  className="absolute w-4 h-4 wrap-float"
                />
              ))}
            </>
          )}
        </div>

        {/* Main Choreographed Slide Stage */}
        <div key={slide} className="relative z-20 flex-1 flex flex-col justify-center px-6 sm:px-7 py-2">
          {slide === 0 && (
            <div className="space-y-5">
              <div className="wrap-rise-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-current/25 text-[10px] font-mono-code uppercase tracking-widest">
                <Compass className="w-3.5 h-3.5" /> Your Year in Motion
              </div>
              <div className="wrap-rise-2">
                <div className="text-xs font-mono-code uppercase opacity-65">Total Distance Logged</div>
                <div className="font-sketch text-6xl sm:text-7xl font-bold leading-none mt-1">
                  {formatDistance(Math.round(animKm))}
                </div>
              </div>
              <p className="wrap-rise-3 text-sm opacity-85 leading-relaxed">
                Across <strong>{metrics.totalJourneys} verified rides</strong>, you moved from daily commutes to new horizons.
              </p>
              <div className="wrap-slam inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl border-2 border-dashed border-current font-mono-code text-xs font-extrabold uppercase tracking-wider">
                <JigStar size={15} className="shrink-0" />
                <span>Lvl {metrics.explorerLevel} · {metrics.explorerTitle}</span>
              </div>
            </div>
          )}

          {slide === 1 && (
            <div className="space-y-5">
              <div className="wrap-rise-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-current/30 text-[10px] font-mono-code uppercase tracking-widest">
                <Route className="w-3.5 h-3.5" /> Your #1 Signature Route
              </div>
              <div className="wrap-rise-2 font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                {wrapped.topRoute
                  ? `${wrapped.topRoute.originName} → ${wrapped.topRoute.destinationName}`
                  : metrics.mostTraveledRoute}
              </div>
              <div className="wrap-rise-3 rounded-2xl border-2 border-current p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono-code">
                  <span className="opacity-70">FAVORITE MODE</span>
                  <span className="font-extrabold uppercase">
                    {TRANSPORT_MODE_META[metrics.mostUsedMode].label}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono-code">
                  <span className="opacity-70">RIDES ON #1 ROUTE</span>
                  <span className="font-extrabold">{wrapped.topRoute?.ridesCount || 1} trips</span>
                </div>
              </div>
            </div>
          )}

          {slide === 2 && (
            <div className="space-y-5 text-center">
              <div className="wrap-rise-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-current/30 text-[10px] font-mono-code uppercase tracking-widest">
                <JigCampfire size={14} /> Your Commuter Persona
              </div>
              <div className="wrap-slam mx-auto w-44 h-44 rounded-full border-2 border-dashed border-current flex flex-col items-center justify-center p-4">
                <span className="text-[9px] font-mono-code tracking-[0.2em] uppercase opacity-75">
                  {wrapped.persona.tag}
                </span>
                <span className="font-sketch text-3xl font-bold leading-tight mt-1">
                  {wrapped.persona.title}
                </span>
              </div>
              <div className="wrap-rise-3 grid grid-cols-2 gap-3 text-left">
                <div className="rounded-2xl bg-current/10 p-3.5">
                  <div className="font-mono-code text-2xl font-extrabold">
                    {wrapped.streaks.daysUnderBudgetStreak}d
                  </div>
                  <div className="text-[11px] opacity-75">Under-budget streak</div>
                </div>
                <div className="rounded-2xl bg-current/10 p-3.5">
                  <div className="font-mono-code text-2xl font-extrabold">
                    {wrapped.bingo.completedLines.length}/8
                  </div>
                  <div className="text-[11px] opacity-75">Byahe Bingo lines</div>
                </div>
              </div>
            </div>
          )}

          {slide === 3 && (
            <div className="space-y-5">
              <div className="wrap-rise-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-current/25 text-[10px] font-mono-code uppercase tracking-widest">
                <JigLeaf size={14} /> Budget, Cities &amp; Planet
              </div>
              <div className="wrap-rise-2 space-y-3">
                <div className="rounded-2xl bg-current/10 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <JigMoney size={20} className="opacity-85" />
                    <span className="text-xs font-mono-code uppercase opacity-80">Total Fares</span>
                  </div>
                  <span className="font-mono-code text-2xl font-extrabold">
                    {formatMoney(Math.round(animSpent), currency)}
                  </span>
                </div>
                <div className="rounded-2xl bg-current/10 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <JigPin size={20} className="opacity-85" />
                    <span className="text-xs font-mono-code uppercase opacity-80">Cities Stamped</span>
                  </div>
                  <span className="font-mono-code text-2xl font-extrabold">
                    {Math.round(animCities)}
                  </span>
                </div>
                <div className="rounded-2xl border border-current/40 bg-current/15 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <JigLeaf size={20} />
                    <span className="text-xs font-mono-code uppercase">CO₂ Saved vs Car</span>
                  </div>
                  <span className="font-mono-code text-2xl font-extrabold">
                    {animCo2.toFixed(1)} kg
                  </span>
                </div>
              </div>
            </div>
          )}

          {slide === 4 && (
            <div className="space-y-4">
              <div className="wrap-rise-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-current/25 text-[10px] font-mono-code uppercase tracking-widest">
                <JigConfetti size={14} /> Cryptographically Verified
              </div>
              <div className="wrap-rise-2 font-sketch text-4xl font-bold leading-tight">
                {wrapped.blocksCount} SHA-256 Blocks · {wrapped.badgesCount} Badges
              </div>
              <p className="wrap-rise-2 text-xs opacity-80 leading-relaxed">
                Save your {year} Larga Wrapped card, share your privacy-safe Public Passport, or mint an optional gasless Soulbound stamp.
              </p>
              <div className="wrap-rise-3 flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadWrappedPng}
                  className="w-full py-2.5 rounded-full text-xs font-bold bg-white text-black inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
                >
                  <Download className="w-3.5 h-3.5" /> Download Wrapped PNG
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPublicLink}
                    className="py-2.5 rounded-full text-xs font-bold border border-white/35 inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white/10"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Copy Link
                  </button>
                  <button
                    type="button"
                    disabled={mintingWrapped}
                    onClick={() => void handleMintWrappedNft()}
                    className="py-2.5 rounded-full text-xs font-bold border border-white/35 inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white/10 disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {mintingWrapped ? 'Minting...' : 'Mint NFT'}
                  </button>
                </div>
              </div>
              <div className="text-[10px] opacity-60 text-center pt-1">
                Earned only · Non-transferable · Optional · City-name metadata only.
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation Dock */}
        <div className="relative z-30 px-5 pb-5 pt-2 flex items-center justify-between gap-2 text-xs">
          <button
            type="button"
            disabled={slide === 0}
            onClick={() => goTo(slide - 1)}
            className="px-3.5 py-2 rounded-full font-bold border border-current/30 inline-flex items-center gap-1 cursor-pointer disabled:opacity-30 hover:bg-current/10"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Back
          </button>
          <span className="font-mono-code text-[11px] opacity-70">
            {state.profile.username} · {slide + 1}/{TOTAL_SLIDES}
          </span>
          {slide < TOTAL_SLIDES - 1 ? (
            <button
              type="button"
              onClick={() => goTo(slide + 1)}
              className="px-4 py-2 rounded-full font-bold bg-current text-transparent cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 text-white mix-blend-difference">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full font-bold bg-white text-black cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
