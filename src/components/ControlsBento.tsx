import React, { useState } from 'react';
import {
  Music, Sliders, Database, Sun, Moon, Play, Radio, Waves, Wind,
  Vibrate, Monitor, ShieldAlert, Timer, Download, Upload, Trash2, Mic, Volume2,
  Headphones, TrendingUp, Target, ShieldCheck, CircleDot, Orbit
} from 'lucide-react';
import {
  AppSettings, AudioGuidanceType, AmbientSoundType, VisualizerMode,
  SomaticFrequencyType, VoiceGuidanceMode, Technique, FeatureGuideId
} from '../types/breathwork';
import { audioEngine } from '../audio/audioEngine';
import { voiceEngine } from '../audio/voiceGuidanceEngine';
import { downloadSanctuaryBackup, importDataFromJSON, wipeAllDataAndReset } from '../utils/storage';
import { BentoSection } from './BentoSection';
import { PWAInstallButton } from './PWAInstallButton';
import { InfoTriggerButton } from './FeatureInfoModal';

interface ControlsBentoProps {
  settings: AppSettings;
  technique: Technique;
  isRunning: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onOpenFeatureInfo: (id: FeatureGuideId) => void;
  onDataResetOrImported?: () => void;
}

export const ControlsBento: React.FC<ControlsBentoProps> = ({
  settings,
  technique,
  isRunning,
  onUpdateSettings,
  onOpenFeatureInfo,
  onDataResetOrImported,
}) => {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    atmosphere: true,
    voice: true,
    sound: true,
    mechanics: false,
    data: false,
  });

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const toggle = (key: string) =>
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));

  const handleSelectVoice = (mode: VoiceGuidanceMode) => {
    audioEngine.ensureRunning();
    onUpdateSettings({ voiceGuidance: mode });
    if (mode === 'female' || mode === 'male') {
      voiceEngine.previewVoice(mode, {
        target: technique.target,
        volume: settings.voiceVolume,
      });
    } else {
      voiceEngine.cancelSpeech();
    }
  };

  const handleExport = () => {
    downloadSanctuaryBackup();
    setStatusMsg('Backup downloaded.');
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      const success = importDataFromJSON(content);
      if (success) {
        setStatusMsg('Sanctuary restored successfully.');
        if (onDataResetOrImported) {
          onDataResetOrImported();
        }
      } else {
        setStatusMsg('Invalid backup file. Please verify JSON format.');
      }
      setTimeout(() => setStatusMsg(null), 3500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmWipe = () => {
    wipeAllDataAndReset();
    setConfirmReset(false);
    setStatusMsg('Local sanctuary data cleared.');
    if (onDataResetOrImported) {
      onDataResetOrImported();
    }
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const activeVoiceLabel =
    settings.voiceGuidance === 'none'
      ? 'Off'
      : settings.voiceGuidance === 'female'
        ? 'Female Voice'
        : 'Male Voice';

  return (
    <div className="space-y-2 sm:space-y-3">
      {/* 1. Live Voice Instructions */}
      <BentoSection
        id="ctrl-voice"
        title="Live Voice Instructions"
        subtitle={activeVoiceLabel}
        icon={<Mic className="w-4 h-4" />}
        isOpen={openSections.voice}
        onToggle={() => toggle('voice')}
        rightSlot={<InfoTriggerButton guideId="voice-guidance" onOpen={onOpenFeatureInfo} size="xs" />}
      >
        <div className="space-y-2.5 sm:space-y-3 pt-1.5 sm:pt-2">
          <div>
            <div className="text-[11px] sm:text-xs font-medium text-[var(--ink-secondary)] mb-1 sm:mb-1.5">
              Spoken Guidance Voice
            </div>
            <div className="grid grid-cols-3 gap-1 sm:gap-1.5 p-1 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
              {(
                [
                  { id: 'none', label: 'Off' },
                  { id: 'female', label: 'Female' },
                  { id: 'male', label: 'Male' },
                ] as { id: VoiceGuidanceMode; label: string }[]
              ).map(opt => {
                const active = settings.voiceGuidance === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectVoice(opt.id)}
                    className={`min-h-[32px] sm:min-h-[36px] py-1 sm:py-1.5 px-2 rounded-lg text-[11px] sm:text-xs font-medium transition-all ${
                      active
                        ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bento-accordion" data-open={settings.voiceGuidance !== 'none'}>
            <div className="bento-accordion-inner">
              <div className="p-3 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--ink-primary)]">
                      {settings.voiceGuidance === 'female' ? 'Female Guide' : 'Male Guide'}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] truncate">
                      {voiceEngine.getVoiceStatusLabel(settings.voiceGuidance === 'female')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.ensureRunning();
                      voiceEngine.previewVoice(
                        settings.voiceGuidance === 'male' ? 'male' : 'female',
                        {
                          target: technique.target,
                          volume: settings.voiceVolume,
                        }
                      );
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 shrink-0 shadow-[var(--shadow-cta)]"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Test Voice</span>
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[var(--ink-secondary)]">
                    <span className="flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>Voice Volume</span>
                    </span>
                    <span className="font-mono tabular-nums text-[var(--ink-primary)]">
                      {Math.round(settings.voiceVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    aria-label="Voice volume"
                    value={settings.voiceVolume}
                    onChange={e => onUpdateSettings({ voiceVolume: parseFloat(e.target.value) })}
                    className="w-full accent-[var(--accent)] h-1.5 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </BentoSection>

      {/* 2. Acoustic Chimes & Soundscape */}
      <BentoSection
        id="ctrl-sound"
        title="Chimes & Soundscape"
        subtitle={settings.audioGuidance === 'silent' ? 'Chimes off' : settings.audioGuidance.replace('-', ' ')}
        icon={<Music className="w-4 h-4" />}
        isOpen={openSections.sound}
        onToggle={() => toggle('sound')}
      >
        <div className="space-y-2.5 sm:space-y-3.5 pt-1.5 sm:pt-2">
          <div>
            <div className="flex items-center justify-between mb-1 sm:mb-1.5">
              <span className="text-[11px] sm:text-xs font-medium text-[var(--ink-secondary)]">
                Phase Transition Chime
              </span>
              <InfoTriggerButton guideId="phase-chimes" onOpen={onOpenFeatureInfo} size="xs" />
            </div>
            <div className="grid grid-cols-2 gap-1 sm:gap-1.5">
              {[
                { id: 'singing-bowl', label: 'Singing Bowl' },
                { id: 'zen-bell', label: 'Zen Bell' },
                { id: 'synth-hum', label: 'Warm Synth' },
                { id: 'silent', label: 'Off' },
              ].map(opt => {
                const active = settings.audioGuidance === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ audioGuidance: opt.id as AudioGuidanceType })}
                    className={`min-h-[32px] sm:min-h-[36px] py-1 sm:py-1.5 px-2 sm:px-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium border transition-all text-center ${
                      active
                        ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold shadow-[var(--shadow-card)]'
                        : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Airflow Biofeedback */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center gap-2 min-w-0">
              <Wind className="w-4 h-4 text-[var(--teal)] shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-medium text-[var(--ink-primary)]">Airflow Biofeedback</span>
                  <InfoTriggerButton guideId="airflow-biofeedback" onOpen={onOpenFeatureInfo} size="xs" />
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">Subtle breath texture for eyes-closed practice</div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.airflowBiofeedback}
              aria-label="Toggle airflow biofeedback"
              onClick={() => onUpdateSettings({ airflowBiofeedback: !settings.airflowBiofeedback })}
              className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                settings.airflowBiofeedback ? 'bg-[var(--accent)]' : 'bg-[var(--surface-subtle)] border border-[var(--border-hairline)]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-apple ${
                  settings.airflowBiofeedback ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Ambient Soundscape */}
          <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                <Waves className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>Ambient Soundscape</span>
                <InfoTriggerButton guideId="ambient-soundscape" onOpen={onOpenFeatureInfo} size="xs" />
              </span>
              <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                {settings.ambientSound === 'none' ? 'Off' : `${Math.round(settings.ambientVolume * 100)}%`}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'none', label: 'Off' },
                { id: 'brown-noise', label: 'Brown Noise' },
                { id: 'ocean-surge', label: 'Ocean' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ ambientSound: opt.id as AmbientSoundType })}
                  className={`min-h-[34px] py-1.5 px-2 rounded-xl text-xs font-medium border transition-all ${
                    settings.ambientSound === opt.id
                      ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold shadow-[var(--shadow-card)]'
                      : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="bento-accordion" data-open={settings.ambientSound !== 'none'}>
              <div className="bento-accordion-inner pt-1">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  aria-label="Ambient volume"
                  value={settings.ambientVolume}
                  onChange={e => onUpdateSettings({ ambientVolume: parseFloat(e.target.value) })}
                  className="w-full accent-[var(--accent)] h-1.5 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Somatic Frequency (uses 1.8s preview when paused; continuous playback owned by useBreathSession) */}
          <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                <Radio className="w-4 h-4 text-[var(--contrast)] shrink-0" />
                <span>Somatic Frequency</span>
                <InfoTriggerButton guideId="somatic-frequency" onOpen={onOpenFeatureInfo} size="xs" />
              </span>
              <span className="font-mono tabular-nums text-[var(--ink-muted)] uppercase">
                {settings.somaticFrequency === 'none' ? 'Off' : settings.somaticFrequency}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'none', label: 'Off' },
                { id: '432hz', label: '432 Hz' },
                { id: '528hz', label: '528 Hz' },
                { id: '396hz', label: '396 Hz' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const nextFreq = opt.id as SomaticFrequencyType;
                    onUpdateSettings({ somaticFrequency: nextFreq });
                    if (!isRunning) {
                      audioEngine.previewSomaticFrequency(nextFreq, settings.somaticFrequencyVolume);
                    }
                  }}
                  className={`min-h-[34px] py-1.5 px-1 rounded-xl text-xs font-medium border transition-all ${
                    settings.somaticFrequency === opt.id
                      ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold shadow-[var(--shadow-card)]'
                      : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="bento-accordion" data-open={settings.somaticFrequency !== 'none'}>
              <div className="bento-accordion-inner pt-1">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  aria-label="Somatic frequency volume"
                  value={settings.somaticFrequencyVolume}
                  onChange={e => {
                    const vol = parseFloat(e.target.value);
                    onUpdateSettings({ somaticFrequencyVolume: vol });
                    audioEngine.setSomaticFrequencyVolume(vol);
                  }}
                  className="w-full accent-[var(--contrast)] h-1.5 cursor-pointer"
                />
              </div>
            </div>

            {/* True Stereo Binaural Panning */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <div className="flex items-center gap-2 min-w-0">
                <Headphones className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-medium text-[var(--ink-primary)]">True Stereo Binaural</span>
                    <InfoTriggerButton guideId="stereo-binaural" onOpen={onOpenFeatureInfo} size="xs" />
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">Spatial L/R headphones split (off = speaker mono)</div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.stereoBinauralEnabled}
                aria-label="Toggle true stereo binaural split"
                onClick={() => onUpdateSettings({ stereoBinauralEnabled: !settings.stereoBinauralEnabled })}
                className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                  settings.stereoBinauralEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--surface-subtle)] border border-[var(--border-hairline)]'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-apple ${
                    settings.stereoBinauralEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </BentoSection>

      {/* 3. Theme & Visualizer Geometry */}
      <BentoSection
        id="ctrl-atmosphere"
        title="Atmosphere & Visualizer"
        subtitle={`${settings.themeMode === 'dark' ? 'Botanical Dark' : 'Sage Daylight'} · ${settings.visualizerMode === 'fluid-orb' ? 'Orb' : 'Rings'}`}
        icon={settings.themeMode === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        isOpen={openSections.atmosphere}
        onToggle={() => toggle('atmosphere')}
      >
        <div className="space-y-2.5 sm:space-y-3 pt-1.5 sm:pt-2">
          <div>
            <div className="text-[11px] sm:text-xs font-medium text-[var(--ink-secondary)] mb-1 sm:mb-1.5">
              Color Theme
            </div>
            <div className="grid grid-cols-2 gap-1 sm:gap-1.5 p-1 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ themeMode: 'dark' })}
                className={`min-h-[32px] sm:min-h-[36px] py-1 sm:py-1.5 px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                  settings.themeMode === 'dark'
                    ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)] font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Botanical Dark</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ themeMode: 'light' })}
                className={`min-h-[32px] sm:min-h-[36px] py-1 sm:py-1.5 px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                  settings.themeMode === 'light'
                    ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)] font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-[var(--contrast)]" />
                <span>Sage Daylight</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between mb-1 sm:mb-1.5">
              <span className="text-[11px] sm:text-xs font-medium text-[var(--ink-secondary)]">
                Visualizer Geometry
              </span>
              <InfoTriggerButton guideId="visualizer-geometry" onOpen={onOpenFeatureInfo} size="xs" />
            </div>
            <div className="grid grid-cols-2 gap-1 sm:gap-1.5 p-1 rounded-xl bg-[var(--surface-subtle)] shadow-[var(--shadow-inset)]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ visualizerMode: 'fluid-orb' as VisualizerMode })}
                className={`min-h-[32px] sm:min-h-[36px] py-1 sm:py-1.5 px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                  settings.visualizerMode === 'fluid-orb'
                    ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)] font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <CircleDot className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Fluid Orb</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ visualizerMode: 'minimal-rings' as VisualizerMode })}
                className={`min-h-[32px] sm:min-h-[36px] py-1 sm:py-1.5 px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                  settings.visualizerMode === 'minimal-rings'
                    ? 'bg-[var(--surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)] font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Orbit className="w-3.5 h-3.5 text-[var(--teal)]" />
                <span>Zen Rings</span>
              </button>
            </div>
          </div>
        </div>
      </BentoSection>

      {/* 4. Session Mechanics */}
      <BentoSection
        id="ctrl-mechanics"
        title="Practice Mechanics"
        subtitle={`${settings.prepDuration}s prep · ${settings.safetyFilter ? 'Safety on' : 'All intensities'}`}
        icon={<Sliders className="w-4 h-4" />}
        isOpen={openSections.mechanics}
        onToggle={() => toggle('mechanics')}
      >
        <div className="space-y-3 pt-2">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                <Timer className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>Preparation Countdown</span>
                <InfoTriggerButton guideId="prep-countdown" onOpen={onOpenFeatureInfo} size="xs" />
              </span>
              <span className="font-mono tabular-nums text-[var(--accent-ink)]">
                {settings.prepDuration === 0 ? 'Off' : `${settings.prepDuration}s`}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 3, 5, 10].map(sec => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onUpdateSettings({ prepDuration: sec, prepCountdown: sec > 0 })}
                  className={`min-h-[34px] py-1 rounded-xl text-xs font-mono tabular-nums border transition ${
                    settings.prepDuration === sec
                      ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold shadow-[var(--shadow-card)]'
                      : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {sec === 0 ? 'Off' : `${sec}s`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
              <Vibrate className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <span>Haptic Pulses</span>
              <InfoTriggerButton guideId="haptics-wakelock" onOpen={onOpenFeatureInfo} size="xs" />
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hapticsEnabled}
              aria-label="Toggle haptic pulses"
              onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
              className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                settings.hapticsEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--surface-subtle)] border border-[var(--border-hairline)]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-apple ${
                  settings.hapticsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
              <Monitor className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <span>Prevent Screen Sleep</span>
              <InfoTriggerButton guideId="haptics-wakelock" onOpen={onOpenFeatureInfo} size="xs" />
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.wakeLockEnabled}
              aria-label="Toggle screen wake lock"
              onClick={() => onUpdateSettings({ wakeLockEnabled: !settings.wakeLockEnabled })}
              className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                settings.wakeLockEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--surface-subtle)] border border-[var(--border-hairline)]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-apple ${
                  settings.wakeLockEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                <TrendingUp className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>Auto-Ramp Pace Ladder</span>
                <InfoTriggerButton guideId="auto-ramp" onOpen={onOpenFeatureInfo} size="xs" />
              </div>
              <p className="text-[11px] text-[var(--ink-muted)] pl-6">
                Gently adds +0.5s exhale &amp; holds every 2 cycles
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoRampEnabled}
              aria-label="Toggle auto-ramp pace ladder"
              onClick={() => onUpdateSettings({ autoRampEnabled: !settings.autoRampEnabled })}
              className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                settings.autoRampEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--surface-subtle)] border border-[var(--border-hairline)]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-apple ${
                  settings.autoRampEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                <Target className="w-3.5 h-3.5 text-[var(--teal)] shrink-0" />
                <span>Daily Practice Goal</span>
                <InfoTriggerButton guideId="daily-goal-grace" onOpen={onOpenFeatureInfo} size="xs" />
              </span>
              <span className="font-mono tabular-nums text-[var(--accent-ink)]">
                {settings.dailyGoalMinutes}m / day
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[5, 10, 15, 20, 30].map(mins => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onUpdateSettings({ dailyGoalMinutes: mins })}
                  className={`min-h-[32px] py-1 rounded-xl text-xs font-mono tabular-nums border transition ${
                    settings.dailyGoalMinutes === mins
                      ? 'bg-[var(--surface-active)] border-[var(--border-strong)] text-[var(--accent-ink)] font-semibold shadow-[var(--shadow-card)]'
                      : 'bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                <ShieldCheck className="w-4 h-4 text-[var(--teal)] shrink-0" />
                <span>Weekly Streak Grace Day</span>
                <InfoTriggerButton guideId="daily-goal-grace" onOpen={onOpenFeatureInfo} size="xs" />
              </div>
              <p className="text-[11px] text-[var(--ink-muted)] pl-6">
                Protect streak across 1 rest day per week
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.graceDayEnabled}
              aria-label="Toggle weekly streak grace day"
              onClick={() => onUpdateSettings({ graceDayEnabled: !settings.graceDayEnabled })}
              className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                settings.graceDayEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--surface-subtle)] border border-[var(--border-hairline)]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-apple ${
                  settings.graceDayEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                <ShieldAlert className="w-4 h-4 text-[var(--contrast)] shrink-0" />
                <span>Gentle Safety Filter</span>
                <InfoTriggerButton guideId="safety-filter" onOpen={onOpenFeatureInfo} size="xs" />
              </div>
              <p className="text-[11px] text-[var(--ink-muted)] pl-6">
                Hide intense breathwork techniques
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.safetyFilter}
              aria-label="Toggle gentle safety filter"
              onClick={() => onUpdateSettings({ safetyFilter: !settings.safetyFilter })}
              className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                settings.safetyFilter ? 'bg-[var(--accent)]' : 'bg-[var(--surface-subtle)] border border-[var(--border-hairline)]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-apple ${
                  settings.safetyFilter ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </BentoSection>

      {/* 5. Data & App */}
      <BentoSection
        id="ctrl-data"
        title="Data & App"
        subtitle="Backup, restore, or install offline app"
        icon={<Database className="w-4 h-4" />}
        isOpen={openSections.data}
        onToggle={() => toggle('data')}
      >
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--canvas-elevated)] border border-[var(--border-hairline)]">
            <span className="text-xs font-medium text-[var(--ink-primary)]">Offline App</span>
            <PWAInstallButton compact />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="min-h-[38px] py-2 px-3 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] shadow-[var(--shadow-card)] text-xs font-medium text-[var(--ink-primary)] flex items-center justify-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Export JSON</span>
            </button>
            <label className="min-h-[38px] py-2 px-3 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-active)] shadow-[var(--shadow-card)] text-xs font-medium text-[var(--ink-primary)] flex items-center justify-center gap-1.5 transition cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Restore JSON</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          </div>

          {statusMsg && (
            <p className="text-xs text-[var(--accent-ink)] text-center font-medium">
              {statusMsg}
            </p>
          )}

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2 text-xs font-medium text-rose-500 hover:text-rose-400 flex items-center justify-center gap-1.5 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Local Sanctuary Data</span>
            </button>
          ) : (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2">
              <p className="text-xs text-[var(--ink-primary)] text-center">
                Clear all local sessions, custom rhythms, and preferences?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="py-1.5 rounded-lg bg-[var(--surface)] text-xs font-medium text-[var(--ink-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmWipe}
                  className="py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </BentoSection>
    </div>
  );
};
