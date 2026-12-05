import React, { useRef } from 'react';
import {
  X, Wind, Compass, BarChart3, Sliders, Plus, Sun, Moon, Maximize2, ListMusic, HeartPulse
} from 'lucide-react';
import { AppView, ThemeMode } from '../types/breathwork';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { DhyaanMudraLogo } from './DhyaanMudraLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { UserAuthChip } from './UserAuthChip';

interface HamburgerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onOpenControls: () => void;
  onOpenPatternStudio: () => void;
  onOpenPlaylists?: () => void;
  onOpenBreathHoldTest?: () => void;
  onEnterFullscreen: () => void;
  onOpenAuthModal: () => void;
  onDataRestored?: () => void;
}

export const HamburgerDrawer: React.FC<HamburgerDrawerProps> = ({
  isOpen,
  onClose,
  activeView,
  onSelectView,
  themeMode,
  onToggleTheme,
  onOpenControls,
  onOpenPatternStudio,
  onOpenPlaylists,
  onOpenBreathHoldTest,
  onEnterFullscreen,
  onOpenAuthModal,
  onDataRestored,
}) => {
  const navRef = useRef<HTMLElement>(null);
  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 200);
  useFocusTrap(isOpen, navRef, onClose);

  if (!shouldRender) return null;

  const navItems: { id: AppView; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: 'practice',
      label: 'Practice Stage',
      desc: 'Live breath visualizer & controls',
      icon: <Wind className="w-4 h-4" />,
    },
    {
      id: 'explore',
      label: 'Explore Routines',
      desc: 'Browse categorized Bento library',
      icon: <Compass className="w-4 h-4" />,
    },
    {
      id: 'insights',
      label: 'Insights & Streaks',
      desc: '30-day charts & milestones',
      icon: <BarChart3 className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className={`fixed inset-0 z-50 flex bg-[var(--scrim)] backdrop-blur-sm ${
        isClosing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
    >
      <nav
        ref={navRef}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        className={`w-[78vw] max-w-[290px] sm:max-w-[320px] h-full bg-[var(--surface)] border-r border-[var(--border-hairline)] shadow-[var(--shadow-elevated)] p-3.5 sm:p-5 flex flex-col justify-between overflow-y-auto no-scrollbar focus:outline-none ${
          isClosing ? 'animate-drawer-out-left' : 'animate-drawer-left'
        }`}
      >
        <div className="space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <DhyaanMudraLogo size={28} className="rounded-lg sm:rounded-xl" />
              <span className="font-serif-display text-base sm:text-lg font-bold text-[var(--ink-primary)] whitespace-nowrap">
                Dhyaan Mudra
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Primary Navigation */}
          <div className="space-y-1 sm:space-y-1.5">
            {navItems.map(item => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectView(item.id);
                    onClose();
                  }}
                  className={`w-full min-h-[40px] sm:min-h-[48px] px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl flex items-center gap-2.5 sm:gap-3 text-left transition-colors ${
                    active
                      ? 'bg-[var(--surface-active)] text-[var(--accent-ink)] border border-[var(--border-strong)]'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] border border-transparent'
                  }`}
                >
                  <span className={active ? 'text-[var(--accent)]' : 'text-[var(--ink-secondary)]'}>
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] sm:text-sm font-semibold">{item.label}</div>
                    <div className="text-[11px] sm:text-xs text-[var(--ink-secondary)] truncate">{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Workspace Tools */}
          <div className="pt-3 sm:pt-4 border-t border-[var(--border-hairline)] space-y-1 sm:space-y-1.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenControls();
              }}
              className="w-full min-h-[38px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl flex items-center gap-2.5 sm:gap-3 text-[13px] sm:text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
            >
              <Sliders className="w-4 h-4 text-[var(--accent)]" />
              <span>Sound &amp; Experience Controls</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPatternStudio();
              }}
              className="w-full min-h-[38px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl flex items-center gap-2.5 sm:gap-3 text-[13px] sm:text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
            >
              <Plus className="w-4 h-4 text-[var(--accent)]" />
              <span>Custom Pattern Studio</span>
            </button>

            {onOpenPlaylists && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPlaylists();
                }}
                className="w-full min-h-[38px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl flex items-center gap-2.5 sm:gap-3 text-[13px] sm:text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
              >
                <ListMusic className="w-4 h-4 text-[var(--teal)]" />
                <span>Breathwork Stacks &amp; Flows</span>
              </button>
            )}

            {onOpenBreathHoldTest && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBreathHoldTest();
                }}
                className="w-full min-h-[38px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl flex items-center gap-2.5 sm:gap-3 text-[13px] sm:text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
              >
                <HeartPulse className="w-4 h-4 text-[var(--accent)]" />
                <span>Breath Hold Test Lab</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onEnterFullscreen();
              }}
              className="w-full min-h-[38px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl flex items-center gap-2.5 sm:gap-3 text-[13px] sm:text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
            >
              <Maximize2 className="w-4 h-4 text-[var(--teal)]" />
              <span>Full-Screen Practice Mode</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="w-full min-h-[38px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl flex items-center justify-between text-[13px] sm:text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
            >
              <span className="flex items-center gap-2.5 sm:gap-3">
                {themeMode === 'dark' ? (
                  <Moon className="w-4 h-4 text-[var(--accent)]" />
                ) : (
                  <Sun className="w-4 h-4 text-[var(--contrast)]" />
                )}
                <span>Theme</span>
              </span>
              <span className="text-[11px] sm:text-xs font-mono text-[var(--ink-secondary)]">
                {themeMode === 'dark' ? 'Botanical Dark' : 'Sage Daylight'}
              </span>
            </button>
          </div>
        </div>

        {/* Account & Install Footer */}
        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <UserAuthChip
              placement="top-right"
              onDataRestored={onDataRestored}
              onOpenAuthModal={() => {
                onClose();
                onOpenAuthModal();
              }}
            />
            <PWAInstallButton compact />
          </div>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Offline-capable · Audio synthesized locally
          </p>
        </div>
      </nav>
    </div>
  );
};
