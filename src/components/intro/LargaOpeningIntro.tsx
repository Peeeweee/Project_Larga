import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

const INTRO_DURATION_MS = 10000;

interface LargaOpeningIntroProps {
  onFinish: () => void;
}

/**
 * 10-second minimalist Black & White paper-and-ink opening animation celebrating
 * everyday commuters across bus, jeepney, rail, ferry, and flight.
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
    elapsedMs < 2800 ? 1 : elapsedMs < 5600 ? 2 : elapsedMs < 8100 ? 3 : 4;

  return (
    <div
      className={`fixed inset-0 z-[2000] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between overflow-hidden transition-opacity duration-400 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Inline keyframes for silky 60fps minimalist ink motion */}
      <style>{`
        @keyframes larga-drive-right {
          0% { transform: translateX(-180px); }
          100% { transform: translateX(820px); }
        }
        @keyframes larga-drive-left {
          0% { transform: translateX(820px); }
          100% { transform: translateX(-180px); }
        }
        @keyframes larga-walk {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }
        @keyframes larga-wave {
          0% { transform: translateX(0px); }
          100% { transform: translateX(-48px); }
        }
        @keyframes larga-fly {
          0% { transform: translate(0px, 24px) rotate(-10deg); opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { transform: translate(560px, -68px) rotate(-8deg); opacity: 0; }
        }
        @keyframes larga-stamp-drop {
          0% { transform: scale(1.7) rotate(-14deg); opacity: 0; }
          60% { transform: scale(0.95) rotate(-7deg); opacity: 1; }
          100% { transform: scale(1) rotate(-8deg); opacity: 1; }
        }
        @keyframes larga-fade-up {
          0% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0px); }
        }
        .larga-anim-fade-up {
          animation: larga-fade-up 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .larga-anim-bus {
          animation: larga-drive-right 3.2s linear infinite;
        }
        .larga-anim-jeep {
          animation: larga-drive-left 3.6s linear infinite;
        }
        .larga-anim-train {
          animation: larga-drive-right 2.8s linear infinite;
        }
        .larga-anim-ferry {
          animation: larga-drive-left 4.2s linear infinite;
        }
        .larga-anim-walk {
          animation: larga-walk 0.6s ease-in-out infinite;
        }
        .larga-anim-wave {
          animation: larga-wave 1.8s linear infinite;
        }
        .larga-anim-plane {
          animation: larga-fly 3.0s ease-in-out infinite;
        }
        .larga-anim-stamp {
          animation: larga-stamp-drop 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.45s both;
        }
      `}</style>

      {/* Top minimal bar */}
      <div className="px-6 sm:px-10 pt-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[1.5px] border-[var(--border-strong)] flex items-center justify-center font-sketch font-bold text-sm leading-none">
            L!
          </div>
          <span className="font-mono-code text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            Daily Commute · 00:{String(Math.min(10, Math.floor(elapsedMs / 1000))).padStart(2, '0')} / 00:10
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
      <div className="flex-1 flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-2xl">
          {/* SCENE 1: Everyday Street Commuters — Walking, Bus & Jeepney */}
          {scene === 1 && (
            <div key="scene-1" className="larga-anim-fade-up space-y-6 text-center">
              <div className="larga-surface rounded-3xl p-4 sm:p-6 overflow-hidden">
                <svg
                  viewBox="0 0 680 260"
                  className="w-full h-48 sm:h-56 text-[var(--text-primary)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Soft horizon skyline */}
                  <g stroke="currentColor" strokeWidth="1.5" opacity="0.22">
                    <rect x="40" y="92" width="46" height="98" rx="3" />
                    <rect x="96" y="64" width="58" height="126" rx="3" />
                    <rect x="168" y="108" width="42" height="82" rx="3" />
                    <rect x="260" y="54" width="66" height="136" rx="3" />
                    <rect x="338" y="88" width="50" height="102" rx="3" />
                    <rect x="460" y="70" width="62" height="120" rx="3" />
                    <rect x="536" y="102" width="48" height="88" rx="3" />
                    <rect x="596" y="80" width="44" height="110" rx="3" />
                  </g>

                  {/* Morning Sun */}
                  <circle cx="575" cy="48" r="18" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" opacity="0.45" />

                  {/* Bus Stop Shelter & Waiting Everyday Commuters */}
                  <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M120 190 V135 H182 V190" opacity="0.7" />
                    <line x1="114" y1="135" x2="188" y2="135" strokeWidth="2.5" />
                    {/* Commuter 1 (with backpack) */}
                    <g className="larga-anim-walk">
                      <circle cx="138" cy="156" r="5" fill="currentColor" />
                      <path d="M138 162 V178 M138 167 L131 174 M138 167 L144 173 M138 178 L133 190 M138 178 L143 190" />
                    </g>
                    {/* Commuter 2 (holding phone/ticket) */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.2s' }}>
                      <circle cx="162" cy="158" r="5" fill="currentColor" />
                      <path d="M162 164 V178 M162 168 L156 173 M162 168 L169 170 M162 178 L158 190 M162 178 L166 190" />
                    </g>
                    {/* Walking Commuter 3 on sidewalk */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.35s' }}>
                      <circle cx="430" cy="157" r="5" fill="currentColor" />
                      <path d="M430 163 V178 M430 168 L422 174 M430 168 L438 173 M430 178 L424 190 M430 178 L436 190" />
                    </g>
                    {/* Walking Commuter 4 with briefcase */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.1s' }}>
                      <circle cx="468" cy="155" r="5" fill="currentColor" />
                      <path d="M468 161 V178 M468 166 L461 173 M468 166 L475 174 M468 178 L463 190 M468 178 L473 190" />
                      <rect x="474" y="173" width="9" height="7" rx="1.5" />
                    </g>
                  </g>

                  {/* Animated City Bus driving right */}
                  <g className="larga-anim-bus">
                    <rect x="0" y="148" width="136" height="44" rx="10" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <rect x="12" y="156" width="24" height="15" rx="3" stroke="currentColor" strokeWidth="1.8" />
                    <rect x="42" y="156" width="24" height="15" rx="3" stroke="currentColor" strokeWidth="1.8" />
                    <rect x="72" y="156" width="24" height="15" rx="3" stroke="currentColor" strokeWidth="1.8" />
                    <rect x="102" y="156" width="22" height="15" rx="3" fill="currentColor" opacity="0.12" stroke="currentColor" strokeWidth="1.8" />
                    {/* Silhouetted passengers inside windows */}
                    <circle cx="24" cy="164" r="3" fill="currentColor" />
                    <circle cx="54" cy="164" r="3" fill="currentColor" />
                    <circle cx="84" cy="164" r="3" fill="currentColor" />
                    <circle cx="32" cy="194" r="10" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="32" cy="194" r="3.5" fill="currentColor" />
                    <circle cx="106" cy="194" r="10" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="106" cy="194" r="3.5" fill="currentColor" />
                    <line x1="-22" y1="164" x2="-6" y2="164" stroke="currentColor" strokeWidth="1.8" opacity="0.4" />
                    <line x1="-30" y1="176" x2="-8" y2="176" stroke="currentColor" strokeWidth="1.8" opacity="0.3" />
                  </g>

                  {/* Animated Jeepney driving left */}
                  <g className="larga-anim-jeep">
                    <path
                      d="M12 186 H96 V214 H4 V196 L12 186 Z"
                      fill="var(--bg-surface)"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <rect x="24" y="192" width="58" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
                    <circle cx="38" cy="198" r="2.5" fill="currentColor" />
                    <circle cx="54" cy="198" r="2.5" fill="currentColor" />
                    <circle cx="70" cy="198" r="2.5" fill="currentColor" />
                    <circle cx="26" cy="216" r="8.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.4" />
                    <circle cx="76" cy="216" r="8.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.4" />
                  </g>

                  {/* Ink Road */}
                  <line x1="20" y1="204" x2="660" y2="204" stroke="currentColor" strokeWidth="2" />
                  <line x1="20" y1="226" x2="660" y2="226" stroke="currentColor" strokeWidth="2" />
                  <line
                    x1="40"
                    y1="215"
                    x2="640"
                    y2="215"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="14 14"
                    opacity="0.45"
                  />
                </svg>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">Every morning, millions move.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2">
                  From neighborhood jeepneys to city buses — every commute tells a story.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 2: Multi-Modal Transit — Elevated Rail, Ferry & Flight */}
          {scene === 2 && (
            <div key="scene-2" className="larga-anim-fade-up space-y-6 text-center">
              <div className="larga-surface rounded-3xl p-4 sm:p-6 overflow-hidden">
                <svg
                  viewBox="0 0 680 260"
                  className="w-full h-48 sm:h-56 text-[var(--text-primary)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Flight arc + minimalist airplane */}
                  <path
                    d="M40 90 Q340 10 640 50"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="5 7"
                    opacity="0.35"
                  />
                  <g className="larga-anim-plane">
                    <path
                      d="M40 78 L66 72 L56 80 L64 87 L48 82 L40 78 Z"
                      fill="currentColor"
                    />
                  </g>

                  {/* Elevated Rail Viaduct */}
                  <line x1="20" y1="142" x2="660" y2="142" stroke="currentColor" strokeWidth="2.5" />
                  <path
                    d="M90 142 V190 M220 142 V190 M350 142 V190 M480 142 V190 M600 142 V190"
                    stroke="currentColor"
                    strokeWidth="2"
                    opacity="0.35"
                  />

                  {/* Animated Commuter Train gliding across viaduct */}
                  <g className="larga-anim-train">
                    <rect x="0" y="106" width="186" height="32" rx="10" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <rect x="14" y="114" width="28" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
                    <rect x="50" y="114" width="28" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
                    <rect x="86" y="114" width="28" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
                    <rect x="122" y="114" width="28" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
                    <path d="M160 114 H176 L180 126 H160 Z" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="1.8" />
                    <line x1="-26" y1="122" x2="-6" y2="122" stroke="currentColor" strokeWidth="2" opacity="0.4" />
                  </g>

                  {/* Animated Ferry across Sea */}
                  <g className="larga-anim-ferry">
                    <path
                      d="M16 196 H128 L116 218 H26 L16 196 Z"
                      fill="var(--bg-surface)"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <rect x="34" y="178" width="70" height="18" rx="4" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2" />
                    <circle cx="48" cy="187" r="3" fill="currentColor" />
                    <circle cx="64" cy="187" r="3" fill="currentColor" />
                    <circle cx="80" cy="187" r="3" fill="currentColor" />
                    <rect x="54" y="166" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
                  </g>

                  {/* Animated Ink Waves */}
                  <g className="larga-anim-wave" stroke="currentColor" strokeWidth="2" opacity="0.65">
                    <path d="M0 220 Q12 213 24 220 T48 220 T72 220 T96 220 T120 220 T144 220 T168 220 T192 220 T216 220 T240 220 T264 220 T288 220 T312 220 T336 220 T360 220 T384 220 T408 220 T432 220 T456 220 T480 220 T504 220 T528 220 T552 220 T576 220 T600 220 T624 220 T648 220 T672 220 T696 220 T720 220" />
                    <path d="M-16 234 Q-4 228 8 234 T32 234 T56 234 T80 234 T104 234 T128 234 T152 234 T176 234 T200 234 T224 234 T248 234 T272 234 T296 234 T320 234 T344 234 T368 234 T392 234 T416 234 T440 234 T464 234 T488 234 T512 234 T536 234 T560 234 T584 234 T608 234 T632 234 T656 234 T680 234 T704 234" opacity="0.45" />
                  </g>
                </svg>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">By rail, ferry, and flight.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2">
                  Crossing cities, islands, and borders — all connected in one travel logbook.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 3: Ticket Stamped & Sealed on SHA-256 Chain */}
          {scene === 3 && (
            <div key="scene-3" className="larga-anim-fade-up space-y-6 text-center">
              <div className="larga-surface rounded-3xl p-6 sm:p-8 flex items-center justify-center relative overflow-hidden min-h-[210px] sm:min-h-[235px]">
                <div className="w-full max-w-md rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 text-left relative">
                  <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)] uppercase">
                    <span>LARGA DIGITAL PASS</span>
                    <span>SHA-256 CHAIN</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-sketch text-4xl font-bold">DVO</span>
                    <span className="flex-1 mx-4 border-t-2 border-dashed border-[var(--border-strong)] opacity-40" />
                    <span className="font-sketch text-4xl font-bold">MNL</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] font-mono-code text-[var(--text-secondary)]">
                    <span>PASS #LRG-2026</span>
                    <span>0x75f0...bb6f</span>
                  </div>

                  {/* Animated Ink Stamp Drop */}
                  <div className="larga-anim-stamp absolute right-5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] font-mono-code text-xs font-extrabold tracking-widest uppercase shadow-[3px_3px_0px_var(--border-hairline)]">
                    VERIFIED ✓
                  </div>
                </div>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">Every ride, stamped &amp; verified.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2">
                  Scan any ticket, map your journey, and lock your passport with SHA-256 proof.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 4: Clean Larga! Brand Reveal */}
          {scene === 4 && (
            <div key="scene-4" className="larga-anim-fade-up flex flex-col items-center text-center space-y-5 py-8">
              <div className="w-24 h-24 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[3px] border-[var(--border-strong)] shadow-[5px_6px_0px_var(--border-hairline)] flex items-center justify-center font-sketch font-bold text-5xl leading-none">
                L!
              </div>
              <div className="space-y-2">
                <h1 className="font-sketch text-6xl font-bold tracking-tight">
                  <span className="ink-highlight">Larga!</span>
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  Your everyday commute, beautifully mapped.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 10-second monochrome progress bar */}
      <div className="px-6 sm:px-10 pb-7 space-y-2">
        <div className="max-w-2xl mx-auto">
          <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] overflow-hidden">
            <div
              className="h-full bg-[var(--text-primary)] transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)]">
            <span>{scene === 1 ? '01 · STREET COMMUTE' : scene === 2 ? '02 · RAIL, SEA & AIR' : scene === 3 ? '03 · VERIFIED STAMP' : '04 · WELCOME TO LARGA'}</span>
            <span>Press Esc or Space to skip</span>
          </div>
        </div>
      </div>
    </div>
  );
};
