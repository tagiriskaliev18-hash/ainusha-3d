import React from 'react';

interface AinushaLogoProps {
  compact?: boolean;
}

/**
 * Authentic crimson-red oval 'АЙНУША · ммм... дәмді' emblem inspired directly by @ainushaa.kz.
 */
export const AinushaLogo: React.FC<AinushaLogoProps> = ({ compact = false }) => {
  return (
    <span className={`ainusha-logo ${compact ? 'ainusha-logo--compact' : ''}`}>
      <svg
        viewBox="0 0 180 68"
        width={compact ? 112 : 136}
        height={compact ? 42 : 52}
        role="img"
        aria-label="Айнуша — ммм... дәмді"
      >
        <ellipse cx="90" cy="34" rx="87" ry="31" fill="#FFFFFF" stroke="#D61F26" strokeWidth="2.5" />
        <ellipse cx="90" cy="34" rx="82" ry="26.5" fill="#D61F26" />
        {/* Stylized golden wheat crown */}
        <g fill="#F8D46B">
          <ellipse cx="74" cy="15.5" rx="3.5" ry="1.8" transform="rotate(-12 74 15.5)" />
          <ellipse cx="82" cy="14.2" rx="3.6" ry="1.8" transform="rotate(-5 82 14.2)" />
          <ellipse cx="90" cy="13.8" rx="3.8" ry="1.9" />
          <ellipse cx="98" cy="14.2" rx="3.6" ry="1.8" transform="rotate(5 98 14.2)" />
          <ellipse cx="106" cy="15.5" rx="3.5" ry="1.8" transform="rotate(12 106 15.5)" />
        </g>
        <text
          x="90"
          y="40.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="'Golos Text', sans-serif"
          fontWeight="700"
          fontSize="24"
          letterSpacing="1.2"
        >
          АЙНУША
        </text>
        <text
          x="90"
          y="53.5"
          textAnchor="middle"
          fill="#FFF4D4"
          fontFamily="'Playfair Display', Georgia, serif"
          fontStyle="italic"
          fontWeight="600"
          fontSize="10.5"
        >
          ммм... дәмді
        </text>
      </svg>
    </span>
  );
};
