import React, { useState } from 'react';
import { 
  Brain, Music, Waves, Volume2, Award, Flame, Clock, 
  PanelRightClose, PanelRightOpen, Keyboard, Info, Check,
  Sliders, Vibrate, Monitor, Timer, ShieldAlert, Moon, Eye,
  Sparkles, ExternalLink, Play, Radio, Wind
} from 'lucide-react';
import { 
  Technique, AppSettings, UserStats, AudioGuidanceType, 
  AmbientSoundType, VisualizerMode, ThemeMode,
  SomaticFrequencyType, VoicePacingType 
} from '../../types/breathwork';
import { voiceEngine } from '../../audio/voiceGuidanceEngine';
import { audioEngine } from '../../audio/audioEngine';
import { getLast14DaysActivity } from '../../utils/storage';

interface DesktopRightPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  technique: Technique;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  stats: UserStats;
  onOpenInfoModal: (tech: Technique) => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export const DesktopRightPanel: React.FC<DesktopRightPanelProps> = ({
  isOpen,
  onToggle,
  technique,
  settings,
  onUpdateSettings,
  stats,
  onOpenInfoModal,
  onOpenStats,
  onOpenSettings,
}) => {
  const [activeTab, setActiveTab] = useState<'settings' | 'habits' | 'science'>('settings');
  const activity14Days = getLast14DaysActivity(stats.history);

  return (
    <aside
      className={`hidden lg:flex flex-col h-full bg-[#06120b]/90 backdrop-blur-xl border-l border-emerald-950/60 transition-all duration-300 ease-in-out relative z-20 shrink-0 ${
        isOpen ? 'w-80 xl:w-92 p-4' : 'w-14 p-2 items-center'
      }`}
    >
      {/* Toggle button on top */}
      <div className={`flex items-center mb-3 w-full ${isOpen ? 'justify-between' : 'justify-center'}`}>
        <button
          onClick={onToggle}
          title={isOpen ? 'Collapse Panel ( ] )' : 'Expand Controls & Settings ( ] )'}
          className="p-1.5 rounded-xl bg-[#0a1a12] border border-emerald-950 text-slate-400 hover:text-white hover:border-emerald-800 transition active:scale-95"
        >
          {isOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
        </button>

        {isOpen ? (
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300/80">
            <Sliders className="w-3.5 h-3.5 text-emerald-400" />
            <span>Controls &amp; Experience</span>
          </div>
        ) : null}
      </div>

      {/* Expanded Content */}
      {isOpen ? (
        <div className="flex-1 flex flex-col min-h-0 space-y-4 overflow-y-auto no-scrollbar pr-0.5">
          {/* Quick Sub-Navigation Pills */}
          <div className="flex rounded-xl bg-[#08150f] p-1 border border-emerald-950/80 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition text-center flex items-center justify-center gap-1.5 ${
                activeTab === 'settings'
                  ? 'bg-emerald-950/80 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3 h-3 text-emerald-400" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('habits')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition text-center flex items-center justify-center gap-1.5 ${
                activeTab === 'habits'
                  ? 'bg-emerald-950/80 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Award className="w-3 h-3 text-amber-400" />
              <span>Habits</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('science')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition text-center flex items-center justify-center gap-1.5 ${
                activeTab === 'science'
                  ? 'bg-emerald-950/80 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Brain className="w-3 h-3 text-teal-400" />
              <span>Science</span>
            </button>
          </div>

          {/* TAB 1: FULL EXPERIENCE SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              {/* Soundscape & Audio Deck */}
              <div className="bg-[#0a1a12]/70 border border-emerald-950/80 rounded-2xl p-3.5 xl:p-4 space-y-3">
                <div className="flex items-center justify-between text-xs xl:text-sm">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <Music className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-emerald-400" />
                    Phase Guidance &amp; Voice
                  </span>
                  <span className="text-[10px] xl:text-xs font-mono text-emerald-300 uppercase">
                    {settings.audioGuidance.replace('-', ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-2 xl:grid-cols-3 gap-1.5">
                  {[
                    { id: 'singing-bowl', label: 'Bowl' },
                    { id: 'zen-bell', label: 'Zen' },
                    { id: 'synth-hum', label: 'Synth' },
                    { id: 'voice-female', label: '🎙️ Serene' },
                    { id: 'voice-male', label: '🎙️ Sage' },
                    { id: 'silent', label: 'Silent' },
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ audioGuidance: opt.id as AudioGuidanceType })}
                      className={`py-1.5 px-2 rounded-xl text-[11px] xl:text-xs font-medium text-center transition ${
                        settings.audioGuidance === opt.id
                          ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-sm'
                          : 'bg-[#0d2217]/60 border border-emerald-950/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Voice Guidance Test & Pacing (when voice selected) */}
                {(settings.audioGuidance === 'voice-female' || settings.audioGuidance === 'voice-male') && (
                  <div className="pt-2 border-t border-emerald-950/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-300 flex items-center gap-1 font-medium">
                        <Sparkles className="w-3 h-3 text-emerald-400" />
                        Adaptive Prosody
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          voiceEngine.previewVoice(
                            settings.audioGuidance as 'voice-female' | 'voice-male',
                            { pacing: settings.voicePacing, target: technique.target, volume: settings.voiceVolume }
                          );
                        }}
                        className="py-0.5 px-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-[10px] text-emerald-300 hover:text-white transition flex items-center gap-1 active:scale-95"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        <span>Test Voice</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: 'soothing', label: 'Soothing' },
                        { id: 'natural', label: 'Natural' },
                        { id: 'crisp', label: 'Crisp' },
                      ].map(p => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onUpdateSettings({ voicePacing: p.id as VoicePacingType })}
                          className={`py-1 px-1 rounded-lg text-[10px] font-medium text-center transition ${
                            settings.voicePacing === p.id
                              ? 'bg-emerald-900/60 border border-emerald-400 text-white font-semibold'
                              : 'bg-[#0d2217]/60 border border-emerald-950/60 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Somatic Frequency Tuning (432Hz, 528Hz, 396Hz) */}
                <div className="pt-2 border-t border-emerald-950/60 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[11px] xl:text-xs text-slate-300 flex items-center gap-1.5 font-medium">
                      <Radio className="w-3 h-3 text-emerald-400" />
                      <span>Somatic Frequency</span>
                    </span>
                    <span className="text-[10px] xl:text-xs font-mono text-emerald-300 uppercase">
                      {settings.somaticFrequency === 'none' ? 'Off' : settings.somaticFrequency}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { id: 'none', label: 'Off' },
                      { id: '432hz', label: '432Hz' },
                      { id: '528hz', label: '528Hz' },
                      { id: '396hz', label: '396Hz' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ somaticFrequency: opt.id as SomaticFrequencyType });
                          audioEngine.setSomaticFrequency(opt.id as SomaticFrequencyType, settings.somaticFrequencyVolume);
                        }}
                        className={`py-1 px-1 rounded-lg text-[10px] xl:text-xs font-medium transition text-center ${
                          settings.somaticFrequency === opt.id
                            ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold'
                            : 'bg-[#0d2217]/60 border border-emerald-950/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {settings.somaticFrequency !== 'none' && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <Radio className="w-3 h-3 text-slate-400 shrink-0" />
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
                <div className="pt-2 border-t border-emerald-950/60 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Wind className="w-3 h-3 text-emerald-400" />
                    <span className="text-[11px] xl:text-xs text-slate-300">Airflow Biofeedback</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ airflowBiofeedback: !settings.airflowBiofeedback })}
                    className={`py-0.5 px-2 rounded-full text-[10px] font-medium transition ${
                      settings.airflowBiofeedback
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-900 text-slate-500 border border-slate-800'
                    }`}
                  >
                    {settings.airflowBiofeedback ? 'On' : 'Off'}
                  </button>
                </div>

                {/* Ambient Sound */}
                <div className="pt-2 border-t border-emerald-950/60">
                  <div className="flex items-center justify-between text-xs xl:text-sm mb-1.5">
                    <span className="text-[11px] xl:text-xs text-slate-300 flex items-center gap-1.5">
                      <Waves className="w-3 h-3 text-emerald-400" />
                      <span>Ambient Soundscape</span>
                    </span>
                    <span className="text-[10px] xl:text-xs font-mono text-slate-400">
                      {settings.ambientSound === 'none' ? 'Off' : `${Math.round(settings.ambientVolume * 100)}%`}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1 mb-2">
                    {[
                      { id: 'none', label: 'Off' },
                      { id: 'brown-noise', label: 'Brown' },
                      { id: 'ocean-surge', label: 'Ocean' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ambientSound: opt.id as AmbientSoundType })}
                        className={`py-1 px-1.5 rounded-lg text-[10px] xl:text-xs font-medium transition text-center ${
                          settings.ambientSound === opt.id
                            ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold'
                            : 'bg-[#0d2217]/60 border border-emerald-950/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {settings.ambientSound !== 'none' && (
                    <div className="flex items-center gap-2">
                      <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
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
              </div>

              {/* Visualizer Mode & Theme */}
              <div className="bg-[#0a1a12]/70 border border-emerald-950/80 rounded-2xl p-3.5 xl:p-4 space-y-3">
                <div className="space-y-1.5">
                  <div className="text-[11px] xl:text-xs font-semibold text-white flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Visualizer Geometry</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'fluid-orb', label: 'Fluid Orb' },
                      { id: 'minimal-rings', label: 'Zen Rings' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ visualizerMode: opt.id as VisualizerMode })}
                        className={`py-1.5 px-2 rounded-xl text-[11px] xl:text-xs font-medium text-center transition ${
                          settings.visualizerMode === opt.id
                            ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-sm'
                            : 'bg-[#0d2217]/60 border border-emerald-950/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-emerald-950/60 space-y-1.5">
                  <div className="text-[11px] xl:text-xs font-semibold text-white flex items-center gap-1.5">
                    <Moon className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Theme Lighting</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ themeMode: 'reactive' })}
                      className={`py-1.5 px-2 rounded-xl text-[11px] xl:text-xs font-medium text-center transition ${
                        settings.themeMode === 'reactive'
                          ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-sm'
                          : 'bg-[#0d2217]/60 border border-emerald-950/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Emerald Glow
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ themeMode: 'oled' })}
                      className={`py-1.5 px-2 rounded-xl text-[11px] xl:text-xs font-medium text-center transition ${
                        settings.themeMode === 'oled'
                          ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold shadow-sm'
                          : 'bg-[#0d2217]/60 border border-emerald-950/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      True OLED Black
                    </button>
                  </div>
                </div>
              </div>

              {/* Toggles (Haptics, Wake Lock, Countdown, Safety) */}
              <div className="bg-[#0a1a12]/70 border border-emerald-950/80 rounded-2xl p-3.5 xl:p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <Vibrate className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Haptic Pulses</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
                    className={`w-9 h-5 rounded-full transition-colors relative ${settings.hapticsEnabled ? 'bg-emerald-600' : 'bg-slate-800'}`}
                  >
                    <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.75 transition-transform ${settings.hapticsEnabled ? 'left-5' : 'left-0.75'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs pt-1 border-t border-emerald-950/60">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <Monitor className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Prevent Sleep</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ wakeLockEnabled: !settings.wakeLockEnabled })}
                    className={`w-9 h-5 rounded-full transition-colors relative ${settings.wakeLockEnabled ? 'bg-emerald-600' : 'bg-slate-800'}`}
                  >
                    <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.75 transition-transform ${settings.wakeLockEnabled ? 'left-5' : 'left-0.75'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs pt-1 border-t border-emerald-950/60">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                    <span>Safety Filter</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ safetyFilter: !settings.safetyFilter })}
                    className={`w-9 h-5 rounded-full transition-colors relative ${settings.safetyFilter ? 'bg-emerald-600' : 'bg-slate-800'}`}
                  >
                    <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.75 transition-transform ${settings.safetyFilter ? 'left-5' : 'left-0.75'}`} />
                  </button>
                </div>

                {/* Prep Buffer */}
                <div className="pt-1 border-t border-emerald-950/60">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="flex items-center gap-1.5 text-slate-200">
                      <Timer className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Prep Countdown</span>
                    </span>
                    <span className="text-[10px] font-mono text-emerald-300">
                      {settings.prepDuration === 0 ? '0s' : `${settings.prepDuration}s`}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { value: 0, label: '0s' },
                      { value: 3, label: '3s' },
                      { value: 5, label: '5s' },
                      { value: 10, label: '10s' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onUpdateSettings({ prepDuration: opt.value, prepCountdown: opt.value > 0 })}
                        className={`py-1 rounded-lg text-[10px] font-mono transition text-center ${
                          settings.prepDuration === opt.value
                            ? 'bg-emerald-950/80 border border-emerald-500 text-white font-semibold'
                            : 'bg-[#0d2217]/60 border border-emerald-950/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Advanced Settings Drawer Link */}
              <button
                type="button"
                onClick={onOpenSettings}
                className="w-full py-2.5 px-3 rounded-xl bg-[#0a1a12] border border-emerald-950 hover:border-emerald-700 text-xs font-medium text-emerald-300 hover:text-emerald-200 flex items-center justify-center gap-1.5 transition active:scale-98"
              >
                <span>Full Settings &amp; Backups Drawer</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* TAB 2: HABITS & SOMATIC TELEMETRY */}
          {activeTab === 'habits' && (
            <div className="space-y-4">
              <div className="bg-[#0a1a12]/70 border border-emerald-950/80 rounded-2xl p-3.5 xl:p-4 space-y-3">
                <div className="flex items-center justify-between text-xs xl:text-sm">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-amber-400" />
                    Practice Habits Log
                  </span>
                  <button
                    onClick={onOpenStats}
                    className="text-[10px] xl:text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                  >
                    <span>Full Log</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-[#0d2217]/80 border border-emerald-950/80 rounded-xl p-2.5 text-center">
                    <div className="flex items-center justify-center gap-1 text-amber-400 mb-0.5">
                      <Flame className="w-4 h-4 fill-amber-400" />
                      <span className="font-mono font-bold text-base xl:text-lg text-white">{stats.currentStreak}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider">Day Streak</div>
                  </div>

                  <div className="bg-[#0d2217]/80 border border-emerald-950/80 rounded-xl p-2.5 text-center">
                    <div className="flex items-center justify-center gap-1 text-emerald-400 mb-0.5">
                      <Clock className="w-4 h-4" />
                      <span className="font-mono font-bold text-base xl:text-lg text-white">{Math.round(stats.totalMinutes)}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider">Mindful Min</div>
                  </div>
                </div>

                {/* 14-day activity mini grid */}
                <div className="pt-1">
                  <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                    14-Day Consistency Track
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {activity14Days.map((item, idx) => {
                      let dotBg = 'bg-[#0d2217] border-emerald-950/80';
                      if (item.count === 1) dotBg = 'bg-emerald-500/50 border-emerald-400/60';
                      else if (item.count >= 2) dotBg = 'bg-emerald-600 border-emerald-300 shadow-sm shadow-emerald-600/40';

                      return (
                        <div
                          key={idx}
                          title={`${item.date}: ${item.count} sessions, ${item.minutes}m`}
                          className={`h-6 rounded-md border flex items-center justify-center text-[10px] font-mono transition-transform hover:scale-110 ${dotBg}`}
                        >
                          {item.count > 0 && <span className="text-white font-bold">{item.count}</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Open Full Telemetry & Milestones Drawer */}
              <button
                type="button"
                onClick={onOpenStats}
                className="w-full py-3 px-3 rounded-xl bg-gradient-to-r from-emerald-950/50 via-emerald-900/30 to-teal-950/40 border border-emerald-500/40 hover:border-emerald-400 text-xs font-semibold text-emerald-200 flex items-center justify-center gap-2 transition active:scale-98 shadow-md"
              >
                <Award className="w-4 h-4 text-amber-400" />
                <span>Open 30-Day Graphs &amp; Badges</span>
              </button>
            </div>
          )}

          {/* TAB 3: BIOLOGICAL MECHANISM & CLINICAL SCIENCE */}
          {activeTab === 'science' && (
            <div className="space-y-4">
              <div className="bg-[#0a1a12]/70 border border-emerald-950/80 rounded-2xl p-3.5 xl:p-4 space-y-2">
                <div className="flex items-center justify-between text-xs xl:text-sm">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <Brain className="w-4 h-4 text-teal-400" />
                    <span>Biological Mechanism</span>
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300 capitalize">
                    {technique.target.replace('-', ' ')}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#0d2217] border border-emerald-950/80 text-xs sm:text-sm leading-relaxed text-slate-200 font-sans">
                  {technique.science}
                </div>
                <button
                  onClick={() => onOpenInfoModal(technique)}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-900/50 text-xs font-medium text-emerald-300 flex items-center justify-center gap-1.5 transition mt-2"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>Enlarge Full Medical Architecture</span>
                </button>
              </div>

              {/* Desktop Keyboard Shortcuts reference */}
              <div className="p-3.5 rounded-2xl bg-[#0a1a12]/50 border border-emerald-950/80">
                <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Keyboard className="w-3.5 h-3.5 text-slate-400" />
                  <span>Keyboard Controls</span>
                </div>
                <div className="space-y-1.5 text-[11px] text-slate-400 font-mono">
                  <div className="flex justify-between">
                    <span>Space</span>
                    <span className="text-slate-300">Play / Pause</span>
                  </div>
                  <div className="flex justify-between">
                    <span>R</span>
                    <span className="text-slate-300">Reset</span>
                  </div>
                  <div className="flex justify-between">
                    <span>[  ]</span>
                    <span className="text-slate-300">Sidebars</span>
                  </div>
                  <div className="flex justify-between">
                    <span>←  →</span>
                    <span className="text-slate-300">Switch Rhythm</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Collapsed Icon Bar */
        <div className="flex-1 flex flex-col items-center justify-between py-2">
          <div className="space-y-3 flex flex-col items-center">
            <button
              onClick={() => {
                onToggle();
                setActiveTab('settings');
              }}
              title="Experience Settings"
              className="w-8 h-8 rounded-xl bg-[#0a1a12] border border-emerald-950 flex items-center justify-center text-emerald-400 hover:text-white hover:border-emerald-800 transition"
            >
              <Sliders className="w-4 h-4" />
            </button>

            <button
              onClick={onOpenStats}
              title="Practice Habits"
              className="w-8 h-8 rounded-xl bg-[#0a1a12] border border-emerald-950 flex items-center justify-center text-amber-400 hover:text-white hover:border-emerald-800 transition"
            >
              <Award className="w-4 h-4" />
            </button>
          </div>
          <div className="text-[9px] font-mono text-slate-500 uppercase [writing-mode:vertical-rl] tracking-widest">
            Controls
          </div>
        </div>
      )}
    </aside>
  );
};
