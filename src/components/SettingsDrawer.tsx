import React, { useState } from 'react';
import { 
  X, Volume2, Waves, Vibrate, Eye, Moon, Sun, Monitor, Timer, ShieldAlert,
  Sliders, Music, Sparkles, Check, Play, Radio, Wind
} from 'lucide-react';
import { 
  AppSettings, AudioGuidanceType, AmbientSoundType, VisualizerMode, ThemeMode,
  SomaticFrequencyType, VoicePacingType
} from '../types/breathwork';
import { voiceEngine } from '../audio/voiceGuidanceEngine';
import { audioEngine } from '../audio/audioEngine';
import { exportAllDataAsJSON, importDataFromJSON, wipeAllDataAndReset } from '../utils/storage';

interface SettingsDrawerProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onClose: () => void;
  onOpenStats: () => void;
  onOpenPatternStudio?: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  settings,
  onUpdateSettings,
  onClose,
  onOpenStats,
  onOpenPatternStudio,
}) => {
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleExport = () => {
    const jsonStr = exportAllDataAsJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dhyaan-mudra-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = importDataFromJSON(content);
      if (success) {
        setImportStatus('Sanctuary restored successfully! Reloading...');
        setTimeout(() => window.location.reload(), 1200);
      } else {
        setImportStatus('Invalid backup file. Please verify JSON format.');
      }
    };
    reader.readAsText(file);
  };

  const handleWipe = () => {
    if (window.confirm('Are you sure you want to wipe all local sessions, custom routines, and preferences?')) {
      wipeAllDataAndReset();
      window.location.reload();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md h-full bg-[#08150f] border-l border-emerald-950 text-slate-200 p-6 flex flex-col justify-between overflow-y-auto no-scrollbar shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-emerald-950">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Experience Settings</h2>
                <p className="text-xs text-slate-400 font-mono">Sensory, visual &amp; somatic guidance</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 rounded-full bg-[#0d2217] text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Audio Guidance Selector */}
          <div className="space-y-2.5">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-white font-medium">
                <Volume2 className="w-4 h-4 text-emerald-400" />
                Phase Guidance Audio
              </span>
              <span className="text-[10px] text-emerald-300 font-mono capitalize">
                {settings.audioGuidance.replace('-', ' ')}
              </span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'singing-bowl', label: 'Tibetan Singing Bowl' },
                { id: 'zen-bell', label: 'Zen Meditation Bell' },
                { id: 'synth-hum', label: 'Warm Analog Synth' },
                { id: 'voice-female', label: '🎙️ Serene Guide (F)' },
                { id: 'voice-male', label: '🎙️ Sage Guide (M)' },
                { id: 'silent', label: 'Silent Mode' },
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => onUpdateSettings({ audioGuidance: opt.id as AudioGuidanceType })}
                  className={`p-2.5 rounded-xl text-xs font-medium text-left transition flex items-center justify-between ${
                    settings.audioGuidance === opt.id
                      ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-sm shadow-emerald-950/30'
                      : 'bg-[#0d2217] border border-emerald-950/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {settings.audioGuidance === opt.id && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                </button>
              ))}
            </div>

            {/* Voice Guidance Pro Controls (when a voice guide is active) */}
            {(settings.audioGuidance === 'voice-female' || settings.audioGuidance === 'voice-male') && (
              <div className="p-3 rounded-2xl bg-[#06120c] border border-emerald-950 space-y-3 mt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white font-medium flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    Adaptive Voice Prosody
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      voiceEngine.previewVoice(
                        settings.audioGuidance as 'voice-female' | 'voice-male',
                        { pacing: settings.voicePacing, volume: settings.voiceVolume }
                      );
                    }}
                    className="py-1 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-[11px] font-medium text-emerald-300 hover:text-white transition flex items-center gap-1 active:scale-95"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Test Voice</span>
                  </button>
                </div>

                {/* Voice Pacing */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Pacing Cadence</span>
                    <span className="text-emerald-400 font-mono capitalize">{settings.voicePacing}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'soothing', label: 'Soothing (0.84x)' },
                      { id: 'natural', label: 'Natural (0.92x)' },
                      { id: 'crisp', label: 'Crisp (1.04x)' },
                    ].map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onUpdateSettings({ voicePacing: p.id as VoicePacingType })}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-medium text-center transition ${
                          settings.voicePacing === p.id
                            ? 'bg-emerald-900/60 border border-emerald-400 text-white font-semibold'
                            : 'bg-[#0d2217] border border-emerald-950 text-slate-400 hover:text-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Voice Volume */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Spoken Cue Volume</span>
                    <span className="font-mono text-emerald-400">{Math.round(settings.voiceVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings.voiceVolume}
                    onChange={e => onUpdateSettings({ voiceVolume: parseFloat(e.target.value) })}
                    className="w-full accent-emerald-500 h-1.5 bg-slate-900 rounded-lg cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Somatic Frequency Tuning (432 Hz, 528 Hz, 396 Hz) */}
          <div className="space-y-2.5 pt-2 border-t border-emerald-950/60">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-white font-medium">
                <Radio className="w-4 h-4 text-emerald-400" />
                Somatic Frequency Tuning
              </span>
              <span className="text-[10px] text-emerald-300 font-mono uppercase">
                {settings.somaticFrequency === 'none' ? 'Off' : settings.somaticFrequency}
              </span>
            </label>
            <p className="text-[11px] text-slate-400">
              Procedural harmonic healing tone layered beneath your breathwork
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'none', label: 'Off', desc: 'No frequency bed' },
                { id: '432hz', label: '432 Hz', desc: 'Natural Harmonic & 4Hz Theta' },
                { id: '528hz', label: '528 Hz', desc: 'Restorative Miracle Tone' },
                { id: '396hz', label: '396 Hz', desc: 'Grounding Earth Resonance' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ somaticFrequency: opt.id as SomaticFrequencyType });
                    audioEngine.setSomaticFrequency(opt.id as SomaticFrequencyType, settings.somaticFrequencyVolume);
                  }}
                  className={`p-2.5 rounded-xl text-left transition flex flex-col justify-between ${
                    settings.somaticFrequency === opt.id
                      ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-sm'
                      : 'bg-[#0d2217] border border-emerald-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-medium">{opt.label}</span>
                    {settings.somaticFrequency === opt.id && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                  </div>
                  <span className="text-[10px] text-slate-400 font-normal mt-0.5">{opt.desc}</span>
                </button>
              ))}
            </div>

            {settings.somaticFrequency !== 'none' && (
              <div className="pt-2 space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                  <span>Frequency Volume</span>
                  <span className="text-emerald-400">{Math.round(settings.somaticFrequencyVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.somaticFrequencyVolume}
                  onChange={e => {
                    const vol = parseFloat(e.target.value);
                    onUpdateSettings({ somaticFrequencyVolume: vol });
                    audioEngine.setSomaticFrequencyVolume(vol);
                  }}
                  className="w-full accent-emerald-500 h-1.5 bg-slate-900 rounded-lg cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Organic Airflow Textural Biofeedback */}
          <div className="space-y-2.5 pt-2 border-t border-emerald-950/60">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 text-white font-medium">
                <Wind className="w-4 h-4 text-emerald-400" />
                Airflow Textural Biofeedback
              </label>
              <button
                type="button"
                onClick={() => onUpdateSettings({ airflowBiofeedback: !settings.airflowBiofeedback })}
                className={`py-1 px-3 rounded-full text-xs font-medium transition ${
                  settings.airflowBiofeedback
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                }`}
              >
                {settings.airflowBiofeedback ? 'Enabled' : 'Disabled'}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Synthesizes subtle nasal inhale rush and gentle mouth exhale sighs. Designed for closed-eyes somatic practice so you feel every micro-phase shift intuitively.
            </p>
          </div>

          {/* Ambient Soundscapes */}
          <div className="space-y-2.5 pt-2 border-t border-emerald-950/60">
            <label className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-white font-medium">
                <Waves className="w-4 h-4 text-emerald-400" />
                Continuous Soundscape
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {settings.ambientSound === 'none' ? 'Disabled' : `${Math.round(settings.ambientVolume * 100)}% Volume`}
              </span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'none', label: 'None' },
                { id: 'brown-noise', label: 'Brown Noise' },
                { id: 'ocean-surge', label: 'Ocean Surge' },
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => onUpdateSettings({ ambientSound: opt.id as AmbientSoundType })}
                  className={`p-2 rounded-xl text-xs font-medium text-center transition ${
                    settings.ambientSound === opt.id
                      ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold'
                      : 'bg-[#0d2217] border border-emerald-950/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {settings.ambientSound !== 'none' && (
              <div className="pt-2">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.ambientVolume}
                  onChange={e => onUpdateSettings({ ambientVolume: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-500 h-1.5 bg-slate-900 rounded-lg cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Visualizer Mode & Theme Mode */}
          <div className="space-y-3 pt-2 border-t border-emerald-950/60">
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 text-white font-medium">
                <Eye className="w-4 h-4 text-emerald-400" />
                Visualizer Geometry
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'fluid-orb', label: 'Fluid Glowing Orb' },
                  { id: 'minimal-rings', label: 'Minimal Zen Rings' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => onUpdateSettings({ visualizerMode: opt.id as VisualizerMode })}
                    className={`p-2.5 rounded-xl text-xs font-medium text-center transition ${
                      settings.visualizerMode === opt.id
                        ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-sm'
                        : 'bg-[#0d2217] border border-emerald-950/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 text-white font-medium">
                <Moon className="w-4 h-4 text-emerald-400" />
                Display Aura &amp; OLED
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onUpdateSettings({ themeMode: 'reactive' })}
                  className={`p-2.5 rounded-xl text-xs font-medium text-center transition ${
                    settings.themeMode === 'reactive'
                      ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-sm'
                      : 'bg-[#0d2217] border border-emerald-950/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Emerald Glow
                </button>
                <button
                  onClick={() => onUpdateSettings({ themeMode: 'oled' })}
                  className={`p-2.5 rounded-xl text-xs font-medium text-center transition ${
                    settings.themeMode === 'oled'
                      ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-sm'
                      : 'bg-[#0d2217] border border-emerald-950/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  True OLED Black
                </button>
              </div>
            </div>
          </div>

          {/* Toggle Switches */}
          <div className="space-y-3 pt-2 border-t border-emerald-950/60">
            {/* Haptics */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#0d2217]/60 border border-emerald-950">
              <div className="flex items-center gap-2.5">
                <Vibrate className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-medium text-white">Haptic Pulses</div>
                  <div className="text-[11px] text-slate-400">Vibration cues on phase change</div>
                </div>
              </div>
              <button
                onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
                className={`w-11 h-6 rounded-full transition-colors relative ${settings.hapticsEnabled ? 'bg-emerald-600' : 'bg-slate-800'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${settings.hapticsEnabled ? 'left-6' : 'left-1'}`} />
              </button>
            </div>

            {/* Wake Lock */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#0d2217]/60 border border-emerald-950">
              <div className="flex items-center gap-2.5">
                <Monitor className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-medium text-white">Prevent Screen Sleep</div>
                  <div className="text-[11px] text-slate-400">Keep screen awake while practicing</div>
                </div>
              </div>
              <button
                onClick={() => onUpdateSettings({ wakeLockEnabled: !settings.wakeLockEnabled })}
                className={`w-11 h-6 rounded-full transition-colors relative ${settings.wakeLockEnabled ? 'bg-emerald-600' : 'bg-slate-800'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${settings.wakeLockEnabled ? 'left-6' : 'left-1'}`} />
              </button>
            </div>

            {/* Safety Filter */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-[#0d2217]/60 border border-emerald-950">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="text-xs font-medium text-white">Intense Routine Filter</div>
                  <div className="text-[11px] text-slate-400">Hide hyperventilation techniques</div>
                </div>
              </div>
              <button
                onClick={() => onUpdateSettings({ safetyFilter: !settings.safetyFilter })}
                className={`w-11 h-6 rounded-full transition-colors relative ${settings.safetyFilter ? 'bg-emerald-600' : 'bg-slate-800'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${settings.safetyFilter ? 'left-6' : 'left-1'}`} />
              </button>
            </div>

            {/* Prep Buffer */}
            <div className="p-3 rounded-2xl bg-[#0d2217]/60 border border-emerald-950 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Timer className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="text-xs font-medium text-white">Preparation Buffer</div>
                    <div className="text-[11px] text-slate-400">Postural settling time before cycle 1</div>
                  </div>
                </div>
                <span className="font-mono text-xs text-emerald-300 font-bold">{settings.prepDuration}s</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {[0, 3, 5, 10].map(s => (
                  <button
                    key={s}
                    onClick={() => onUpdateSettings({ prepDuration: s, prepCountdown: s > 0 })}
                    className={`py-1 rounded-lg text-xs font-mono transition text-center ${
                      settings.prepDuration === s
                        ? 'bg-emerald-950/80 border border-emerald-500 text-white font-bold'
                        : 'bg-[#0a1b12] border border-emerald-950 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {s === 0 ? 'None' : `${s}s`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Backup / Export / Import */}
          <div className="space-y-2 pt-2 border-t border-emerald-950/60">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-1">
              Data Portability &amp; Local Storage
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleExport}
                className="flex-1 py-2 px-3 rounded-xl bg-[#0d2217] hover:bg-[#122e1f] border border-emerald-950 text-xs text-slate-300 hover:text-white transition"
              >
                Export Backup
              </button>
              <label className="flex-1 py-2 px-3 rounded-xl bg-[#0d2217] hover:bg-[#122e1f] border border-emerald-950 text-xs text-slate-300 hover:text-white transition text-center cursor-pointer">
                Restore Backup
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>
            {importStatus && (
              <p className="text-xs text-emerald-400 font-mono text-center pt-1">{importStatus}</p>
            )}
            <button
              onClick={handleWipe}
              className="w-full py-1.5 text-[11px] text-rose-400 hover:text-rose-300 transition"
            >
              Reset All Local Data
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-emerald-950/60 flex items-center justify-between text-xs text-slate-500 font-mono">
          <span>Dhyaan Mudra · v2.4.0</span>
          <span>100% Offline Capable</span>
        </div>
      </div>
    </div>
  );
};
