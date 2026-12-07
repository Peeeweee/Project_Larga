import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bus,
  TrainFront,
  Ship,
  Plane,
  TramFront,
  ShieldCheck,
  ScanLine,
  Compass,
  MapPin,
} from 'lucide-react';

const INTRO_DURATION_MS = 10000;

interface LargaOpeningIntroProps {
  onFinish: () => void;
}

/**
 * 10-second realistic Leica-monochrome Ken Burns documentary opening sequence
 * featuring authentic everyday Philippine street commuting, LRT rail platforms,
 * and real transit tickets — culminating in the ornate Larga! Passport Cover reveal.
 */
export const LargaOpeningIntro: React.FC<LargaOpeningIntroProps> = ({ onFinish }) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [exiting, setExiting] = useState(false);

  const base = import.meta.env.BASE_URL;
  const scene1Img = `${base}intro/scene1-jeepney.jpg`;
  const scene2Img = `${base}intro/scene2-lrt.jpg`;
  const scene3Img = `${base}intro/scene3-tickets.jpg`;

  const triggerExit = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 380);
  };

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(INTRO_DURATION_MS, now - start);
      setElapsedMs(dt);
      if (dt >= INTRO_DURATION_MS) {
        triggerExit();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exiting]);

  const progressPct = Math.min(100, (elapsedMs / INTRO_DURATION_MS) * 100);
  const scene: 1 | 2 | 3 | 4 =
    elapsedMs < 2800 ? 1 : elapsedMs < 5600 ? 2 : elapsedMs < 7850 ? 3 : 4;

  const sceneLabels: { id: 1 | 2 | 3 | 4; label: string }[] = [
    { id: 1, label: '01 Street' },
    { id: 2, label: '02 Rail' },
    { id: 3, label: '03 Tickets' },
    { id: 4, label: '04 Larga!' },
  ];

  return (
    <div
      className={`fixed inset-0 z-[2000] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between overflow-hidden transition-opacity duration-350 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(color-mix(in srgb, var(--text-primary) 9%, transparent) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      {/* Hidden preloads so every real documentary frame cuts instantaneously */}
      <div className="hidden" aria-hidden="true">
        <img src={scene1Img} alt="" />
        <img src={scene2Img} alt="" />
        <img src={scene3Img} alt="" />
      </div>

      <style>{`
        @keyframes larga-kb-in {
          0% { transform: scale(1.0) translate3d(0%, 0%, 0); }
          100% { transform: scale(1.12) translate3d(-2%, -1%, 0); }
        }
        @keyframes larga-kb-pan {
          0% { transform: scale(1.1) translate3d(-2.5%, 0%, 0); }
          100% { transform: scale(1.02) translate3d(2%, -1%, 0); }
        }
        @keyframes larga-kb-macro {
          0% { transform: scale(1.02) translate3d(0%, 1.5%, 0); }
          100% { transform: scale(1.11) translate3d(0%, -1.5%, 0); }
        }
        @keyframes larga-scan-beam {
          0% { transform: translateY(0px); opacity: 0.25; }
          50% { transform: translateY(240px); opacity: 0.95; }
          100% { transform: translateY(0px); opacity: 0.25; }
        }
        @keyframes larga-stamp-drop {
          0% { transform: scale(1.95) rotate(-18deg); opacity: 0; }
          60% { transform: scale(0.93) rotate(-7deg); opacity: 1; }
          100% { transform: scale(1) rotate(-8deg); opacity: 1; }
        }
        @keyframes larga-ripple {
          0% { transform: scale(0.7); opacity: 0.7; }
          100% { transform: scale(1.7); opacity: 0; }
        }
        @keyframes larga-spin-slow {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes larga-spin-rev {
          0% { transform: rotate(360deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes larga-enter {
          0% { opacity: 0; transform: translateY(6px); }
          100% { opacity: 1; transform: translateY(0px); }
        }
        @keyframes larga-pop-in {
          0% { opacity: 0; transform: scale(0.82) rotate(var(--stamp-rot, 0deg)); }
          70% { opacity: 1; transform: scale(1.05) rotate(var(--stamp-rot, 0deg)); }
          100% { opacity: 1; transform: scale(1) rotate(var(--stamp-rot, 0deg)); }
        }
        .larga-anim-enter { animation: larga-enter 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .larga-kb-1 { animation: larga-kb-in 3.2s ease-out forwards; }
        .larga-kb-2 { animation: larga-kb-pan 3.2s ease-out forwards; }
        .larga-kb-3 { animation: larga-kb-macro 2.6s ease-out forwards; }
        .larga-anim-scan { animation: larga-scan-beam 1.5s ease-in-out infinite; }
        .larga-anim-stamp { animation: larga-stamp-drop 0.48s cubic-bezier(0.22, 1, 0.36, 1) 0.35s both; }
        .larga-anim-ripple { animation: larga-ripple 1.2s ease-out 0.6s infinite; }
        .larga-anim-spin { animation: larga-spin-slow 18s linear infinite; }
        .larga-anim-spin-rev { animation: larga-spin-rev 26s linear infinite; }
        .larga-anim-pop { animation: larga-pop-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) both; }
      `}</style>

      {/* Top Editorial Folio Bar */}
      <div className="px-5 sm:px-10 pt-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[1.5px] border-[var(--border-strong)] flex items-center justify-center font-sketch font-bold text-sm leading-none">
            L!
          </div>
          <span className="font-mono-code text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            00:{String(Math.min(10, Math.floor(elapsedMs / 1000))).padStart(2, '0')} / 00:10
          </span>
          <div className="hidden md:flex items-center gap-1 ml-2">
            {sceneLabels.map((s) => (
              <span
                key={s.id}
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold transition-all ${
                  scene === s.id
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]'
                    : 'text-[var(--text-muted)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                }`}
              >
                {s.label}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={triggerExit}
          className="larga-btn-secondary px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          Skip Intro
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Center Cinematic Documentary Stage */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8">
        <div className="w-full max-w-4xl">
          {/* SCENE 1: REALISTIC LEICA MONOCHROME STREET COMMUTE (JEEPNEY & PASSENGERS) */}
          {scene === 1 && (
            <div key="scene-1" className="larga-anim-enter space-y-4 text-center">
              <div className="larga-surface rounded-3xl p-2.5 sm:p-3 overflow-hidden">
                <div className="relative rounded-2xl overflow-hidden aspect-[16/8.6] bg-black border border-[var(--border-strong)]">
                  <img
                    src={scene1Img}
                    alt="Everyday Philippine jeepney commute"
                    className="larga-kb-1 w-full h-full object-cover grayscale contrast-[1.22] brightness-[0.92]"
                  />
                  {/* Subtle dark vignette for crisp editorial typography */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/40 pointer-events-none" />

                  {/* Viewfinder Corner Crop Marks */}
                  <div className="pointer-events-none absolute top-3.5 left-3.5 w-4 h-4 border-t-2 border-l-2 border-white/75" />
                  <div className="pointer-events-none absolute top-3.5 right-3.5 w-4 h-4 border-t-2 border-r-2 border-white/75" />
                  <div className="pointer-events-none absolute bottom-3.5 left-3.5 w-4 h-4 border-b-2 border-l-2 border-white/75" />
                  <div className="pointer-events-none absolute bottom-3.5 right-3.5 w-4 h-4 border-b-2 border-r-2 border-white/75" />

                  {/* Top Documentary Telemetry HUD */}
                  <div className="absolute top-4 left-6 right-6 flex items-center justify-between text-[10px] font-mono-code text-white/90 tracking-wider uppercase">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/25">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      06:45 AM · STREET COMMUTE
                    </span>
                    <span className="hidden sm:inline px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/25">
                      PUJ · MABINI — DIVISORIA
                    </span>
                  </div>

                  {/* Bottom Left Editorial Caption Overlay */}
                  <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4 text-left text-white">
                    <div>
                      <div className="font-mono-code text-[10px] uppercase tracking-widest text-white/75">
                        SCENE 01 · EVERYDAY TRANSIT
                      </div>
                      <h1 className="font-sketch text-3xl sm:text-5xl font-bold leading-tight mt-0.5">
                        Every morning, millions move.
                      </h1>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-black text-[11px] font-bold shrink-0">
                      <TramFront className="w-3.5 h-3.5" /> Jeepney &amp; Bus
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Real streets, real commuters, real rides — every daily trip has a story.
              </p>
            </div>
          )}

          {/* SCENE 2: REALISTIC LEICA MONOCHROME LRT-1 RAIL PLATFORM & COMMUTERS */}
          {scene === 2 && (
            <div key="scene-2" className="larga-anim-enter space-y-4 text-center">
              <div className="larga-surface rounded-3xl p-2.5 sm:p-3 overflow-hidden">
                <div className="relative rounded-2xl overflow-hidden aspect-[16/8.6] bg-black border border-[var(--border-strong)]">
                  <img
                    src={scene2Img}
                    alt="Manila LRT commuter station platform"
                    className="larga-kb-2 w-full h-full object-cover grayscale contrast-[1.2] brightness-[0.9]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/15 to-black/40 pointer-events-none" />

                  <div className="pointer-events-none absolute top-3.5 left-3.5 w-4 h-4 border-t-2 border-l-2 border-white/75" />
                  <div className="pointer-events-none absolute top-3.5 right-3.5 w-4 h-4 border-t-2 border-r-2 border-white/75" />
                  <div className="pointer-events-none absolute bottom-3.5 left-3.5 w-4 h-4 border-b-2 border-l-2 border-white/75" />
                  <div className="pointer-events-none absolute bottom-3.5 right-3.5 w-4 h-4 border-b-2 border-r-2 border-white/75" />

                  <div className="absolute top-4 left-6 right-6 flex items-center justify-between text-[10px] font-mono-code text-white/90 tracking-wider uppercase">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/25">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      09:15 AM · LRT-1 PLATFORM
                    </span>
                    <span className="hidden sm:inline px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/25">
                      NORTH &amp; SOUTHBOUND RAIL
                    </span>
                  </div>

                  <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4 text-left text-white">
                    <div>
                      <div className="font-mono-code text-[10px] uppercase tracking-widest text-white/75">
                        SCENE 02 · CONNECTED CITIES
                      </div>
                      <h1 className="font-sketch text-3xl sm:text-5xl font-bold leading-tight mt-0.5">
                        Across stations, islands &amp; skies.
                      </h1>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-black text-[11px] font-bold shrink-0">
                      <TrainFront className="w-3.5 h-3.5" /> Rail · Ferry · Air
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                From elevated urban rail platforms to inter-island ferries and flights.
              </p>
            </div>
          )}

          {/* SCENE 3: REAL PHILIPPINE BUS TICKETS + LIVE OCR SCAN LASER + VERIFIED STAMP */}
          {scene === 3 && (
            <div key="scene-3" className="larga-anim-enter space-y-4 text-center">
              <div className="larga-surface rounded-3xl p-2.5 sm:p-3 overflow-hidden">
                <div className="relative rounded-2xl overflow-hidden aspect-[16/8.6] bg-black border border-[var(--border-strong)]">
                  <img
                    src={scene3Img}
                    alt="Authentic Philippine transit tickets"
                    className="larga-kb-3 w-full h-full object-cover grayscale contrast-[1.25] brightness-[0.82]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/25 to-black/45 pointer-events-none" />

                  {/* Live Animated OCR Scanner Beam sweeping the real tickets */}
                  <div className="larga-anim-scan absolute inset-x-0 top-0 h-1 bg-white shadow-[0_0_16px_4px_rgba(255,255,255,0.85)] z-20 pointer-events-none" />

                  {/* Top Live Extraction Chips */}
                  <div className="absolute top-4 left-6 right-6 flex items-center justify-between gap-2 flex-wrap text-[10px] font-mono-code text-white">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-sm border border-white/30">
                      <ScanLine className="w-3 h-3" /> OCR EXTRACTED · ₱140.00 · RRCG
                    </span>
                    <span className="hidden sm:inline px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-sm border border-white/30">
                      SHA-256 · 0x75f0...bb6f
                    </span>
                  </div>

                  {/* Center Tactile Verified Stamp Drop + Ripple */}
                  <div className="larga-anim-stamp absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 z-30">
                    <div className="larga-anim-ripple absolute inset-0 rounded-2xl border-2 border-white pointer-events-none" />
                    <div className="px-5 py-2 rounded-2xl border-2 border-white bg-black/90 text-white font-mono-code text-sm sm:text-base font-extrabold tracking-widest uppercase shadow-[4px_5px_0px_rgba(255,255,255,0.35)]">
                      VERIFIED ✓ · ON-CHAIN
                    </div>
                  </div>

                  {/* Bottom Caption Overlay */}
                  <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4 text-left text-white">
                    <div>
                      <div className="font-mono-code text-[10px] uppercase tracking-widest text-white/75">
                        SCENE 03 · TAMPER-PROOF RECORD
                      </div>
                      <h1 className="font-sketch text-3xl sm:text-5xl font-bold leading-tight mt-0.5">
                        Every ticket, scanned &amp; sealed.
                      </h1>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-black text-[11px] font-bold shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" /> SHA-256 Chain
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Snap paper stubs or book digital passes — automatically logged and cryptographically verified.
              </p>
            </div>
          )}

          {/* SCENE 4: ORNATE PASSPORT-COVER LARGA! BRAND FINALE */}
          {scene === 4 && (
            <div
              key="scene-4"
              className="larga-anim-enter larga-surface rounded-3xl p-6 sm:p-10 relative overflow-hidden"
            >
              {/* Double Hairline Passport Border + Corner Crosshairs */}
              <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[var(--border-hairline)]" />
              <div className="pointer-events-none absolute top-5 left-5 w-5 h-5 border-t-2 border-l-2 border-[var(--border-strong)] opacity-55" />
              <div className="pointer-events-none absolute top-5 right-5 w-5 h-5 border-t-2 border-r-2 border-[var(--border-strong)] opacity-55" />
              <div className="pointer-events-none absolute bottom-5 left-5 w-5 h-5 border-b-2 border-l-2 border-[var(--border-strong)] opacity-55" />
              <div className="pointer-events-none absolute bottom-5 right-5 w-5 h-5 border-b-2 border-r-2 border-[var(--border-strong)] opacity-55" />

              {/* Subtle Radial Sunburst Ink Lines behind Center Crest */}
              <svg
                viewBox="0 0 400 240"
                className="pointer-events-none absolute inset-0 w-full h-full text-[var(--text-primary)] opacity-[0.06]"
                fill="none"
              >
                <g stroke="currentColor" strokeWidth="1" strokeDasharray="4 6">
                  <line x1="200" y1="110" x2="20" y2="10" />
                  <line x1="200" y1="110" x2="380" y2="10" />
                  <line x1="200" y1="110" x2="0" y2="110" />
                  <line x1="200" y1="110" x2="400" y2="110" />
                  <line x1="200" y1="110" x2="20" y2="220" />
                  <line x1="200" y1="110" x2="380" y2="220" />
                </g>
              </svg>

              {/* 4 Ornate Corner Passport Stamps & Tags (sm+) */}
              <div
                className="larga-anim-pop hidden sm:flex flex-col items-center justify-center absolute top-8 left-9 w-22 h-22 rounded-full border-2 border-dashed border-[var(--border-strong)]/60 text-[9px] font-mono-code font-bold uppercase tracking-wider text-[var(--text-secondary)] bg-[var(--bg-surface)]/80"
                style={{ '--stamp-rot': '-12deg', animationDelay: '0.08s' } as React.CSSProperties}
              >
                <span>DAVAO</span>
                <span className="text-[7px] opacity-75">★ PH ★</span>
                <span>ARRIVED</span>
              </div>

              <div
                className="larga-anim-pop hidden sm:flex flex-col items-center justify-center absolute top-9 right-9 px-3.5 py-2 rounded-xl border-2 border-[var(--border-strong)]/65 text-[9px] font-mono-code font-bold uppercase tracking-widest text-[var(--text-primary)] bg-[var(--bg-elevated)]"
                style={{ '--stamp-rot': '7deg', animationDelay: '0.16s' } as React.CSSProperties}
              >
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> SHA-256
                </span>
                <span className="text-[8px] text-[var(--text-secondary)]">POLYGON READY</span>
              </div>

              <div
                className="larga-anim-pop hidden sm:flex items-center gap-1.5 absolute bottom-16 left-9 px-3 py-1.5 rounded-xl border-[1.5px] border-dashed border-[var(--border-strong)]/55 text-[9px] font-mono-code font-bold uppercase text-[var(--text-secondary)] bg-[var(--bg-surface)]"
                style={{ '--stamp-rot': '6deg', animationDelay: '0.24s' } as React.CSSProperties}
              >
                <MapPin className="w-3 h-3" />
                <span>DVO → CEB → MNL</span>
              </div>

              <div
                className="larga-anim-pop hidden sm:flex flex-col items-center justify-center absolute bottom-15 right-9 w-20 h-20 rounded-full border-2 border-[var(--border-strong)]/55 text-[8px] font-mono-code font-bold uppercase text-center text-[var(--text-secondary)] bg-[var(--bg-elevated)] p-2"
                style={{ '--stamp-rot': '-9deg', animationDelay: '0.3s' } as React.CSSProperties}
              >
                <Compass className="w-3.5 h-3.5 mb-0.5" />
                <span>ISLAND</span>
                <span>HOPPER</span>
              </div>

              {/* Center Triple-Ring Astrolabe Crest + Larga! Logotype */}
              <div className="relative z-10 flex flex-col items-center text-center space-y-4 py-1">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg
                    viewBox="0 0 160 160"
                    className="larga-anim-spin absolute inset-0 w-full h-full text-[var(--text-primary)] opacity-45"
                    fill="none"
                  >
                    <circle cx="80" cy="80" r="74" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 6" />
                    <circle cx="80" cy="6" r="3.5" fill="currentColor" />
                    <circle cx="154" cy="80" r="2.5" fill="currentColor" />
                    <circle cx="80" cy="154" r="3.5" fill="currentColor" />
                    <circle cx="6" cy="80" r="2.5" fill="currentColor" />
                  </svg>
                  <svg
                    viewBox="0 0 160 160"
                    className="larga-anim-spin-rev absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] text-[var(--text-primary)] opacity-30"
                    fill="none"
                  >
                    <circle cx="80" cy="80" r="64" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 5" />
                    <path d="M80 12 L84 20 L80 18 L76 20 Z" fill="currentColor" />
                  </svg>
                  <div className="w-24 h-24 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[3px] border-[var(--border-strong)] shadow-[4px_6px_0px_var(--border-hairline)] flex items-center justify-center font-sketch font-bold text-5xl leading-none">
                    L!
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h1 className="font-sketch text-6xl sm:text-7xl font-bold tracking-tight leading-none">
                    <span className="ink-highlight">Larga!</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                    Every commute. Every island. Every ticket — stamped &amp; verified.
                  </p>
                </div>

                {/* 5-Mode Transit Ribbon */}
                <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap pt-1">
                  {[
                    { icon: <Bus className="w-3.5 h-3.5" />, label: 'Bus' },
                    { icon: <TramFront className="w-3.5 h-3.5" />, label: 'Jeepney' },
                    { icon: <TrainFront className="w-3.5 h-3.5" />, label: 'Rail' },
                    { icon: <Ship className="w-3.5 h-3.5" />, label: 'Ferry' },
                    { icon: <Plane className="w-3.5 h-3.5" />, label: 'Flight' },
                  ].map((m, idx) => (
                    <span
                      key={m.label}
                      className="larga-anim-pop inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[var(--bg-elevated)] border-[1.5px] border-[var(--border-strong)] text-[var(--text-primary)]"
                      style={{ animationDelay: `${0.08 + idx * 0.06}s` }}
                    >
                      {m.icon}
                      {m.label}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-3 flex-wrap text-[10px] font-mono-code text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1">
                    <ScanLine className="w-3 h-3" /> OCR Ticket Scan
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Compass className="w-3 h-3" /> World Map
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> SHA-256 Chain
                  </span>
                </div>

                <div className="pt-2.5 border-t border-[var(--border-hairline)] w-full max-w-lg flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)]">
                  <span>7.1907° N · 125.4553° E</span>
                  <span className="hidden sm:inline">REPUBLIC OF TRAVELERS</span>
                  <span>PASSPORT EDITION 2026</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 10-second monochrome progress bar */}
      <div className="px-5 sm:px-10 pb-6 space-y-2">
        <div className="max-w-4xl mx-auto">
          <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] overflow-hidden">
            <div
              className="h-full bg-[var(--text-primary)] transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)]">
            <span>
              {scene === 1
                ? '01 · 06:45 AM · STREET COMMUTE'
                : scene === 2
                  ? '02 · 09:15 AM · LRT-1 RAIL PLATFORM'
                  : scene === 3
                    ? '03 · REAL TICKETS · OCR & SHA-256 SEALED'
                    : '04 · WELCOME TO LARGA!'}
            </span>
            <span>Press Esc or Space to skip</span>
          </div>
        </div>
      </div>
    </div>
  );
};
