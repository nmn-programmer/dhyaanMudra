import React, { useId } from 'react';

interface DhyaanMudraLogoProps {
  size?: number;
  className?: string;
  showSquircle?: boolean;
}

export const DhyaanMudraLogo: React.FC<DhyaanMudraLogoProps> = ({
  size = 36,
  className = '',
  showSquircle = true,
}) => {
  const gradientId = useId().replace(/:/g, '_');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 shadow-sm ${className}`}
    >
      <defs>
        <linearGradient id={`dmLogoGrad_${gradientId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#074426" />
          <stop offset="35%" stopColor="#0f5a34" />
          <stop offset="70%" stopColor="#49865d" />
          <stop offset="100%" stopColor="#9ebc98" />
        </linearGradient>
      </defs>

      {/* Squircle Background */}
      {showSquircle && (
        <rect
          width="512"
          height="512"
          rx="124"
          fill={`url(#dmLogoGrad_${gradientId})`}
        />
      )}

      {/* Sacred Geometry: Outer Circle */}
      <circle
        cx="256"
        cy="250"
        r="84"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Sacred Geometry: Inner Crescent / Cradle Circle */}
      <circle
        cx="256"
        cy="222"
        r="78"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3.75"
        strokeLinecap="round"
      />

      {/* Bindu Centering Dot */}
      <circle
        cx="256"
        cy="352"
        r="4.5"
        fill="#ffffff"
      />
    </svg>
  );
};
