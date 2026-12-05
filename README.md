# Dhyaan Mudra

An offline-first, procedurally synthesized breathwork sanctuary for deep calm, heart-rate variability (HRV) coherence, CO₂ tolerance conditioning, and focused awareness.

Dhyaan Mudra runs 100% locally in your browser as an installable Progressive Web App (PWA) with zero audio downloads required, while offering optional cloud synchronization via Firebase Auth & Firestore.

---

## Core Capabilities

### Guided Protocols & Multi-Stage Breathwork Stacks
- **Curated Protocol Library**: Clinical and traditional cadences across *Everyday Essentials*, *Calm & Sleep Wind-Down*, *Energy & Oxygenation*, and *Personal Custom Rhythms*—including Box Breathing (4·4·4·4), Resonance / Coherent Breathing (5.5·5.5), 4-7-8 Relaxing Breath, Physiological Sigh, Nadi Shodhana, Triangle Breathing, Breath of Fire, Cyclic Hyperventilation, and Kapalbhati.
- **Gentle Safety Filter**: One-toggle filter hiding high-intensity protocols for beginners, bedtime sessions, or sensitive practitioners.
- **Session Stacks & Flow Builder**: Pre-ordered 2-to-5 stage breathwork journeys with soft transition chimes, plus a custom stack builder.
- **Mood-to-Protocol Recommender**: State-aware protocol matching based on how you feel, desired shift, and physical context (e.g., full stomach or nasal congestion).
- **Custom Pattern Studio**: Design patterns with **0.5-second step precision**, micro-inhale top-offs, phase reordering, or clone and adapt any built-in preset.

### Audio-Reactive Visualizers & Procedural Web Audio
- **Visualizers**: Switch between the **Audio-Reactive Fluid Orb** (responding smoothly to live audio amplitude bands with organic wave crests and randomized alternating drift) and **Concentric Zen Rings**, plus an Auto-Ramp Pace Ladder (+0.5s exhale/hold progression every 2 cycles) and customizable **Prep Countdown** (0s–10s).
- **Procedural Sound Engine** *(zero external audio files)*:
  - **Phase Transition Chimes**: Singing Bowl (432 Hz · 4 Hz Theta), Zen Bell (528–852 Hz), Warm Analog Synth, or Off.
  - **Organic Airflow Biofeedback**: Filtered pink-noise synthesis pacing nasal inhales and slow exhales.
  - **Ambient Soundscapes**: Procedural Brown Noise (<280 Hz bass blanket) and 0.1 Hz tidal Ocean Surge with independent volume control.
  - **Somatic Frequencies & True Stereo Binaural Mode**: Continuous 432 Hz, 528 Hz, and 396 Hz harmonic drones with headphone L/R binaural entrainment (plus speaker-safe mono mode).
  - **Spoken Voice Guidance**: Client-side speech synthesis (`Female` / `Male` profiles) for eyes-closed practice.
  - **Detailed Sound Guides**: Every sound and tool includes an inline `?`/`i` guide detailing physiological benefits and ideal use cases.

### Respiratory Tracking, Check-Ins & Insights
- **Pre/Post State Check-Ins**: Optional **1-to-5 star** check-ins across *Calm*, *Focus*, and *Energized* dimensions, plus quick **Same** and **Worse** buttons for honest biofeedback, with celebratory **confetti** on session completion.
- **BOLT & Max Hold Respiratory Lab**: Standardized CO₂-tolerance (BOLT) and comfortable Max Breath-Hold stopwatch benchmarks calibrated against age, sex, and fitness norms—featuring `[Space]` start/stop keyboard control and trend charting.
- **Insights & Milestones**: 30-day trend bars, daily mindful-minute goal ring, optional **1-per-week Streak Grace Day**, protocol effectiveness rankings ("What Works Best for You"), and respiratory milestones.
- **Offline Persistence & Portability**: Local IndexedDB + `localStorage` backup, JSON full Export/Import portability, screen Wake Lock, mobile haptics, and optional Firebase Cloud Sync.

---

## Keyboard Shortcuts

| Context | Key | Action |
| :--- | :--- | :--- |
| Practice Stage | `Space` | Play / Pause breathwork session |
| Practice Stage | `R` | Reset current session |
| Anywhere | `F` (`Esc` to exit) | Toggle Full-Screen Practice Mode |
| Anywhere | `M` | Mute / Unmute audio engine |
| Practice Stage | `[` / `]` | Collapse / Expand Explore Library & Controls panels |
| Practice Stage | `←` / `→` | Cycle through available breathwork protocols |
| Breath Hold Lab | `Space` | Start / Stop hold timer |

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Motion
- **Build & PWA**: Vite 8, `vite-plugin-pwa` (Workbox offline asset caching & install prompt)
- **Audio & Feedback**: Web Audio API (`AudioContext` + `AnalyserNode`), Web Speech Synthesis API, Screen Wake Lock API, Navigator Vibration API
- **Persistence & Sync**: IndexedDB, `localStorage`, optional Firebase Authentication & Cloud Firestore
- **Testing**: Vitest

---

## Getting Started

### Prerequisites
- **Node.js** 20+ and **npm**

### Installation & Local Development

```bash
npm install
npm run dev
```

The development server starts on `http://localhost:3000`.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npm test` | Run Vitest unit test suite |

### Optional Firebase Configuration
The app works out of the box in **Offline Guest Mode** using local browser storage. To enable optional Google/Email sign-in and Firestore cross-device sync, configure `firebase-applet-config.json` with your Firebase web project credentials and deploy `firestore.rules`. See `.env.example` for optional environment variables (`DISABLE_HMR`, `FIREBASE_API_KEY`).
