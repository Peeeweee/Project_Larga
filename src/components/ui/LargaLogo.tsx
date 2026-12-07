import React from 'react';

interface LargaLogoProps {
  size?: 'sm' | 'md';
  animated?: boolean;
}

/**
 * Official Larga! Ticket-Passport Brand Mark:
 * Rounded paper-and-ink ticket card with side perforation notches,
 * corner marks, astrolabe L! crest, and Larga! wordmark inside.
 */
export const LargaLogo: React.FC<LargaLogoProps> = ({ size = 'sm', animated = false }) => {
  const isMd = size === 'md';
  return (
    <span
      className={`relative inline-flex items-center gap-2 rounded-xl border-[1.75px] border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[2px_2.5px_0px_var(--border-hairline)] overflow-hidden shrink-0 ${
        isMd ? 'px-3 py-1.5' : 'px-2.5 py-1'
      }`}
    >
      {/* Subtle ticket side notches */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
      />

      {/* Astrolabe Compass L! Crest */}
      <span
        className={`relative inline-flex items-center justify-center shrink-0 ${
          isMd ? 'w-8 h-8' : 'w-7 h-7'
        }`}
      >
        <svg
          viewBox="0 0 64 64"
          className={`absolute inset-0 w-full h-full text-[var(--text-primary)] opacity-55 ${
            animated ? 'animate-[spin_22s_linear_infinite]' : ''
          }`}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeDasharray="3.5 4"
          />
          <circle cx="32" cy="3" r="2.2" fill="currentColor" />
          <circle cx="61" cy="32" r="1.7" fill="currentColor" />
          <circle cx="32" cy="61" r="2.2" fill="currentColor" />
          <circle cx="3" cy="32" r="1.7" fill="currentColor" />
        </svg>
        <span
          className={`relative rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border border-[var(--border-strong)] flex items-center justify-center font-sketch font-bold leading-none ${
            isMd ? 'w-5.5 h-5.5 text-xs' : 'w-5 h-5 text-[11px]'
          }`}
        >
          L!
        </span>
      </span>

      {/* Dashed ticket divider + Larga! wordmark */}
      <span className="h-4 border-l border-dashed border-[var(--border-strong)]/40" aria-hidden="true" />
      <span
        className={`font-sketch font-bold tracking-tight text-[var(--text-primary)] leading-none pr-0.5 ${
          isMd ? 'text-2xl' : 'text-xl'
        }`}
      >
        <span className="ink-highlight">Larga!</span>
      </span>
    </span>
  );
};
