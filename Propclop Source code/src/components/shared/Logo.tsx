import React from 'react';

// Propclop mark: a lowercase "p" whose bowl is a house — pitched roof on top, the stem
// running down — with a door. Drawn on a 32-unit grid so it stays crisp from a 16px favicon
// up to an app icon. Keep in sync with public/favicon.svg.
export const MARK_PATH = 'M9.5 25.5V13L16 7l6.5 6v7H9.5';
export const DOOR = { x: 14, y: 13.4, width: 4, height: 5 };

export function LogoMark({ className = 'w-10 h-10', title, inverted = false }: { className?: string; title?: string; inverted?: boolean }) {
  // inverted: white tile with an ink mark, for use on dark backgrounds.
  const tile = inverted ? '#FFFFFF' : '#0F0E0C';
  const ink = inverted ? '#0F0E0C' : '#FFFFFF';
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <rect width="32" height="32" rx="7.5" fill={tile} />
      <path d={MARK_PATH} fill="none" stroke={ink} strokeWidth="3.2" strokeLinejoin="miter" />
      <rect {...DOOR} rx="0.8" fill={ink} />
    </svg>
  );
}

// Wordmark: "Prop" heavy, "clop" light, in Fraunces' high-contrast display cut. The weight
// split puts the emphasis on "Prop" (property). Weights 750/350 come from the variable font.
export function Wordmark({ className = 'text-2xl', inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span
      className={`font-serif tracking-[-0.03em] leading-none ${inverted ? 'text-white' : 'text-gray-900'} ${className}`}
      style={{ fontVariationSettings: "'opsz' 144" }}
    >
      <span style={{ fontWeight: 750 }}>Prop</span>
      <span style={{ fontWeight: 350 }}>clop</span>
    </span>
  );
}

// Mark + wordmark, as used in every header.
export function Logo({ size = 'md', inverted = false }: { size?: 'sm' | 'md'; inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className={size === 'sm' ? 'w-8 h-8' : 'w-10 h-10'} inverted={inverted} />
      <Wordmark className={size === 'sm' ? 'text-xl' : 'text-[1.6rem]'} inverted={inverted} />
    </span>
  );
}
