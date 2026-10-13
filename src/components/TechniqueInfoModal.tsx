import React, { useState, useEffect } from 'react';
import { 
  X, AlertTriangle, CheckCircle2, Info, Sparkles, HeartPulse, 
  Brain, Clock, Repeat, Play, ShieldAlert, Waves, Compass,
  Plus, Trash2, History, BookmarkCheck
} from 'lucide-react';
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

  if (!technique) return null;

  const totalCycleSeconds = technique.steps.reduce((acc, s) => acc + s.duration, 0);

  // Time formatted helper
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
    const updated = saveTechniqueCyclePreference(technique.id, cycles);
    setCyclePrefs(updated);
  };

  const handleAddPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPresetValue > 0 && newPresetValue <= 100) {
      const updated = addCustomCyclePreset(newPresetValue);
      setCyclePrefs(updated);
      setSelectedCycles(newPresetValue);
      saveTechniqueCyclePreference(technique.id, newPresetValue);
      setIsAddingPreset(false);
    }
  };

  const handleDeletePreset = (e: React.MouseEvent, preset: number) => {
    e.stopPropagation();
    const updated = removeCustomCyclePreset(preset);
    setCyclePrefs(updated);
  };

  // Helper for phase color - serene emerald, mint & forest palette
  const getPhaseColor = (type: string) => {
    switch (type) {
      case 'inhale':
        return { bg: 'bg-emerald-500', border: 'border-emerald-400/50', text: 'text-emerald-300', lightBg: 'bg-emerald-500/15' };
      case 'micro-inhale':
        return { bg: 'bg-teal-400', border: 'border-teal-400/50', text: 'text-teal-300', lightBg: 'bg-teal-500/15' };
      case 'hold-in':
        return { bg: 'bg-amber-500', border: 'border-amber-400/50', text: 'text-amber-300', lightBg: 'bg-amber-500/15' };
      case 'exhale':
        return { bg: 'bg-emerald-600', border: 'border-emerald-500/50', text: 'text-emerald-200', lightBg: 'bg-emerald-600/15' };
      case 'hold-out':
        return { bg: 'bg-stone-500', border: 'border-stone-400/50', text: 'text-stone-300', lightBg: 'bg-stone-500/15' };
      default:
        return { bg: 'bg-emerald-600', border: 'border-emerald-400/50', text: 'text-emerald-300', lightBg: 'bg-emerald-500/15' };
    }
  };

  const standardPresets = [4, 8, 12];
  const allPresets = Array.from(new Set([...standardPresets, ...cyclePrefs.customCyclePresets])).sort((a, b) => a - b);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-xl p-0 sm:p-4 animate-in fade-in duration-200">
      <div 
        className="w-full sm:max-w-2xl md:max-w-3xl lg:max-w-4xl max-h-[94vh] sm:max-h-[90vh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-[#08150f] border border-emerald-950 text-slate-200 shadow-2xl p-5 sm:p-8 relative flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header bar */}
        <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-emerald-950/80">
          <div>
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-mono text-emerald-400 mb-1.5">
              <span className="capitalize font-semibold">{technique.category}</span>
              <span>·</span>
              <span className="text-slate-300">{totalCycleSeconds}s Complete Cycle</span>
              <span>·</span>
              <span className="capitalize text-slate-300">{technique.target.replace('-', ' ')}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif-display font-bold text-white tracking-tight">
              {technique.name}
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-slate-300 mt-1.5 leading-relaxed font-sans">
              {technique.subtitle}
            </p>

            {/* Outcome tags */}
            {technique.outcomes && technique.outcomes.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {technique.outcomes.map(out => (
                  <span 
                    key={out}
                    className="text-xs font-medium tracking-wide uppercase px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                  >
                    {out === 'sleep' && '🌙 '}
                    {out === 'calm' && '🧘 '}
                    {out === 'focus' && '🎯 '}
                    {out === 'energy' && '⚡ '}
                    {out === 'coherence' && '🫀 '}
                    {out === 'capacity' && '🫁 '}
                    {out}
                  </span>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-2.5 rounded-full bg-[#0d2217] border border-emerald-950 text-slate-400 hover:text-white hover:bg-emerald-950/60 transition shrink-0"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

        {/* Contraindication Alert if applicable */}
        {technique.contraindications && technique.contraindications.length > 0 && (
          <div className="mb-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 sm:p-5 text-sm sm:text-base text-amber-300 flex items-start gap-3.5 shadow-inner">
            <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong className="font-semibold block text-amber-200 text-base sm:text-lg">Medical &amp; Clinical Considerations</strong>
              {technique.contraindications.map((contra, idx) => (
                <p key={idx} className="text-amber-300/90 leading-relaxed">{contra}</p>
              ))}
            </div>
          </div>
        )}

        {/* Biological Mechanism & Clinical Science (ENLARGED TYPOGRAPHY) */}
        <div className="mb-6 bg-[#0b1c13]/90 border border-emerald-950/90 rounded-3xl p-5 sm:p-6 shadow-lg shadow-emerald-950/20">
          <div className="flex items-center gap-2.5 mb-3 text-emerald-400">
            <Brain className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
            <h3 className="text-sm sm:text-base md:text-lg font-bold uppercase tracking-wider">
              Biological &amp; Neurological Mechanism
            </h3>
          </div>
          <div className="text-sm sm:text-base md:text-lg lg:text-xl text-slate-100 font-sans leading-relaxed tracking-normal p-4 sm:p-5 rounded-2xl bg-[#0d2217] border border-emerald-950/80">
            {technique.science}
          </div>
        </div>

        {/* Proportional Phase Architecture Timeline */}
        <div className="mb-6 bg-[#0a1a12]/80 border border-emerald-950/80 rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs sm:text-sm md:text-base font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <HeartPulse className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
              <span>Phase Architecture &amp; Pacing</span>
            </h3>
            <span className="text-xs sm:text-sm font-mono text-emerald-300 font-semibold">
              {technique.steps.length} Steps · {totalCycleSeconds}s Complete Cycle
            </span>
          </div>

          {/* Proportional Bar */}
          <div className="w-full h-3.5 sm:h-4 rounded-full bg-[#06120c] overflow-hidden flex mb-4 border border-emerald-950/80 shadow-inner">
            {technique.steps.map((step, idx) => {
              const widthPct = Math.max(8, (step.duration / totalCycleSeconds) * 100);
              const phaseStyle = getPhaseColor(step.type);
              return (
                <div
                  key={idx}
                  style={{ width: `${widthPct}%` }}
                  title={`${step.label}: ${step.duration}s`}
                  className={`${phaseStyle.bg} h-full border-r border-[#08150f] last:border-r-0 transition-all duration-300`}
                />
              );
            })}
          </div>

          {/* Unclipped Step Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {technique.steps.map((step, idx) => {
              const phaseStyle = getPhaseColor(step.type);
              return (
                <div 
                  key={idx}
                  className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between transition ${phaseStyle.lightBg} ${phaseStyle.border}`}
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
                    <span className="font-mono text-xs font-semibold text-slate-400">Step {idx + 1}</span>
                    <span className={`font-mono font-bold text-sm sm:text-base ${phaseStyle.text}`}>
                      {step.duration}s
                    </span>
                  </div>
                  <div className="text-sm sm:text-base font-semibold text-white mb-1">
                    {step.label}
                  </div>
                  {step.subLabel && (
                    <div className="text-xs sm:text-sm text-slate-300/90 leading-relaxed mt-1">
                      {step.subLabel}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Benefits & Application */}
        <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-[#0a1a12]/50 border border-emerald-950/70 rounded-2xl p-4 sm:p-5">
            <h4 className="text-sm sm:text-base font-semibold text-emerald-400 mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
              <span>Primary Benefits</span>
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm md:text-base text-slate-200">
              {technique.pros.map((p, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 mt-2 shrink-0" />
                  <span className="leading-relaxed">{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#0a1a12]/50 border border-emerald-950/70 rounded-2xl p-4 sm:p-5">
            <h4 className="text-sm sm:text-base font-semibold text-slate-300 mb-3 flex items-center gap-2">
              <Info className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
              <span>Application &amp; Timing</span>
            </h4>
            <p className="text-xs sm:text-sm md:text-base text-slate-300 leading-relaxed mb-3">
              {technique.description}
            </p>
            {technique.recommendedMinutes && (
              <div className="text-xs sm:text-sm font-mono text-emerald-300 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>Recommended: {technique.recommendedMinutes} minutes daily</span>
              </div>
            )}
          </div>
        </div>

        {/* Practice Cycle Selector & Custom Presets Footer */}
        <div className="pt-4 border-t border-emerald-950/80 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Repeat className="w-4 h-4 text-emerald-400" />
              <span>Session Target</span>
              {cyclePrefs.techniqueCyclePreferences[technique.id] !== undefined && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center gap-1">
                  <BookmarkCheck className="w-3 h-3" />
                  <span>Remembered</span>
                </span>
              )}
            </span>
            <span className="text-xs sm:text-sm md:text-base font-mono text-emerald-300 font-bold">
              {selectedCycles > 0 ? `${selectedCycles} Cycles (${formatTotalTime(selectedCycles)})` : '∞ Open Flow'}
            </span>
          </div>

          {/* Presets Grid */}
          <div className="flex flex-wrap items-center gap-2">
            {allPresets.map(preset => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSelectCycles(preset)}
                className={`group py-2 px-3 rounded-xl text-xs sm:text-sm font-medium transition flex items-center gap-1.5 ${
                  selectedCycles === preset
                    ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-md'
                    : 'bg-[#0d2217] border border-emerald-950 text-slate-300 hover:text-white hover:border-emerald-800'
                }`}
              >
                <span>{preset} Cycles</span>
                {cyclePrefs.customCyclePresets.includes(preset) && !standardPresets.includes(preset) && (
                  <span
                    onClick={(e) => handleDeletePreset(e, preset)}
                    title="Remove custom preset"
                    className="opacity-60 group-hover:opacity-100 hover:text-emerald-400 transition ml-1"
                  >
                    <Trash2 className="w-3 h-3" />
                  </span>
                )}
              </button>
            ))}

            {/* Open Flow */}
            <button
              type="button"
              onClick={() => handleSelectCycles(0)}
              className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-medium transition ${
                selectedCycles === 0
                  ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-md'
                  : 'bg-[#0d2217] border border-emerald-950 text-slate-300 hover:text-white'
              }`}
            >
              ∞ Open Flow
            </button>

            {/* Add Custom Preset Button */}
            {!isAddingPreset ? (
              <button
                type="button"
                onClick={() => setIsAddingPreset(true)}
                className="py-2 px-2.5 rounded-xl border border-dashed border-emerald-900/80 hover:border-emerald-400 text-slate-400 hover:text-emerald-300 text-xs font-medium flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Custom Preset</span>
              </button>
            ) : (
              <form onSubmit={handleAddPreset} className="flex items-center gap-1.5 bg-[#0d2217] p-1 rounded-xl border border-emerald-500/80">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={newPresetValue}
                  onChange={e => setNewPresetValue(parseInt(e.target.value) || 1)}
                  className="w-14 bg-[#06120c] text-white font-mono text-xs px-2 py-1 rounded-lg border border-emerald-950 text-center focus:outline-none focus:border-emerald-400"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-500 transition"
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
          </div>

          {/* Recently Used Counts if available */}
          {cyclePrefs.recentCycleCounts && cyclePrefs.recentCycleCounts.length > 0 && (
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                <History className="w-3 h-3 text-slate-500" />
                <span>Recently used:</span>
              </span>
              <div className="flex items-center gap-1.5">
                {cyclePrefs.recentCycleCounts.map(count => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => handleSelectCycles(count)}
                    className="text-[11px] font-mono px-2 py-0.5 rounded-lg bg-[#0d2217] border border-emerald-950 text-slate-300 hover:text-white hover:border-emerald-500/50 transition"
                  >
                    {count === 0 ? '∞' : `${count}c`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => {
              onSelectAndStart(technique, selectedCycles);
              onClose();
            }}
            className="w-full py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm sm:text-base md:text-lg flex items-center justify-center gap-2 shadow-xl shadow-emerald-950/40 active:scale-98 transition mt-2"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Begin {technique.name} ({selectedCycles > 0 ? `${selectedCycles} Cycles` : 'Open Flow'})</span>
          </button>
        </div>
      </div>
    </div>
  );
};
