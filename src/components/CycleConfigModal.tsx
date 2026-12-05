import React, { useRef, useState } from 'react';
import {
  X, Clock, Repeat, Infinity as InfinityIcon, Plus,
  Trash2, History, BookmarkCheck
} from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { Technique } from '../types/breathwork';
import {
  loadCyclePreferences,
  saveTechniqueCyclePreference,
  addCustomCyclePreset,
  removeCustomCyclePreset
} from '../utils/storage';

interface CycleConfigModalProps {
  isOpen?: boolean;
  technique: Technique;
  currentCycles: number;
  onSetCycles: (cycles: number) => void;
  onClose: () => void;
}

export const CycleConfigModal: React.FC<CycleConfigModalProps> = ({
  isOpen = true,
  technique,
  currentCycles,
  onSetCycles,
  onClose,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const { shouldRender, isClosing } = useAnimatedPresence(isOpen, 190);
  useFocusTrap(isOpen, modalRef, onClose);
  const [cyclePrefs, setCyclePrefs] = useState(() => loadCyclePreferences());
  const [isAddingPreset, setIsAddingPreset] = useState(false);
  const [newPresetValue, setNewPresetValue] = useState<number>(10);

  const totalCycleSeconds = technique.steps.reduce((acc, s) => acc + s.duration, 0);

  const formatTotalTime = (cycles: number) => {
    if (cycles === 0) return 'Continuous (Open Flow)';
    const totalSecs = Math.round(cycles * totalCycleSeconds);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    if (mins === 0) return `${secs} seconds`;
    return secs > 0 ? `${mins}m ${secs}s` : `${mins} minutes`;
  };

  const tenMinuteCycles = Math.max(1, Math.round(600 / totalCycleSeconds));
  const fifteenMinuteCycles = Math.max(1, Math.round(900 / totalCycleSeconds));

  const standardPresets = [
    { label: '4 Cycles', sub: 'Quick Reset', cycles: 4 },
    { label: '8 Cycles', sub: 'Standard', cycles: 8 },
    { label: '10 Mins', sub: `${tenMinuteCycles} cycles`, cycles: tenMinuteCycles },
    { label: '15 Mins', sub: `${fifteenMinuteCycles} cycles`, cycles: fifteenMinuteCycles },
    { label: 'Open Flow', sub: 'Continuous', cycles: 0 },
  ];

  const handleSelectCycles = (cycles: number) => {
    onSetCycles(cycles);
    const updated = saveTechniqueCyclePreference(technique.id, cycles);
    setCyclePrefs(updated);
  };

  const handleAddPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPresetValue > 0 && newPresetValue <= 100) {
      const updated = addCustomCyclePreset(newPresetValue);
      setCyclePrefs(updated);
      handleSelectCycles(newPresetValue);
      setIsAddingPreset(false);
    }
  };

  const handleDeletePreset = (e: React.MouseEvent, preset: number) => {
    e.stopPropagation();
    const updated = removeCustomCyclePreset(preset);
    setCyclePrefs(updated);
  };

  const isRemembered = cyclePrefs.techniqueCyclePreferences[technique.id] !== undefined;

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] backdrop-blur-md p-0 sm:p-4 ${
        isClosing ? 'animate-backdrop-out pointer-events-none' : 'animate-backdrop-in'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Configure practice target cycles"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={`w-full sm:max-w-md rounded-t-2xl sm:rounded-3xl bg-[var(--surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] p-4 sm:p-6 relative flex flex-col max-h-[88dvh] overflow-y-auto no-scrollbar focus:outline-none ${
          isClosing ? 'animate-sheet-out' : 'animate-sheet-in'
        }`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Repeat className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-semibold text-[var(--ink-primary)] truncate">
                  Target Practice Cycles
                </h3>
                {isRemembered && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-[var(--surface-active)] border border-[var(--border-hairline)] text-[var(--accent-ink)] flex items-center gap-1 shrink-0">
                    <BookmarkCheck className="w-3 h-3" />
                    <span>Saved</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--ink-secondary)] truncate">{technique.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cycle configurator"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Estimated Duration */}
        <div className="mb-4 p-3.5 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] flex items-center justify-between">
          <div className="text-xs sm:text-sm text-[var(--ink-secondary)] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--accent)]" />
            <span>Estimated Duration</span>
          </div>
          <div className="text-xs sm:text-sm font-mono tabular-nums font-bold text-[var(--accent-ink)]">
            {formatTotalTime(currentCycles)}
          </div>
        </div>

        {/* Recently Used */}
        {cyclePrefs.recentCycleCounts && cyclePrefs.recentCycleCounts.length > 0 && (
          <div className="mb-4">
            <div className="text-[11px] font-mono text-[var(--ink-muted)] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <History className="w-3 h-3" />
              <span>Recently Used</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cyclePrefs.recentCycleCounts.map(count => (
                <button
                  key={count}
                  type="button"
                  onClick={() => handleSelectCycles(count)}
                  className={`min-h-[34px] py-1 px-3 rounded-xl text-xs font-mono tabular-nums border transition ${
                    currentCycles === count
                      ? 'bg-[var(--accent)] border-transparent text-white font-semibold'
                      : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {count === 0 ? 'Open' : `${count} Cycles`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Standard Presets */}
        <div className="text-[11px] font-mono text-[var(--ink-muted)] uppercase tracking-wider mb-1.5">
          Standard Presets
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mb-3 sm:mb-4">
          {standardPresets.map(p => (
            <button
              key={p.label}
              type="button"
              onClick={() => handleSelectCycles(p.cycles)}
              className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border text-left transition flex flex-col justify-between ${
                currentCycles === p.cycles
                  ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--ink-primary)]'
                  : 'bg-[var(--canvas-elevated)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <div className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)] flex items-center justify-between">
                <span>{p.label}</span>
                {p.cycles === 0 && <InfinityIcon className="w-4 h-4 text-[var(--accent)]" />}
              </div>
              <span className="text-[11px] font-mono tabular-nums text-[var(--ink-muted)] mt-0.5 sm:mt-1">{p.sub}</span>
            </button>
          ))}
        </div>

        {/* Custom Saved Presets */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--ink-muted)] uppercase tracking-wider mb-2">
            <span>Custom Saved Presets</span>
            {!isAddingPreset && (
              <button
                type="button"
                onClick={() => setIsAddingPreset(true)}
                className="text-[var(--accent-ink)] hover:underline flex items-center gap-1 transition"
              >
                <Plus className="w-3 h-3" />
                <span>Add Preset</span>
              </button>
            )}
          </div>

          {isAddingPreset && (
            <form
              onSubmit={handleAddPreset}
              className="mb-2 p-2 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border-strong)] flex items-center gap-2"
            >
              <span className="text-xs text-[var(--ink-secondary)] pl-1">Cycles:</span>
              <input
                type="number"
                min="1"
                max="100"
                value={newPresetValue}
                onChange={e => setNewPresetValue(parseInt(e.target.value, 10) || 1)}
                className="w-16 bg-[var(--surface)] text-[var(--ink-primary)] font-mono tabular-nums text-xs px-2 py-1.5 rounded-lg border border-[var(--border-hairline)] text-center focus:outline-none focus:border-[var(--accent)]"
                autoFocus
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-lg text-xs font-semibold transition"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsAddingPreset(false)}
                aria-label="Cancel add preset"
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          {cyclePrefs.customCyclePresets.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {cyclePrefs.customCyclePresets.map(preset => (
                <div
                  key={preset}
                  onClick={() => handleSelectCycles(preset)}
                  className={`group py-1.5 px-3 rounded-xl border text-xs font-medium cursor-pointer transition flex items-center gap-2 ${
                    currentCycles === preset
                      ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold'
                      : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="tabular-nums">{preset} Cycles</span>
                  <button
                    type="button"
                    onClick={(e) => handleDeletePreset(e, preset)}
                    title="Delete preset"
                    aria-label={`Delete ${preset} cycle preset`}
                    className="opacity-60 group-hover:opacity-100 hover:text-rose-500 transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-[var(--ink-muted)] py-1">No custom presets saved yet.</div>
          )}
        </div>

        {/* Manual Stepper */}
        {currentCycles > 0 && (
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] mb-5">
            <div>
              <div className="text-xs font-medium text-[var(--ink-primary)]">Fine-tune Count</div>
              <button
                type="button"
                onClick={() => {
                  const updated = addCustomCyclePreset(currentCycles);
                  setCyclePrefs(updated);
                }}
                className="text-[11px] text-[var(--accent-ink)] hover:underline mt-0.5 block"
              >
                Save {currentCycles}c as preset
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectCycles(Math.max(1, currentCycles - 1))}
                aria-label="Decrease cycle count"
                className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] flex items-center justify-center text-[var(--ink-primary)] active:scale-90 transition font-bold"
              >
                -
              </button>
              <span className="w-9 text-center font-mono tabular-nums font-bold text-[var(--ink-primary)] text-base">
                {currentCycles}
              </span>
              <button
                type="button"
                onClick={() => handleSelectCycles(Math.min(99, currentCycles + 1))}
                aria-label="Increase cycle count"
                className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] flex items-center justify-center text-[var(--ink-primary)] active:scale-90 transition font-bold"
              >
                +
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[40px] sm:min-h-[46px] py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-xs sm:text-sm transition shadow-[var(--shadow-cta)] active:scale-[0.98]"
        >
          Confirm &amp; Remember Target
        </button>
      </div>
    </div>
  );
};
