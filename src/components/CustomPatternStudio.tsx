import React, { useState, useEffect } from 'react';
import { 
  X, Plus, Minus, Save, Play, RotateCcw, Sparkles, Sliders, Trash2 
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
  
  // Custom step list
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
    if (steps.length <= 2) return; // Keep at least inhale + exhale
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

  // Color mapper for phase step pill
  const getPhaseColor = (type: BreathPhaseType) => {
    switch (type) {
      case 'inhale': return 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300';
      case 'micro-inhale': return 'bg-teal-500/15 border-teal-500/40 text-teal-300';
      case 'hold-in': return 'bg-amber-500/15 border-amber-500/40 text-amber-300';
      case 'exhale': return 'bg-emerald-600/15 border-emerald-600/40 text-emerald-200';
      case 'hold-out': return 'bg-stone-500/15 border-stone-500/40 text-stone-300';
      default: return 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto no-scrollbar rounded-3xl bg-[#08150f] border border-emerald-950 text-slate-200 shadow-2xl p-5 sm:p-7 relative flex flex-col justify-between"
        onClick={e => e.stopPropagation()}
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-emerald-950">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Custom Pattern Studio</h2>
                <p className="text-xs text-slate-400 font-mono">Design &amp; test your somatic rhythm</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 rounded-full bg-[#0d2217] text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            {/* Name & Target */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                  Routine Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. My Evening Flow"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl bg-[#0d2217] border border-emerald-950 focus:border-emerald-400 text-white text-xs placeholder:text-slate-600 focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                  Physiological Target
                </label>
                <select
                  value={target}
                  onChange={e => setTarget(e.target.value as NervousSystemTarget)}
                  className="w-full py-2 px-3 rounded-xl bg-[#0d2217] border border-emerald-950 focus:border-emerald-400 text-white text-xs focus:outline-none transition capitalize"
                >
                  <option value="coherence">Heart Coherence (Balance)</option>
                  <option value="down-regulation">Parasympathetic (Calm)</option>
                  <option value="energy">Cellular Alertness (Energy)</option>
                </select>
              </div>
            </div>

            {/* Pattern Blueprint Visual Bar */}
            <div className="p-4 rounded-2xl bg-[#0d2217]/60 border border-emerald-950 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-400 uppercase tracking-wider">Cycle Architecture</span>
                <span className="font-mono font-bold text-emerald-300">{totalCycleSeconds}s Complete Cycle</span>
              </div>

              <div className="w-full h-3 rounded-full bg-[#06120c] overflow-hidden flex border border-emerald-950">
                {steps.map((s, idx) => (
                  <div
                    key={idx}
                    style={{ width: `${(s.duration / totalCycleSeconds) * 100}%` }}
                    className={`h-full ${s.type === 'inhale' ? 'bg-emerald-500' : s.type === 'hold-in' ? 'bg-amber-500' : s.type === 'exhale' ? 'bg-emerald-600' : 'bg-stone-500'} border-r border-[#08150f] last:border-r-0`}
                  />
                ))}
              </div>
            </div>

            {/* Step Duration Steppers */}
            <div className="space-y-2.5">
              <label className="block text-xs font-mono uppercase text-slate-400">
                Phase Durations (Seconds)
              </label>

              <div className="space-y-2">
                {steps.map((step, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-2xl border flex items-center justify-between ${getPhaseColor(step.type)}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-black/40 flex items-center justify-center font-mono text-xs font-bold">
                        {idx + 1}
                      </span>
                      <div>
                        <input
                          type="text"
                          value={step.label}
                          onChange={e => handleUpdateLabel(idx, e.target.value)}
                          className="bg-transparent text-xs font-semibold text-white focus:outline-none focus:border-b border-emerald-400"
                        />
                        <span className="block text-[10px] text-slate-400 font-mono capitalize">
                          {step.type.replace('-', ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateDuration(idx, -1)}
                        className="w-7 h-7 rounded-lg bg-black/40 hover:bg-black/60 flex items-center justify-center text-white active:scale-90 transition font-bold"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-mono font-bold text-sm text-white">
                        {step.duration}s
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateDuration(idx, 1)}
                        className="w-7 h-7 rounded-lg bg-black/40 hover:bg-black/60 flex items-center justify-center text-white active:scale-90 transition font-bold"
                      >
                        +
                      </button>

                      {steps.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(idx)}
                          className="p-1 text-slate-500 hover:text-rose-400 transition ml-1"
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
                  className="w-full py-2 rounded-xl border border-dashed border-emerald-900 hover:border-emerald-600 text-xs text-slate-400 hover:text-emerald-300 transition flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Exhale Pause Step (Hold Empty)</span>
                </button>
              )}
            </div>

            {/* Default Cycles */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#0d2217]/50 border border-emerald-950">
              <span className="text-xs text-slate-300">Default Target Cycles</span>
              <div className="flex items-center gap-2">
                {[4, 6, 8, 12].map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setDefaultCycles(c)}
                    className={`py-1 px-2.5 rounded-lg text-xs font-mono transition ${
                      defaultCycles === c 
                        ? 'bg-emerald-600 text-white font-bold' 
                        : 'bg-[#06120c] border border-emerald-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {c}c
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition active:scale-98 shadow-lg shadow-emerald-950/40"
            >
              <Save className="w-4 h-4" />
              <span>Save &amp; Begin Practice</span>
            </button>
          </form>

          {/* Saved Custom Routines List */}
          {savedCustomList.length > 0 && (
            <div className="mt-6 pt-4 border-t border-emerald-950/60">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
                Your Saved Custom Protocols ({savedCustomList.length})
              </h3>
              <div className="space-y-2">
                {savedCustomList.map(item => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#0d2217]/70 border border-emerald-950 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-medium text-white">{item.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {item.steps.map(s => `${s.duration}s`).join('-')} ({item.target})
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (onSelectAndStart) onSelectAndStart(item);
                          onClose();
                        }}
                        className="py-1 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1 transition"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Practice</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSaved(item.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 transition"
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
