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
 * 10-second studio-grade Black & White architectural ink-sketch opening animation.
 * Depicts rich everyday commuting across Philippine & global street, rail, sea, and sky,
 * culminating in an ornate passport-cover Larga! brand reveal.
 */
export const LargaOpeningIntro: React.FC<LargaOpeningIntroProps> = ({ onFinish }) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [exiting, setExiting] = useState(false);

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
    { id: 2, label: '02 Rail & Sea' },
    { id: 3, label: '03 Verified Pass' },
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
      {/* Silky 60fps ink-sketch motion keyframes */}
      <style>{`
        @keyframes larga-drive-right {
          0% { transform: translateX(-230px); }
          100% { transform: translateX(900px); }
        }
        @keyframes larga-drive-left {
          0% { transform: translateX(880px); }
          100% { transform: translateX(-230px); }
        }
        @keyframes larga-bike {
          0% { transform: translateX(-90px); }
          100% { transform: translateX(840px); }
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
          100% { transform: translateX(46px); }
        }
        @keyframes larga-fly {
          0% { transform: translate(0px, 32px) rotate(-12deg); opacity: 0; }
          12% { opacity: 1; }
          88% { opacity: 1; }
          100% { transform: translate(650px, -66px) rotate(-5deg); opacity: 0; }
        }
        @keyframes larga-smoke {
          0% { transform: translate(0, 0) scale(0.65); opacity: 0.55; }
          100% { transform: translate(28px, -28px) scale(1.7); opacity: 0; }
        }
        @keyframes larga-scan-beam {
          0% { transform: translateY(0px); opacity: 0.2; }
          50% { transform: translateY(128px); opacity: 0.95; }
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
          0% { opacity: 0; transform: translateY(8px) scale(0.99); }
          100% { opacity: 1; transform: translateY(0px) scale(1); }
        }
        @keyframes larga-pop-in {
          0% { opacity: 0; transform: scale(0.8) rotate(var(--stamp-rot, 0deg)); }
          70% { opacity: 1; transform: scale(1.05) rotate(var(--stamp-rot, 0deg)); }
          100% { opacity: 1; transform: scale(1) rotate(var(--stamp-rot, 0deg)); }
        }
        .larga-anim-enter { animation: larga-enter 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .larga-anim-bus { animation: larga-drive-right 3.0s linear infinite; }
        .larga-anim-jeep { animation: larga-drive-left 3.3s linear infinite; }
        .larga-anim-bike { animation: larga-bike 4.5s linear infinite; }
        .larga-anim-train { animation: larga-drive-right 2.65s linear infinite; }
        .larga-anim-ferry { animation: larga-drive-left 4.3s linear infinite; }
        .larga-anim-walk { animation: larga-walk 0.6s ease-in-out infinite; }
        .larga-anim-wave { animation: larga-wave 1.65s linear infinite; }
        .larga-anim-cloud { animation: larga-cloud 6.5s ease-in-out infinite alternate; }
        .larga-anim-plane { animation: larga-fly 2.85s ease-in-out infinite; }
        .larga-anim-smoke { animation: larga-smoke 1.5s ease-out infinite; }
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

      {/* Center Animated Ink-Sketch Stage */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8">
        <div className="w-full max-w-4xl">
          {/* SCENE 1: 06:45 AM · SPECIFIC EVERYDAY STREET COMMUTE */}
          {scene === 1 && (
            <div key="scene-1" className="larga-anim-enter space-y-4 text-center">
              <div className="larga-surface rounded-3xl p-4 sm:p-5 overflow-hidden relative">
                <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)] mb-2 px-1">
                  <span>06:45 AM · DAVAO / MANILA AVENUE</span>
                  <span>NEXT BUS: 2 MIN · MATINA · ECOLAND</span>
                </div>
                <svg
                  viewBox="0 0 800 300"
                  className="w-full h-52 sm:h-64 text-[var(--text-primary)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Drifting Clouds + Morning Sun */}
                  <g className="larga-anim-cloud" stroke="currentColor" strokeWidth="1.4" opacity="0.3">
                    <path d="M84 42 H146 C146 32 135 26 126 30 C121 20 104 20 100 31 C91 30 84 35 84 42 Z" />
                    <path d="M402 34 H476 C476 23 462 17 451 21 C445 10 426 10 421 22 C409 21 402 27 402 34 Z" />
                  </g>
                  <g opacity="0.48" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="712" cy="46" r="18" />
                    <path d="M712 18 V24 M712 68 V74 M684 46 H690 M734 46 H740 M692 26 L696 30 M728 62 L732 66 M732 26 L728 30 M696 62 L692 66" strokeLinecap="round" />
                  </g>

                  {/* Architectural City Skyline with Window Grids & Antennas */}
                  <g stroke="currentColor" strokeWidth="1.35" opacity="0.22">
                    <rect x="18" y="96" width="58" height="118" rx="2" />
                    <path d="M28 110 H66 M28 124 H66 M28 138 H66 M28 152 H66" strokeDasharray="6 6" />
                    <rect x="86" y="54" width="76" height="160" rx="2" />
                    <rect x="110" y="40" width="24" height="14" rx="2" />
                    <path d="M98 70 H150 M98 86 H150 M98 102 H150 M98 118 H150 M98 134 H150" strokeDasharray="8 6" />
                    <rect x="174" y="106" width="60" height="108" rx="2" />
                    <rect x="248" y="68" width="74" height="146" rx="2" />
                    <path d="M260 84 H310 M260 100 H310 M260 116 H310 M260 132 H310" strokeDasharray="7 6" />
                    <rect x="336" y="44" width="84" height="170" rx="2" />
                    <line x1="378" y1="22" x2="378" y2="44" />
                    <path d="M348 62 H408 M348 78 H408 M348 94 H408 M348 110 H408 M348 126 H408" strokeDasharray="9 6" />
                    <rect x="434" y="88" width="64" height="126" rx="2" />
                    <rect x="512" y="64" width="78" height="150" rx="2" />
                    <path d="M524 80 H578 M524 96 H578 M524 112 H578 M524 128 H578" strokeDasharray="8 6" />
                    <rect x="604" y="100" width="62" height="114" rx="2" />
                    <rect x="680" y="80" width="96" height="134" rx="2" />
                  </g>

                  {/* Overhead Power Lines & Streetlamps */}
                  <g stroke="currentColor" strokeWidth="1.4" opacity="0.42">
                    <path d="M44 214 V114 M34 124 H54" />
                    <path d="M328 214 V114 M318 124 H338" />
                    <path d="M600 214 V114 M590 124 H610" />
                    <path d="M44 124 Q186 142 328 124 Q464 142 600 124 Q690 138 784 122" strokeWidth="1" opacity="0.7" />
                  </g>

                  {/* Corner Morning Coffee & Sari-Sari Kiosk (Left) */}
                  <g stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                    <rect x="26" y="156" width="66" height="58" rx="3" fill="var(--bg-surface)" />
                    <path d="M20 156 L28 144 H90 L98 156 Z" fill="var(--bg-elevated)" />
                    <path d="M36 144 V156 M50 144 V156 M64 144 V156 M78 144 V156" strokeWidth="1.2" opacity="0.55" />
                    <rect x="36" y="168" width="46" height="22" rx="2" fill="var(--bg-elevated)" />
                    <line x1="34" y1="190" x2="84" y2="190" strokeWidth="2.2" />
                  </g>

                  {/* Detailed Curved Bus & Jeepney Waiting Shed */}
                  <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M120 214 V146 H262 V214" fill="var(--bg-elevated)" fillOpacity="0.6" />
                    <path d="M110 146 Q191 128 272 146 Z" fill="var(--bg-surface)" />
                    <rect x="148" y="138" width="86" height="8" rx="2" fill="currentColor" opacity="0.16" strokeWidth="1" />
                    <path d="M136 202 H246 M146 202 V214 M236 202 V214" strokeWidth="1.8" />
                    {/* Route Signpost + Traffic Light */}
                    <line x1="286" y1="214" x2="286" y2="138" />
                    <rect x="272" y="138" width="28" height="20" rx="4" fill="var(--bg-surface)" />
                    <circle cx="286" cy="148" r="3.5" fill="currentColor" />
                  </g>

                  {/* Pedestrian Overpass Footbridge on Right with Walking Silhouettes */}
                  <g stroke="currentColor" strokeWidth="1.8" opacity="0.72">
                    <path d="M558 134 H778 M558 144 H778" strokeWidth="2.2" />
                    <path d="M578 134 V144 M608 134 V144 M638 134 V144 M668 134 V144 M698 134 V144 M728 134 V144 M758 134 V144" strokeWidth="1.2" />
                    <path d="M558 144 L518 214 M572 144 L532 214" strokeWidth="2" />
                    <path d="M748 144 V214" strokeWidth="3.5" opacity="0.4" />
                    {/* Tiny commuters crossing the overpass */}
                    <g className="larga-anim-walk">
                      <circle cx="622" cy="120" r="3.5" fill="currentColor" />
                      <path d="M622 124 V134 M622 127 L617 131 M622 127 L627 131" strokeWidth="1.6" />
                    </g>
                    <g className="larga-anim-walk" style={{ animationDelay: '0.25s' }}>
                      <circle cx="668" cy="120" r="3.5" fill="currentColor" />
                      <path d="M668 124 V134 M668 127 L663 131 M668 127 L673 131" strokeWidth="1.6" />
                    </g>
                  </g>

                  {/* Traffic Signal at Zebra Crosswalk */}
                  <g stroke="currentColor" strokeWidth="1.8">
                    <line x1="382" y1="214" x2="382" y2="148" />
                    <rect x="373" y="138" width="18" height="34" rx="4" fill="var(--bg-surface)" />
                    <circle cx="382" cy="146" r="2.8" fill="currentColor" opacity="0.25" />
                    <circle cx="382" cy="155" r="2.8" fill="currentColor" opacity="0.25" />
                    <circle cx="382" cy="164" r="2.8" fill="currentColor" />
                  </g>

                  {/* 7 Distinct Everyday Commuters */}
                  <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {/* 1: Student with Backpack */}
                    <g className="larga-anim-walk">
                      <circle cx="144" cy="170" r="5" fill="currentColor" />
                      <path d="M144 176 V195 M144 181 L137 188 M144 181 L151 187 M144 195 L140 212 M144 195 L149 212" />
                      <rect x="132" y="177" width="6.5" height="12" rx="2" fill="var(--bg-surface)" />
                    </g>
                    {/* 2: Office Worker checking wristwatch / phone */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.16s' }}>
                      <circle cx="176" cy="168" r="5" fill="currentColor" />
                      <path d="M176 174 V195 M176 180 L169 186 M176 180 L185 182 M176 195 L172 212 M176 195 L180 212" />
                      <rect x="185" y="178" width="4" height="6" rx="1" fill="currentColor" />
                    </g>
                    {/* 3: Commuter with Striped Umbrella */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.32s' }}>
                      <circle cx="218" cy="171" r="5" fill="currentColor" />
                      <path d="M218 177 V195 M218 182 L211 189 M218 182 L226 178 M218 195 L214 212 M218 195 L222 212" />
                      <path d="M226 178 V154 M210 154 Q226 140 242 154 Z" fill="var(--bg-surface)" strokeWidth="1.7" />
                    </g>
                    {/* 4 & 5: Mother holding child's hand on sidewalk */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.1s' }}>
                      <circle cx="432" cy="170" r="5" fill="currentColor" />
                      <path d="M432 176 V195 M432 181 L425 188 M432 181 L443 190 M432 195 L427 212 M432 195 L437 212" />
                      <circle cx="452" cy="184" r="3.6" fill="currentColor" />
                      <path d="M452 188 V200 M452 192 L443 190 M452 192 L458 196 M452 200 L449 212 M452 200 L455 212" strokeWidth="1.7" />
                    </g>
                    {/* 6: Worker with laptop bag & coffee */}
                    <g className="larga-anim-walk" style={{ animationDelay: '0.26s' }}>
                      <circle cx="492" cy="169" r="5" fill="currentColor" />
                      <path d="M492 175 V195 M492 180 L484 187 M492 180 L500 186 M492 195 L487 212 M492 195 L497 212" />
                      <rect x="499" y="187" width="10" height="8" rx="1.5" fill="var(--bg-surface)" />
                    </g>
                  </g>

                  {/* Animated Bike Commuter with Basket */}
                  <g className="larga-anim-bike" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="14" cy="218" r="9.5" fill="var(--bg-surface)" />
                    <circle cx="46" cy="218" r="9.5" fill="var(--bg-surface)" />
                    <path d="M14 218 L28 202 H41 L46 218 M28 202 L31 218 H14 M39 198 H46" strokeWidth="1.8" />
                    <rect x="44" y="198" width="7" height="6" rx="1" fill="var(--bg-surface)" strokeWidth="1.4" />
                    <circle cx="30" cy="187" r="4.5" fill="currentColor" />
                    <path d="M30 192 L27 202 M29 195 L40 198" />
                  </g>

                  {/* Detailed Express City Bus driving right */}
                  <g className="larga-anim-bus">
                    <rect x="0" y="162" width="176" height="54" rx="11" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <rect x="128" y="168" width="38" height="8" rx="2" fill="currentColor" />
                    <rect x="12" y="172" width="24" height="17" rx="3" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="42" y="172" width="24" height="17" rx="3" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="72" y="172" width="24" height="17" rx="3" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="102" y="172" width="24" height="17" rx="3" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M134 179 H164 V196 H134 Z" fill="currentColor" opacity="0.12" stroke="currentColor" strokeWidth="1.7" />
                    <circle cx="24" cy="181" r="3.2" fill="currentColor" />
                    <circle cx="54" cy="181" r="3.2" fill="currentColor" />
                    <circle cx="84" cy="181" r="3.2" fill="currentColor" />
                    <circle cx="114" cy="181" r="3.2" fill="currentColor" />
                    <line x1="16" y1="200" x2="124" y2="200" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
                    <path d="M176 200 L208 194 V210 L176 206 Z" fill="currentColor" opacity="0.1" />
                    <circle cx="40" cy="218" r="11.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="40" cy="218" r="4" fill="currentColor" />
                    <circle cx="138" cy="218" r="11.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="138" cy="218" r="4" fill="currentColor" />
                    <line x1="-28" y1="180" x2="-8" y2="180" stroke="currentColor" strokeWidth="1.8" opacity="0.4" />
                    <line x1="-42" y1="194" x2="-10" y2="194" stroke="currentColor" strokeWidth="1.8" opacity="0.3" />
                  </g>

                  {/* Detailed Philippine Jeepney driving left */}
                  <g className="larga-anim-jeep">
                    <path d="M32 204 H108 M40 204 V209 M100 204 V209" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M22 209 H118 V245 H6 V225 L22 209 Z" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
                    {/* Rear stepboard */}
                    <path d="M118 241 H128 V245 H118" stroke="currentColor" strokeWidth="2" />
                    <line x1="10" y1="229" x2="10" y2="240" stroke="currentColor" strokeWidth="2" />
                    <rect x="30" y="216" width="76" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
                    <circle cx="44" cy="223" r="3" fill="currentColor" />
                    <circle cx="62" cy="223" r="3" fill="currentColor" />
                    <circle cx="80" cy="223" r="3" fill="currentColor" />
                    <circle cx="96" cy="223" r="3" fill="currentColor" />
                    <line x1="28" y1="236" x2="110" y2="236" stroke="currentColor" strokeWidth="2" strokeDasharray="8 4" opacity="0.55" />
                    <path d="M6 234 L-22 228 V244 L6 240 Z" fill="currentColor" opacity="0.1" />
                    <circle cx="32" cy="248" r="10.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="32" cy="248" r="3.5" fill="currentColor" />
                    <circle cx="96" cy="248" r="10.5" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="96" cy="248" r="3.5" fill="currentColor" />
                  </g>

                  {/* Road & Zebra Crosswalk */}
                  <line x1="16" y1="230" x2="784" y2="230" stroke="currentColor" strokeWidth="2" />
                  <line x1="16" y1="264" x2="784" y2="264" stroke="currentColor" strokeWidth="2" />
                  <line x1="30" y1="247" x2="770" y2="247" stroke="currentColor" strokeWidth="1.6" strokeDasharray="16 16" opacity="0.45" />
                  <g fill="currentColor" opacity="0.18">
                    <rect x="358" y="233" width="32" height="5" rx="1" />
                    <rect x="358" y="242" width="32" height="5" rx="1" />
                    <rect x="358" y="251" width="32" height="5" rx="1" />
                  </g>
                </svg>
              </div>
              <div>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  <span className="ink-highlight">Every morning, millions move.</span>
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                  Coffee kiosks, waiting sheds, overpass walkers, cyclists, jeepneys, and buses in motion.
                </p>
              </div>
            </div>
          )}

          {/* SCENE 2: 09:15 AM · ELEVATED RAIL STATION, HARBOR PORT, RO-RO FERRY & FLIGHT */}
          {scene === 2 && (
            <div key="scene-2" className="larga-anim-enter space-y-4 text-center">
              <div className="larga-surface rounded-3xl p-4 sm:p-5 overflow-hidden">
                <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--text-muted)] mb-2 px-1">
                  <span>09:15 AM · CENTRAL RAIL &amp; HARBOR CORRIDOR</span>
                  <span>MNL ✈ CEB ✈ DVO · MV LARGA</span>
                </div>
                <svg
                  viewBox="0 0 800 300"
                  className="w-full h-52 sm:h-64 text-[var(--text-primary)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Distant Mountain Peaks (Mt. Apo-inspired silhouette) */}
                  <path
                    d="M16 248 L140 164 L230 210 L356 140 L470 216 L580 176 L784 248"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    opacity="0.14"
                  />

                  {/* Great-Circle Flight Arc + Airport Codes */}
                  <path d="M58 98 Q400 8 742 56" stroke="currentColor" strokeWidth="1.6" strokeDasharray="5 7" opacity="0.38" />
                  <circle cx="58" cy="98" r="4" fill="currentColor" opacity="0.55" />
                  <circle cx="400" cy="40" r="3.5" fill="currentColor" opacity="0.45" />
                  <circle cx="742" cy="56" r="4" fill="currentColor" opacity="0.55" />

                  {/* Detailed Commercial Jetliner */}
                  <g className="larga-anim-plane">
                    <path
                      d="M32 76 L76 67 L88 72 L73 79 L60 94 L51 94 L58 80 L36 83 L28 90 L23 88 L30 80 L23 72 L29 71 L35 76 Z"
                      fill="currentColor"
                    />
                  </g>

                  {/* Elevated Central Station Canopy + Waiting Rail Commuters (Left) */}
                  <g stroke="currentColor" strokeWidth="1.8">
                    <path d="M32 154 V104 Q112 84 192 104 V154" fill="var(--bg-elevated)" fillOpacity="0.45" />
                    <line x1="32" y1="104" x2="192" y2="104" strokeDasharray="6 6" opacity="0.55" />
                    {/* 3 waiting passengers on platform */}
                    <g className="larga-anim-walk">
                      <circle cx="68" cy="130" r="3.8" fill="currentColor" />
                      <path d="M68 134 V152" strokeWidth="1.8" />
                    </g>
                    <g className="larga-anim-walk" style={{ animationDelay: '0.2s' }}>
                      <circle cx="102" cy="132" r="3.8" fill="currentColor" />
                      <path d="M102 136 V152" strokeWidth="1.8" />
                    </g>
                    <g className="larga-anim-walk" style={{ animationDelay: '0.35s' }}>
                      <circle cx="138" cy="130" r="3.8" fill="currentColor" />
                      <path d="M138 134 V152" strokeWidth="1.8" />
                    </g>
                  </g>

                  {/* Overhead Catenary Wires + Viaduct Deck */}
                  <line x1="16" y1="110" x2="784" y2="110" stroke="currentColor" strokeWidth="1.2" opacity="0.35" />
                  <path d="M220 110 V158 M390 110 V158 M560 110 V158 M720 110 V158" stroke="currentColor" strokeWidth="1.4" opacity="0.35" />
                  <rect x="16" y="156" width="768" height="9" rx="2" fill="var(--bg-elevated)" stroke="currentColor" strokeWidth="2" />
                  <path d="M84 165 V218 M234 165 V218 M384 165 V218 M534 165 V218 M684 165 V218" stroke="currentColor" strokeWidth="4.5" opacity="0.22" />

                  {/* 3-Car Articulated LRT/MRT Commuter Train */}
                  <g className="larga-anim-train">
                    <path d="M110 120 L120 110 L130 120" stroke="currentColor" strokeWidth="1.8" />
                    <rect x="0" y="120" width="96" height="34" rx="7" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.4" />
                    <rect x="12" y="127" width="20" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <rect x="38" y="127" width="20" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <rect x="64" y="127" width="20" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <rect x="96" y="129" width="8" height="18" fill="currentColor" opacity="0.35" />
                    <path d="M104 120 H202 C214 120 222 132 224 154 H104 V120 Z" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.4" />
                    <rect x="116" y="127" width="22" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <rect x="144" y="127" width="22" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M176 127 H204 L212 140 H176 Z" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="1.6" />
                    <circle cx="127" cy="134" r="2.6" fill="currentColor" />
                    <circle cx="155" cy="134" r="2.6" fill="currentColor" />
                    <path d="M224 144 L262 137 V152 L224 150 Z" fill="currentColor" opacity="0.12" />
                  </g>

                  {/* Harbor Port Crane + Coastal Lighthouse */}
                  <g stroke="currentColor" strokeWidth="1.6" opacity="0.45">
                    <path d="M120 246 V188 H168 M120 204 L152 188 M160 188 V212" />
                    <rect x="152" y="212" width="16" height="10" rx="1" />
                  </g>
                  <g stroke="currentColor" strokeWidth="1.8" opacity="0.58">
                    <path d="M708 248 L716 184 H730 L738 248 Z" fill="var(--bg-surface)" />
                    <rect x="714" y="174" width="18" height="10" rx="2" fill="var(--bg-surface)" />
                    <path d="M714 179 L638 158 V200 L714 181 Z" fill="currentColor" opacity="0.09" stroke="none" />
                  </g>

                  {/* Detailed Double-Deck Ro-Ro Ferry (MV LARGA) */}
                  <g className="larga-anim-ferry">
                    <circle cx="88" cy="178" r="5.5" fill="currentColor" opacity="0.32" className="larga-anim-smoke" />
                    <circle cx="98" cy="170" r="7.5" fill="currentColor" opacity="0.22" className="larga-anim-smoke" style={{ animationDelay: '0.5s' }} />
                    <rect x="78" y="182" width="16" height="16" rx="2" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2" />
                    <line x1="36" y1="184" x2="36" y2="196" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M36 184 L48 188 L36 192 Z" fill="currentColor" />
                    <rect x="40" y="196" width="102" height="18" rx="4" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.2" />
                    <rect x="28" y="214" width="130" height="16" rx="3" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.2" />
                    <path d="M16 230 H174 L158 254 H30 L16 230 Z" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
                    <circle cx="52" cy="205" r="3" fill="currentColor" />
                    <circle cx="68" cy="205" r="3" fill="currentColor" />
                    <circle cx="84" cy="205" r="3" fill="currentColor" />
                    <circle cx="100" cy="205" r="3" fill="currentColor" />
                    <circle cx="116" cy="205" r="3" fill="currentColor" />
                    <line x1="38" y1="222" x2="148" y2="222" stroke="currentColor" strokeWidth="1.6" strokeDasharray="10 6" opacity="0.55" />
                  </g>

                  {/* Triple-Layered Animated Ink Waves */}
                  <g className="larga-anim-wave" stroke="currentColor" strokeWidth="2.2" opacity="0.75">
                    <path d="M0 254 Q12 246 24 254 T48 254 T72 254 T96 254 T120 254 T144 254 T168 254 T192 254 T216 254 T240 254 T264 254 T288 254 T312 254 T336 254 T360 254 T384 254 T408 254 T432 254 T456 254 T480 254 T504 254 T528 254 T552 254 T576 254 T600 254 T624 254 T648 254 T672 254 T696 254 T720 254 T744 254 T768 254 T792 254 T816 254 T840 254" />
                    <path d="M-16 270 Q-4 263 8 270 T32 270 T56 270 T80 270 T104 270 T128 270 T152 270 T176 270 T200 270 T224 270 T248 270 T272 270 T296 270 T320 270 T344 270 T368 270 T392 270 T416 270 T440 270 T464 270 T488 270 T512 270 T536 270 T560 270 T584 270 T608 270 T632 270 T656 270 T680 270 T704 270 T728 270 T752 270 T776 270 T800 270 T824 270" opacity="0.42" />
                    <path d="M-8 284 Q4 279 16 284 T40 284 T64 284 T88 284 T112 284 T136 284 T160 284 T184 284 T208 284 T232 284 T256 284 T280 284 T304 284 T328 284 T352 284 T376 284 T400 284 T424 284 T448 284 T472 284 T496 284 T520 284 T544 284 T568 284 T592 284 T616 284 T640 284 T664 284 T688 284 T712 284 T736 284 T760 284 T784 284 T808 284 T832 284" opacity="0.22" />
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
                {/* Dual-Panel Perforated Boarding Pass */}
                <div className="w-full max-w-xl grid grid-cols-12 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] text-left relative overflow-hidden shadow-[5px_6px_0px_var(--border-hairline)]">
                  {/* Live OCR scanner laser sweeping the pass */}
                  <div className="larga-anim-scan absolute inset-x-0 top-0 h-1 bg-[var(--text-primary)] z-20 pointer-events-none" />

                  {/* Main Pass Body (8 cols) */}
                  <div className="col-span-8 p-4 sm:p-5 border-r-2 border-dashed border-[var(--border-strong)]/45 space-y-3">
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

                  {/* Perforated Right QR Stub (4 cols) */}
                  <div className="col-span-4 p-4 flex flex-col items-center justify-between bg-[var(--bg-surface)] text-center">
                    <span className="text-[8px] font-mono-code font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      QR STAMP
                    </span>
                    {/* Crisp SVG mini QR Matrix */}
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

                  {/* Animated Verified Ink Stamp + Ripple */}
                  <div className="larga-anim-stamp absolute left-[44%] top-1/2 -translate-y-1/2 z-30">
                    <div className="larga-anim-ripple absolute inset-0 rounded-xl border-2 border-[var(--border-strong)] pointer-events-none" />
                    <div className="px-3.5 py-1.5 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] font-mono-code text-xs font-extrabold tracking-widest uppercase shadow-[3px_3px_0px_var(--border-hairline)]">
                      VERIFIED ✓
                    </div>
                  </div>
                </div>

                {/* Linked SHA-256 Hash Chain Nodes */}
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
                  {/* Outer Rotating Compass Degree Ring */}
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
                  {/* Middle Counter-Rotating Orbit Ring */}
                  <svg
                    viewBox="0 0 160 160"
                    className="larga-anim-spin-rev absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] text-[var(--text-primary)] opacity-30"
                    fill="none"
                  >
                    <circle cx="80" cy="80" r="64" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 5" />
                    <path d="M80 12 L84 20 L80 18 L76 20 Z" fill="currentColor" />
                  </svg>
                  {/* Bold Center L! Seal */}
                  <div className="w-24 h-24 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[3px] border-[var(--border-strong)] shadow-[4px_6px_0px_var(--border-hairline)] flex items-center justify-center font-sketch font-bold text-5xl leading-none">
                    L!
                  </div>
                </div>

                {/* Bold Larga! Editorial Title */}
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

                {/* 3 Signature Pillar Micro-Pills */}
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

                {/* Bottom Passport Folio Metadata */}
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
  );
};
