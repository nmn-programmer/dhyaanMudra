import React, { useRef } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Clock,
  Info,
  Lightbulb,
  Sparkles,
  X,
} from 'lucide-react';
import { FeatureGuideId } from '../types/breathwork';
import { getFeatureGuide } from '../data/featureGuides';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAnimatedPresence, useRetainedValue } from '../hooks/useAnimatedPresence';

interface InfoTriggerButtonProps {
  guideId: FeatureGuideId;
  onOpen: (id: FeatureGuideId) => void;
  label?: string;
  size?: 'xs' | 'sm';
  className?: string;
}

/**
 * Inline subtle (i) button that opens the contextual 4-part clinical/practical explainer.
 * Always stops propagation so parent cards/accordions are not unintentionally toggled.
 */
export const InfoTriggerButton: React.FC<InfoTriggerButtonProps> = ({
  guideId,
  onOpen,
  label,
  size = 'sm',
  className = '',
}) => {
  const guide = getFeatureGuide(guideId);
  const iconClass = size === 'xs' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const btnSize = size === 'xs' ? 'w-6 h-6' : 'w-7 h-7';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen(guideId);
      }}
      aria-label={label || `Learn about ${guide.title}`}
      title={`About ${guide.title}`}
      className={`${btnSize} rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${className}`}
    >
      <Info className={iconClass} />
    </button>
  );
};

interface FeatureInfoModalProps {
  guideId: FeatureGuideId | null;
  onClose: () => void;
}

export const FeatureInfoModal: React.FC<FeatureInfoModalProps> = ({ guideId, onClose }) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const isOpen = Boolean(guideId);
  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 190);
  const activeGuideId = useRetainedValue(guideId);
  useFocusTrap(isOpen, modalRef, onClose);

  if (!shouldRender || !activeGuideId) return null;

  const guide = getFeatureGuide(activeGuideId);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] backdrop-blur-md p-0 sm:p-4 ${
        isClosing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${guide.title} guide`}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-lg max-h-[88dvh] sm:max-h-[90dvh] overflow-y-auto no-scrollbar rounded-t-2xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] p-4 sm:p-6 space-y-3 sm:space-y-4 focus:outline-none ${
          isClosing ? 'animate-sheet-out' : 'animate-sheet-in'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5 sm:gap-3 pb-2.5 sm:pb-3.5 border-b border-[var(--border-hairline)]">
          <div className="min-w-0">
            <div className="text-[10.5px] sm:text-[11px] font-mono uppercase tracking-wider text-[var(--accent-ink)] font-semibold mb-0.5 sm:mb-1">
              {guide.category}
            </div>
            <h2 className="text-base sm:text-xl font-serif-display font-bold text-[var(--ink-primary)] leading-snug">
              {guide.title}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
              {guide.tagline}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feature guide"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Structured Explainer Cards */}
        <div className="space-y-2 sm:space-y-2.5 text-xs sm:text-sm">
          <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-ink)]">
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>What It Is</span>
            </div>
            <p className="text-[var(--ink-primary)] leading-relaxed">{guide.whatItIs}</p>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--teal)]" />
              <span>How It Helps</span>
            </div>
            <p className="text-[var(--ink-secondary)] leading-relaxed">{guide.howItHelps}</p>
          </div>

          {guide.optionsGuide && guide.optionsGuide.length > 0 && (
            <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-strong)]/60 shadow-[var(--shadow-card)] space-y-2 sm:space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--accent-ink)] uppercase tracking-wider">
                  Offered Options &amp; When to Use Each
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[var(--ink-muted)]">
                  {guide.optionsGuide.length} choices
                </span>
              </div>
              <div className="space-y-2">
                {guide.optionsGuide.map((opt) => (
                  <div
                    key={opt.name}
                    className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] space-y-1.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <span className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                        {opt.name}
                      </span>
                      {opt.spec && (
                        <span className="text-[11px] font-mono text-[var(--accent-ink)]">
                          {opt.spec}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--ink-primary)] leading-relaxed">
                      <strong className="font-semibold text-[var(--accent-ink)]">Benefit: </strong>
                      {opt.benefits}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                      <strong className="font-semibold text-[var(--ink-primary)]">When to use: </strong>
                      {opt.whenToUse}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
              <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Best Scenario &amp; Timing</span>
            </div>
            <p className="text-[var(--ink-secondary)] leading-relaxed">{guide.bestTiming}</p>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[var(--contrast-soft)] border border-[var(--contrast)]/35 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--contrast)]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>When to Avoid / Practical Caution</span>
            </div>
            <p className="text-[var(--ink-primary)] leading-relaxed">{guide.whenToAvoid}</p>
          </div>

          {guide.quickTip && (
            <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--surface-active)] border border-[var(--border-strong)] flex items-start gap-2 text-xs text-[var(--accent-ink)]">
              <Lightbulb className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
              <span className="leading-relaxed">{guide.quickTip}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[40px] sm:min-h-[44px] py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-xs sm:text-sm shadow-[var(--shadow-cta)] transition active:scale-[0.98]"
        >
          Got It
        </button>
      </div>
    </div>
  );
};
