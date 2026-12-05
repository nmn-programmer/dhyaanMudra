import React from 'react';
import { ChevronDown } from 'lucide-react';

interface BentoSectionProps {
  id: string;
  title: string;
  subtitle?: string;
  countLabel?: string;
  icon?: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const BentoSection: React.FC<BentoSectionProps> = ({
  id,
  title,
  subtitle,
  countLabel,
  icon,
  isOpen,
  onToggle,
  rightSlot,
  children,
  className = '',
}) => {
  return (
    <section
      aria-labelledby={`bento-heading-${id}`}
      className={`rounded-2xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] transition-all duration-200 ${className}`}
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <button
          id={`bento-heading-${id}`}
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={`bento-panel-${id}`}
          className="flex-1 flex items-center gap-2.5 text-left min-w-0 min-h-[36px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl"
        >
          {icon && (
            <span className="w-8 h-8 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)] text-[var(--accent-ink)] flex items-center justify-center shrink-0 transition-transform duration-200 ease-apple group-hover:scale-105">
              {icon}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                {title}
              </h3>
              {countLabel && (
                <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)] shrink-0">
                  {countLabel}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-[var(--ink-secondary)] truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {rightSlot}
          <button
            type="button"
            onClick={onToggle}
            aria-label={isOpen ? `Collapse ${title}` : `Expand ${title}`}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ease-apple ${
                isOpen ? 'rotate-180 text-[var(--accent)]' : ''
              }`}
            />
          </button>
        </div>
      </div>

      <div
        id={`bento-panel-${id}`}
        data-open={isOpen}
        className="bento-accordion"
      >
        <div className="bento-accordion-inner">
          <div className="px-3.5 pb-3.5 pt-1 border-t border-[var(--border-hairline)]">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};
