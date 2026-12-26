import React from 'react';

interface BrandLogoProps {
  className?: string;
}

/**
 * KFit Flaming Dumbbell brand mark in flat Orange, White, and Black.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'h-9 w-9' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="KFit Flaming Dumbbell Logo"
    >
      <rect width="64" height="64" rx="14" fill="#000000" />
      {/* Outer roaring flame */}
      <path
        d="M32 7C36.5 14.5 43 19 42 27.5C45.5 25 48.5 21 48.5 17C54 24 53.5 35.5 47.5 42C43.5 46.5 38 48.5 32 48.5C26 48.5 20.5 46.5 16.5 42C10.5 35.5 10 24 16 17.5C16 21.5 18.5 25 22 27.5C21 19.5 27 13.5 32 7Z"
        fill="#F97316"
      />
      {/* Sculpted inner flame cutout */}
      <path
        d="M32 18.5C35 23.5 37.5 27.5 36.5 33C34.5 35.5 29.5 35.5 27.5 33C26.5 27.5 29 23.5 32 18.5Z"
        fill="#000000"
      />
      {/* Tilted white dumbbell cutting cleanly over the flame */}
      <g transform="rotate(-14 32 43)">
        <rect
          x="18"
          y="40.5"
          width="28"
          height="5"
          rx="2.5"
          fill="#FFFFFF"
          stroke="#000000"
          strokeWidth="2.2"
          paintOrder="stroke"
        />
        <rect
          x="14.5"
          y="33.5"
          width="5.5"
          height="19"
          rx="2.2"
          fill="#FFFFFF"
          stroke="#000000"
          strokeWidth="2.2"
          paintOrder="stroke"
        />
        <rect
          x="8.5"
          y="36.5"
          width="4.5"
          height="13"
          rx="2"
          fill="#FFFFFF"
          stroke="#000000"
          strokeWidth="2.2"
          paintOrder="stroke"
        />
        <rect
          x="44"
          y="33.5"
          width="5.5"
          height="19"
          rx="2.2"
          fill="#FFFFFF"
          stroke="#000000"
          strokeWidth="2.2"
          paintOrder="stroke"
        />
        <rect
          x="51"
          y="36.5"
          width="4.5"
          height="13"
          rx="2"
          fill="#FFFFFF"
          stroke="#000000"
          strokeWidth="2.2"
          paintOrder="stroke"
        />
      </g>
    </svg>
  );
};
