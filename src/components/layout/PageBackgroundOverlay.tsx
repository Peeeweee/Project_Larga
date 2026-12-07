import React from 'react';
import type { PageId } from '../../types/larga';

/**
 * Unique, page-matched architectural monochrome ink background art for every page.
 */
export const PageBackgroundOverlay: React.FC<{ page: PageId }> = ({ page }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 lg:left-56 top-15 overflow-hidden z-0 text-[var(--text-primary)] opacity-[0.11] dark:opacity-[0.14]"
    >
      {/* SCAN TICKET: Camera Viewfinder Frame + Scan Laser + Ticket Stub */}
      {page === 'scan' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          {/* Giant viewfinder corner brackets */}
          <path d="M820 110 V70 H860 M1120 70 H1160 V110 M820 350 V390 H860 M1120 390 H1160 V350" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <line x1="800" y1="230" x2="1180" y2="230" stroke="currentColor" strokeWidth="2.5" strokeDasharray="10 8" />
          <rect x="890" y="140" width="200" height="180" rx="14" stroke="currentColor" strokeWidth="2.5" strokeDasharray="8 8" />
          {/* Bottom-left mini camera shutter ring */}
          <circle cx="120" cy="680" r="110" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="120" cy="680" r="68" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" />
        </svg>
      )}

      {/* HOME (DASHBOARD): City Skyline Horizon + Rising Sun */}
      {page === 'dashboard' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <circle cx="1050" cy="170" r="78" stroke="currentColor" strokeWidth="2.5" strokeDasharray="10 8" />
          <path
            d="M0 720 H110 V580 H190 V720 H250 V520 H340 V720 H420 V610 H500 V720 H740 V560 H840 V720 H900 V490 H1000 V720 H1060 V590 H1150 V720 H1200"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <line x1="0" y1="745" x2="1200" y2="745" stroke="currentColor" strokeWidth="2" strokeDasharray="16 14" />
        </svg>
      )}

      {/* EXPLORE / DISCOVERY: Ornate 8-Point Compass Rose + Globe Meridians + Map Pin */}
      {(page === 'explore' || page === 'discovery') && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <circle cx="1020" cy="620" r="185" stroke="currentColor" strokeWidth="2.5" strokeDasharray="8 8" />
          <circle cx="1020" cy="620" r="135" stroke="currentColor" strokeWidth="2" />
          <path d="M1020 405 V835 M805 620 H1235" stroke="currentColor" strokeWidth="1.8" />
          <path d="M1020 465 L1042 620 L1020 775 L998 620 Z" stroke="currentColor" strokeWidth="2.5" />
          <path d="M865 620 L1020 598 L1175 620 L1020 642 Z" stroke="currentColor" strokeWidth="2" />
          {/* Top-left map pin */}
          <path d="M120 120 C86 120 60 146 60 180 C60 226 120 300 120 300 C120 300 180 226 180 180 C180 146 154 120 120 120 Z" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="120" cy="180" r="24" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      )}

      {/* MY TRIPS (JOURNEYS): Winding Highway Route + Station Waypoints */}
      {page === 'journeys' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M-30 640 Q280 410 600 530 T1230 200" stroke="currentColor" strokeWidth="3.5" strokeDasharray="14 10" />
          <path d="M-30 685 Q280 455 600 575 T1230 245" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="240" cy="500" r="20" stroke="currentColor" strokeWidth="3" />
          <circle cx="240" cy="500" r="7" fill="currentColor" />
          <circle cx="600" cy="530" r="24" stroke="currentColor" strokeWidth="3" />
          <circle cx="600" cy="530" r="8" fill="currentColor" />
          <circle cx="960" cy="330" r="20" stroke="currentColor" strokeWidth="3" />
          <circle cx="960" cy="330" r="7" fill="currentColor" />
        </svg>
      )}

      {/* TICKETS: Notched Boarding Pass Stub + Barcode + QR Finder Squares */}
      {page === 'tickets' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path
            d="M800 80 H1165 V245 C1132 245 1108 270 1108 302 C1108 334 1132 359 1165 359 V530 H800 Z"
            stroke="currentColor"
            strokeWidth="3"
          />
          <line x1="870" y1="80" x2="870" y2="530" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" />
          <g stroke="currentColor" strokeWidth="3.5">
            <line x1="824" y1="150" x2="824" y2="300" />
            <line x1="836" y1="150" x2="836" y2="300" strokeWidth="1.8" />
            <line x1="848" y1="150" x2="848" y2="300" strokeWidth="4.5" />
          </g>
          {/* QR Finder Squares bottom-left */}
          <rect x="65" y="590" width="76" height="76" rx="10" stroke="currentColor" strokeWidth="3" />
          <rect x="85" y="610" width="36" height="36" rx="4" fill="currentColor" />
          <rect x="165" y="590" width="76" height="76" rx="10" stroke="currentColor" strokeWidth="3" />
          <rect x="185" y="610" width="36" height="36" rx="4" fill="currentColor" />
        </svg>
      )}

      {/* SPENDING (ANALYTICS): Bar Chart Skyline + Rising Trend + Peso Coin Ring */}
      {page === 'analytics' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M0 180 H1200 M0 360 H1200 M0 540 H1200 M0 720 H1200" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 10" />
          <rect x="780" y="520" width="54" height="200" rx="8" stroke="currentColor" strokeWidth="2.5" />
          <rect x="860" y="440" width="54" height="280" rx="8" stroke="currentColor" strokeWidth="2.5" />
          <rect x="940" y="480" width="54" height="240" rx="8" stroke="currentColor" strokeWidth="2.5" />
          <rect x="1020" y="340" width="54" height="380" rx="8" stroke="currentColor" strokeWidth="2.5" />
          <rect x="1100" y="260" width="54" height="460" rx="8" stroke="currentColor" strokeWidth="2.5" />
          <path d="M80 620 L260 510 L440 550 L680 370 L920 390 L1130 190" stroke="currentColor" strokeWidth="3.5" />
          <circle cx="140" cy="180" r="78" stroke="currentColor" strokeWidth="2.5" strokeDasharray="8 8" />
          <text x="140" y="206" textAnchor="middle" fill="currentColor" fontSize="78" fontWeight="700" fontFamily="monospace">₱</text>
        </svg>
      )}

      {/* FRIENDS: Overlapping Travel Match Venn Circles + Connected Route Pins */}
      {page === 'friends' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <circle cx="910" cy="240" r="145" stroke="currentColor" strokeWidth="2.5" strokeDasharray="10 8" />
          <circle cx="1060" cy="240" r="145" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="150" cy="640" r="95" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="270" cy="640" r="95" stroke="currentColor" strokeWidth="2.5" strokeDasharray="8 8" />
          <path d="M270 640 Q590 480 910 240" stroke="currentColor" strokeWidth="2" strokeDasharray="8 10" />
        </svg>
      )}

      {/* BADGES (CHALLENGES): Achievement Trophy Shield + Radiating Stars */}
      {page === 'challenges' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          {/* Hexagonal badge crest */}
          <path d="M1020 110 L1145 182 V326 L1020 398 L895 326 V182 Z" stroke="currentColor" strokeWidth="3" />
          <path d="M1020 148 L1112 201 V307 L1020 360 L928 307 V201 Z" stroke="currentColor" strokeWidth="2" strokeDasharray="8 6" />
          {/* Star emblem inside */}
          <path d="M1020 194 L1038 234 L1082 238 L1048 266 L1058 308 L1020 286 L982 308 L992 266 L958 238 L1002 234 Z" stroke="currentColor" strokeWidth="2.5" />
          {/* Bottom-left award ribbon ring */}
          <circle cx="135" cy="650" r="95" stroke="currentColor" strokeWidth="2.5" strokeDasharray="8 8" />
          <path d="M95 730 L80 800 M175 730 L190 800" stroke="currentColor" strokeWidth="3" />
        </svg>
      )}

      {/* PASSPORT (PROFILE): Guilloché Security Waves + Arrival Stamp Seals */}
      {page === 'profile' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M0 140 Q300 65 600 140 T1200 140" stroke="currentColor" strokeWidth="2.2" />
          <path d="M0 175 Q300 100 600 175 T1200 175" stroke="currentColor" strokeWidth="1.6" strokeDasharray="8 6" />
          <path d="M0 645 Q300 570 600 645 T1200 645" stroke="currentColor" strokeWidth="2.2" />
          <path d="M0 680 Q300 605 600 680 T1200 680" stroke="currentColor" strokeWidth="1.6" strokeDasharray="8 6" />
          <circle cx="1040" cy="250" r="155" stroke="currentColor" strokeWidth="2.5" strokeDasharray="10 8" />
          <circle cx="1040" cy="250" r="110" stroke="currentColor" strokeWidth="2" />
        </svg>
      )}

      {/* SETTINGS: Precision Interlocking Gears + Control Sliders */}
      {page === 'settings' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <circle cx="1040" cy="220" r="130" stroke="currentColor" strokeWidth="3" strokeDasharray="18 14" />
          <circle cx="1040" cy="220" r="78" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="1040" cy="220" r="30" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="885" cy="370" r="78" stroke="currentColor" strokeWidth="2.5" strokeDasharray="14 10" />
          <circle cx="885" cy="370" r="36" stroke="currentColor" strokeWidth="2" />
          {/* Control sliders bottom-left */}
          <line x1="60" y1="620" x2="290" y2="620" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <circle cx="145" cy="620" r="16" stroke="currentColor" strokeWidth="3" fill="var(--bg-canvas)" />
          <line x1="60" y1="680" x2="290" y2="680" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <circle cx="225" cy="680" r="16" stroke="currentColor" strokeWidth="3" fill="var(--bg-canvas)" />
        </svg>
      )}
    </div>
  );
};
