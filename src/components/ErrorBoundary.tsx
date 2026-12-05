import React from 'react';
import { Download, RefreshCw, ShieldAlert } from 'lucide-react';
import { downloadSanctuaryBackup } from '../utils/storage';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Top-level production safety net protecting user streaks and custom sessions.
 * Offers calm recovery: 1-tap JSON backup export and safe app reload.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Dhyaan Mudra ErrorBoundary caught error:', error, info);
  }

  handleExportBackup = () => {
    try {
      downloadSanctuaryBackup();
    } catch (err) {
      console.error('Emergency backup export failed:', err);
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[100dvh] w-full bg-[var(--canvas)] text-[var(--ink-primary)] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[var(--shadow-elevated)] p-6 sm:p-7 space-y-5 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[var(--contrast-soft)] text-[var(--contrast)] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl font-serif-display font-bold text-[var(--ink-primary)]">
              Take a Calm Breath
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
              The sanctuary encountered an unexpected interruption. Your local sessions, streaks, and custom patterns remain safely stored on this device.
            </p>
          </div>

          {this.state.errorMessage && (
            <div className="p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)] text-[11px] font-mono text-[var(--ink-muted)] break-words">
              {this.state.errorMessage}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={this.handleExportBackup}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--ink-primary)] inline-flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4 text-[var(--accent)]" />
              <span>Export Backup JSON</span>
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-[var(--shadow-cta)] transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload Sanctuary</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
