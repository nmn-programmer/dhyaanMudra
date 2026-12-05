import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Play,
  Plus,
  Save,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  BreathPhaseStep,
  BreathPhaseType,
  NervousSystemTarget,
  Technique,
} from '../types/breathwork';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { loadCustomTechniques, saveCustomTechniques } from '../utils/storage';

interface CustomPatternStudioProps {
  isOpen?: boolean;
  onClose: () => void;
  onSavePattern?: (tech: Technique) => void;
  onSaveTechnique?: (tech: Technique) => void;
  onSelectAndStart?: (tech: Technique) => void;
  existingCustoms?: Technique[];
  builtInPresets?: Technique[];
  initialEditingTechnique?: Technique | null;
  onDeletePattern?: (id: string) => void;
}

const DEFAULT_STEPS: BreathPhaseStep[] = [
  { type: 'inhale', duration: 4, label: 'Inhale', subLabel: 'Breathe in through nose' },
  { type: 'hold-in', duration: 4, label: 'Hold', subLabel: 'Suspension at full volume' },
  { type: 'exhale', duration: 4, label: 'Exhale', subLabel: 'Slow release through lips' },
  { type: 'hold-out', duration: 4, label: 'Pause', subLabel: 'Empty lung stillness' },
];

const ADDABLE_PHASE_TYPES: {
  type: BreathPhaseType;
  label: string;
  defaultDuration: number;
  subLabel: string;
}[] = [
  { type: 'inhale', label: 'Inhale', defaultDuration: 4, subLabel: 'Smooth nasal breath in' },
  { type: 'micro-inhale', label: 'Micro-Inhale', defaultDuration: 1.5, subLabel: 'Top-off nasal sniff' },
  { type: 'hold-in', label: 'Hold In', defaultDuration: 4, subLabel: 'Relaxed full suspension' },
  { type: 'exhale', label: 'Exhale', defaultDuration: 6, subLabel: 'Slow unhurried release' },
  { type: 'hold-out', label: 'Hold Empty', defaultDuration: 4, subLabel: 'Rest empty in stillness' },
];

export const CustomPatternStudio: React.FC<CustomPatternStudioProps> = ({
  isOpen = true,
  onClose,
  onSavePattern,
  onSaveTechnique,
  onSelectAndStart,
  existingCustoms,
  builtInPresets = [],
  initialEditingTechnique = null,
  onDeletePattern,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 190);
  useFocusTrap(isOpen, modalRef, onClose);

  const [editingId, setEditingId] = useState<string | null>(
    initialEditingTechnique?.id || null
  );
  const [name, setName] = useState(initialEditingTechnique?.name || '');
  const [subtitle, setSubtitle] = useState(initialEditingTechnique?.subtitle || '');
  const [target, setTarget] = useState<NervousSystemTarget>(
    initialEditingTechnique?.target || 'coherence'
  );
  const [defaultCycles, setDefaultCycles] = useState(
    initialEditingTechnique?.defaultCycles || 6
  );
  const [steps, setSteps] = useState<BreathPhaseStep[]>(
    initialEditingTechnique?.steps
      ? initialEditingTechnique.steps.map(s => ({ ...s }))
      : DEFAULT_STEPS.map(s => ({ ...s }))
  );
  const [savedCustomList, setSavedCustomList] = useState<Technique[]>([]);

  useEffect(() => {
    if (existingCustoms) {
      setSavedCustomList(existingCustoms);
    } else {
      setSavedCustomList(loadCustomTechniques());
    }
  }, [existingCustoms]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialEditingTechnique) {
      setEditingId(initialEditingTechnique.id);
      setName(initialEditingTechnique.name);
      setSubtitle(initialEditingTechnique.subtitle);
      setTarget(initialEditingTechnique.target);
      setDefaultCycles(initialEditingTechnique.defaultCycles || 6);
      setSteps(initialEditingTechnique.steps.map(s => ({ ...s })));
    } else {
      setEditingId(null);
      setName('');
      setSubtitle('');
      setTarget('coherence');
      setDefaultCycles(6);
      setSteps(DEFAULT_STEPS.map(s => ({ ...s })));
    }
  }, [isOpen, initialEditingTechnique]);

  if (!shouldRender) return null;

  const totalCycleSeconds = Number(
    steps.reduce((acc, s) => acc + s.duration, 0).toFixed(1)
  );

  const handleUpdateDuration = (index: number, delta: number) => {
    setSteps(prev => {
      const next = [...prev];
      const cur = next[index];
      const updated = Number(Math.max(0.5, Math.min(30, cur.duration + delta)).toFixed(1));
      next[index] = { ...cur, duration: updated };
      return next;
    });
  };

  const handleUpdateLabel = (index: number, label: string) => {
    setSteps(prev => {
      const next = [...prev];
      next[index] = { ...next[index], label };
      return next;
    });
  };

  const handleAddPhase = (opt: (typeof ADDABLE_PHASE_TYPES)[number]) => {
    if (steps.length >= 6) return;
    setSteps(prev => [
      ...prev,
      {
        type: opt.type,
        duration: opt.defaultDuration,
        label: opt.label,
        subLabel: opt.subLabel,
      },
    ]);
  };

  const handleMoveStep = (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    setSteps(prev => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
  };

  const handleRemoveStep = (index: number) => {
    if (steps.length <= 2) return;
    setSteps(prev => prev.filter((_, i) => i !== index));
  };

  const handleClonePreset = (presetId: string) => {
    const preset = builtInPresets.find(t => t.id === presetId);
    if (!preset) return;
    setEditingId(null);
    setName(`${preset.name} (Custom)`);
    setSubtitle(preset.subtitle);
    setTarget(preset.target);
    setDefaultCycles(preset.defaultCycles || 6);
    setSteps(preset.steps.map(s => ({ ...s })));
  };

  const handleLoadForEdit = (item: Technique) => {
    setEditingId(item.id);
    setName(item.name);
    setSubtitle(item.subtitle);
    setTarget(item.target);
    setDefaultCycles(item.defaultCycles || 6);
    setSteps(item.steps.map(s => ({ ...s })));
  };

  const handleResetEditor = () => {
    setEditingId(null);
    setName('');
    setSubtitle('');
    setTarget('coherence');
    setDefaultCycles(6);
    setSteps(DEFAULT_STEPS.map(s => ({ ...s })));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'My Custom Rhythm';
    const newTechnique: Technique = {
      id: editingId || `custom-${Date.now()}`,
      name: cleanName,
      subtitle: subtitle.trim() || 'Personal calibrated protocol',
      description: subtitle.trim() || 'Personal calibrated breathwork protocol',
      category: 'custom',
      target,
      steps,
      science: `Personal custom pattern designed with a ${totalCycleSeconds}-second total cycle architecture. Configured for targeted ${target.replace('-', ' ')} nervous system conditioning.`,
      pros: ['Personalized rhythmic pacing', 'Comfortable lung volume conditioning'],
      defaultCycles,
      intensity: totalCycleSeconds > 24 ? 'moderate' : 'gentle',
      isCustom: true,
      outcomes: [target === 'energy' ? 'energy' : target === 'down-regulation' ? 'calm' : 'coherence'],
    };

    if (onSavePattern) {
      onSavePattern(newTechnique);
    } else if (onSaveTechnique) {
      onSaveTechnique(newTechnique);
    } else {
      const exists = savedCustomList.some(t => t.id === newTechnique.id);
      const next = exists
        ? savedCustomList.map(t => (t.id === newTechnique.id ? newTechnique : t))
        : [newTechnique, ...savedCustomList];
      saveCustomTechniques(next);
      setSavedCustomList(next);
    }

    if (onSelectAndStart) {
      onSelectAndStart(newTechnique);
    }
    onClose();
  };

  const handleDeleteSaved = (id: string) => {
    if (editingId === id) {
      handleResetEditor();
    }
    if (onDeletePattern) {
      onDeletePattern(id);
    } else {
      const updated = savedCustomList.filter(t => t.id !== id);
      saveCustomTechniques(updated);
      setSavedCustomList(updated);
    }
  };

  const getPhaseClasses = (type: BreathPhaseType) => {
    switch (type) {
      case 'inhale':
        return 'bg-[var(--accent-soft)] border-[var(--border-strong)]';
      case 'micro-inhale':
        return 'bg-[var(--teal-soft)] border-[var(--border-strong)]';
      case 'hold-in':
        return 'bg-[var(--contrast-soft)] border-[var(--contrast)]/40';
      case 'exhale':
        return 'bg-[var(--accent-soft)] border-[var(--border-hairline)]';
      case 'hold-out':
      default:
        return 'bg-[var(--surface-subtle)] border-[var(--border-hairline)]';
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-[var(--scrim)] backdrop-blur-md ${
        isClosing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Custom pattern studio"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={`w-full max-w-xl max-h-[90dvh] overflow-y-auto no-scrollbar rounded-t-2xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] p-3.5 sm:p-7 relative flex flex-col justify-between focus:outline-none ${
          isClosing ? 'animate-sheet-out' : 'animate-sheet-in'
        }`}
        onClick={e => e.stopPropagation()}
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-3 mb-3 sm:pb-4 sm:mb-4 border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
                <Sliders className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-[var(--ink-primary)]">
                  {editingId ? 'Edit Custom Rhythm' : 'Custom Pattern Studio'}
                </h2>
                <p className="text-[11px] sm:text-xs text-[var(--ink-secondary)]">
                  Clone any preset, fine-tune half-second precision, or add micro-inhales
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close pattern studio"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition shrink-0"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Clone from Preset Template */}
          {builtInPresets.length > 0 && (
            <div className="mb-4 p-3 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <Copy className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>Start from preset template:</span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Clone a built-in technique preset"
                  defaultValue=""
                  onChange={e => {
                    if (e.target.value) handleClonePreset(e.target.value);
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="">Choose built-in rhythm...</option>
                  {builtInPresets
                    .filter(t => !t.isCustom)
                    .map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.steps.map(s => s.duration).join('·')})
                      </option>
                    ))}
                </select>
                {editingId && (
                  <button
                    type="button"
                    onClick={handleResetEditor}
                    className="text-xs font-medium text-[var(--accent-ink)] hover:underline whitespace-nowrap"
                  >
                    + New Blank
                  </button>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[var(--ink-secondary)] mb-1">
                  Routine Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Evening Unwind 4-7-9"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-[var(--ink-primary)] text-xs sm:text-sm placeholder:text-[var(--ink-muted)] focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[var(--ink-secondary)] mb-1">
                  Physiological Target
                </label>
                <select
                  value={target}
                  onChange={e => setTarget(e.target.value as NervousSystemTarget)}
                  className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-[var(--ink-primary)] text-xs sm:text-sm focus:outline-none transition capitalize"
                >
                  <option value="coherence">Heart Coherence (Balance)</option>
                  <option value="down-regulation">Parasympathetic (Calm)</option>
                  <option value="energy">Cellular Alertness (Energy)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[var(--ink-secondary)] mb-1">
                Short Note (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Pre-sleep nasal cadence"
                value={subtitle}
                onChange={e => setSubtitle(e.target.value)}
                className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] focus:border-[var(--accent)] text-[var(--ink-primary)] text-xs sm:text-sm placeholder:text-[var(--ink-muted)] focus:outline-none transition"
              />
            </div>

            {/* Proportional Blueprint Bar */}
            <div className="p-3.5 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-[var(--ink-secondary)] uppercase tracking-wider">
                  Cycle Architecture
                </span>
                <span className="font-mono tabular-nums font-bold text-[var(--accent-ink)]">
                  {totalCycleSeconds}s Complete Cycle
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-[var(--surface-subtle)] overflow-hidden flex border border-[var(--border-hairline)]">
                {steps.map((s, idx) => (
                  <div
                    key={idx}
                    style={{ width: `${(s.duration / Math.max(0.5, totalCycleSeconds)) * 100}%` }}
                    className={`h-full ${
                      s.type === 'inhale'
                        ? 'bg-[var(--accent)]'
                        : s.type === 'micro-inhale'
                          ? 'bg-[var(--teal)]'
                          : s.type === 'hold-in'
                            ? 'bg-[var(--contrast)]'
                            : s.type === 'exhale'
                              ? 'bg-emerald-600 dark:bg-emerald-400'
                              : 'bg-[var(--ink-muted)]'
                    } border-r border-[var(--surface)] last:border-r-0`}
                  />
                ))}
              </div>
            </div>

            {/* Phase Durations (0.5s precision + reorder) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono uppercase text-[var(--ink-secondary)]">
                  Phase Durations (0.5s Step Precision)
                </label>
                <span className="text-[11px] font-mono text-[var(--ink-muted)]">
                  {steps.length} / 6 phases
                </span>
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                {steps.map((step, idx) => (
                  <div
                    key={idx}
                    className={`p-2 sm:p-3 rounded-xl sm:rounded-2xl border flex items-center justify-between gap-1.5 sm:gap-2 ${getPhaseClasses(step.type)}`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="w-6 h-6 rounded-lg bg-[var(--surface)] text-[var(--ink-primary)] flex items-center justify-center font-mono tabular-nums text-xs font-bold shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <input
                          type="text"
                          value={step.label}
                          onChange={e => handleUpdateLabel(idx, e.target.value)}
                          className="bg-transparent text-xs sm:text-sm font-semibold text-[var(--ink-primary)] focus:outline-none focus:border-b border-[var(--accent)] w-full"
                        />
                        <span className="block text-[11px] text-[var(--ink-secondary)] font-mono capitalize">
                          {step.type.replace('-', ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpdateDuration(idx, -0.5)}
                        aria-label={`Decrease ${step.label} by 0.5 seconds`}
                        className="min-w-[30px] h-8 px-1.5 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] active:scale-90 transition text-xs font-mono font-bold"
                      >
                        -0.5
                      </button>
                      <span className="w-11 text-center font-mono tabular-nums font-bold text-xs sm:text-sm text-[var(--ink-primary)]">
                        {step.duration}s
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateDuration(idx, 0.5)}
                        aria-label={`Increase ${step.label} by 0.5 seconds`}
                        className="min-w-[30px] h-8 px-1.5 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] active:scale-90 transition text-xs font-mono font-bold"
                      >
                        +0.5
                      </button>

                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveStep(idx, -1)}
                        aria-label={`Move ${step.label} earlier`}
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === steps.length - 1}
                        onClick={() => handleMoveStep(idx, 1)}
                        aria-label={`Move ${step.label} later`}
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>

                      {steps.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(idx)}
                          aria-label={`Remove ${step.label} phase`}
                          className="p-1 text-[var(--ink-muted)] hover:text-rose-500 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {steps.length < 6 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ADDABLE_PHASE_TYPES.map(opt => (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => handleAddPhase(opt)}
                      className="min-h-[32px] px-2.5 py-1 rounded-xl border border-dashed border-[var(--border-strong)] text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)] hover:bg-[var(--surface-active)] transition inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Default Cycles */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)]">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">
                Default Target Cycles
              </span>
              <div className="flex items-center gap-1.5">
                {[4, 6, 8, 12].map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setDefaultCycles(c)}
                    className={`min-h-[32px] py-1 px-2.5 rounded-lg text-xs font-mono tabular-nums border transition ${
                      defaultCycles === c
                        ? 'bg-[var(--accent)] border-transparent text-white font-bold'
                        : 'bg-[var(--surface)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {c}c
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[40px] sm:min-h-[46px] py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] shadow-[var(--shadow-cta)]"
            >
              <Save className="w-4 h-4" />
              <span>{editingId ? 'Save Updated Rhythm & Practice' : 'Save & Begin Practice'}</span>
            </button>
          </form>

          {/* Saved Custom Protocols */}
          {savedCustomList.length > 0 && (
            <div className="mt-6 pt-4 border-t border-[var(--border-hairline)]">
              <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-2">
                Saved Custom Rhythms ({savedCustomList.length})
              </h3>
              <div className="space-y-2">
                {savedCustomList.map(item => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      editingId === item.id
                        ? 'bg-[var(--surface-active)] border-[var(--border-strong)]'
                        : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-medium text-[var(--ink-primary)] truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] font-mono tabular-nums">
                        {item.steps.map(s => `${s.duration}s`).join('-')} ({item.target})
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadForEdit(item)}
                        aria-label={`Edit ${item.name}`}
                        title="Edit custom rhythm"
                        className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--accent-ink)] hover:bg-[var(--surface)] transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (onSelectAndStart) onSelectAndStart(item);
                          onClose();
                        }}
                        className="py-1.5 px-3 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-medium flex items-center gap-1 transition"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Practice</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSaved(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="p-1.5 text-[var(--ink-muted)] hover:text-rose-500 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
