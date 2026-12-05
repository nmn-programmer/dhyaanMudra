import React, { useMemo, useState } from 'react';
import {
  Search, X, Plus, Info, ShieldAlert, Sparkles, Wind, Flame, Layers, Check, Compass, ListMusic, Edit3
} from 'lucide-react';
import { OutcomeCategory, Technique } from '../types/breathwork';
import { BentoSection } from './BentoSection';

interface ExploreBentoProps {
  techniques: Technique[];
  currentTechnique: Technique;
  selectedOutcome: OutcomeCategory;
  onSelectOutcome: (cat: OutcomeCategory) => void;
  outcomeCountMap: Record<OutcomeCategory, number>;
  onSelectTechnique: (tech: Technique) => void;
  onOpenInfoModal: (tech: Technique) => void;
  onOpenPatternStudio: () => void;
  onEditCustomTechnique?: (tech: Technique) => void;
  onOpenMoodRecommender: () => void;
  onOpenPlaylists: () => void;
  compact?: boolean;
}

interface BentoCategory {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  items: Technique[];
}

const OUTCOME_FILTERS: { id: OutcomeCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'calm', label: 'Calm' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'focus', label: 'Focus' },
  { id: 'coherence', label: 'Coherence' },
  { id: 'energy', label: 'Energy' },
  { id: 'capacity', label: 'Capacity' },
];

export const ExploreBento: React.FC<ExploreBentoProps> = ({
  techniques,
  currentTechnique,
  selectedOutcome,
  onSelectOutcome,
  outcomeCountMap,
  onSelectTechnique,
  onOpenInfoModal,
  onOpenPatternStudio,
  onEditCustomTechnique,
  onOpenMoodRecommender,
  onOpenPlaylists,
  compact = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    essentials: true,
    calmSleep: true,
    vitality: true,
    custom: true,
  });

  const toggleGroup = (groupId: string) => {
    setOpenGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const searchedTechniques = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return techniques;
    return techniques.filter(
      t =>
        t.name.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.outcomes.some(o => o.includes(q))
    );
  }, [techniques, searchQuery]);

  const categories: BentoCategory[] = useMemo(() => {
    const customList = searchedTechniques.filter(t => t.isCustom);
    const nonCustom = searchedTechniques.filter(t => !t.isCustom);

    const essentials = nonCustom.filter(
      t => t.intensity === 'gentle' && (t.outcomes.includes('focus') || t.outcomes.includes('coherence'))
    );
    const essentialIds = new Set(essentials.map(t => t.id));

    const calmSleep = nonCustom.filter(
      t => !essentialIds.has(t.id) && (t.outcomes.includes('sleep') || t.outcomes.includes('calm')) && t.intensity !== 'intense'
    );
    const calmSleepIds = new Set(calmSleep.map(t => t.id));

    const vitality = nonCustom.filter(
      t => !essentialIds.has(t.id) && !calmSleepIds.has(t.id)
    );

    const groups: BentoCategory[] = [];
    if (essentials.length > 0) {
      groups.push({
        id: 'essentials',
        title: 'Everyday Essentials',
        subtitle: 'Gentle, beginner-friendly rhythms for poise & HRV coherence',
        icon: <Sparkles className="w-4 h-4" />,
        items: essentials,
      });
    }
    if (calmSleep.length > 0) {
      groups.push({
        id: 'calmSleep',
        title: 'Calm & Sleep Wind-Down',
        subtitle: 'Extended exhalations to quiet stress and prepare for rest',
        icon: <Wind className="w-4 h-4" />,
        items: calmSleep,
      });
    }
    if (vitality.length > 0) {
      groups.push({
        id: 'vitality',
        title: 'Vitality & Lung Conditioning',
        subtitle: 'Energizing oxygenation and CO2 resilience training',
        icon: <Flame className="w-4 h-4" />,
        items: vitality,
      });
    }
    if (customList.length > 0 || (!searchQuery.trim() && selectedOutcome === 'all')) {
      groups.push({
        id: 'custom',
        title: 'Custom Rhythms',
        subtitle: 'Your personalized breath architectures',
        icon: <Layers className="w-4 h-4" />,
        items: customList,
      });
    }

    return groups;
  }, [searchedTechniques, searchQuery, selectedOutcome]);

  const getTargetAccent = (target: Technique['target']) => {
    if (target === 'coherence') return 'bg-[var(--teal)]';
    if (target === 'energy') return 'bg-[var(--contrast)]';
    return 'bg-[var(--accent)]';
  };

  const renderTechniqueCard = (tech: Technique) => {
    const isSelected = tech.id === currentTechnique.id;
    const totalCycleSeconds = tech.steps.reduce((acc, s) => acc + s.duration, 0);
    const ratioStr = tech.steps.map(s => s.duration).join('·');

    return (
      <div
        key={tech.id}
        className={`group relative rounded-xl border transition-all duration-200 ease-apple ${
          isSelected
            ? 'bg-[var(--surface-active)] border-[var(--border-strong)] shadow-[var(--shadow-card)]'
            : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]'
        }`}
      >
        <div className="flex items-start justify-between gap-2 p-3">
          <button
            type="button"
            onClick={() => onSelectTechnique(tech)}
            className="flex-1 text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-lg"
          >
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full shrink-0 ${getTargetAccent(tech.target)}`} />
              <span className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                {tech.name}
              </span>
              {isSelected && (
                <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              )}
              {tech.intensity === 'intense' && (
                <span title="High intensity — review safety advisory">
                  <ShieldAlert className="w-3.5 h-3.5 text-[var(--contrast)] shrink-0" />
                </span>
              )}
            </div>

            <p className="text-xs text-[var(--ink-secondary)] line-clamp-1 mt-1 pl-4">
              {tech.subtitle}
            </p>

            <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[var(--ink-muted)] mt-1.5 pl-4">
              <span>{ratioStr}</span>
              <span aria-hidden="true">·</span>
              <span>{totalCycleSeconds}s cycle</span>
              {!compact && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{tech.intensity}</span>
                </>
              )}
            </div>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            {tech.isCustom && onEditCustomTechnique && (
              <button
                type="button"
                onClick={() => onEditCustomTechnique(tech)}
                aria-label={`Edit custom rhythm ${tech.name}`}
                title="Edit custom rhythm"
                className="w-8 h-9 rounded-xl flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--accent-ink)] hover:bg-[var(--surface-subtle)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenInfoModal(tech)}
              aria-label={`View science and cycle options for ${tech.name}`}
              title="Science & Cycle Options"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`flex flex-col h-full min-h-0 ${compact ? 'gap-3' : 'gap-5'}`}>
      {/* Search + Mood Guide + Custom Studio Row */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-[140px]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search rhythms, goals, or pace..."
            aria-label="Search breathwork techniques"
            className="w-full min-h-[40px] pl-9 pr-8 py-2 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)] border border-[var(--border-hairline)] focus:border-[var(--border-strong)] text-xs sm:text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenPlaylists}
          title="Multi-stage curated breathwork stacks & flow builder"
          className="min-h-[40px] px-3 py-2 rounded-xl bg-[var(--surface-active)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] text-[var(--accent-ink)] text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <ListMusic className="w-4 h-4 shrink-0 text-[var(--teal)]" />
          <span>{compact ? 'Stacks' : 'Breathwork Stacks'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenMoodRecommender}
          title="Suggest a breathwork protocol based on mood, time, and conditions"
          className="min-h-[40px] px-3 py-2 rounded-xl bg-[var(--surface-active)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] text-[var(--accent-ink)] text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Compass className="w-4 h-4 shrink-0 text-[var(--accent)]" />
          <span>{compact ? 'Mood' : 'Mood Recommender'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenPatternStudio}
          className="min-h-[40px] px-3 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap shrink-0 shadow-[var(--shadow-cta)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{compact ? 'Custom' : 'Create Rhythm'}</span>
        </button>
      </div>

      {/* Intention Filter Bar (Single-line interactive buttons) */}
      <div
        role="tablist"
        aria-label="Filter routines by intention"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 shrink-0"
      >
        {OUTCOME_FILTERS.map(filter => {
          const isActive = selectedOutcome === filter.id;
          const count = outcomeCountMap[filter.id] || 0;
          return (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectOutcome(filter.id)}
              className={`min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                isActive
                  ? 'bg-[var(--surface-active)] text-[var(--accent-ink)] border border-[var(--border-strong)] font-semibold'
                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink-primary)]'
              }`}
            >
              <span>{filter.label}</span>
              <span className="font-mono tabular-nums text-[11px] opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Collapsible Bento Grid Categories */}
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 pr-0.5">
        {categories.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border-hairline)] text-center space-y-2.5">
            <p className="text-sm font-medium text-[var(--ink-primary)]">
              No routines match your current filter
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              Try clearing your search or switching intention filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onSelectOutcome('all');
              }}
              className="mt-1 px-4 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] text-xs font-semibold text-[var(--accent-ink)] transition-colors"
            >
              Show All Routines
            </button>
          </div>
        ) : (
          categories.map(cat => (
            <BentoSection
              key={cat.id}
              id={`explore-${cat.id}`}
              title={cat.title}
              subtitle={compact ? undefined : cat.subtitle}
              countLabel={`${cat.items.length}`}
              icon={cat.icon}
              isOpen={searchQuery.trim().length > 0 ? true : !!openGroups[cat.id]}
              onToggle={() => toggleGroup(cat.id)}
            >
              <div
                className={`grid gap-2 pt-2 ${
                  compact
                    ? 'grid-cols-1'
                    : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                }`}
              >
                {cat.items.map(renderTechniqueCard)}

                {cat.id === 'custom' && (
                  <button
                    type="button"
                    onClick={onOpenPatternStudio}
                    className="rounded-xl border border-dashed border-[var(--border-strong)] hover:bg-[var(--surface-active)] p-3 flex items-center justify-center gap-2 text-xs font-semibold text-[var(--accent-ink)] transition-colors min-h-[68px]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Design Custom Breath Pattern</span>
                  </button>
                )}
              </div>
            </BentoSection>
          ))
        )}
      </div>
    </div>
  );
};
