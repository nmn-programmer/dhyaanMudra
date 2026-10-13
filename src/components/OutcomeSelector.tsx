import React, { useState, useRef, useEffect } from 'react';
import { OutcomeCategory } from '../types/breathwork';
import { Moon, Heart, Zap, Target, Wind, Sparkles, Activity, ChevronDown, Check } from 'lucide-react';

interface OutcomeSelectorProps {
  selectedOutcome: OutcomeCategory;
  onSelectOutcome: (outcome: OutcomeCategory) => void;
  countMap: Record<OutcomeCategory, number>;
}

export const OutcomeSelector: React.FC<OutcomeSelectorProps> = ({
  selectedOutcome,
  onSelectOutcome,
  countMap,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const outcomes: { id: OutcomeCategory; label: string; icon: React.ReactNode; desc: string }[] = [
    { id: 'all', label: 'All Intentions', icon: <Sparkles className="w-4 h-4 text-emerald-400" />, desc: 'Explore complete breathwork library' },
    { id: 'calm', label: 'Calm & Nervous System Reset', icon: <Wind className="w-4 h-4 text-teal-300" />, desc: 'De-escalate acute stress, anxiety & overwhelm' },
    { id: 'sleep', label: 'Deep Sleep & Relaxation', icon: <Moon className="w-4 h-4 text-emerald-300" />, desc: 'Down-regulate parasympathetic tone for rest' },
    { id: 'focus', label: 'Focus, Poise & Clarity', icon: <Target className="w-4 h-4 text-emerald-400" />, desc: 'Cognitive presence, box pacing & flow state' },
    { id: 'coherence', label: 'HRV & Heart Coherence', icon: <Heart className="w-4 h-4 text-teal-400" />, desc: 'Harmonize cardiovascular rhythm at 5.5s' },
    { id: 'energy', label: 'Vital Energy & Awakening', icon: <Zap className="w-4 h-4 text-amber-400" />, desc: 'Cellular thermogenesis & morning alertness' },
    { id: 'capacity', label: 'Lung Capacity & CO2 Tone', icon: <Activity className="w-4 h-4 text-emerald-400" />, desc: 'Hypoxic training & diaphragmatic endurance' },
  ];

  const currentItem = outcomes.find(o => o.id === selectedOutcome) || outcomes[0];
  const currentCount = countMap[currentItem.id] || 0;

  // Handle outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative w-full" ref={containerRef}>
      {/* Dropdown Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-between p-2.5 sm:p-3 rounded-2xl border transition-all text-left group active:scale-[0.99] ${
          isOpen
            ? 'bg-[#0c1f15]/95 border-emerald-500/90 shadow-lg shadow-emerald-950/30'
            : 'bg-[#0a1a12]/80 border-emerald-950/80 hover:border-emerald-800 hover:bg-[#0f241a]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 pr-1">
          <div className="w-8 h-8 rounded-xl bg-[#0d261a] border border-emerald-900/50 flex items-center justify-center shrink-0">
            {currentItem.icon}
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-white truncate">
              {currentItem.label}
            </div>
            <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
              {currentCount} {currentCount === 1 ? 'routine' : 'routines'} available
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
            {currentCount}
          </span>
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-emerald-400' : 'group-hover:text-slate-200'}`} />
        </div>
      </button>

      {/* Dropdown Menu Popover */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 z-40 bg-[#091811]/95 backdrop-blur-xl border border-emerald-900/60 rounded-2xl shadow-2xl p-1.5 space-y-1 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[65vh] overflow-y-auto no-scrollbar">
          <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-300/80 border-b border-emerald-950/80 mb-1 flex items-center justify-between">
            <span>Filter By Intention</span>
            <span>{outcomes.length} Categories</span>
          </div>

          {outcomes.map(item => {
            const isSelected = selectedOutcome === item.id;
            const count = countMap[item.id] || 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectOutcome(item.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-all ${
                  isSelected
                    ? 'bg-emerald-950/70 border border-emerald-500/60 text-white shadow-sm'
                    : 'hover:bg-emerald-950/30 border border-transparent text-slate-300 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isSelected ? 'bg-emerald-500/20' : 'bg-slate-900/80 border border-slate-800'}`}>
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-medium text-white truncate flex items-center gap-1.5">
                      <span>{item.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </div>
                    <div className="text-[10px] text-slate-400 line-clamp-1 leading-tight">
                      {item.desc}
                    </div>
                  </div>
                </div>

                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                  isSelected
                    ? 'bg-emerald-600 text-white font-bold'
                    : 'bg-[#0d2217] border border-emerald-950 text-slate-400'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
