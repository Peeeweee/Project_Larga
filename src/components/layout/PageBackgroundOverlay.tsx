import React from 'react';
import type { PageId } from '../../types/larga';

/**
 * Subtle, non-intrusive page-specific architectural transit background overlays.
 * Uses pure monochrome ink at ultra-low opacity so every page feels distinct
 * without competing with content readability.
 */
export const PageBackgroundOverlay: React.FC<{ page: PageId }> = ({ page }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 lg:left-56 top-15 overflow-hidden z-0 text-[var(--text-primary)] opacity-[0.045] dark:opacity-[0.06]"
    >
      {/* Scan & Tickets: Perforated Ticket Corner & Dashed Stub Lines */}
      {(page === 'scan' || page === 'tickets') && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path
            d="M840 90 H1160 V260 C1130 260 1110 282 1110 310 C1110 338 1130 360 1160 360 V510 H840 Z"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeDasharray="10 10"
          />
          <line x1="890" y1="90" x2="890" y2="510" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 8" />
          <circle cx="140" cy="680" r="140" stroke="currentColor" strokeWidth="2" strokeDasharray="8 10" />
          <circle cx="140" cy="680" r="100" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      )}

      {/* Home & My Trips: Sweeping Inter-City Route Curves & Waypoint Pins */}
      {(page === 'dashboard' || page === 'journeys') && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M-40 620 Q320 420 640 520 T1240 220" stroke="currentColor" strokeWidth="2.5" strokeDasharray="10 10" />
          <path d="M-40 660 Q320 460 640 560 T1240 260" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
          <circle cx="320" cy="490" r="12" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="640" cy="520" r="16" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="960" cy="340" r="12" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      )}

      {/* Explore & Discovery: Compass Rose & Latitude/Longitude Drafting Lines */}
      {(page === 'explore' || page === 'discovery') && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <circle cx="1020" cy="640" r="190" stroke="currentColor" strokeWidth="2" strokeDasharray="6 8" />
          <circle cx="1020" cy="640" r="140" stroke="currentColor" strokeWidth="1.5" />
          <path d="M1020 420 V860 M800 640 H1240" stroke="currentColor" strokeWidth="1.5" />
          <path d="M1020 470 L1038 640 L1020 810 L1002 640 Z" stroke="currentColor" strokeWidth="2" />
        </svg>
      )}

      {/* Spending: Crisp Financial Ledger Grid & Trend Curve */}
      {page === 'analytics' && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M0 200 H1200 M0 400 H1200 M0 600 H1200 M300 0 V800 M600 0 V800 M900 0 V800" stroke="currentColor" strokeWidth="1" strokeDasharray="4 8" />
          <path d="M60 640 L260 540 L460 580 L680 410 L900 450 L1140 240" stroke="currentColor" strokeWidth="3" />
        </svg>
      )}

      {/* Friends, Badges, Passport & Settings: Passport Security Guilloché Waves & Compass Crest */}
      {(page === 'friends' || page === 'challenges' || page === 'profile' || page === 'settings') && (
        <svg viewBox="0 0 1200 800" className="w-full h-full" preserveAspectRatio="xMidYMid slice" fill="none">
          <path d="M0 140 Q300 80 600 140 T1200 140" stroke="currentColor" strokeWidth="1.5" />
          <path d="M0 170 Q300 110 600 170 T1200 170" stroke="currentColor" strokeWidth="1.5" />
          <path d="M0 640 Q300 580 600 640 T1200 640" stroke="currentColor" strokeWidth="1.5" />
          <path d="M0 670 Q300 610 600 670 T1200 670" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="1040" cy="220" r="150" stroke="currentColor" strokeWidth="2" strokeDasharray="6 8" />
          <circle cx="1040" cy="220" r="105" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 6" />
        </svg>
      )}
    </div>
  );
};
