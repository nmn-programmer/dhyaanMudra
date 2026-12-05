import React, { useRef, useState } from 'react';
import { Download, Share, X, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const guideRef = useRef<HTMLDivElement>(null);
  const { shouldRender, isClosing } = useAnimatedPresence(showIOSGuide, 190);
  useFocusTrap(showIOSGuide, guideRef, () => setShowIOSGuide(false));

  if (isInstalled) {
    if (compact) return null;
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--surface-active)] text-[var(--accent-ink)] text-xs font-medium">
        <Check className="w-3.5 h-3.5" />
        <span>Installed</span>
      </div>
    );
  }

  const handleClick = async () => {
    if (isIOS) {
      setShowIOSGuide(true);
    } else if (isInstallable) {
      await promptInstall();
    } else {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`flex items-center gap-1.5 rounded-full font-medium transition-all active:scale-95 whitespace-nowrap shrink-0 ${
          compact
            ? 'min-h-[38px] px-3 py-1.5 bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] text-[var(--ink-primary)] text-xs'
            : 'px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs sm:text-sm'
        }`}
        title="Install Dhyaan Mudra for offline practice"
        aria-label="Install App"
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
        <span>Install</span>
      </button>

      {shouldRender && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--scrim)] backdrop-blur-sm ${
            isClosing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
          }`}
          onClick={() => setShowIOSGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Install Dhyaan Mudra guide"
        >
          <div
            ref={guideRef}
            tabIndex={-1}
            className={`w-full max-w-sm rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] p-6 text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] relative focus:outline-none ${
              isClosing ? 'animate-sheet-out' : 'animate-sheet-in'
            }`}
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              aria-label="Close install guide"
              className="absolute top-4 right-4 p-2 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base">Install Dhyaan Mudra</h3>
                <p className="text-xs text-[var(--ink-secondary)]">For offline fullscreen practice</p>
              </div>
            </div>

            <ol className="space-y-3 text-xs sm:text-sm text-[var(--ink-secondary)] my-4">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--surface-subtle)] text-[var(--accent-ink)] flex items-center justify-center font-mono font-bold text-xs shrink-0">
                  1
                </span>
                <span>
                  Open your browser menu or tap <strong className="text-[var(--ink-primary)]">Share</strong>{' '}
                  <Share className="inline w-3.5 h-3.5 text-[var(--accent)] mx-0.5 align-text-bottom" />.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--surface-subtle)] text-[var(--accent-ink)] flex items-center justify-center font-mono font-bold text-xs shrink-0">
                  2
                </span>
                <span>
                  Select <strong className="text-[var(--ink-primary)]">Add to Home Screen</strong> or <strong className="text-[var(--ink-primary)]">Install App</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[var(--surface-subtle)] text-[var(--accent-ink)] flex items-center justify-center font-mono font-bold text-xs shrink-0">
                  3
                </span>
                <span>Launch anytime for instant offline breathwork.</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full mt-2 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-xs sm:text-sm transition"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
