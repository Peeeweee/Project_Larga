import React from 'react';

interface LargaLogoProps {
  size?: 'sm' | 'md';
  animated?: boolean;
}

/**
 * Clean, iconic Larga! Ticket Brand Logo:
 * Crisp single-path notched paper-and-ink ticket with tactile offset shadow
 * and bold Larga! lettering centered inside.
 */
export const LargaLogo: React.FC<LargaLogoProps> = ({ size = 'sm' }) => {
  const dims = size === 'md' ? 'h-10 w-[124px]' : 'h-9 w-[112px]';
  return (
    <span className={`inline-flex items-center shrink-0 select-none ${dims}`}>
      <svg
        viewBox="0 0 136 44"
        className="w-full h-full overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Larga!"
      >
        {/* Tactile offset shadow */}
        <path
          d="M12 5 H126 C130.5 5 134 8.5 134 13 V17.5 C130.5 17.5 128 20 128 23.5 C128 27 130.5 29.5 134 29.5 V34 C134 38.5 130.5 42 126 42 H12 C7.5 42 4 38.5 4 34 V29.5 C7.5 29.5 10 27 10 23.5 C10 20 7.5 17.5 4 17.5 V13 C4 8.5 7.5 5 12 5 Z"
          fill="var(--border-hairline)"
        />
        {/* Crisp Notched Ticket Body */}
        <path
          d="M10 3 H124 C128.5 3 132 6.5 132 11 V15.5 C128.5 15.5 126 18 126 21.5 C126 25 128.5 27.5 132 27.5 V32 C132 36.5 128.5 40 124 40 H10 C5.5 40 2 36.5 2 32 V27.5 C5.5 27.5 8 25 8 21.5 C8 18 5.5 15.5 2 15.5 V11 C2 6.5 5.5 3 10 3 Z"
          fill="var(--pill-active-bg)"
          stroke="var(--border-strong)"
          strokeWidth="2"
        />
        {/* Subtle inner ticket stub dashed line on the right */}
        <line
          x1="104"
          y1="8"
          x2="104"
          y2="35"
          stroke="var(--pill-active-fg)"
          strokeWidth="1.2"
          strokeDasharray="2.5 2.5"
          opacity="0.35"
        />
        {/* Crisp Larga! wordmark */}
        <text
          x="55"
          y="28"
          textAnchor="middle"
          fill="var(--pill-active-fg)"
          style={{
            fontFamily: "'Patrick Hand', cursive",
            fontSize: '23px',
            fontWeight: 700,
            letterSpacing: '0.2px',
          }}
        >
          Larga!
        </text>
        {/* Minimal barcode ticks on right stub */}
        <g stroke="var(--pill-active-fg)" strokeLinecap="round" opacity="0.65">
          <line x1="111" y1="13" x2="111" y2="30" strokeWidth="1.6" />
          <line x1="115" y1="13" x2="115" y2="30" strokeWidth="1" />
          <line x1="118.5" y1="13" x2="118.5" y2="30" strokeWidth="1.8" />
        </g>
      </svg>
    </span>
  );
};
