import React from 'react';
import { BarChart3, Compass, Wind } from 'lucide-react';
import { AppView } from '../types/breathwork';

interface MobileBottomNavProps {
  activeView: AppView;
  isZenDimmed: boolean;
  onSelectView: (view: AppView) => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: React.ReactNode }[] = [
  { id: 'practice', label: 'Practice', icon: <Wind className="w-4 h-4" /> },
  { id: 'explore', label: 'Explore', icon: <Compass className="w-4 h-4" /> },
  { id: 'insights', label: 'Insights', icon: <BarChart3 className="w-4 h-4" /> },
];

/**
 * Mobile thumb-zone bottom navigation bar (<md portrait).
 * Automatically hides on ultra-short landscape screens (<=460px height) so sticky chrome
 * remains under the 15% height budget, and fades smoothly during idle Zen meditation.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  isZenDimmed,
  onSelectView,
}) => {
  const hiddenInZen = activeView === 'practice' && isZenDimmed;

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className={`md:hidden [@media(max-height:460px)]:hidden w-full border-t border-[var(--border-hairline)] bg-[var(--surface)]/92 backdrop-blur-md shadow-[var(--shadow-card)] z-30 shrink-0 transition-all duration-700 ease-apple ${
        hiddenInZen ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-3 h-[44px] px-2 items-center">
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`h-[36px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                active
                  ? 'text-[var(--accent-ink)] bg-[var(--surface-active)] border border-[var(--border-strong)] shadow-[var(--shadow-card)] font-semibold'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-transparent font-medium'
              }`}
            >
              <span className={active ? 'text-[var(--accent)]' : ''}>{item.icon}</span>
              <span className="text-[10px] leading-none tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
