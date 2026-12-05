import React from 'react';
import { BarChart3, Compass, Menu, Sliders, Wind } from 'lucide-react';
import { AppView } from '../types/breathwork';
import { DhyaanMudraLogo } from './DhyaanMudraLogo';
import { UserAuthChip } from './UserAuthChip';

interface AppHeaderProps {
  activeView: AppView;
  isZenDimmed: boolean;
  onSelectView: (view: AppView) => void;
  onOpenHamburger: () => void;
  onOpenMobileControls: () => void;
  onOpenAuthModal: () => void;
  onDataRestored?: () => void;
}

const VIEW_TABS: { id: AppView; label: string; icon: React.ReactNode }[] = [
  { id: 'practice', label: 'Practice', icon: <Wind className="w-3.5 h-3.5" /> },
  { id: 'explore', label: 'Explore', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'insights', label: 'Insights', icon: <BarChart3 className="w-3.5 h-3.5" /> },
];

/**
 * Responsive application top navigation bar.
 * - Mobile (<md portrait): single sleek 48px bar ([Menu] · [Brand] · [Controls + Compact Profile])
 *   pairing with MobileBottomNav so sticky chrome stays compact and thumb-reachable.
 * - Mobile (<md landscape <=460px height): shows compact inline view tabs in the 48px bar while MobileBottomNav hides.
 * - Tablet & Desktop (md+): balanced 3-column bar with relaxed spacing.
 */
export const AppHeader: React.FC<AppHeaderProps> = ({
  activeView,
  isZenDimmed,
  onSelectView,
  onOpenHamburger,
  onOpenMobileControls,
  onOpenAuthModal,
  onDataRestored,
}) => {
  const hiddenInZen = activeView === 'practice' && isZenDimmed;

  return (
    <header
      className={`w-full border-b border-[var(--border-hairline)] bg-[var(--surface)]/88 backdrop-blur-md shadow-[var(--shadow-card)] z-30 shrink-0 transition-all duration-700 ease-apple ${
        hiddenInZen ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Mobile (<md): Single-Row Sleek Top Bar */}
      <div className="md:hidden px-2.5 h-11 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onOpenHamburger}
            aria-label="Open navigation menu"
            className="w-8 h-8 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] flex items-center justify-center active:scale-95 transition shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onSelectView('practice')}
            className="flex items-center gap-1.5 rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-0"
          >
            <DhyaanMudraLogo size={22} className="rounded-md shrink-0" />
            <span className="text-sm font-bold tracking-tight text-[var(--ink-primary)] font-serif-display whitespace-nowrap [@media(max-height:460px)]:hidden">
              Dhyaan Mudra
            </span>
          </button>
        </div>

        {/* Inline compact tabs shown ONLY on short mobile landscape when bottom nav hides */}
        <nav
          aria-label="Compact landscape sections"
          className="hidden [@media(max-height:460px)]:flex items-center p-0.5 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)] border border-[var(--border-hairline)]"
        >
          {VIEW_TABS.map((tab) => {
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectView(tab.id)}
                className={`min-h-[28px] px-2 py-0.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 transition-all ${
                  active
                    ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <span className={active ? 'text-[var(--accent)]' : ''}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenMobileControls}
            aria-label="Open Controls and Voice"
            className="w-8 h-8 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] flex items-center justify-center active:scale-95 transition shrink-0"
          >
            <Sliders className="w-3.5 h-3.5 text-[var(--accent)]" />
          </button>

          <UserAuthChip
            compact
            onOpenAuthModal={onOpenAuthModal}
            onDataRestored={onDataRestored}
          />
        </div>
      </div>

      {/* Tablet & Desktop Bar */}
      <div className="hidden md:flex lg:grid max-w-[1600px] mx-auto px-4 lg:px-6 h-14 lg:h-16 items-center justify-between lg:grid-cols-[1fr_auto_1fr] gap-3 lg:gap-4">
        <div className="flex items-center gap-2.5 justify-self-start min-w-0">
          <button
            type="button"
            onClick={onOpenHamburger}
            aria-label="Open navigation menu"
            className="lg:hidden w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] flex items-center justify-center active:scale-95 transition shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectView('practice')}
            className="flex items-center gap-2.5 text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] shrink-0"
          >
            <DhyaanMudraLogo size={32} className="rounded-xl shrink-0 shadow-[var(--shadow-card)]" />
            <span className="text-base lg:text-xl font-bold tracking-tight text-[var(--ink-primary)] font-serif-display whitespace-nowrap">
              Dhyaan Mudra
            </span>
          </button>
        </div>

        <nav
          aria-label="Primary sections"
          className="flex items-center p-1 rounded-2xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)] border border-[var(--border-hairline)] justify-self-center shrink-0"
        >
          {VIEW_TABS.map(tab => {
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectView(tab.id)}
                className={`min-h-[34px] px-3 lg:px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all duration-150 ${
                  active
                    ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span className={active ? 'text-[var(--accent)]' : ''}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 justify-self-end shrink-0">
          <div className="lg:hidden">
            <button
              type="button"
              onClick={onOpenMobileControls}
              aria-label="Open Controls and Voice"
              className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] flex items-center justify-center active:scale-95 transition"
            >
              <Sliders className="w-4 h-4 text-[var(--accent)]" />
            </button>
          </div>

          <UserAuthChip
            onOpenAuthModal={onOpenAuthModal}
            onDataRestored={onDataRestored}
          />
        </div>
      </div>
    </header>
  );
};
