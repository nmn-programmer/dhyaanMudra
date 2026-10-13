import React, { useState } from 'react';
import { 
  X, Clock, Repeat, Infinity as InfinityIcon, Sparkles, Plus, 
  Trash2, History, BookmarkCheck 
} from 'lucide-react';
import { Technique } from '../types/breathwork';
import { 
  loadCyclePreferences, 
  saveTechniqueCyclePreference, 
  addCustomCyclePreset, 
  removeCustomCyclePreset 
} from '../utils/storage';

interface CycleConfigModalProps {
  technique: Technique;
  currentCycles: number;
  onSetCycles: (cycles: number) => void;
  onClose: () => void;
}

export const CycleConfigModal: React.FC<CycleConfigModalProps> = ({
  technique,
  currentCycles,
  onSetCycles,
  onClose,
}) => {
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
    { label: '∞ Open Flow', sub: 'Continuous', cycles: 0 },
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

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-200">
      <div 
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#08150f] border border-emerald-950 text-slate-200 shadow-2xl p-6 relative flex flex-col max-h-[90vh] overflow-y-auto no-scrollbar"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <Repeat className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-white">Target Practice Cycles</h3>
                {isRemembered && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center gap-1">
                    <BookmarkCheck className="w-3 h-3" />
                    <span>Saved</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">{technique.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-[#0d2217] text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current Duration Estimate */}
        <div className="mb-4 p-3.5 rounded-2xl bg-[#0d2217]/90 border border-emerald-950/80 flex items-center justify-between">
          <div className="text-xs sm:text-sm text-slate-300 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>Estimated Duration</span>
          </div>
          <div className="text-xs sm:text-sm font-mono font-bold text-emerald-300">
            {formatTotalTime(currentCycles)}
          </div>
        </div>

        {/* Recently Used Counts Chips */}
        {cyclePrefs.recentCycleCounts && cyclePrefs.recentCycleCounts.length > 0 && (
          <div className="mb-4">
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <History className="w-3 h-3 text-slate-400" />
              <span>Recently Used</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cyclePrefs.recentCycleCounts.map(count => (
                <button
                  key={count}
                  type="button"
                  onClick={() => handleSelectCycles(count)}
                  className={`py-1.5 px-3 rounded-xl text-xs font-mono transition ${
                    currentCycles === count
                      ? 'bg-emerald-600 text-white font-bold shadow-md shadow-emerald-950/40'
                      : 'bg-[#0d2217] border border-emerald-950 text-slate-300 hover:text-white hover:border-emerald-800'
                  }`}
                >
                  {count === 0 ? '∞ Open' : `${count} Cycles`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Standard Preset Cards */}
        <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
          Standard Presets
        </div>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {standardPresets.map(p => (
            <button
              key={p.label}
              type="button"
              onClick={() => handleSelectCycles(p.cycles)}
              className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between ${
                currentCycles === p.cycles
                  ? 'bg-emerald-950/80 border-emerald-500 text-white shadow-sm shadow-emerald-950/30'
                  : 'bg-[#0d2217]/70 border-emerald-950/80 text-slate-400 hover:text-slate-200 hover:bg-emerald-950/30'
              }`}
            >
              <div className="text-xs sm:text-sm font-semibold text-white flex items-center justify-between">
                <span>{p.label}</span>
                {p.cycles === 0 && <InfinityIcon className="w-4 h-4 text-emerald-400" />}
              </div>
              <span className="text-[11px] text-slate-400 mt-1">{p.sub}</span>
            </button>
          ))}
        </div>

        {/* Custom Saved Presets Section */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-2">
            <span>Custom Saved Presets</span>
            {!isAddingPreset && (
              <button
                type="button"
                onClick={() => setIsAddingPreset(true)}
                className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition"
              >
                <Plus className="w-3 h-3" />
                <span>Add Preset</span>
              </button>
            )}
          </div>

          {/* Add Preset Form */}
          {isAddingPreset && (
            <form onSubmit={handleAddPreset} className="mb-2 p-2 bg-[#0d2217] rounded-xl border border-emerald-500/80 flex items-center gap-2">
              <span className="text-xs text-slate-400 pl-1">Cycles:</span>
              <input
                type="number"
                min="1"
                max="100"
                value={newPresetValue}
                onChange={e => setNewPresetValue(parseInt(e.target.value) || 1)}
                className="w-16 bg-[#06120c] text-white font-mono text-xs px-2 py-1 rounded-lg border border-emerald-950 text-center focus:outline-none focus:border-emerald-400"
                autoFocus
              />
              <button
                type="submit"
                className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-500 transition"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsAddingPreset(false)}
                className="p-1 text-slate-400 hover:text-white"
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
                      ? 'bg-emerald-950/80 border-emerald-500 text-white font-semibold'
                      : 'bg-[#0d2217] border border-emerald-950 text-slate-300 hover:border-emerald-800'
                  }`}
                >
                  <span>{preset} Cycles</span>
                  <button
                    type="button"
                    onClick={(e) => handleDeletePreset(e, preset)}
                    title="Delete preset"
                    className="opacity-50 group-hover:opacity-100 hover:text-emerald-400 transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-1">No custom presets saved yet.</div>
          )}
        </div>

        {/* Manual Stepper & Save As Preset */}
        {currentCycles > 0 && (
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#0d2217]/80 border border-emerald-950/80 mb-5">
            <div>
              <div className="text-xs font-medium text-white">Fine-tune Count</div>
              <button
                type="button"
                onClick={() => {
                  const updated = addCustomCyclePreset(currentCycles);
                  setCyclePrefs(updated);
                }}
                className="text-[10px] text-emerald-400 hover:text-emerald-300 underline mt-0.5 block"
              >
                Save {currentCycles}c as preset
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleSelectCycles(Math.max(1, currentCycles - 1))}
                className="w-9 h-9 rounded-xl bg-[#112a1d] hover:bg-[#163826] flex items-center justify-center text-slate-200 active:scale-90 transition font-bold"
              >
                -
              </button>
              <span className="w-9 text-center font-mono font-bold text-white text-base">
                {currentCycles}
              </span>
              <button
                type="button"
                onClick={() => handleSelectCycles(Math.min(99, currentCycles + 1))}
                className="w-9 h-9 rounded-xl bg-[#112a1d] hover:bg-[#163826] flex items-center justify-center text-slate-200 active:scale-90 transition font-bold"
              >
                +
              </button>
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs sm:text-sm transition shadow-lg shadow-emerald-950/40 active:scale-98"
        >
          Confirm &amp; Remember Target
        </button>
      </div>
    </div>
  );
};
