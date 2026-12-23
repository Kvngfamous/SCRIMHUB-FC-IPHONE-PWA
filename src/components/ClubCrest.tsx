import React from 'react';

interface ClubCrestProps {
  name: string;
  division?: number;
  size?: 'sm' | 'md' | 'lg';
}

export const ClubCrest: React.FC<ClubCrestProps> = ({ name, division = 10, size = 'md' }) => {
  const initials = (name || 'FC')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('')
    .slice(0, 2) || 'FC';

  const isTopDiv = division <= 2;
  const strokeColor = isTopDiv ? '#FFB300' : '#00E676';
  const fillTint = isTopDiv ? 'rgba(255, 179, 0, 0.12)' : 'rgba(0, 230, 118, 0.10)';

  const dim = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const textSize = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-lg' : 'text-sm';

  return (
    <div className={`${dim} relative flex items-center justify-center shrink-0`} aria-hidden="true">
      <svg viewBox="0 0 48 48" className="w-full h-full">
        <path
          d="M24 3L42 10V24C42 34.5 34.2 41.8 24 45C13.8 41.8 6 34.5 6 24V10L24 3Z"
          fill={fillTint}
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`absolute font-display font-bold tracking-wide text-[#F3F6F9] ${textSize}`}
      >
        {initials}
      </span>
    </div>
  );
};
