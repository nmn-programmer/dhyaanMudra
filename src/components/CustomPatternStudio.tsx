import React, { useState, useEffect } from 'react';
import {
  X, Plus, Save, Play, Sliders, Trash2
} from 'lucide-react';
import {
  Technique, BreathPhaseStep, BreathPhaseType, NervousSystemTarget
} from '../types/breathwork';
import { saveCustomTechniques, loadCustomTechniques } from '../utils/storage';

interface CustomPatternStudioProps {
  isOpen?: boolean;
  onClose: () => void;
  onSavePattern?: (tech: Technique) => void;
  onSaveTechnique?: (tech: Technique) => void;
  onSelectAndStart?: (tech: Technique) => void;
  existingCustoms?: Technique[];
  onDeletePattern?: (id: string) => void;
}

export const CustomPatternStudio: React.FC<CustomPatternStudioProps> = ({
  isOpen = true,
  onClose,
  onSavePattern,
  onSaveTechnique,
  onSelectAndStart,
  existingCustoms,
  onDeletePattern,
}) => {
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [target, setTarget] = useState<NervousSystemTarget>('coherence');
  const [defaultCycles, setDefaultCycles] = useState(6);

  const [steps, setSteps] = useState<BreathPhaseStep[]>([
    { type: 'inhale', duration: 4, label: 'Inhale', subLabel: 'Breathe in through nose' },
    { type: 'hold-in', duration: 4, label: 'Hold', subLabel: 'Suspension at full volume' },
    { type: 'exhale', duration: 4, label: 'Exhale', subLabel: 'Slow release through lips' },
    { type: 'hold-out', duration: 4, label: 'Pause', subLabel: 'Empty lung stillness' },
  ]);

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
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalCycleSeconds = steps.reduce((acc, s) => acc + s.duration, 0);

  const handleUpdateDuration = (index: number, delta: number) => {
    setSteps(prev => {
      const next = [...prev];
      const cur = next[index];
      const updated = Math.max(1, Math.min(30, cur.duration + delta));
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

  const handleAddHoldOut = () => {
    if (steps.some(s => s.type === 'hold-out')) return;
    setSteps(prev => [
      ...prev,
      { type: 'hold-out', duration: 4, label: 'Pause Empty', subLabel: 'Rest between breaths' }
    ]);
  };

  const handleRemoveStep = (index: number) => {
    if (steps.length <= 2) return;
    setSteps(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'My Custom Rhythm';
    const newTechnique: Technique = {
      id: `custom-${Date.now()}`,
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
      outcomes: [target === 'energy' ? 'energy' : target === 'down-regulation' ? 'calm' : 'coherence']
    };

    if (onSavePattern) {
      onSavePattern(newTechnique);
    } else if (onSaveTechnique) {
      onSaveTechnique(newTechnique);
    }
    setSavedCustomList(loadCustomTechniques());
    if (onSelectAndStart) {
      onSelectAndStart(newTechnique);
    }
    onClose();
  };

  const handleDeleteSaved = (id: string) => {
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-[var(--scrim)] backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Custom pattern studio"
    >
      <div
        className="w-full max-w-xl max-h-[92dvh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-2xl p-5 sm:p-7 relative flex flex-col justify-between animate-sheet-in"
        onClick={e => e.stopPropagation()}
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[var(--ink-primary)]">Custom Pattern Studio</h2>
                <p className="text-xs text-[var(--ink-secondary)]">Design and calibrate your own breathing rhythm</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close pattern studio"
              className="w-10 h-10 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[var(--ink-secondary)] mb-1">
                  Routine Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Evening Unwind"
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
                <span className="font-mono text-[var(--ink-secondary)] uppercase tracking-wider">Cycle Architecture</span>
                <span className="font-mono tabular-nums font-bold text-[var(--accent-ink)]">
                  {totalCycleSeconds}s Complete Cycle
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-[var(--surface-subtle)] overflow-hidden flex border border-[var(--border-hairline)]">
                {steps.map((s, idx) => (
                  <div
                    key={idx}
                    style={{ width: `${(s.duration / totalCycleSeconds) * 100}%` }}
                    className={`h-full ${
                      s.type === 'inhale'
                        ? 'bg-[var(--accent)]'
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

            {/* Phase Durations */}
            <div className="space-y-2.5">
              <label className="block text-xs font-mono uppercase text-[var(--ink-secondary)]">
                Phase Durations (Seconds)
              </label>

              <div className="space-y-2">
                {steps.map((step, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${getPhaseClasses(step.type)}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-[var(--surface)] text-[var(--ink-primary)] flex items-center justify-center font-mono tabular-nums text-xs font-bold shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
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

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpdateDuration(idx, -1)}
                        aria-label={`Decrease ${step.label} duration`}
                        className="w-8 h-8 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] active:scale-90 transition font-bold"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-mono tabular-nums font-bold text-sm text-[var(--ink-primary)]">
                        {step.duration}s
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateDuration(idx, 1)}
                        aria-label={`Increase ${step.label} duration`}
                        className="w-8 h-8 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] active:scale-90 transition font-bold"
                      >
                        +
                      </button>

                      {steps.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(idx)}
                          aria-label={`Remove ${step.label} phase`}
                          className="p-1.5 text-[var(--ink-muted)] hover:text-rose-500 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {!steps.some(s => s.type === 'hold-out') && (
                <button
                  type="button"
                  onClick={handleAddHoldOut}
                  className="w-full min-h-[40px] py-2 rounded-xl border border-dashed border-[var(--border-strong)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)] transition flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Exhale Pause Step (Hold Empty)</span>
                </button>
              )}
            </div>

            {/* Default Cycles */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)]">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">Default Target Cycles</span>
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
              className="w-full min-h-[46px] py-3 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] shadow-[var(--shadow-cta)]"
            >
              <Save className="w-4 h-4" />
              <span>Save &amp; Begin Practice</span>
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
                    className="p-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-medium text-[var(--ink-primary)] truncate">{item.name}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] font-mono tabular-nums">
                        {item.steps.map(s => `${s.duration}s`).join('-')} ({item.target})
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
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
