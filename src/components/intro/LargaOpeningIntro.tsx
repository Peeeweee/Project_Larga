import React, { useEffect, useState } from 'react';
import { ArrowRight, Bus, TrainFront, Ship, Plane, TramFront, ShieldCheck } from 'lucide-react';

const INTRO_DURATION_MS = 10000;

interface LargaOpeningIntroProps {
  onFinish: () => void;
}

/**
 * 10-second richly detailed Black & White paper-and-ink opening animation
 * celebrating everyday commuters across street, rail, sea, and sky, culminating
 * in an editorial Larga! passport-and-compass brand reveal.
 */
export const LargaOpeningIntro: React.FC<LargaOpeningIntroProps> = ({ onFinish }) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [exiting, setExiting] = useState(false);

  const triggerExit = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 420);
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
    elapsedMs < 2800 ? 1 : elapsedMs < 5600 ? 2 : elapsedMs < 7900 ? 3 : 4;

  return (
    <div
      className={`fixed inset-0 z-[2000] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between overflow-hidden transition-opacity duration-400 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Silky 60fps ink-sketch motion keyframes */}
      <style>{`
        @keyframes larga-drive-right {
          0% { transform: translateX(-220px); }
          100% { transform: translateX(880px); }
        }
        @keyframes larga-drive-left {
          0% { transform: translateX(860px); }
          100% { transform: translateX(-220px); }
        }
        @keyframes larga-bike {
          0% { transform: translateX(-90px); }
          100% { transform: translateX(820px); }
        }
        @keyframes larga-walk {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2.5px); }
        }
        @keyframes larga-wave {
          0% { transform: translateX(0px); }
          100% { transform: translateX(-48px); }
        }
        @keyframes larga-cloud {
          0% { transform: translateX(0px); }
          100% { transform: translateX(42px); }
        }
        @keyframes larga-fly {
          0% { transform: translate(0px, 28px) rotate(-11deg); opacity: 0; }
          12% { opacity: 1; }
          88% { opacity: 1; }
          100% { transform: translate(620px, -68px) rotate(-6deg); opacity: 0; }
        }
        @keyframes larga-smoke {
          0% { transform: translate(0, 0) scale(0.7); opacity: 0.55; }
          100% { transform: translate(26px, -24px) scale(1.6); opacity: 0; }
        }
        @keyframes larga-scan-beam {
          0% { transform: translateY(0px); opacity: 0.15; }
          50% { transform: translateY(108px); opacity: 0.9; }
          100% { transform: translateY(0px); opacity: 0.15; }
        }
        @keyframes larga-stamp-drop {
          0% { transform: scale(1.85) rotate(-16deg); opacity: 0; }
          62% { transform: scale(0.94) rotate(-7deg); opacity: 1; }
          100% { transform: scale(1) rotate(-8deg); opacity: 1; }
        }
        @keyframes larga-spin-slow {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes larga-spin-rev {
          0% { transform: rotate(360deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes larga-fade-up {
          0% { opacity: 0; transform: translateY(12px); }
          100% { opacity: 1; transform: translateY(0px); }
        }
        @keyframes larga-pop-in {
          0% { opacity: 0; transform: scale(0.84) rotate(var(--stamp-rot, 0deg)); }
          70% { opacity: 1; transform: scale(1.04) rotate(var(--stamp-rot, 0deg)); }
          100% { opacity: 1; transform: scale(1) rotate(var(--stamp-rot, 0deg)); }
        }
        .larga-anim-fade-up { animation: larga-fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .larga-anim-bus { animation: larga-drive-right 3.1s linear infinite; }
        .larga-anim-jeep { animation: larga-drive-left 3.4s linear infinite; }
        .larga-anim-bike { animation: larga-bike 4.8s linear infinite; }
        .larga-anim-train { animation: larga-drive-right 2.7s linear infinite; }
        .larga-anim-ferry { animation: larga-drive-left 4.4s linear infinite; }
        .larga-anim-walk { animation: larga-walk 0.62s ease-in-out infinite; }
        .larga-anim-wave { animation: larga-wave 1.7s linear infinite; }
        .larga-anim-cloud { animation: larga-cloud 6s ease-in-out infinite alternate; }
        .larga-anim-plane { animation: larga-fly 2.9s ease-in-out infinite; }
        .larga-anim-smoke { animation: larga-smoke 1.6s ease-out infinite; }
        .larga-anim-scan { animation: larga-scan-beam 1.6s ease-in-out infinite; }
        .larga-anim-stamp { animation: larga-stamp-drop 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.4s both; }
        .larga-anim-spin { animation: larga-spin-slow 18s linear infinite; }
        .larga-anim-spin-rev { animation: larga-spin-rev 24s linear infinite; }
        .larga-anim-pop { animation: larga-pop-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) both; }
      `}</style>

      {/* Top minimal bar */}
      <div className="px-6 sm:px-10 pt-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[1.5px] border-[var(--border-strong)] flex items-center justify-center font-sketch font-bold text-sm leading-none">
            L!
          </div>
          <span className="font-mono-code text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            Everyday Commute · 00:{String(Math.min(10, Math.floor(elapsedMs / 1000))).padStart(2, '0')} / 00:10
          </span>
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

      {/* Center Animated Ink-Sketch Stage */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-8">
        <div className="w-full max-w-3xl">
          {/* SCENE 1: Detailed Everyday Morning Rush — Cityscape, Waiting Shed, Commuters, Cyclist, Bus & Jeepney */}
          {scene === 1 && (
            <div key="scene-1" className="larga-anim-fade-up space-y-5 text-center">
              <div className="larga-surface rounded-3xl p-4 sm:p-5 overflow-hidden">
                <svg
                  viewBox="0 0 760 290"
                  className="w-full h-52 sm:h-64 text-[var(--text-primary)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Drifting ink clouds & morning sun */}
                  <g className="larga-anim-cloud" stroke="currentColor" strokeWidth="1.5" opacity="0.32">
                    <path d="M90 44 H146 C146 34 136 28 128 31 C124 22 108 22 105 32 C96 31 90 36 90 44 Z" />
                    <path d="M350 34 H418 C418 24 406 18 396 22 C391 12 374 12 370 22 C359 21 350 26 350 34 Z" />
                  </g>
                  <g opacity="0.45" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="656" cy="48" r="18" />
                    <path d="M656 20 V25 M656 71 V76 M628 48 H633 M679 48 H684 M636 28 L640 32 M672 64 L676 68 M676 28 L672 32 M640 64 L636 68" strokeLinecap="round" />
                  </g>

                  {/* Detailed Background Skyline with Window Grids & Rooftop Water Tanks */}
                  <g stroke="currentColor" strokeWidth="1.4" opacity="0.24">
                    <rect x="24" y="102" width="54" height="106" rx="2" />
                    <path d="M34 116 H68 M34 130 H68 M34 144 H68 M34 158 H68" strokeDasharray="6 6" />
                    <rect x="88" y="62" width="70" height="146" rx="2" />
                    <rect x="108" y="48" width="22" height="14" rx="2" />
                    <path d="M100 78 H146 M100 94 H146 M100 110 H146 M100 126 H146 M100 142 H146" strokeDasharray="8 6" />
                    <rect x="170" y="114" width="56" height="94" rx="2" />
                    <rect x="242" y="76" width="68" height="132" rx="2" />
                    <path d="M254 92 H298 M254 108 H298 M254 124 H298 M254 140 H298" strokeDasharray="7 6" />
                    <rect x="326" y="50" width="76" height="158" rx="2" />
                    <line x1="364" y1="30" x2="364" y2="50" />
                    <path d="M338 68 H390 M338 84 H390 M338 100 H390 M338 116 H390 M338 132 H390" strokeDasharray="8 7" />
                    <rect x="418" y="96" width="60" height="112" rx="2" />
                    <rect x="494" y="72" width="74" height="136" rx="2" />
                    <path d="M506 88 H556 M506 104 H556 M506 120 H556 M506 136 H556" strokeDasharray="8 6" />
                    <rect x="582" y="108" width="58" height="100" rx="2" />
                    <rect x="654" y="88" width="78" height="120" rx="2" />
                  </g>

                  {/* Utility Poles, Streetlamps & Overhead Lines */}
                  <g stroke="currentColor" strokeWidth="1.5" opacity="0.45">
                    <path d="M62 208 V116 M52 126 H72" />
                    <path d="M312 208 V116 M302 126 H322" />
                    <path d="M572 208 V116 M562 126 H582" />
                    <path d="M62 126 Q187 142 312 126 Q442 142 572 126 Q666 138 740 124" strokeWidth="1" opacity="0.7" />
                  </g>

                  {/* Detailed Bus & Jeepney Waiting Shed + Route Signboard */}
                  <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M110 208 V144 H238 V208" fill="var(--bg-elevated)" fillOpacity="0.55" />
                    <path d="M100 144 L112 132 H236 L248 144 Z" fill="var(--bg-surface)" />
                    <rect x="132" y="135" width="84" height="7" rx="2" fill="currentColor" opacity="0.14" strokeWidth="1" />
                    {/* Waiting bench */}
                    <path d="M126 196 H222 M134 196 V208 M214 196 V208" strokeWidth="1.8" />
                    {/* Route Pole Sign */}
                    <line x1="262" y1="208" x2="262" y2="140" />
                    <rect x="249" y="140" width="26" height="18" rx="4" fill="var(--bg-surface)" />
                    <circle cx="262" cy="149" r="3" fill="currentColor" />
                  </g>

                  {/* 6 Everyday Commuters (Student, Office Worker, Umbrella, Friends, Walker) */}
                  <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {/* Commuter 1: Student with Backpack */}
                    <g className="larga-anim-walk">
                      <circle cx="136" cy="166" r="5" fill="currentColor" />
                      <path d="M136 172 V190 M136 177 L129 184 M136 177 L143 183 M136 190 L132 206 M136 190 L141 206" />
                      <rect x="125" y="173" width="6" height="11" rx="2" fill="var(--bg-surface)" />
                    </g>
                    {/* Commuter 2: Office Worker checking phone */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.18s' }}>
                      <circle cx="168" cy="164" r="5" fill="currentColor" />
                      <path d="M168 170 V190 M168 176 L161 182 M168 176 L176 179 M168 190 L164 206 M168 190 L172 206" />
                      <rect x="176" y="175" width="4" height="6" rx="1" fill="currentColor" />
                    </g>
                    {/* Commuter 3: Holding Umbrella */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.32s' }}>
                      <circle cx="204" cy="167" r="5" fill="currentColor" />
                      <path d="M204 173 V190 M204 178 L197 185 M204 178 L212 174 M204 190 L200 206 M204 190 L208 206" />
                      <path d="M212 174 V152 M198 152 Q212 140 226 152 Z" fill="var(--bg-surface)" strokeWidth="1.7" />
                    </g>
                    {/* Commuters 4 & 5: Walking on Right Sidewalk */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.12s' }}>
                      <circle cx="468" cy="166" r="5" fill="currentColor" />
                      <path d="M468 172 V190 M468 177 L460 184 M468 177 L475 184 M468 190 L462 206 M468 190 L474 206" />
                      <rect x="475" y="184" width="9" height="8" rx="1.5" fill="var(--bg-surface)" />
                    </g>
                    <g className="larga-anim-walk" style={{ animationDelay: '0.28s' }}>
                      <circle cx="504" cy="168" r="5" fill="currentColor" />
                      <path d="M504 174 V190 M504 179 L497 185 M504 179 L511 183 M504 190 L499 206 M504 190 L509 206" />
                    </g>
                    {/* Sidewalk Tree */}
                    <path d="M620 208 V176" strokeWidth="2.5" />
                    <circle cx="620" cy="164" r="16" fill="var(--bg-surface)" strokeWidth="1.8" />
                    <circle cx="611" cy="170" r="10" fill="var(--bg-surface)" strokeWidth="1.6" />
                    <circle cx="629" cy="170" r="10" fill="var(--bg-surface)" strokeWidth="1.6" />
                  </g>

                  {/* Animated Bike Commuter in Foreground Lane */}
                  <g className="larga-anim-bike" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="14" cy="212" r="9" fill="var(--bg-surface)" />
                    <circle cx="44" cy="212" r="9" fill="var(--bg-surface)" />
                    <path d="M14 212 L27 198 H40 L44 212 M27 198 L30 212 H14 M38 194 H44" strokeWidth="1.8" />
                    <circle cx="29" cy="183" r="4.5" fill="currentColor" />
                    <path d="M29 188 L26 198 M28 191 L39 194" />
                  </g>

                  {/* Detailed Intercity Express Bus driving right */}
                  <g className="larga-anim-bus">
                    <rect x="0" y="158" width="166" height="52" rx="11" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    {/* Route LED Header */}
                    <rect x="122" y="164" width="34" height="8" rx="2" fill="currentColor" />
                    {/* Windows with commuter silhouettes */}
                    <rect x="12" y="168" width="24" height="17" rx="3" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="42" y="168" width="24" height="17" rx="3" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="72" y="168" width="24" height="17" rx="3" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="102" y="168" width="24" height="17" rx="3" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M132 175 H156 V192 H132 Z" fill="currentColor" opacity="0.12" stroke="currentColor" strokeWidth="1.7" />
                    <circle cx="24" cy="177" r="3.2" fill="currentColor" />
                    <circle cx="54" cy="177" r="3.2" fill="currentColor" />
                    <circle cx="84" cy="177" r="3.2" fill="currentColor" />
                    <circle cx="114" cy="177" r="3.2" fill="currentColor" />
                    {/* Luggage Bay Lines */}
                    <line x1="16" y1="196" x2="120" y2="196" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
                    {/* Headlight beam */}
                    <path d="M166 196 L194 190 V206 L166 202 Z" fill="currentColor" opacity="0.1" />
                    {/* Wheels */}
                    <circle cx="38" cy="212" r="11" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="38" cy="212" r="4" fill="currentColor" />
                    <circle cx="130" cy="212" r="11" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="130" cy="212" r="4" fill="currentColor" />
                    {/* Speed lines */}
                    <line x1="-26" y1="176" x2="-8" y2="176" stroke="currentColor" strokeWidth="1.8" opacity="0.4" />
                    <line x1="-38" y1="188" x2="-10" y2="188" stroke="currentColor" strokeWidth="1.8" opacity="0.3" />
                  </g>

                  {/* Detailed Philippine Jeepney driving left */}
                  <g className="larga-anim-jeep">
                    {/* Roof rack */}
                    <path d="M30 200 H102 M38 200 V205 M94 200 V205" stroke="currentColor" strokeWidth="1.6" />
                    {/* Iconic Jeepney Body */}
                    <path
                      d="M22 205 H112 V239 H6 V220 L22 205 Z"
                      fill="var(--bg-surface)"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {/* Hood ornament & chrome grille */}
                    <line x1="10" y1="224" x2="10" y2="234" stroke="currentColor" strokeWidth="2" />
                    <rect x="30" y="212" width="70" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
                    <circle cx="44" cy="219" r="3" fill="currentColor" />
                    <circle cx="62" cy="219" r="3" fill="currentColor" />
                    <circle cx="80" cy="219" r="3" fill="currentColor" />
                    <line x1="28" y1="231" x2="104" y2="231" stroke="currentColor" strokeWidth="2" strokeDasharray="8 4" opacity="0.55" />
                    <circle cx="30" cy="242" r="10" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="30" cy="242" r="3.5" fill="currentColor" />
                    <circle cx="90" cy="242" r="10" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="90" cy="242" r="3.5" fill="currentColor" />
                  </g>

                  {/* Street & Zebra Crossing */}
                  <line x1="16" y1="224" x2="744" y2="224" stroke="currentColor" strokeWidth="2" />
                  <line x1="16" y1="254" x2="744" y2="254" stroke="currentColor" strokeWidth="2" />
                  <line x1="30" y1="239" x2="730" y2="239" stroke="currentColor" strokeWidth="1.6" strokeDasharray="16 16" opacity="0.45" />
                  <g fill="currentColor" opacity="0.18">
                    <rect x="330" y="227" width="26" height="5" rx="1" />
                    <rect x="330" y="236" width="26" height="5" rx="1" />
                    <rect x="330" y="245" width="26" height="5" rx="1" />
                  </g>
                </svg>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">Every morning, millions move.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5">
                  Students, workers, cyclists, jeepneys, and buses — all sharing the daily rhythm of the road.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 2: Detailed Multi-Modal Panorama — Elevated Rail, Harbor Lighthouse, Ro-Ro Ferry & Jetliner */}
          {scene === 2 && (
            <div key="scene-2" className="larga-anim-fade-up space-y-5 text-center">
              <div className="larga-surface rounded-3xl p-4 sm:p-5 overflow-hidden">
                <svg
                  viewBox="0 0 760 290"
                  className="w-full h-52 sm:h-64 text-[var(--text-primary)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Flight Dotted Route Arc + City Pins */}
                  <path d="M54 96 Q380 8 706 58" stroke="currentColor" strokeWidth="1.6" strokeDasharray="5 7" opacity="0.35" />
                  <circle cx="54" cy="96" r="4" fill="currentColor" opacity="0.5" />
                  <circle cx="706" cy="58" r="4" fill="currentColor" opacity="0.5" />

                  {/* Detailed Jetliner */}
                  <g className="larga-anim-plane">
                    <path
                      d="M32 76 L72 68 L84 72 L70 78 L58 92 L50 92 L56 79 L36 82 L28 88 L24 86 L30 79 L24 72 L29 71 L35 76 Z"
                      fill="currentColor"
                    />
                  </g>

                  {/* Overhead Catenary Wires + Elevated LRT/MRT Viaduct */}
                  <line x1="16" y1="108" x2="744" y2="108" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
                  <path d="M120 108 V156 M290 108 V156 M460 108 V156 M630 108 V156" stroke="currentColor" strokeWidth="1.5" opacity="0.35" />
                  <rect x="16" y="154" width="728" height="8" rx="2" fill="var(--bg-elevated)" stroke="currentColor" strokeWidth="2" />
                  <path d="M84 162 V212 M224 162 V212 M364 162 V212 M504 162 V212 M644 162 V212" stroke="currentColor" strokeWidth="4" opacity="0.22" />

                  {/* 3-Car Streamlined Commuter Train */}
                  <g className="larga-anim-train">
                    {/* Pantograph */}
                    <path d="M104 118 L114 108 L124 118" stroke="currentColor" strokeWidth="1.8" />
                    {/* Car 1 */}
                    <rect x="0" y="118" width="96" height="34" rx="8" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.4" />
                    <rect x="12" y="125" width="20" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <rect x="38" y="125" width="20" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <rect x="64" y="125" width="20" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    {/* Coupler */}
                    <rect x="96" y="128" width="8" height="18" fill="currentColor" opacity="0.35" />
                    {/* Lead Car 2 */}
                    <path d="M104 118 H196 C208 118 216 130 218 152 H104 V118 Z" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.4" />
                    <rect x="116" y="125" width="22" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <rect x="144" y="125" width="22" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M174 125 H198 L206 138 H174 Z" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="1.6" />
                    <circle cx="127" cy="132" r="2.6" fill="currentColor" />
                    <circle cx="155" cy="132" r="2.6" fill="currentColor" />
                    {/* Headlight glow */}
                    <path d="M218 142 L252 136 V150 L218 148 Z" fill="currentColor" opacity="0.12" />
                  </g>

                  {/* Distant Harbor Lighthouse */}
                  <g stroke="currentColor" strokeWidth="1.8" opacity="0.55">
                    <path d="M674 236 L682 178 H696 L704 236 Z" fill="var(--bg-surface)" />
                    <rect x="680" y="168" width="18" height="10" rx="2" fill="var(--bg-surface)" />
                    <path d="M680 173 L618 156 V190 L680 175 Z" fill="currentColor" opacity="0.08" stroke="none" />
                  </g>

                  {/* Detailed Double-Deck Ro-Ro Passenger Ferry with Smoke Puffs */}
                  <g className="larga-anim-ferry">
                    <circle cx="84" cy="174" r="5" fill="currentColor" opacity="0.3" className="larga-anim-smoke" />
                    <circle cx="94" cy="168" r="7" fill="currentColor" opacity="0.2" className="larga-anim-smoke" style={{ animationDelay: '0.5s' }} />
                    <rect x="74" y="178" width="16" height="16" rx="2" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2" />
                    <rect x="40" y="192" width="96" height="18" rx="4" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.2" />
                    <rect x="28" y="210" width="124" height="16" rx="3" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.2" />
                    <path d="M16 226 H166 L150 248 H30 L16 226 Z" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
                    {/* Portholes */}
                    <circle cx="52" cy="201" r="3" fill="currentColor" />
                    <circle cx="68" cy="201" r="3" fill="currentColor" />
                    <circle cx="84" cy="201" r="3" fill="currentColor" />
                    <circle cx="100" cy="201" r="3" fill="currentColor" />
                    <circle cx="116" cy="201" r="3" fill="currentColor" />
                    <line x1="36" y1="218" x2="144" y2="218" stroke="currentColor" strokeWidth="1.6" strokeDasharray="10 6" opacity="0.55" />
                  </g>

                  {/* Animated Layered Ink Waves */}
                  <g className="larga-anim-wave" stroke="currentColor" strokeWidth="2.2" opacity="0.72">
                    <path d="M0 248 Q12 240 24 248 T48 248 T72 248 T96 248 T120 248 T144 248 T168 248 T192 248 T216 248 T240 248 T264 248 T288 248 T312 248 T336 248 T360 248 T384 248 T408 248 T432 248 T456 248 T480 248 T504 248 T528 248 T552 248 T576 248 T600 248 T624 248 T648 248 T672 248 T696 248 T720 248 T744 248 T768 248 T792 248 T816 248" />
                    <path d="M-16 264 Q-4 257 8 264 T32 264 T56 264 T80 264 T104 264 T128 264 T152 264 T176 264 T200 264 T224 264 T248 264 T272 264 T296 264 T320 264 T344 264 T368 264 T392 264 T416 264 T440 264 T464 264 T488 264 T512 264 T536 264 T560 264 T584 264 T608 264 T632 264 T656 264 T680 264 T704 264 T728 264 T752 264 T776 264 T800 264" opacity="0.4" />
                  </g>
                </svg>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">By rail, ferry, and flight.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5">
                  Connecting stations, harbors, and skies across every city and island you explore.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 3: Perforated Boarding Pass + Live Scan Beam + Verified Stamp + SHA-256 Chain */}
          {scene === 3 && (
            <div key="scene-3" className="larga-anim-fade-up space-y-5 text-center">
              <div className="larga-surface rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center gap-5 relative overflow-hidden">
                {/* Perforated Physical-Style Digital Boarding Pass */}
                <div className="w-full max-w-lg rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 text-left relative overflow-hidden shadow-[4px_5px_0px_var(--border-hairline)]">
                  {/* Live scanner beam sweeping the pass */}
                  <div className="larga-anim-scan absolute inset-x-0 top-0 h-1 bg-[var(--text-primary)] pointer-events-none" />

                  <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)] uppercase">
                    <span>LARGA VERIFIED BOARDING PASS</span>
                    <span>SEAT 14A · GATE B2</span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-sketch text-4xl font-bold leading-none">DVO</div>
                      <div className="text-[10px] text-[var(--text-muted)] mt-0.5">Davao City</div>
                    </div>
                    <div className="flex-1 flex flex-col items-center">
                      <span className="text-[10px] font-mono-code text-[var(--text-muted)]">EXPRESS · 08:30</span>
                      <div className="w-full border-t-2 border-dashed border-[var(--border-strong)] opacity-45 my-1" />
                    </div>
                    <div className="text-right">
                      <div className="font-sketch text-4xl font-bold leading-none">MNL</div>
                      <div className="text-[10px] text-[var(--text-muted)] mt-0.5">Manila</div>
                    </div>
                  </div>

                  <div className="mt-3.5 pt-3 border-t border-dashed border-[var(--border-strong)]/40 flex items-center justify-between text-[10px] font-mono-code text-[var(--text-secondary)]">
                    <span>PASS #LRG-2026-8841</span>
                    <span>SHA-256 · 0x75f0...bb6f</span>
                  </div>

                  {/* Animated Ink Stamp Drop */}
                  <div className="larga-anim-stamp absolute right-5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] font-mono-code text-xs font-extrabold tracking-widest uppercase shadow-[3px_3px_0px_var(--border-hairline)]">
                    VERIFIED ✓
                  </div>
                </div>

                {/* Linked SHA-256 Block Chain Strip */}
                <div className="flex items-center justify-center gap-2 flex-wrap text-[10px] font-mono-code">
                  <span className="px-2.5 py-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] font-bold">
                    #0 GENESIS
                  </span>
                  <span className="opacity-40">──</span>
                  <span className="px-2.5 py-1 rounded-full border border-[var(--border-strong)] bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] font-bold">
                    #1 TICKET STAMPED
                  </span>
                  <span className="opacity-40">──</span>
                  <span className="px-2.5 py-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] font-bold">
                    #2 PASSPORT SEALED
                  </span>
                </div>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">Every ride, stamped &amp; verified.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5">
                  Snap any ticket, track your budget, and lock your travel story into a tamper-proof chain.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 4: Rich Editorial Larga! Brand Reveal with Compass Ring, Passport Stamps & Transit Ribbon */}
          {scene === 4 && (
            <div
              key="scene-4"
              className="larga-anim-fade-up larga-surface rounded-3xl p-6 sm:p-10 relative overflow-hidden"
            >
              {/* Decorative Corner Sketch Brackets */}
              <div className="pointer-events-none absolute top-4 left-4 w-5 h-5 border-t-2 border-l-2 border-[var(--border-strong)] opacity-45" />
              <div className="pointer-events-none absolute top-4 right-4 w-5 h-5 border-t-2 border-r-2 border-[var(--border-strong)] opacity-45" />
              <div className="pointer-events-none absolute bottom-4 left-4 w-5 h-5 border-b-2 border-l-2 border-[var(--border-strong)] opacity-45" />
              <div className="pointer-events-none absolute bottom-4 right-4 w-5 h-5 border-b-2 border-r-2 border-[var(--border-strong)] opacity-45" />

              {/* Floating Passport Stamps in Corners (desktop & tablet) */}
              <div
                className="larga-anim-pop hidden sm:flex flex-col items-center justify-center absolute top-7 left-8 w-20 h-20 rounded-full border-2 border-dashed border-[var(--border-strong)]/55 text-[9px] font-mono-code font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                style={{ '--stamp-rot': '-12deg', animationDelay: '0.12s' } as React.CSSProperties}
              >
                <span>DAVAO</span>
                <span className="text-[7px] opacity-70">★ PH ★</span>
                <span>STAMPED</span>
              </div>

              <div
                className="larga-anim-pop hidden sm:flex flex-col items-center justify-center absolute top-8 right-8 px-3 py-1.5 rounded-xl border-2 border-[var(--border-strong)]/55 text-[9px] font-mono-code font-bold uppercase tracking-widest text-[var(--text-secondary)]"
                style={{ '--stamp-rot': '8deg', animationDelay: '0.22s' } as React.CSSProperties}
              >
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> SHA-256
                </span>
                <span className="text-[8px] opacity-75">POLYGON READY</span>
              </div>

              <div
                className="larga-anim-pop hidden sm:flex flex-col items-center justify-center absolute bottom-14 left-10 px-2.5 py-1 rounded-lg border-[1.5px] border-dashed border-[var(--border-strong)]/50 text-[9px] font-mono-code font-bold uppercase text-[var(--text-muted)]"
                style={{ '--stamp-rot': '7deg', animationDelay: '0.32s' } as React.CSSProperties}
              >
                <span>MNL · CEB · DVO</span>
              </div>

              <div
                className="larga-anim-pop hidden sm:flex flex-col items-center justify-center absolute bottom-14 right-10 w-18 h-18 rounded-full border-[1.5px] border-[var(--border-strong)]/50 text-[8px] font-mono-code font-bold uppercase text-center text-[var(--text-muted)] p-2"
                style={{ '--stamp-rot': '-9deg', animationDelay: '0.38s' } as React.CSSProperties}
              >
                <span>ISLAND</span>
                <span>HOPPER</span>
              </div>

              {/* Center Compass Crest + Larga! Logotype */}
              <div className="relative z-10 flex flex-col items-center text-center space-y-5 py-2">
                {/* Rotating Double Compass Orbit Ring */}
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <svg
                    viewBox="0 0 140 140"
                    className="larga-anim-spin absolute inset-0 w-full h-full text-[var(--text-primary)] opacity-40"
                    fill="none"
                  >
                    <circle cx="70" cy="70" r="64" stroke="currentColor" strokeWidth="1.6" strokeDasharray="5 6" />
                    <circle cx="70" cy="6" r="3" fill="currentColor" />
                    <circle cx="134" cy="70" r="2.5" fill="currentColor" />
                    <circle cx="70" cy="134" r="3" fill="currentColor" />
                    <circle cx="6" cy="70" r="2.5" fill="currentColor" />
                  </svg>
                  <svg
                    viewBox="0 0 140 140"
                    className="larga-anim-spin-rev absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] text-[var(--text-primary)] opacity-25"
                    fill="none"
                  >
                    <circle cx="70" cy="70" r="56" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 5" />
                  </svg>
                  <div className="w-22 h-22 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[3px] border-[var(--border-strong)] shadow-[4px_5px_0px_var(--border-hairline)] flex items-center justify-center font-sketch font-bold text-5xl leading-none">
                    L!
                  </div>
                </div>

                {/* Bold Larga! Editorial Title */}
                <div className="space-y-1.5">
                  <h1 className="font-sketch text-6xl sm:text-7xl font-bold tracking-tight leading-none">
                    <span className="ink-highlight">Larga!</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                    Your everyday commute, travel passport, and tamper-proof ticket logbook.
                  </p>
                </div>

                {/* 5-Mode Transit Ribbon */}
                <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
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
                      style={{ animationDelay: `${0.1 + idx * 0.07}s` }}
                    >
                      {m.icon}
                      {m.label}
                    </span>
                  ))}
                </div>

                {/* Coordinate & Passport Metadata Strip */}
                <div className="pt-2 border-t border-[var(--border-hairline)] w-full max-w-md flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)]">
                  <span>7.1907° N · 125.4553° E</span>
                  <span>PASSPORT EDITION 2026</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 10-second monochrome progress bar */}
      <div className="px-6 sm:px-10 pb-6 space-y-2">
        <div className="max-w-3xl mx-auto">
          <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] overflow-hidden">
            <div
              className="h-full bg-[var(--text-primary)] transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)]">
            <span>
              {scene === 1
                ? '01 · MORNING RUSH'
                : scene === 2
                  ? '02 · RAIL, SEA & SKY'
                  : scene === 3
                    ? '03 · VERIFIED STAMP & CHAIN'
                    : '04 · WELCOME TO LARGA!'}
            </span>
            <span>Press Esc or Space to skip</span>
          </div>
        </div>
      </div>
    </div>
  );
};
