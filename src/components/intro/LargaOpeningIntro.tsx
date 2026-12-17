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
  Sun,
  Moon,
} from 'lucide-react';
import { LargaLogo } from '../ui/LargaLogo';
import { useLarga } from '../../context/LargaContext';

const INTRO_DURATION_MS = 10000;

interface LargaOpeningIntroProps {
  onFinish: () => void;
}

/**
 * 10-second pure Black & White editorial ink-sketch opening animation.
 * Uses realistic proportioned human silhouettes, architectural shading,
 * spinning spoked wheels, and lifelike transit illustrations — zero stock photos.
 */
export const LargaOpeningIntro: React.FC<LargaOpeningIntroProps> = ({ onFinish }) => {
  const { state, setTheme } = useLarga();
  const isDark = state.settings.theme === 'dark';
  const [elapsedMs, setElapsedMs] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [dockTarget, setDockTarget] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const [dockFlying, setDockFlying] = useState(false);

  const triggerExit = () => {
    if (exiting) return;
    // Measure the live corner Larga! logo underneath the overlay for pixel-perfect docking
    const targetEl = document.querySelector<HTMLElement>('[data-larga-logo-target="true"]');
    const rect = targetEl?.getBoundingClientRect();
    const hasValidRect = rect && rect.width > 20 && rect.height > 15;
    setDockTarget(
      hasValidRect
        ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
        : { left: 12, top: 10, width: 200, height: 40 }
    );
    setExiting(true);
    // Start the spring flight on the very next animation frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setDockFlying(true);
      });
    });
    window.setTimeout(() => {
      onFinish();
    }, 760);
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
    { id: 2, label: '02 Rail & Sea' },
    { id: 3, label: '03 Verified Pass' },
    { id: 4, label: '04 Larga!' },
  ];

  return (
    <>
      <div
        className={`fixed inset-0 z-[2000] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between overflow-y-auto overflow-x-hidden transition-opacity duration-500 ${
          exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        style={{
          backgroundImage:
            'radial-gradient(color-mix(in srgb, var(--text-primary) 9%, transparent) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
      <style>{`
        @keyframes larga-drive-right {
          0% { transform: translateX(-250px); }
          100% { transform: translateX(920px); }
        }
        @keyframes larga-drive-left {
          0% { transform: translateX(900px); }
          100% { transform: translateX(-250px); }
        }
        @keyframes larga-bike {
          0% { transform: translateX(-110px); }
          100% { transform: translateX(860px); }
        }
        @keyframes larga-walk {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2px); }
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
          0% { transform: translate(0px, 30px) rotate(-11deg); opacity: 0; }
          12% { opacity: 1; }
          88% { opacity: 1; }
          100% { transform: translate(650px, -64px) rotate(-5deg); opacity: 0; }
        }
        @keyframes larga-smoke {
          0% { transform: translate(0, 0) scale(0.65); opacity: 0.5; }
          100% { transform: translate(30px, -28px) scale(1.7); opacity: 0; }
        }
        @keyframes larga-wheel-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes larga-scan-beam {
          0% { transform: translateY(0px); opacity: 0.2; }
          50% { transform: translateY(130px); opacity: 0.95; }
          100% { transform: translateY(0px); opacity: 0.2; }
        }
        @keyframes larga-stamp-drop {
          0% { transform: scale(1.95) rotate(-18deg); opacity: 0; }
          60% { transform: scale(0.93) rotate(-7deg); opacity: 1; }
          100% { transform: scale(1) rotate(-8deg); opacity: 1; }
        }
        @keyframes larga-ripple {
          0% { transform: scale(0.7); opacity: 0.65; }
          100% { transform: scale(1.65); opacity: 0; }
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
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0px); }
        }
        @keyframes larga-pop-in {
          0% { opacity: 0; transform: scale(0.8) rotate(var(--stamp-rot, 0deg)); }
          70% { opacity: 1; transform: scale(1.05) rotate(var(--stamp-rot, 0deg)); }
          100% { opacity: 1; transform: scale(1) rotate(var(--stamp-rot, 0deg)); }
        }
        .larga-anim-enter { animation: larga-enter 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .larga-anim-bus { animation: larga-drive-right 3.2s linear infinite; }
        .larga-anim-jeep { animation: larga-drive-left 3.5s linear infinite; }
        .larga-anim-bike { animation: larga-bike 4.8s linear infinite; }
        .larga-anim-train { animation: larga-drive-right 2.8s linear infinite; }
        .larga-anim-ferry { animation: larga-drive-left 4.5s linear infinite; }
        .larga-anim-walk { animation: larga-walk 0.65s ease-in-out infinite; }
        .larga-anim-wave { animation: larga-wave 1.65s linear infinite; }
        .larga-anim-cloud { animation: larga-cloud 6.5s ease-in-out infinite alternate; }
        .larga-anim-plane { animation: larga-fly 2.9s ease-in-out infinite; }
        .larga-anim-smoke { animation: larga-smoke 1.5s ease-out infinite; }
        .larga-wheel { transform-box: fill-box; transform-origin: center; animation: larga-wheel-spin 0.65s linear infinite; }
        .larga-wheel-rev { transform-box: fill-box; transform-origin: center; animation: larga-wheel-spin 0.65s linear infinite reverse; }
        .larga-anim-scan { animation: larga-scan-beam 1.55s ease-in-out infinite; }
        .larga-anim-stamp { animation: larga-stamp-drop 0.48s cubic-bezier(0.22, 1, 0.36, 1) 0.35s both; }
        .larga-anim-ripple { animation: larga-ripple 1.2s ease-out 0.6s infinite; }
        .larga-anim-spin { animation: larga-spin-slow 18s linear infinite; }
        .larga-anim-spin-rev { animation: larga-spin-rev 26s linear infinite; }
        .larga-anim-pop { animation: larga-pop-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) both; }
      `}</style>

      {/* Top Editorial Folio Bar */}
      <div className="px-5 sm:px-10 pt-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <LargaLogo size="sm" animated />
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

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
            aria-label={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
            className="larga-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            onClick={triggerExit}
            className="larga-btn-secondary px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            Skip Intro
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Center Architectural Ink-Sketch Stage */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8">
        <div className="w-full max-w-4xl">
          {/* SCENE 1: REALISTIC PROPORTIONED INK-SKETCH STREET COMMUTE */}
          {scene === 1 && (
            <div key="scene-1" className="larga-anim-enter space-y-4 text-center">
              <div className="larga-surface rounded-3xl p-4 sm:p-5 overflow-hidden">
                <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)] mb-2 px-1">
                  <span>06:45 AM · DAVAO / MANILA AVENUE</span>
                  <span>NEXT BUS: 2 MIN · MATINA · ECOLAND</span>
                </div>
                <svg
                  viewBox="0 0 820 310"
                  className="w-full h-40 sm:h-64 text-[var(--text-primary)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    {/* Fine architectural ink cross-hatching pattern */}
                    <pattern id="ink-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="1" opacity="0.16" />
                    </pattern>
                    <pattern id="ink-glass" width="12" height="12" patternUnits="userSpaceOnUse">
                      <line x1="0" y1="12" x2="12" y2="0" stroke="currentColor" strokeWidth="0.8" opacity="0.18" />
                    </pattern>
                  </defs>

                  {/* Soft Volumetric Ink Clouds + Morning Sun */}
                  <g className="larga-anim-cloud" stroke="currentColor" strokeWidth="1.3" opacity="0.28">
                    <path d="M74 44 H148 C148 33 136 27 127 31 C122 20 104 20 100 32 C90 30 74 35 74 44 Z" fill="url(#ink-hatch)" />
                    <path d="M402 36 H488 C488 24 473 17 461 22 C454 10 432 10 427 23 C414 22 402 28 402 36 Z" fill="url(#ink-hatch)" />
                  </g>
                  <g opacity="0.45" stroke="currentColor" strokeWidth="1.6">
                    <circle cx="732" cy="48" r="18" fill="url(#ink-hatch)" />
                    <path d="M732 20 V26 M732 70 V76 M704 48 H710 M754 48 H760 M712 28 L716 32 M748 64 L752 68 M752 28 L748 32 M716 64 L712 68" strokeLinecap="round" />
                  </g>

                  {/* Architectural Midground Cityscape with Shaded Side Facades & Glass Mullions */}
                  <g stroke="currentColor" strokeWidth="1.25" opacity="0.28">
                    {/* Tower 1 */}
                    <rect x="20" y="96" width="54" height="122" fill="var(--bg-surface)" />
                    <rect x="74" y="102" width="14" height="116" fill="url(#ink-hatch)" />
                    <path d="M28 110 H66 M28 122 H66 M28 134 H66 M28 146 H66 M28 158 H66" strokeDasharray="6 5" />
                    {/* High-Rise 2 with rooftop mechanical penthouse */}
                    <rect x="96" y="48" width="76" height="170" fill="var(--bg-surface)" />
                    <rect x="172" y="54" width="18" height="164" fill="url(#ink-hatch)" />
                    <rect x="114" y="34" width="38" height="14" fill="url(#ink-hatch)" />
                    <path d="M106 64 H162 M106 78 H162 M106 92 H162 M106 106 H162 M106 120 H162 M106 134 H162" strokeDasharray="10 5" />
                    {/* Glass Office Tower 3 */}
                    <rect x="262" y="64" width="76" height="154" fill="url(#ink-glass)" />
                    <rect x="338" y="70" width="16" height="148" fill="url(#ink-hatch)" />
                    <path d="M281 64 V218 M300 64 V218 M319 64 V218" opacity="0.6" />
                    {/* Tall Landmark Tower 4 */}
                    <rect x="364" y="36" width="84" height="182" fill="var(--bg-surface)" />
                    <rect x="448" y="44" width="18" height="174" fill="url(#ink-hatch)" />
                    <line x1="406" y1="14" x2="406" y2="36" strokeWidth="1.6" />
                    <path d="M376 54 H436 M376 68 H436 M376 82 H436 M376 96 H436 M376 110 H436 M376 124 H436" strokeDasharray="8 6" />
                    {/* Right City Block */}
                    <rect x="526" y="66" width="82" height="152" fill="var(--bg-surface)" />
                    <rect x="608" y="72" width="18" height="146" fill="url(#ink-hatch)" />
                    <path d="M538 82 H596 M538 96 H596 M538 110 H596 M538 124 H596" strokeDasharray="8 6" />
                    <rect x="688" y="76" width="102" height="142" fill="url(#ink-glass)" />
                  </g>

                  {/* Overhead Streetlamps & Utility Cables */}
                  <g stroke="currentColor" strokeWidth="1.4" opacity="0.48">
                    <path d="M44 218 V112 Q44 102 58 102" />
                    <circle cx="60" cy="104" r="3" fill="currentColor" />
                    <path d="M342 218 V112 Q342 102 356 102" />
                    <circle cx="358" cy="104" r="3" fill="currentColor" />
                    <path d="M620 218 V112 Q620 102 634 102" />
                    <circle cx="636" cy="104" r="3" fill="currentColor" />
                    <path d="M44 122 Q193 138 342 122 Q481 138 620 122 Q710 134 804 120" strokeWidth="0.9" opacity="0.7" />
                  </g>

                  {/* Corner Morning Café / Sari-Sari Kiosk (Left) */}
                  <g stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                    <rect x="20" y="156" width="76" height="62" rx="2" fill="var(--bg-surface)" />
                    <path d="M14 156 L22 142 H94 L102 156 Z" fill="url(#ink-hatch)" />
                    <path d="M32 142 V156 M48 142 V156 M64 142 V156 M80 142 V156" strokeWidth="1.1" opacity="0.55" />
                    <rect x="30" y="168" width="56" height="24" rx="2" fill="url(#ink-glass)" />
                    <line x1="26" y1="192" x2="90" y2="192" strokeWidth="2.4" />
                  </g>

                  {/* Realistic Steel & Glass Transit Shelter with Route Map Panel */}
                  <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="124" y="146" width="146" height="72" fill="url(#ink-glass)" opacity="0.75" />
                    <path d="M114 146 Q197 128 280 146 Z" fill="var(--bg-surface)" />
                    {/* Backlit Route Map Board inside shelter */}
                    <rect x="136" y="156" width="32" height="36" rx="2" fill="var(--bg-surface)" strokeWidth="1.4" />
                    <path d="M142 166 L152 174 L162 164 M142 182 H162" strokeWidth="1.2" opacity="0.6" />
                    {/* Shelter Bench */}
                    <path d="M178 202 H258 M186 202 V218 M250 202 V218" strokeWidth="1.8" />
                    {/* Bus Stop Signpost */}
                    <line x1="292" y1="218" x2="292" y2="136" />
                    <rect x="278" y="136" width="28" height="22" rx="4" fill="var(--bg-surface)" />
                    <rect x="284" y="142" width="16" height="9" rx="1.5" fill="currentColor" />
                  </g>

                  {/* Truss Pedestrian Overpass Footbridge with Proportioned Walkers */}
                  <g stroke="currentColor" strokeWidth="1.8" opacity="0.78">
                    <rect x="572" y="132" width="232" height="12" fill="var(--bg-surface)" />
                    <path d="M572 132 L588 144 L604 132 L620 144 L636 132 L652 144 L668 132 L684 144 L700 132 L716 144 L732 132 L748 144 L764 132" strokeWidth="1.1" opacity="0.6" />
                    <path d="M572 144 L528 218 M586 144 L542 218" strokeWidth="2" />
                    <rect x="764" y="144" width="10" height="74" fill="url(#ink-hatch)" />
                    {/* Realistic miniature walker silhouettes on overpass */}
                    <g fill="currentColor" stroke="none" className="larga-anim-walk">
                      <circle cx="628" cy="115" r="3.2" />
                      <path d="M625 119 C624 120 623 126 624 132 H627 L628 126 L630 132 H633 C633 125 632 120 630 119 Z" />
                    </g>
                    <g fill="currentColor" stroke="none" className="larga-anim-walk" style={{ animationDelay: '0.25s' }}>
                      <circle cx="678" cy="115" r="3.2" />
                      <path d="M675 119 C674 120 673 126 674 132 H677 L678 126 L680 132 H683 C683 125 682 120 680 119 Z" />
                    </g>
                  </g>

                  {/* Realistic Crosswalk Traffic Signal */}
                  <g stroke="currentColor" strokeWidth="1.7">
                    <line x1="392" y1="218" x2="392" y2="148" />
                    <rect x="383" y="138" width="18" height="36" rx="4" fill="var(--bg-surface)" />
                    <circle cx="392" cy="147" r="2.8" fill="currentColor" opacity="0.22" />
                    <circle cx="392" cy="156" r="2.8" fill="currentColor" opacity="0.22" />
                    <circle cx="392" cy="165" r="2.8" fill="currentColor" />
                  </g>

                  {/* REALISTIC PROPORTIONED FILLED-INK COMMUTER SILHOUETTES (NO STICK FIGURES!) */}
                  <g fill="currentColor">
                    {/* 1: Student with Backpack & Slanted Stride */}
                    <g className="larga-anim-walk">
                      <circle cx="186" cy="168" r="5" />
                      {/* Backpack */}
                      <rect x="174" y="175" width="7" height="14" rx="3" opacity="0.75" />
                      {/* Jacket torso + legs */}
                      <path d="M181 175 C181 173 191 173 192 176 L195 193 L191 194 L193 216 H188 L186 198 L183 216 H178 L180 193 Z" />
                    </g>

                    {/* 2: Office Worker in Coat Checking Smartphone */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.18s' }}>
                      <circle cx="218" cy="166" r="5" />
                      <path d="M213 173 C213 171 223 171 224 174 L228 183 L233 181 L234 184 L225 188 L224 198 L225 216 H220 L218 199 L216 216 H211 L212 195 Z" />
                      <rect x="233" y="176" width="3.5" height="6" rx="0.8" />
                    </g>

                    {/* 3: Woman Commuter Holding Umbrella & Tote Bag */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.3s' }}>
                      <circle cx="250" cy="169" r="4.8" />
                      {/* Hair bun */}
                      <circle cx="245" cy="168" r="2.4" />
                      <path d="M245 176 C245 174 255 174 256 177 L260 200 H254 L253 216 H249 L248 200 L246 216 H242 L242 200 Z" />
                      {/* Umbrella */}
                      <path d="M259 182 V153" stroke="currentColor" strokeWidth="1.6" />
                      <path d="M241 154 Q259 138 277 154 Z" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.8" />
                    </g>

                    {/* 4: Business Commuter Walking with Laptop Bag */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.12s' }}>
                      <circle cx="446" cy="167" r="5" />
                      <path d="M441 174 C441 172 451 172 452 175 L455 194 L452 195 L456 216 H450 L446 198 L442 216 H436 L440 194 Z" />
                      <rect x="454" y="188" width="12" height="9" rx="1.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.6" />
                    </g>

                    {/* 5: Commuter Walking Alongside with Shoulder Tote */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.26s' }}>
                      <circle cx="486" cy="169" r="4.8" />
                      <path d="M481 176 C481 174 491 174 492 177 L495 197 L491 198 L493 216 H488 L486 199 L483 216 H478 L480 196 Z" />
                    </g>
                  </g>

                  {/* Realistic Commuter Cyclist with Spinning Wheels */}
                  <g className="larga-anim-bike" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <g className="larga-wheel">
                      <circle cx="14" cy="222" r="10.5" fill="var(--bg-surface)" />
                      <path d="M14 212 V232 M4 222 H24" strokeWidth="1" opacity="0.55" />
                    </g>
                    <g className="larga-wheel">
                      <circle cx="48" cy="222" r="10.5" fill="var(--bg-surface)" />
                      <path d="M48 212 V232 M38 222 H58" strokeWidth="1" opacity="0.55" />
                    </g>
                    <path d="M14 222 L28 205 H42 L48 222 M28 205 L31 222 H14 M40 200 H48" strokeWidth="1.8" />
                    <rect x="46" y="201" width="8" height="6" rx="1" fill="var(--bg-surface)" strokeWidth="1.4" />
                    {/* Proportioned Rider Silhouette */}
                    <circle cx="31" cy="188" r="4.6" fill="currentColor" stroke="none" />
                    <path d="M27 194 L35 194 L41 200 L39 202 L33 199 L31 208 L34 218 H30 L27 209 L24 205 Z" fill="currentColor" stroke="none" />
                  </g>

                  {/* Realistic Intercity Coach Bus driving right (Panoramic Windshield, AC Pod, Spinning Wheels) */}
                  <g className="larga-anim-bus">
                    {/* Roof AC Unit */}
                    <rect x="52" y="154" width="66" height="8" rx="4" fill="var(--bg-elevated)" stroke="currentColor" strokeWidth="1.8" />
                    {/* Main Coach Body with Sloped Aerodynamic Front */}
                    <path
                      d="M6 162 H172 C180 162 186 168 188 180 L190 212 C190 217 186 220 180 220 H6 C2 220 0 217 0 212 V168 C0 164 2 162 6 162 Z"
                      fill="var(--bg-surface)"
                      stroke="currentColor"
                      strokeWidth="2.4"
                    />
                    {/* Destination LED Board */}
                    <rect x="134" y="167" width="42" height="8" rx="2" fill="currentColor" />
                    {/* Continuous Tinted Passenger Window Ribbon with Realistic Seated Silhouettes */}
                    <rect x="10" y="172" width="120" height="20" rx="3" fill="url(#ink-glass)" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M34 172 V192 M58 172 V192 M82 172 V192 M106 172 V192" stroke="currentColor" strokeWidth="1.3" />
                    {/* Seated passenger heads & shoulders */}
                    <g fill="currentColor" opacity="0.82">
                      <circle cx="22" cy="180" r="3.2" /><path d="M16 192 C16 186 28 186 28 192 Z" />
                      <circle cx="46" cy="180" r="3.2" /><path d="M40 192 C40 186 52 186 52 192 Z" />
                      <circle cx="70" cy="180" r="3.2" /><path d="M64 192 C64 186 76 186 76 192 Z" />
                      <circle cx="94" cy="180" r="3.2" /><path d="M88 192 C88 186 100 186 100 192 Z" />
                      <circle cx="118" cy="180" r="3.2" /><path d="M112 192 C112 186 124 186 124 192 Z" />
                    </g>
                    {/* Front Panoramic Windshield & Side Mirror */}
                    <path d="M136 178 H181 L184 198 H136 Z" fill="url(#ink-glass)" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M188 176 H195 V186 H191" stroke="currentColor" strokeWidth="1.6" />
                    {/* Luggage Bay Compartments */}
                    <path d="M62 200 H126 M84 200 V218 M106 200 V218" stroke="currentColor" strokeWidth="1.3" opacity="0.5" />
                    {/* Headlight Cone */}
                    <path d="M190 206 L228 198 V218 L190 213 Z" fill="currentColor" opacity="0.09" />
                    {/* Spinning Spoked Wheels */}
                    <g className="larga-wheel">
                      <circle cx="40" cy="222" r="12" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                      <circle cx="40" cy="222" r="6" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
                      <path d="M40 212 V232 M30 222 H50" stroke="currentColor" strokeWidth="1.3" opacity="0.6" />
                      <circle cx="40" cy="222" r="2.8" fill="currentColor" />
                    </g>
                    <g className="larga-wheel">
                      <circle cx="146" cy="222" r="12" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                      <circle cx="146" cy="222" r="6" stroke="currentColor" strokeWidth="1.2" opacity="0.5" />
                      <path d="M146 212 V232 M136 222 H156" stroke="currentColor" strokeWidth="1.3" opacity="0.6" />
                      <circle cx="146" cy="222" r="2.8" fill="currentColor" />
                    </g>
                  </g>

                  {/* Realistic Philippine Jeepney driving left (Long Hood, Visor, Chrome Bumper, Spinning Wheels) */}
                  <g className="larga-anim-jeep">
                    {/* Roof Luggage Rack */}
                    <path d="M36 204 H122 M44 204 V210 M80 204 V210 M114 204 V210" stroke="currentColor" strokeWidth="1.6" />
                    {/* Classic Long-Hood Jeepney Profile */}
                    <path
                      d="M32 210 H128 V248 H12 C6 248 4 244 4 238 V230 C4 226 10 224 24 223 L32 210 Z"
                      fill="var(--bg-surface)"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {/* Windshield Visor & Rear Stepboard */}
                    <path d="M32 210 L22 212" stroke="currentColor" strokeWidth="2" />
                    <path d="M128 244 H140 V248 H128" stroke="currentColor" strokeWidth="2.2" />
                    {/* Front Chrome Grille & Bumper */}
                    <line x1="9" y1="229" x2="9" y2="243" stroke="currentColor" strokeWidth="2" />
                    <rect x="0" y="242" width="12" height="5" rx="2" fill="currentColor" />
                    {/* Side Window Bay with Realistic Seated Passengers */}
                    <rect x="40" y="216" width="80" height="15" rx="2.5" fill="url(#ink-glass)" stroke="currentColor" strokeWidth="1.7" />
                    <g fill="currentColor" opacity="0.82">
                      <circle cx="54" cy="223" r="3" /><path d="M49 231 C49 227 59 227 59 231 Z" />
                      <circle cx="72" cy="223" r="3" /><path d="M67 231 C67 227 77 227 77 231 Z" />
                      <circle cx="90" cy="223" r="3" /><path d="M85 231 C85 227 95 227 95 231 Z" />
                      <circle cx="108" cy="223" r="3" /><path d="M103 231 C103 227 113 227 113 231 Z" />
                    </g>
                    {/* Iconic Jeepney Route Stripe */}
                    <line x1="36" y1="238" x2="120" y2="238" stroke="currentColor" strokeWidth="2.2" strokeDasharray="10 4" opacity="0.6" />
                    <path d="M4 236 L-28 228 V248 L4 243 Z" fill="currentColor" opacity="0.09" />
                    {/* Spinning Spoked Wheels */}
                    <g className="larga-wheel-rev">
                      <circle cx="32" cy="252" r="11" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                      <path d="M32 243 V261 M23 252 H41" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
                      <circle cx="32" cy="252" r="3" fill="currentColor" />
                    </g>
                    <g className="larga-wheel-rev">
                      <circle cx="104" cy="252" r="11" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                      <path d="M104 243 V261 M95 252 H113" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
                      <circle cx="104" cy="252" r="3" fill="currentColor" />
                    </g>
                  </g>

                  {/* Perspective Sidewalk Curb, Asphalt & Zebra Crosswalk */}
                  <line x1="16" y1="234" x2="804" y2="234" stroke="currentColor" strokeWidth="2" />
                  <line x1="16" y1="270" x2="804" y2="270" stroke="currentColor" strokeWidth="2.2" />
                  <line x1="30" y1="252" x2="790" y2="252" stroke="currentColor" strokeWidth="1.6" strokeDasharray="18 16" opacity="0.45" />
                  <g fill="currentColor" opacity="0.18">
                    <path d="M366 237 H398 L402 242 H362 Z" />
                    <path d="M360 247 H404 L408 253 H356 Z" />
                    <path d="M354 258 H410 L414 265 H350 Z" />
                  </g>
                </svg>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">Every morning, millions move.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                  Students, workers, cyclists, jeepneys, and buses — all sharing the daily rhythm of the road.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 2: REALISTIC ARCHITECTURAL INK-SKETCH RAIL, HARBOR & SKY */}
          {scene === 2 && (
            <div key="scene-2" className="larga-anim-enter space-y-4 text-center">
              <div className="larga-surface rounded-3xl p-4 sm:p-5 overflow-hidden">
                <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)] mb-2 px-1">
                  <span>09:15 AM · CENTRAL RAIL &amp; HARBOR CORRIDOR</span>
                  <span>MNL → CEB → DVO · MV LARGA</span>
                </div>
                <svg
                  viewBox="0 0 820 310"
                  className="w-full h-40 sm:h-64 text-[var(--text-primary)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <pattern id="ink-hatch-2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="1" opacity="0.15" />
                    </pattern>
                    <pattern id="ink-glass-2" width="10" height="10" patternUnits="userSpaceOnUse">
                      <line x1="0" y1="10" x2="10" y2="0" stroke="currentColor" strokeWidth="0.8" opacity="0.2" />
                    </pattern>
                  </defs>

                  {/* Cross-Hatched Distant Mountain Range (Mt. Apo silhouette) */}
                  <path
                    d="M16 254 L148 164 L242 214 L374 136 L496 218 L612 174 L804 254 Z"
                    fill="url(#ink-hatch-2)"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    opacity="0.26"
                  />

                  {/* Great-Circle Flight Arc + City Waypoints */}
                  <path d="M58 98 Q410 8 762 54" stroke="currentColor" strokeWidth="1.6" strokeDasharray="5 7" opacity="0.38" />
                  <circle cx="58" cy="98" r="4" fill="currentColor" opacity="0.55" />
                  <circle cx="410" cy="39" r="3.5" fill="currentColor" opacity="0.45" />
                  <circle cx="762" cy="54" r="4" fill="currentColor" opacity="0.55" />

                  {/* Detailed Commercial Jetliner with Swept Wings & Tail Fin */}
                  <g className="larga-anim-plane">
                    <path
                      d="M30 76 L78 66 L92 71 L75 79 L61 95 L52 95 L59 80 L35 83 L27 91 L22 89 L29 80 L22 71 L28 70 L35 76 Z"
                      fill="currentColor"
                    />
                  </g>

                  {/* Arched Steel Elevated Station Canopy + Realistic Waiting Rail Commuters */}
                  <g stroke="currentColor" strokeWidth="1.8">
                    <path d="M32 156 V104 Q118 80 204 104 V156" fill="url(#ink-glass-2)" opacity="0.8" />
                    <path d="M32 104 Q118 80 204 104" strokeWidth="2.4" />
                    <path d="M74 94 V156 M118 92 V156 M162 94 V156" strokeWidth="1.1" opacity="0.35" />
                    {/* 4 Proportioned Commuters waiting behind safety line */}
                    <g fill="currentColor" stroke="none">
                      <g className="larga-anim-walk">
                        <circle cx="64" cy="126" r="3.6" />
                        <path d="M60 131 C60 129 68 129 68 132 L69 154 H65 L64 143 L62 154 H59 Z" />
                      </g>
                      <g className="larga-anim-walk" style={{ animationDelay: '0.18s' }}>
                        <circle cx="96" cy="128" r="3.6" />
                        <path d="M92 133 C92 131 100 131 100 134 L101 154 H97 L96 144 L94 154 H91 Z" />
                      </g>
                      <g className="larga-anim-walk" style={{ animationDelay: '0.32s' }}>
                        <circle cx="132" cy="126" r="3.6" />
                        <path d="M128 131 C128 129 136 129 136 132 L137 154 H133 L132 143 L130 154 H127 Z" />
                      </g>
                      <g className="larga-anim-walk" style={{ animationDelay: '0.1s' }}>
                        <circle cx="168" cy="127" r="3.6" />
                        <path d="M164 132 C164 130 172 130 172 133 L173 154 H169 L168 143 L166 154 H163 Z" />
                      </g>
                    </g>
                  </g>

                  {/* Overhead Catenary Wire + Shaded Concrete Viaduct Deck */}
                  <line x1="16" y1="110" x2="804" y2="110" stroke="currentColor" strokeWidth="1.2" opacity="0.38" />
                  <path d="M232 110 V158 M412 110 V158 M592 110 V158 M752 110 V158" stroke="currentColor" strokeWidth="1.4" opacity="0.35" />
                  <rect x="16" y="156" width="788" height="11" rx="2" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2" />
                  <rect x="16" y="162" width="788" height="5" fill="url(#ink-hatch-2)" />
                  {/* Viaduct Piers with shading */}
                  <g fill="url(#ink-hatch-2)" stroke="currentColor" strokeWidth="1.3" opacity="0.45">
                    <rect x="82" y="167" width="14" height="56" />
                    <rect x="242" y="167" width="14" height="56" />
                    <rect x="402" y="167" width="14" height="56" />
                    <rect x="562" y="167" width="14" height="56" />
                    <rect x="722" y="167" width="14" height="56" />
                  </g>

                  {/* Realistic 3-Car Articulated EMU Commuter Train */}
                  <g className="larga-anim-train">
                    {/* Pantograph */}
                    <path d="M116 120 L126 110 L136 120 M120 110 H132" stroke="currentColor" strokeWidth="1.8" />
                    {/* Rear Car */}
                    <rect x="0" y="120" width="102" height="35" rx="6" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.3" />
                    <rect x="10" y="126" width="22" height="13" rx="2" fill="url(#ink-glass-2)" stroke="currentColor" strokeWidth="1.5" />
                    <rect x="38" y="126" width="26" height="13" rx="2" fill="url(#ink-glass-2)" stroke="currentColor" strokeWidth="1.5" />
                    <rect x="70" y="126" width="22" height="13" rx="2" fill="url(#ink-glass-2)" stroke="currentColor" strokeWidth="1.5" />
                    <line x1="0" y1="146" x2="102" y2="146" stroke="currentColor" strokeWidth="2" opacity="0.5" />
                    {/* Accordion Gangway Coupler */}
                    <rect x="102" y="124" width="8" height="27" fill="url(#ink-hatch-2)" stroke="currentColor" strokeWidth="1.4" />
                    {/* Lead Aerodynamic Car */}
                    <path d="M110 120 H210 C224 120 232 132 234 155 H110 V120 Z" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.4" />
                    <rect x="122" y="126" width="24" height="13" rx="2" fill="url(#ink-glass-2)" stroke="currentColor" strokeWidth="1.5" />
                    <rect x="152" y="126" width="24" height="13" rx="2" fill="url(#ink-glass-2)" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M184 126 H212 L222 141 H184 Z" fill="url(#ink-glass-2)" stroke="currentColor" strokeWidth="1.6" />
                    <line x1="110" y1="146" x2="232" y2="146" stroke="currentColor" strokeWidth="2" opacity="0.5" />
                    <path d="M234 145 L276 138 V154 L234 151 Z" fill="currentColor" opacity="0.12" />
                  </g>

                  {/* Harbor Port Gantry Crane + Coastal Lighthouse */}
                  <g stroke="currentColor" strokeWidth="1.6" opacity="0.48">
                    <path d="M126 254 V190 H178 M126 206 L160 190 M168 190 V216" />
                    <rect x="160" y="216" width="16" height="10" rx="1" fill="url(#ink-hatch-2)" />
                  </g>
                  <g stroke="currentColor" strokeWidth="1.8" opacity="0.62">
                    <path d="M726 254 L734 188 H748 L756 254 Z" fill="var(--bg-surface)" />
                    <path d="M730 218 H752 M732 204 H750" strokeWidth="1.2" opacity="0.45" />
                    <rect x="732" y="178" width="18" height="10" rx="2" fill="var(--bg-surface)" />
                    <path d="M732 183 L648 160 V206 L732 185 Z" fill="currentColor" opacity="0.09" stroke="none" />
                  </g>

                  {/* Realistic Double-Deck Ro-Ro Ferry (MV LARGA) */}
                  <g className="larga-anim-ferry">
                    <circle cx="92" cy="180" r="5.5" fill="currentColor" opacity="0.3" className="larga-anim-smoke" />
                    <circle cx="102" cy="172" r="7.5" fill="currentColor" opacity="0.2" className="larga-anim-smoke" style={{ animationDelay: '0.5s' }} />
                    <rect x="82" y="184" width="18" height="16" rx="2" fill="url(#ink-hatch-2)" stroke="currentColor" strokeWidth="2" />
                    <line x1="36" y1="186" x2="36" y2="198" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M36 186 L49 190 L36 194 Z" fill="currentColor" />
                    {/* Bridge & Upper Passenger Deck */}
                    <path d="M44 198 H148 V216 H38 L44 198 Z" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.1" />
                    {/* Promenade Deck with Lifeboats */}
                    <rect x="28" y="216" width="136" height="16" rx="2" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.1" />
                    {/* Raked Bow Hull */}
                    <path d="M14 232 H182 L164 258 H30 L14 232 Z" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
                    <path d="M22 246 H172" stroke="currentColor" strokeWidth="1.5" opacity="0.45" />
                    <circle cx="56" cy="207" r="3" fill="currentColor" />
                    <circle cx="72" cy="207" r="3" fill="currentColor" />
                    <circle cx="88" cy="207" r="3" fill="currentColor" />
                    <circle cx="104" cy="207" r="3" fill="currentColor" />
                    <circle cx="120" cy="207" r="3" fill="currentColor" />
                    <line x1="38" y1="224" x2="154" y2="224" stroke="currentColor" strokeWidth="1.8" strokeDasharray="10 6" opacity="0.55" />
                  </g>

                  {/* Triple-Layered Animated Ink Waves */}
                  <g className="larga-anim-wave" stroke="currentColor" strokeWidth="2.2" opacity="0.75">
                    <path d="M0 258 Q12 250 24 258 T48 258 T72 258 T96 258 T120 258 T144 258 T168 258 T192 258 T216 258 T240 258 T264 258 T288 258 T312 258 T336 258 T360 258 T384 258 T408 258 T432 258 T456 258 T480 258 T504 258 T528 258 T552 258 T576 258 T600 258 T624 258 T648 258 T672 258 T696 258 T720 258 T744 258 T768 258 T792 258 T816 258 T840 258 T864 258" />
                    <path d="M-16 274 Q-4 267 8 274 T32 274 T56 274 T80 274 T104 274 T128 274 T152 274 T176 274 T200 274 T224 274 T248 274 T272 274 T296 274 T320 274 T344 274 T368 274 T392 274 T416 274 T440 274 T464 274 T488 274 T512 274 T536 274 T560 274 T584 274 T608 274 T632 274 T656 274 T680 274 T704 274 T728 274 T752 274 T776 274 T800 274 T824 274 T848 274" opacity="0.42" />
                    <path d="M-8 288 Q4 283 16 288 T40 288 T64 288 T88 288 T112 288 T136 288 T160 288 T184 288 T208 288 T232 288 T256 288 T280 288 T304 288 T328 288 T352 288 T376 288 T400 288 T424 288 T448 288 T472 288 T496 288 T520 288 T544 288 T568 288 T592 288 T616 288 T640 288 T664 288 T688 288 T712 288 T736 288 T760 288 T784 288 T808 288 T832 288 T856 288" opacity="0.22" />
                  </g>
                </svg>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">By rail, ferry, and flight.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                  Elevated stations, coastal ferries, and inter-island flights — united in one logbook.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 3: DUAL-PANEL PERFORATED BOARDING PASS + LIVE SCAN + SHA-256 CHAIN */}
          {scene === 3 && (
            <div key="scene-3" className="larga-anim-enter space-y-4 text-center">
              <div className="larga-surface rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center gap-5 relative overflow-hidden">
                <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-12 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] text-left relative overflow-hidden shadow-[5px_6px_0px_var(--border-hairline)]">
                  <div className="larga-anim-scan absolute inset-x-0 top-0 h-1 bg-[var(--text-primary)] z-20 pointer-events-none" />

                  <div className="sm:col-span-8 p-4 sm:p-5 border-b-2 sm:border-b-0 sm:border-r-2 border-dashed border-[var(--border-strong)]/45 space-y-3">
                    <div className="flex items-center justify-between text-[9px] font-mono-code text-[var(--text-muted)] uppercase">
                      <span>LARGA OFFICIAL PASS</span>
                      <span>SEAT 14A · GATE B2</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-sketch text-4xl font-bold leading-none">DVO</div>
                        <div className="text-[10px] text-[var(--text-muted)]">Davao City</div>
                      </div>
                      <div className="flex-1 flex flex-col items-center px-1">
                        <Plane className="w-3.5 h-3.5 text-[var(--text-primary)] mb-0.5" />
                        <div className="w-full border-t-2 border-dashed border-[var(--border-strong)] opacity-45" />
                      </div>
                      <div className="text-right">
                        <div className="font-sketch text-4xl font-bold leading-none">MNL</div>
                        <div className="text-[10px] text-[var(--text-muted)]">Manila</div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[10px] font-mono-code text-[var(--text-secondary)]">
                      <span>DEC 2026 · 08:30</span>
                      <span className="font-bold text-[var(--text-primary)]">₱685.00</span>
                    </div>
                  </div>

                  <div className="sm:col-span-4 p-3 sm:p-4 flex sm:flex-col items-center justify-between bg-[var(--bg-surface)] text-center gap-2">
                    <span className="text-[8px] font-mono-code font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      QR STAMP
                    </span>
                    <svg viewBox="0 0 40 40" className="w-14 h-14 text-[var(--text-primary)]" fill="currentColor">
                      <rect x="2" y="2" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
                      <rect x="5" y="5" width="4" height="4" />
                      <rect x="28" y="2" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
                      <rect x="31" y="5" width="4" height="4" />
                      <rect x="2" y="28" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
                      <rect x="5" y="31" width="4" height="4" />
                      <rect x="16" y="4" width="4" height="4" />
                      <rect x="22" y="8" width="4" height="4" />
                      <rect x="16" y="16" width="6" height="6" />
                      <rect x="26" y="18" width="4" height="4" />
                      <rect x="34" y="16" width="4" height="6" />
                      <rect x="16" y="28" width="4" height="8" />
                      <rect x="24" y="26" width="6" height="4" />
                      <rect x="32" y="30" width="6" height="6" />
                    </svg>
                    <span className="text-[9px] font-mono-code font-bold text-[var(--text-primary)]">
                      LRG-8841
                    </span>
                  </div>

                  <div className="larga-anim-stamp absolute left-[44%] top-1/2 -translate-y-1/2 z-30">
                    <div className="larga-anim-ripple absolute inset-0 rounded-xl border-2 border-[var(--border-strong)] pointer-events-none" />
                    <div className="px-3.5 py-1.5 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] font-mono-code text-xs font-extrabold tracking-widest uppercase shadow-[3px_3px_0px_var(--border-hairline)]">
                      VERIFIED ✓
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 flex-wrap text-[10px] font-mono-code">
                  <span className="px-3 py-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] font-bold">
                    #0 GENESIS · 0xb549
                  </span>
                  <span className="opacity-45">──</span>
                  <span className="px-3 py-1 rounded-full border-2 border-[var(--border-strong)] bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] font-bold">
                    #1 TICKET · 0x75f0
                  </span>
                  <span className="opacity-45">──</span>
                  <span className="px-3 py-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] font-bold">
                    #2 PASSPORT · 0x2bc6
                  </span>
                </div>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">Every ride, stamped &amp; verified.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                  Instant ticket scanning, live budget analytics, and a tamper-proof SHA-256 travel chain.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 4: ORNATE PASSPORT-COVER LARGA! BRAND FINALE */}
          {scene === 4 && (
            <div
              key="scene-4"
              className="larga-anim-enter larga-surface rounded-3xl p-6 sm:p-10 relative overflow-hidden"
            >
              <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[var(--border-hairline)]" />
              <div className="pointer-events-none absolute top-5 left-5 w-5 h-5 border-t-2 border-l-2 border-[var(--border-strong)] opacity-55" />
              <div className="pointer-events-none absolute top-5 right-5 w-5 h-5 border-t-2 border-r-2 border-[var(--border-strong)] opacity-55" />
              <div className="pointer-events-none absolute bottom-5 left-5 w-5 h-5 border-b-2 border-l-2 border-[var(--border-strong)] opacity-55" />
              <div className="pointer-events-none absolute bottom-5 right-5 w-5 h-5 border-b-2 border-r-2 border-[var(--border-strong)] opacity-55" />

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

              <div className="relative z-10 flex flex-col items-center text-center space-y-3 sm:space-y-4 py-1">
                <div className="relative w-24 h-24 sm:w-36 sm:h-36 flex items-center justify-center">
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
                  <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[3px] border-[var(--border-strong)] shadow-[4px_6px_0px_var(--border-hairline)] flex items-center justify-center font-sketch font-bold text-3xl sm:text-5xl leading-none">
                    L!
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h1 className="font-sketch text-5xl sm:text-7xl font-bold tracking-tight leading-none">
                    <span className="ink-highlight">Larga!</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                    Every commute. Every island. Every ticket — stamped &amp; verified.
                  </p>
                </div>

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
                ? '01 · 06:45 AM · MORNING STREET COMMUTE'
                : scene === 2
                  ? '02 · 09:15 AM · RAIL, HARBOR & SKY'
                  : scene === 3
                    ? '03 · TICKET SCANNED & SHA-256 SEALED'
                    : '04 · WELCOME TO LARGA!'}
            </span>
            <span>Press Esc or Space to skip</span>
          </div>
        </div>
      </div>
    </div>

      {/* Shared-Element Logo Flight: glides from center straight into the corner Larga! logo */}
      {exiting && dockTarget && (
        <div
          aria-hidden="true"
          className="fixed z-[2100] pointer-events-none"
          style={{
            left: dockFlying ? `${dockTarget.left}px` : '50%',
            top: dockFlying ? `${dockTarget.top}px` : '50%',
            width: dockFlying ? `${dockTarget.width}px` : '280px',
            height: dockFlying ? `${dockTarget.height}px` : '62px',
            transform: dockFlying
              ? 'translate3d(0, 0, 0) scale(1)'
              : 'translate3d(-50%, -50%, 0) scale(1.18)',
            opacity: dockFlying ? 1 : 0.96,
            transition:
              'left 680ms cubic-bezier(0.22, 1, 0.36, 1), top 680ms cubic-bezier(0.22, 1, 0.36, 1), width 680ms cubic-bezier(0.22, 1, 0.36, 1), height 680ms cubic-bezier(0.22, 1, 0.36, 1), transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <LargaLogo size="sidebar" />
        </div>
      )}
    </>
  );
};
