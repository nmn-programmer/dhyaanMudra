import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number | null;
  onChange: (score: number) => void;
  ariaPrefix: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
}

/**
 * Interactive 1-to-5 star rating control with cursor-responsive scale & neighbor shrink dynamics.
 */
export const StarRating: React.FC<StarRatingProps> = ({
  value,
  onChange,
  ariaPrefix,
  size = 'md',
  disabled = false,
}) => {
  const [hovered, setHovered] = useState<number | null>(null);

  const previewScore = hovered ?? value ?? 0;
  const iconSize = size === 'sm' ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-4 h-4 sm:w-5 sm:h-5';
  const btnSize = size === 'sm' ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-9 h-9 sm:w-11 sm:h-11';

  return (
    <div
      role="radiogroup"
      aria-label={ariaPrefix}
      onMouseLeave={() => setHovered(null)}
      className="inline-flex items-center justify-center gap-1 sm:gap-1.5"
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const isLit = star <= previewScore;
        const isSelected = value === star;
        const isHoveredExact = hovered === star;
        const isAdjacentShrink = hovered !== null && star > hovered;
        const isLeadingRipple = hovered !== null && star < hovered;

        let scaleClass = 'scale-100';
        if (!disabled) {
          if (isHoveredExact) {
            scaleClass = 'scale-[1.28] -translate-y-0.5';
          } else if (isLeadingRipple) {
            scaleClass = 'scale-[1.1]';
          } else if (isAdjacentShrink) {
            scaleClass = 'scale-[0.84] opacity-55';
          } else if (isSelected) {
            scaleClass = 'scale-[1.08]';
          }
        }

        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={`${ariaPrefix} ${star} out of 5 stars`}
            disabled={disabled}
            onMouseEnter={() => setHovered(star)}
            onFocus={() => setHovered(star)}
            onBlur={() => setHovered(null)}
            onClick={() => onChange(star)}
            className={`${btnSize} rounded-xl flex items-center justify-center transition-all duration-200 ease-apple active:scale-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              isLit
                ? 'bg-[var(--contrast-soft)]/70 border border-[var(--contrast)]/40 text-[var(--contrast)] shadow-[var(--shadow-card)]'
                : 'bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]'
            } ${scaleClass}`}
          >
            <Star
              className={`${iconSize} transition-all duration-200 ease-apple ${
                isLit ? 'fill-current drop-shadow-sm' : 'fill-transparent'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};
