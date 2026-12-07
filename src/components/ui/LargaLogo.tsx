import React from 'react';

interface LargaLogoProps {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

const SIZE_MAP = {
  sm: { box: 'w-9 h-9', inner: 'w-6 h-6 text-[13px]' },
  md: { box: 'w-10 h-10', inner: 'w-7 h-7 text-base' },
  lg: { box: 'w-14 h-14', inner: 'w-10 h-10 text-xl' },
};

/**
 * Official Larga! brand emblem: bold L! seal surrounded by a dashed
 * astrolabe compass orbit ring with cardinal dots.
 */
export const LargaLogo: React.FC<LargaLogoProps> = ({ size = 'sm', animated = false }) => {
  const cfg = SIZE_MAP[size];
  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${cfg.box}`}>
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
          strokeWidth="1.6"
          strokeDasharray="3.2 3.8"
        />
        <circle cx="32" cy="3" r="2.1" fill="currentColor" />
        <circle cx="61" cy="32" r="1.6" fill="currentColor" />
        <circle cx="32" cy="61" r="2.1" fill="currentColor" />
        <circle cx="3" cy="32" r="1.6" fill="currentColor" />
      </svg>
      <span
        className={`relative rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[1.5px] border-[var(--border-strong)] flex items-center justify-center font-sketch font-bold leading-none ${cfg.inner}`}
      >
        L!
      </span>
    </span>
  );
};
