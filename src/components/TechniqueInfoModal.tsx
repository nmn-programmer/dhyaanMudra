import React, { useEffect, useRef, useState } from 'react';
import {
  X, AlertTriangle, CheckCircle2, Info, HeartPulse,
  Brain, Clock, Repeat, Play, Plus, Trash2, History, BookmarkCheck, ListChecks, ShieldOff, Utensils
} from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAnimatedPresence, useRetainedValue } from '../hooks/useAnimatedPresence';
import { Technique } from '../types/breathwork';
import {
  loadCyclePreferences,
  saveTechniqueCyclePreference,
  addCustomCyclePreset,
  removeCustomCyclePreset
} from '../utils/storage';

interface TechniqueInfoModalProps {
  technique: Technique | null;
  onClose: () => void;
  onSelectAndStart: (tech: Technique, customCycles?: number) => void;
}

export const TechniqueInfoModal: React.FC<TechniqueInfoModalProps> = ({
  technique,
  onClose,
  onSelectAndStart,
}) => {
  const [cyclePrefs, setCyclePrefs] = useState(() => loadCyclePreferences());
  const [selectedCycles, setSelectedCycles] = useState<number>(() => {
    if (!technique) return 6;
    const prefs = loadCyclePreferences();
    return prefs.techniqueCyclePreferences[technique.id] !== undefined
      ? prefs.techniqueCyclePreferences[technique.id]
      : (technique.defaultCycles || 6);
  });
  const [isAddingPreset, setIsAddingPreset] = useState(false);
  const [newPresetValue, setNewPresetValue] = useState<number>(10);

  useEffect(() => {
    if (technique) {
      const prefs = loadCyclePreferences();
      setCyclePrefs(prefs);
      const prefCycles = prefs.techniqueCyclePreferences[technique.id];
      setSelectedCycles(prefCycles !== undefined ? prefCycles : (technique.defaultCycles || 6));
    }
  }, [technique]);

  const modalRef = useRef<HTMLDivElement>(null);
  const isOpen = Boolean(technique);
  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 190);
  const activeTechnique = useRetainedValue(technique);
  useFocusTrap(isOpen, modalRef, onClose);

  if (!shouldRender || !activeTechnique) return null;

  const totalCycleSeconds = activeTechnique.steps.reduce((acc, s) => acc + s.duration, 0);

  const formatTotalTime = (cycles: number) => {
    if (cycles === 0) return 'Continuous (Open Flow)';
    const totalSecs = Math.round(cycles * totalCycleSeconds);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    if (mins === 0) return `${secs}s`;
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  };

  const handleSelectCycles = (cycles: number) => {
    setSelectedCycles(cycles);
    const updated = saveTechniqueCyclePreference(activeTechnique.id, cycles);
    setCyclePrefs(updated);
  };

  const handleAddPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPresetValue > 0 && newPresetValue <= 100) {
      const updated = addCustomCyclePreset(newPresetValue);
      setCyclePrefs(updated);
      setSelectedCycles(newPresetValue);
      saveTechniqueCyclePreference(activeTechnique.id, newPresetValue);
      setIsAddingPreset(false);
    }
  };

  const handleDeletePreset = (e: React.MouseEvent, preset: number) => {
    e.stopPropagation();
    const updated = removeCustomCyclePreset(preset);
    setCyclePrefs(updated);
  };

  const getPhaseStyle = (type: string) => {
    switch (type) {
      case 'inhale':
        return {
          bar: 'bg-[var(--accent)]',
          card: 'bg-[var(--accent-soft)] border-[var(--border-strong)]',
          badge: 'text-[var(--accent-ink)]',
        };
      case 'micro-inhale':
        return {
          bar: 'bg-[var(--teal)]',
          card: 'bg-[var(--teal-soft)] border-[var(--border-strong)]',
          badge: 'text-[var(--teal)]',
        };
      case 'hold-in':
        return {
          bar: 'bg-[var(--contrast)]',
          card: 'bg-[var(--contrast-soft)] border-[var(--contrast)]/35',
          badge: 'text-[var(--contrast)]',
        };
      case 'exhale':
        return {
          bar: 'bg-emerald-600 dark:bg-emerald-400',
          card: 'bg-[var(--accent-soft)] border-[var(--border-hairline)]',
          badge: 'text-[var(--accent-ink)]',
        };
      case 'hold-out':
      default:
        return {
          bar: 'bg-[var(--ink-muted)]',
          card: 'bg-[var(--surface-subtle)] border-[var(--border-hairline)]',
          badge: 'text-[var(--ink-secondary)]',
        };
    }
  };

  const standardPresets = [4, 8, 12];
  const allPresets = Array.from(new Set([...standardPresets, ...cyclePrefs.customCyclePresets])).sort((a, b) => a - b);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] backdrop-blur-md p-0 sm:p-4 ${
        isClosing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${activeTechnique.name} details and cycle settings`}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={`w-full sm:max-w-2xl md:max-w-3xl max-h-[90dvh] sm:max-h-[88dvh] overflow-y-auto no-scrollbar rounded-t-2xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] p-3.5 sm:p-7 relative flex flex-col focus:outline-none ${
          isClosing ? 'animate-sheet-out' : 'animate-sheet-in'
        }`}
        onClick={e => e.stopPropagation()}
      >
        {/* Header bar */}
        <div className="flex items-start justify-between gap-3 sm:gap-4 mb-3.5 sm:mb-5 pb-3 sm:pb-4 border-b border-[var(--border-hairline)]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-mono tabular-nums text-[var(--accent-ink)] mb-1">
              <span className="capitalize font-semibold">{activeTechnique.category}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--ink-secondary)]">{totalCycleSeconds}s Complete Cycle</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize text-[var(--ink-secondary)]">{activeTechnique.target.replace('-', ' ')}</span>
            </div>
            <h2 className="text-xl sm:text-3xl font-serif-display font-bold text-[var(--ink-primary)] tracking-tight">
              {activeTechnique.name}
            </h2>
            {(activeTechnique.traditionalName || (activeTechnique.altNames && activeTechnique.altNames.length > 0)) && (
              <p className="text-xs sm:text-sm font-medium text-[var(--accent-ink)] mt-0.5">
                {activeTechnique.traditionalName || activeTechnique.altNames?.slice(0, 3).join(' · ')}
                {activeTechnique.traditionalName && activeTechnique.altNames && activeTechnique.altNames.length > 0 && (
                  <span className="text-[var(--ink-muted)] font-normal">
                    {' · '}
                    {activeTechnique.altNames
                      .filter(a => !activeTechnique.traditionalName?.toLowerCase().includes(a.toLowerCase()))
                      .slice(0, 2)
                      .join(' · ')}
                  </span>
                )}
              </p>
            )}
            <p className="text-xs sm:text-base text-[var(--ink-secondary)] mt-0.5 sm:mt-1 leading-relaxed">
              {activeTechnique.subtitle}
            </p>

            {activeTechnique.outcomes && activeTechnique.outcomes.length > 0 && (
              <div className="flex flex-wrap gap-1 sm:gap-1.5 mt-2 sm:mt-3">
                {activeTechnique.outcomes.map(out => (
                  <span
                    key={out}
                    className="text-[10px] sm:text-[11px] font-semibold tracking-wide uppercase px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-[var(--surface-active)] border border-[var(--border-hairline)] text-[var(--accent-ink)]"
                  >
                    {out}
                  </span>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close routine details"
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] flex items-center justify-center transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Who Should Avoid & Clinical Safety Advisory */}
        {((activeTechnique.whoShouldAvoid && activeTechnique.whoShouldAvoid.length > 0) ||
          (activeTechnique.contraindications && activeTechnique.contraindications.length > 0)) && (
          <div className="mb-3.5 sm:mb-5 rounded-xl sm:rounded-2xl bg-[var(--contrast-soft)] border border-[var(--contrast)]/35 shadow-[var(--shadow-card)] p-3 sm:p-4 text-xs sm:text-sm text-[var(--ink-primary)] flex items-start gap-2.5 sm:gap-3">
            <AlertTriangle className="w-5 h-5 text-[var(--contrast)] shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1">
              <strong className="font-semibold block text-[var(--contrast)] text-sm sm:text-base">
                When &amp; Who Should NOT Do This
              </strong>
              {activeTechnique.whoShouldAvoid && activeTechnique.whoShouldAvoid.length > 0 && (
                <ul className="space-y-1 text-xs sm:text-sm text-[var(--ink-primary)]">
                  {activeTechnique.whoShouldAvoid.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <ShieldOff className="w-3.5 h-3.5 text-[var(--contrast)] shrink-0 mt-1" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              )}
              {activeTechnique.contraindications && activeTechnique.contraindications.length > 0 && (
                <div className="space-y-1 pt-0.5">
                  {activeTechnique.contraindications.map((contra, idx) => (
                    <p key={idx} className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                      {contra}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Biological Mechanism */}
        <div className="mb-3.5 sm:mb-5 bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] rounded-xl sm:rounded-2xl p-3 sm:p-5">
          <div className="flex items-center gap-2 mb-2 text-[var(--accent-ink)]">
            <Brain className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--accent)]" />
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider">
              What It Does · Biological Mechanism
            </h3>
          </div>
          <div className="text-xs sm:text-base text-[var(--ink-primary)] leading-relaxed p-2.5 sm:p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[var(--shadow-inset)]">
            {activeTechnique.science}
          </div>
        </div>

        {/* How to Perform (Step-by-step execution) */}
        {activeTechnique.howToSteps && activeTechnique.howToSteps.length > 0 && (
          <div className="mb-3.5 sm:mb-5 bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] rounded-xl sm:rounded-2xl p-3 sm:p-5">
            <div className="flex items-center gap-2 mb-2.5 sm:mb-3 text-[var(--accent-ink)]">
              <ListChecks className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--accent)]" />
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                How to Perform Properly
              </h3>
            </div>
            <ol className="space-y-1.5 sm:space-y-2">
              {activeTechnique.howToSteps.map((stepText, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]"
                >
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)] font-mono tabular-nums text-[11px] sm:text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
                    {stepText}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Proportional Phase Architecture */}
        <div className="mb-3.5 sm:mb-5 bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] rounded-xl sm:rounded-2xl p-3 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[var(--ink-secondary)] flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-[var(--accent)]" />
              <span>Phase Architecture</span>
            </h3>
            <span className="text-xs font-mono tabular-nums text-[var(--accent-ink)] font-semibold">
              {activeTechnique.steps.length} Steps · {totalCycleSeconds}s Cycle
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-[var(--surface-subtle)] overflow-hidden flex mb-3.5 border border-[var(--border-hairline)]">
            {activeTechnique.steps.map((step, idx) => {
              const widthPct = Math.max(8, (step.duration / totalCycleSeconds) * 100);
              const style = getPhaseStyle(step.type);
              return (
                <div
                  key={idx}
                  style={{ width: `${widthPct}%` }}
                  title={`${step.label}: ${step.duration}s`}
                  className={`${style.bar} h-full border-r border-[var(--surface)] last:border-r-0`}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
            {activeTechnique.steps.map((step, idx) => {
              const style = getPhaseStyle(step.type);
              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-3 flex flex-col justify-between ${style.card}`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-mono text-[var(--ink-muted)] font-medium">Step {idx + 1}</span>
                    <span className={`font-mono tabular-nums font-bold text-sm ${style.badge}`}>
                      {step.duration}s
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">
                    {step.label}
                  </div>
                  {step.subLabel && (
                    <div className="text-xs text-[var(--ink-secondary)] leading-relaxed mt-1">
                      {step.subLabel}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Benefits, Timing & Stomach Guidance */}
        <div className="mb-3.5 sm:mb-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5">
          <div className="bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] rounded-xl sm:rounded-2xl p-3 sm:p-4">
            <h4 className="text-sm font-semibold text-[var(--accent-ink)] mb-2.5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent)]" />
              <span>Primary Benefits</span>
            </h4>
            <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--ink-secondary)]">
              {activeTechnique.pros.map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{p}</span>
                </li>
              ))}
            </ul>
            {activeTechnique.expectedSensations && (
              <div className="mt-3 pt-3 border-t border-[var(--border-hairline)]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] block mb-1">
                  Normal Sensations
                </span>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {activeTechnique.expectedSensations}
                </p>
              </div>
            )}
          </div>

          <div className="bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] shadow-[var(--shadow-card)] rounded-2xl p-4 space-y-3">
            <h4 className="text-sm font-semibold text-[var(--ink-primary)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--teal)]" />
              <span>When to Do &amp; Stomach State</span>
            </h4>

            {activeTechnique.timingGuidance ? (
              <div className="space-y-2 text-xs sm:text-sm">
                <div className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Best Time of Day
                  </div>
                  <div className="text-[var(--ink-primary)] font-medium mt-0.5">
                    {activeTechnique.timingGuidance.bestTime}
                  </div>
                </div>

                <div
                  className={`p-2.5 rounded-xl border ${
                    activeTechnique.timingGuidance.stomachState === 'empty-stomach'
                      ? 'bg-[var(--contrast-soft)] border-[var(--contrast)]/35'
                      : 'bg-[var(--surface)] border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    <Utensils className="w-3 h-3" />
                    <span>Stomach Requirement</span>
                  </div>
                  <div className="text-[var(--ink-primary)] font-semibold mt-0.5">
                    {activeTechnique.timingGuidance.stomachLabel}
                  </div>
                </div>

                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {activeTechnique.timingGuidance.note}
                </p>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                {activeTechnique.description}
              </p>
            )}

            {activeTechnique.recommendedMinutes && (
              <div className="text-xs font-mono tabular-nums text-[var(--accent-ink)] flex items-center gap-1.5 pt-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Recommended: {activeTechnique.recommendedMinutes} minutes daily</span>
              </div>
            )}
          </div>
        </div>

        {/* Practice Cycle Selector & Start CTA */}
        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)] flex items-center gap-2">
              <Repeat className="w-4 h-4 text-[var(--accent)]" />
              <span>Session Target</span>
              {cyclePrefs.techniqueCyclePreferences[activeTechnique.id] !== undefined && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-lg bg-[var(--surface-active)] border border-[var(--border-hairline)] text-[var(--accent-ink)] flex items-center gap-1">
                  <BookmarkCheck className="w-3 h-3" />
                  <span>Remembered</span>
                </span>
              )}
            </span>
            <span className="text-xs sm:text-sm font-mono tabular-nums text-[var(--accent-ink)] font-bold">
              {selectedCycles > 0 ? `${selectedCycles} Cycles (${formatTotalTime(selectedCycles)})` : 'Open Flow'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {allPresets.map(preset => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSelectCycles(preset)}
                className={`group min-h-[38px] py-1.5 px-3 rounded-xl text-xs sm:text-sm font-medium border transition flex items-center gap-1.5 ${
                  selectedCycles === preset
                    ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold'
                    : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span className="tabular-nums">{preset} Cycles</span>
                {cyclePrefs.customCyclePresets.includes(preset) && !standardPresets.includes(preset) && (
                  <span
                    onClick={(e) => handleDeletePreset(e, preset)}
                    title="Remove custom preset"
                    className="opacity-60 group-hover:opacity-100 hover:text-rose-500 transition ml-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            ))}

            <button
              type="button"
              onClick={() => handleSelectCycles(0)}
              className={`min-h-[38px] py-1.5 px-3 rounded-xl text-xs sm:text-sm font-medium border transition ${
                selectedCycles === 0
                  ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold'
                  : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Open Flow
            </button>

            {!isAddingPreset ? (
              <button
                type="button"
                onClick={() => setIsAddingPreset(true)}
                className="min-h-[38px] py-1.5 px-3 rounded-xl border border-dashed border-[var(--border-strong)] text-[var(--ink-secondary)] hover:text-[var(--accent-ink)] text-xs font-medium flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Custom Preset</span>
              </button>
            ) : (
              <form
                onSubmit={handleAddPreset}
                className="flex items-center gap-1.5 bg-[var(--surface-subtle)] p-1 rounded-xl border border-[var(--border-strong)]"
              >
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={newPresetValue}
                  onChange={e => setNewPresetValue(parseInt(e.target.value, 10) || 1)}
                  className="w-14 bg-[var(--surface)] text-[var(--ink-primary)] font-mono tabular-nums text-xs px-2 py-1.5 rounded-lg border border-[var(--border-hairline)] text-center focus:outline-none focus:border-[var(--accent)]"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-lg text-xs font-semibold transition"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingPreset(false)}
                  aria-label="Cancel custom preset"
                  className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>

          {cyclePrefs.recentCycleCounts && cyclePrefs.recentCycleCounts.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-[11px] font-mono text-[var(--ink-muted)] flex items-center gap-1">
                <History className="w-3 h-3" />
                <span>Recent:</span>
              </span>
              <div className="flex items-center gap-1.5">
                {cyclePrefs.recentCycleCounts.map(count => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => handleSelectCycles(count)}
                    className="text-[11px] font-mono tabular-nums px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition"
                  >
                    {count === 0 ? 'Open' : `${count}c`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onSelectAndStart(activeTechnique, selectedCycles);
              onClose();
            }}
            className="w-full min-h-[40px] sm:min-h-[48px] py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-xs sm:text-base flex items-center justify-center gap-2 shadow-[var(--shadow-cta)] active:scale-[0.98] transition mt-1"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Begin {activeTechnique.name} ({selectedCycles > 0 ? `${selectedCycles} Cycles` : 'Open Flow'})</span>
          </button>
        </div>
      </div>
    </div>
  );
};
