import React, { useState } from 'react';
import { Download, Share, X, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isSafari, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already running standalone, display a subtle tranquil emerald status chip
  if (isInstalled) {
    if (compact) return null;
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
        <Check className="w-3.5 h-3.5" />
        <span>Installed App</span>
      </div>
    );
  }

  // Handle click based on platform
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
        onClick={handleClick}
        className={`flex items-center gap-2 rounded-full font-medium transition-all active:scale-95 ${
          compact
            ? 'p-2 sm:px-3 sm:py-1.5 bg-[#0a1a12]/80 hover:bg-[#0f241a] border border-emerald-950/80 hover:border-emerald-700/60 text-emerald-300 text-xs shadow-sm'
            : 'px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white text-xs sm:text-sm shadow-lg shadow-emerald-950/30'
        }`}
        title="Install Dhyaan Mudra as Progressive Web App"
        aria-label="Install App"
      >
        <Download className="w-4 h-4 text-emerald-300 shrink-0" />
        <span className={compact ? 'hidden sm:inline font-mono' : ''}>Install App</span>
      </button>

      {/* iOS Manual Installation Guide Modal */}
      {showIOSGuide && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setShowIOSGuide(false)}
        >
          <div 
            className="w-full max-w-sm rounded-3xl bg-[#08150e] border border-emerald-950 p-6 text-slate-200 shadow-2xl relative"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setShowIOSGuide(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-[#0a1c12] text-slate-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-white text-sm sm:text-base">Install Dhyaan Mudra</h3>
                <p className="text-xs text-slate-400">For offline fullscreen practice</p>
              </div>
            </div>

            <ol className="space-y-3.5 text-xs sm:text-sm text-slate-300 my-4">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#0d2216] border border-emerald-900 text-emerald-300 flex items-center justify-center font-mono font-bold text-xs shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Tap the <strong className="text-white">Share</strong> button <Share className="inline w-3.5 h-3.5 text-emerald-400 mx-1 align-text-bottom" /> in Safari or browser toolbar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#0d2216] border border-emerald-900 text-emerald-300 flex items-center justify-center font-mono font-bold text-xs shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Scroll down the share sheet and tap <strong className="text-white">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#0d2216] border border-emerald-900 text-emerald-300 flex items-center justify-center font-mono font-bold text-xs shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Launch from your home screen for full offline zero-latency sessions.
                </span>
              </li>
            </ol>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full mt-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs sm:text-sm transition"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
