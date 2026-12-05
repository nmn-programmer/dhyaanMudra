import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Clock,
  Edit3,
  Layers,
  ListMusic,
  Play,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  BreathworkPlaylist,
  FeatureGuideId,
  PlaylistCategory,
  PlaylistStage,
  Technique,
} from '../types/breathwork';
import { estimatePlaylistDurationSeconds } from '../data/playlists';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { InfoTriggerButton } from './FeatureInfoModal';

interface PlaylistsModalProps {
  isOpen: boolean;
  playlists: BreathworkPlaylist[];
  techniques: Technique[];
  activePlaylistId?: string | null;
  onClose: () => void;
  onStartPlaylist: (playlist: BreathworkPlaylist) => void;
  onSaveCustomPlaylist: (playlist: BreathworkPlaylist) => void;
  onDeleteCustomPlaylist: (id: string) => void;
  onOpenFeatureInfo?: (id: FeatureGuideId) => void;
}

const CATEGORY_FILTERS: { id: 'all' | PlaylistCategory; label: string }[] = [
  { id: 'all', label: 'All Stacks' },
  { id: 'morning', label: 'Morning' },
  { id: 'focus', label: 'Focus' },
  { id: 'stress', label: 'Stress' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'athletic', label: 'Athletic' },
  { id: 'custom', label: 'Custom' },
];

export const PlaylistsModal: React.FC<PlaylistsModalProps> = ({
  isOpen,
  playlists,
  techniques,
  activePlaylistId,
  onClose,
  onStartPlaylist,
  onSaveCustomPlaylist,
  onDeleteCustomPlaylist,
  onOpenFeatureInfo,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 190);
  useFocusTrap(isOpen, modalRef, onClose);

  const [selectedCategory, setSelectedCategory] = useState<'all' | PlaylistCategory>('all');
  const [expandedId, setExpandedId] = useState<string | null>(
    playlists[0]?.id || 'playlist-morning-awakening'
  );
  const [mode, setMode] = useState<'browse' | 'builder'>('browse');

  // Custom Flow Builder state
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [flowName, setFlowName] = useState('');
  const [flowSubtitle, setFlowSubtitle] = useState('');
  const [flowWhenToUse, setFlowWhenToUse] = useState('');
  const [flowStages, setFlowStages] = useState<PlaylistStage[]>(() => [
    {
      techniqueId: techniques[0]?.id || 'box-breathing',
      cycles: 4,
      transitionNote: 'Ground and settle nervous system baseline',
    },
    {
      techniqueId: techniques[1]?.id || techniques[0]?.id || 'resonance-coherent',
      cycles: 6,
      transitionNote: 'Deepen coherent rhythm and vagal balance',
    },
  ]);

  const techniqueById = useMemo(
    () => new Map(techniques.map(t => [t.id, t])),
    [techniques]
  );

  const filteredPlaylists = useMemo(() => {
    if (selectedCategory === 'all') return playlists;
    return playlists.filter(p => p.category === selectedCategory);
  }, [playlists, selectedCategory]);

  if (!shouldRender) return null;

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    if (m === 0) return `${s}s`;
    return s > 0 ? `${m}m ${s}s` : `${m} min`;
  };

  const openNewBuilder = () => {
    setEditingPlaylistId(null);
    setFlowName('');
    setFlowSubtitle('');
    setFlowWhenToUse('');
    const t0 = techniques[0]?.id || 'physiological-sigh';
    const t1 = techniques[1]?.id || t0;
    setFlowStages([
      { techniqueId: t0, cycles: 4, transitionNote: 'Initial nervous system calibration' },
      { techniqueId: t1, cycles: 6, transitionNote: 'Sustained coherence & deep integration' },
    ]);
    setMode('builder');
  };

  const openEditBuilder = (pl: BreathworkPlaylist) => {
    setEditingPlaylistId(pl.id);
    setFlowName(pl.name);
    setFlowSubtitle(pl.subtitle);
    setFlowWhenToUse(pl.whenToUse);
    setFlowStages(pl.stages.map(s => ({ ...s })));
    setMode('builder');
  };

  const handleMoveStage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= flowStages.length) return;
    setFlowStages(prev => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleSaveFlow = (e: React.FormEvent) => {
    e.preventDefault();
    if (flowStages.length < 2) return;

    const cleanName = (flowName.trim() || 'Custom Breathwork Stack').slice(0, 120);
    const hasIntense = flowStages.some(
      st => techniqueById.get(st.techniqueId)?.intensity === 'intense'
    );
    const hasModerate = flowStages.some(
      st => techniqueById.get(st.techniqueId)?.intensity === 'moderate'
    );
    const derivedIntensity: BreathworkPlaylist['intensity'] = hasIntense
      ? 'intense'
      : hasModerate
        ? 'moderate'
        : 'gentle';

    const stageNames = flowStages
      .map(s => techniqueById.get(s.techniqueId)?.name || s.techniqueId)
      .join(' → ');

    const built: BreathworkPlaylist = {
      id: editingPlaylistId || `custom-pl-${Date.now()}`,
      name: cleanName,
      subtitle: (flowSubtitle.trim() || `${flowStages.length}-stage personal sequence`).slice(0, 240),
      category: 'custom',
      intensity: derivedIntensity,
      stages: flowStages.map(s => ({
        techniqueId: s.techniqueId,
        cycles: Math.max(1, Math.min(40, s.cycles)),
        ...(s.transitionNote?.trim() ? { transitionNote: s.transitionNote.trim() } : {}),
      })),
      benefits: [
        `Seamless ${flowStages.length}-stage transition (${stageNames})`,
        'Automatic chime cue between breathwork phases',
      ],
      whyItWorks:
        'Custom curated sequence chaining your selected physiological rhythms in progressive order.',
      whenToUse: flowWhenToUse.trim() || 'Personal daily ritual',
      stomachNote: hasIntense
        ? 'Contains vigorous breathing—best on an empty stomach (2h+ post-meal).'
        : 'Safe anytime; maintain comfortable posture.',
      isCustom: true,
    };

    onSaveCustomPlaylist(built);
    setMode('browse');
    setSelectedCategory('all');
    setExpandedId(built.id);
  };

  const builderTotalSecs = flowStages.reduce((total, st) => {
    const tech = techniqueById.get(st.techniqueId);
    if (!tech) return total;
    const cycleSecs = tech.steps.reduce((acc, s) => acc + s.duration, 0);
    return total + Math.round(cycleSecs * Math.max(1, st.cycles));
  }, 0);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] backdrop-blur-md p-0 sm:p-4 ${
        isClosing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Curated breathwork stacks and custom flow builder"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        className={`w-full sm:max-w-3xl max-h-[90dvh] sm:max-h-[88dvh] overflow-y-auto no-scrollbar rounded-t-2xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] p-3.5 sm:p-7 flex flex-col gap-3.5 sm:gap-5 focus:outline-none ${
          isClosing ? 'animate-sheet-out' : 'animate-sheet-in'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5 sm:gap-4 pb-3 sm:pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[var(--accent-ink)] mb-0.5 sm:mb-1">
              <ListMusic className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--accent)]" />
              <span>Session Stacks &amp; Guided Flows</span>
              {onOpenFeatureInfo && (
                <InfoTriggerButton guideId="stacks" onOpen={onOpenFeatureInfo} size="xs" />
              )}
            </div>
            <h2 className="text-lg sm:text-2xl font-serif-display font-bold text-[var(--ink-primary)]">
              {mode === 'builder'
                ? editingPlaylistId
                  ? 'Edit Custom Breathwork Stack'
                  : 'Build Custom Breathwork Stack'
                : 'Curated Multi-Stage Stacks'}
            </h2>
            <p className="text-[11px] sm:text-sm text-[var(--ink-secondary)] mt-0.5 sm:mt-1">
              {mode === 'builder'
                ? 'Chain 2 to 5 protocols in sequence with gentle chime transitions between stages.'
                : 'Physiologically ordered sequences combining complementary protocols for complete nervous-system arcs.'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {mode === 'browse' ? (
              <button
                type="button"
                onClick={openNewBuilder}
                className="min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 shadow-[var(--shadow-cta)] transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="whitespace-nowrap">Build Flow</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode('browse')}
                className="min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] text-[var(--ink-primary)] text-[11px] sm:text-xs font-semibold transition"
              >
                Back to Presets
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close playlists modal"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {mode === 'builder' ? (
          <form onSubmit={handleSaveFlow} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[var(--ink-secondary)] mb-1">
                  Stack Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Morning Deep Work Ramp"
                  value={flowName}
                  onChange={e => setFlowName(e.target.value)}
                  className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-[var(--ink-secondary)] mb-1">
                  When to Use (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Before deep coding or post-lunch"
                  value={flowWhenToUse}
                  onChange={e => setFlowWhenToUse(e.target.value)}
                  className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[var(--ink-secondary)] mb-1">
                Goal / Subtitle (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Release tension first, then lock in steady focus"
                value={flowSubtitle}
                onChange={e => setFlowSubtitle(e.target.value)}
                className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
                Sequence Stages ({flowStages.length} / 5)
              </span>
              <span className="text-xs font-mono tabular-nums font-bold text-[var(--accent-ink)]">
                Est. Total: {formatDuration(builderTotalSecs)}
              </span>
            </div>

            <div className="space-y-2.5">
              {flowStages.map((stage, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <span className="w-6 h-6 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)] text-xs font-mono font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <select
                        value={stage.techniqueId}
                        onChange={e =>
                          setFlowStages(prev =>
                            prev.map((st, i) =>
                              i === idx ? { ...st, techniqueId: e.target.value } : st
                            )
                          )
                        }
                        aria-label={`Stage ${idx + 1} technique`}
                        className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] text-xs sm:text-sm font-medium text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                      >
                        {techniques.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.steps.map(s => s.duration).join('·')})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setFlowStages(prev =>
                            prev.map((st, i) =>
                              i === idx ? { ...st, cycles: Math.max(1, st.cycles - 1) } : st
                            )
                          )
                        }
                        aria-label={`Decrease stage ${idx + 1} cycles`}
                        className="w-8 h-8 rounded-lg bg-[var(--surface)] border border-[var(--border-hairline)] text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="w-12 text-center text-xs font-mono tabular-nums font-semibold">
                        {stage.cycles}c
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFlowStages(prev =>
                            prev.map((st, i) =>
                              i === idx ? { ...st, cycles: Math.min(40, st.cycles + 1) } : st
                            )
                          )
                        }
                        aria-label={`Increase stage ${idx + 1} cycles`}
                        className="w-8 h-8 rounded-lg bg-[var(--surface)] border border-[var(--border-hairline)] text-xs font-bold"
                      >
                        +
                      </button>

                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveStage(idx, -1)}
                        aria-label={`Move stage ${idx + 1} up`}
                        className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === flowStages.length - 1}
                        onClick={() => handleMoveStage(idx, 1)}
                        aria-label={`Move stage ${idx + 1} down`}
                        className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      {flowStages.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setFlowStages(prev => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove stage ${idx + 1}`}
                          className="p-1.5 text-[var(--ink-muted)] hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="Optional stage intention note..."
                    value={stage.transitionNote || ''}
                    onChange={e =>
                      setFlowStages(prev =>
                        prev.map((st, i) =>
                          i === idx ? { ...st, transitionNote: e.target.value } : st
                        )
                      )
                    }
                    className="w-full min-h-[34px] py-1.5 px-3 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              ))}
            </div>

            {flowStages.length < 5 && (
              <button
                type="button"
                onClick={() =>
                  setFlowStages(prev => [
                    ...prev,
                    {
                      techniqueId: techniques[0]?.id || 'resonance-coherent',
                      cycles: 5,
                    },
                  ])
                }
                className="w-full min-h-[40px] rounded-xl border border-dashed border-[var(--border-strong)] text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--surface-active)] flex items-center justify-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Stage to Sequence</span>
              </button>
            )}

            <button
              type="submit"
              className="w-full min-h-[40px] sm:min-h-[46px] py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[var(--shadow-cta)] transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>{editingPlaylistId ? 'Save Changes to Stack' : 'Save Breathwork Stack'}</span>
            </button>
          </form>
        ) : (
          <>
            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 shrink-0">
              {CATEGORY_FILTERS.map(cat => {
                const active = selectedCategory === cat.id;
                const count =
                  cat.id === 'all'
                    ? playlists.length
                    : playlists.filter(p => p.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition ${
                      active
                        ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold'
                        : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span className="font-mono tabular-nums text-[11px] opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>

            {filteredPlaylists.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] text-center space-y-3">
                <Layers className="w-6 h-6 text-[var(--accent)] mx-auto" />
                <p className="text-sm font-medium text-[var(--ink-primary)]">
                  No stacks in this category yet
                </p>
                <button
                  type="button"
                  onClick={openNewBuilder}
                  className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Build Your First Custom Stack</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPlaylists.map(pl => {
                  const isExpanded = expandedId === pl.id;
                  const isActive = activePlaylistId === pl.id;
                  const totalSecs = estimatePlaylistDurationSeconds(pl, techniques);

                  return (
                    <div
                      key={pl.id}
                      className={`rounded-2xl border transition-all shadow-[var(--shadow-card)] ${
                        isActive
                          ? 'bg-[var(--surface-active)] border-[var(--border-strong)]'
                          : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)]'
                      }`}
                    >
                      {/* Top summary row */}
                      <div className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : pl.id)}
                          aria-expanded={isExpanded}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-[var(--accent-ink)] font-semibold">
                              {pl.category}
                            </span>
                            <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                            <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-[var(--ink-muted)]">
                              {pl.stages.length} stages · ~{formatDuration(totalSecs)}
                            </span>
                            {pl.intensity === 'intense' && (
                              <ShieldAlert className="w-3.5 h-3.5 text-[var(--contrast)] shrink-0" />
                            )}
                          </div>

                          <h3 className="text-sm sm:text-lg font-serif-display font-bold text-[var(--ink-primary)] mt-0.5 flex items-center gap-2">
                            <span>{pl.name}</span>
                            <ChevronDown
                              className={`w-4 h-4 text-[var(--ink-muted)] shrink-0 transition-transform duration-200 ease-apple ${
                                isExpanded ? 'rotate-180 text-[var(--accent)]' : ''
                              }`}
                            />
                          </h3>
                          <p className="text-[11px] sm:text-sm text-[var(--ink-secondary)] mt-0.5">
                            {pl.subtitle}
                          </p>
                        </button>

                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                          {pl.isCustom && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditBuilder(pl)}
                                aria-label={`Edit ${pl.name}`}
                                className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center"
                              >
                                <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteCustomPlaylist(pl.id)}
                                aria-label={`Delete ${pl.name}`}
                                className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-rose-500 flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onStartPlaylist(pl);
                              onClose();
                            }}
                            className="h-8 sm:h-10 px-3 sm:px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 shadow-[var(--shadow-cta)] transition active:scale-95 whitespace-nowrap"
                          >
                            <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                            <span>Start Sequence</span>
                          </button>
                        </div>
                      </div>

                      {/* Smooth CSS Grid Accordion Clinical Guide & Stage Timeline */}
                      <div className="bento-accordion" data-open={isExpanded}>
                        <div className="bento-accordion-inner">
                          <div className="px-4 pb-4 pt-3 border-t border-[var(--border-hairline)] space-y-4">
                            {/* Stage Timeline */}
                            <div className="space-y-2">
                              <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                                Stage Progression
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                {pl.stages.map((st, sIdx) => {
                                  const tech = techniqueById.get(st.techniqueId);
                                  const stSecs = tech
                                    ? Math.round(
                                        tech.steps.reduce((acc, s) => acc + s.duration, 0) * st.cycles
                                      )
                                    : 0;
                                  return (
                                    <div
                                      key={sIdx}
                                      className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] space-y-1"
                                    >
                                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--accent-ink)]">
                                        <span>Stage {sIdx + 1}</span>
                                        <span>{st.cycles}c · {formatDuration(stSecs)}</span>
                                      </div>
                                      <div className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)] truncate">
                                        {tech?.name || st.techniqueId}
                                      </div>
                                      {st.transitionNote && (
                                        <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">
                                          {st.transitionNote}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Benefits + Why It Works */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] space-y-2">
                                <div className="text-xs font-semibold text-[var(--accent-ink)] flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                                  <span>Key Benefits</span>
                                </div>
                                <ul className="space-y-1.5 text-xs text-[var(--ink-secondary)]">
                                  {pl.benefits.map((b, bIdx) => (
                                    <li key={bIdx} className="flex items-start gap-2">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-1.5 shrink-0" />
                                      <span className="leading-relaxed">{b}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] space-y-2">
                                <div className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
                                  <Sparkles className="w-3.5 h-3.5 text-[var(--teal)]" />
                                  <span>Why This Sequence Works</span>
                                </div>
                                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                                  {pl.whyItWorks}
                                </p>
                              </div>
                            </div>

                            {/* When & Stomach Guidance */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                              <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                                  <Clock className="w-3 h-3 text-[var(--accent)]" />
                                  <span>When to Use</span>
                                </div>
                                <p className="text-[var(--ink-primary)] leading-relaxed">{pl.whenToUse}</p>
                              </div>
                              <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                                  <Utensils className="w-3 h-3 text-[var(--teal)]" />
                                  <span>Stomach &amp; Timing</span>
                                </div>
                                <p className="text-[var(--ink-primary)] leading-relaxed">{pl.stomachNote}</p>
                              </div>
                            </div>

                            {/* Caution Advisory */}
                            {pl.whoShouldAvoid && pl.whoShouldAvoid.length > 0 && (
                              <div className="p-3 rounded-xl bg-[var(--contrast-soft)] border border-[var(--contrast)]/35 flex items-start gap-2.5 text-xs">
                                <AlertTriangle className="w-4 h-4 text-[var(--contrast)] shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                  <span className="font-semibold text-[var(--contrast)] block">
                                    Who Should Avoid or Modify
                                  </span>
                                  {pl.whoShouldAvoid.map((w, wIdx) => (
                                    <p key={wIdx} className="text-[var(--ink-primary)] leading-relaxed">
                                      {w}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
