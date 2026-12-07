import React from 'react';
import type { PageId } from '../../types/larga';

/**
 * Distinct, clearly visible architectural monochrome transit background art
 * tailored to each Larga page while keeping foreground cards crisp and readable.
 */
export const PageBackgroundOverlay: React.FC<{ page: PageId }> = ({ page }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 lg:left-56 top-15 overflow-hidden z-0 text-[var(--text-primary)] opacity-[0.11] dark:opacity-[0.13]"
    >
      {/* Scan & Tickets: Oversized Notched Boarding Ticket, Barcode & Stamp Rings */}
      {(page === 'scan' || page === 'tickets') && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path
            d="M810 70 H1170 V250 C1136 250 1112 276 1112 308 C1112 340 1136 366 1170 366 V540 H810 Z"
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray="12 10"
          />
          <line x1="876" y1="70" x2="876" y2="540" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" />
          <g stroke="currentColor" strokeWidth="3">
            <line x1="836" y1="150" x2="836" y2="270" />
            <line x1="848" y1="150" x2="848" y2="270" strokeWidth="1.5" />
            <line x1="858" y1="150" x2="858" y2="270" strokeWidth="4" />
          </g>
          <circle cx="130" cy="680" r="155" stroke="currentColor" strokeWidth="2.5" strokeDasharray="10 10" />
          <circle cx="130" cy="680" r="115" stroke="currentColor" strokeWidth="2" />
          <path d="M55 680 H205 M130 605 V755" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 6" />
        </svg>
      )}

      {/* Home & My Trips: Sweeping Multi-Stop Transit Route Map & Station Nodes */}
      {(page === 'dashboard' || page === 'journeys') && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M-40 620 Q280 390 610 510 T1240 180" stroke="currentColor" strokeWidth="3.5" strokeDasharray="12 10" />
          <path d="M-40 670 Q280 440 610 560 T1240 230" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="260" cy="485" r="18" stroke="currentColor" strokeWidth="3" fill="var(--bg-canvas)" />
          <circle cx="260" cy="485" r="6" fill="currentColor" />
          <circle cx="610" cy="510" r="22" stroke="currentColor" strokeWidth="3" fill="var(--bg-canvas)" />
          <circle cx="610" cy="510" r="7" fill="currentColor" />
          <circle cx="960" cy="310" r="18" stroke="currentColor" strokeWidth="3" fill="var(--bg-canvas)" />
          <circle cx="960" cy="310" r="6" fill="currentColor" />
          {/* Corner route compass */}
          <circle cx="1060" cy="670" r="110" stroke="currentColor" strokeWidth="2" strokeDasharray="6 8" />
        </svg>
      )}

      {/* Explore & Discovery: Ornate 8-Point Compass Rose & Lat/Lng Drafting Grid */}
      {(page === 'explore' || page === 'discovery') && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M0 160 H1200 M0 360 H1200 M0 560 H1200 M240 0 V800 M600 0 V800 M960 0 V800" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 10" />
          <circle cx="1010" cy="630" r="195" stroke="currentColor" strokeWidth="2.5" strokeDasharray="8 8" />
          <circle cx="1010" cy="630" r="145" stroke="currentColor" strokeWidth="2" />
          <path d="M1010 400 V860 M780 630 H1240" stroke="currentColor" strokeWidth="1.8" />
          <path d="M1010 465 L1034 630 L1010 795 L986 630 Z" stroke="currentColor" strokeWidth="2.5" />
          <path d="M845 630 L1010 606 L1175 630 L1010 654 Z" stroke="currentColor" strokeWidth="2" />
        </svg>
      )}

      {/* Spending: Architectural Financial Ledger Grid + Skyline Bar Silhouette */}
      {page === 'analytics' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M0 180 H1200 M0 360 H1200 M0 540 H1200 M0 720 H1200 M240 0 V800 M480 0 V800 M720 0 V800 M960 0 V800" stroke="currentColor" strokeWidth="1.2" strokeDasharray="5 9" />
          <path d="M40 650 L240 530 L440 580 L680 390 L900 440 L1160 210" stroke="currentColor" strokeWidth="4" />
          <circle cx="240" cy="530" r="10" fill="currentColor" />
          <circle cx="680" cy="390" r="10" fill="currentColor" />
          <circle cx="1160" cy="210" r="12" fill="currentColor" />
        </svg>
      )}

      {/* Friends, Badges, Passport & Settings: Passport Guilloché Security Waves & Stamp Seals */}
      {(page === 'friends' || page === 'challenges' || page === 'profile' || page === 'settings') && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M0 130 Q300 60 600 130 T1200 130" stroke="currentColor" strokeWidth="2.2" />
          <path d="M0 165 Q300 95 600 165 T1200 165" stroke="currentColor" strokeWidth="1.6" strokeDasharray="8 6" />
          <path d="M0 640 Q300 570 600 640 T1200 640" stroke="currentColor" strokeWidth="2.2" />
          <path d="M0 675 Q300 605 600 675 T1200 675" stroke="currentColor" strokeWidth="1.6" strokeDasharray="8 6" />
          <circle cx="1040" cy="240" r="160" stroke="currentColor" strokeWidth="2.5" strokeDasharray="10 8" />
          <circle cx="1040" cy="240" r="115" stroke="currentColor" strokeWidth="2" />
          <circle cx="160" cy="610" r="120" stroke="currentColor" strokeWidth="2" strokeDasharray="6 8" />
        </svg>
      )}
    </div>
  );
};
