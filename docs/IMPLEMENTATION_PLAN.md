# Dhyaan Mudra — Comprehensive UI/UX, Developer Architecture & Publishing Handoff Plan

> **Document Status**: Pre-Implementation Blueprint (`PLANNING ONLY` — awaiting explicit user approval before modifying application source files).  
> **Target Audience**: Project Owner (UX/Product Review) & Assigned Implementation Engineer / Coding Agent.  
> **App Identity**: **Dhyaan Mudra** — Offline-first, procedurally synthesized breathwork PWA (React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Web Audio API · IndexedDB · Firebase Auth & Firestore).

---

## Table of Contents

1. [Executive Summary & Scope](#1-executive-summary--scope)
2. [UI/UX Overhaul & Visual Fixes (Screenshot Audit)](#2-uiux-overhaul--visual-fixes-screenshot-audit)
3. [Feature Architecture & Contextual Education System](#3-feature-architecture--contextual-education-system)
4. [Developer Engineering Audit, Bug Fixes & Code Structure](#4-developer-engineering-audit-bug-fixes--code-structure)
5. [Design System Tokens, Elevated 3D Depth & Animations](#5-design-system-tokens-elevated-3d-depth--animations)
6. [Module-by-Module Implementation Map](#6-module-by-module-implementation-map)
7. [Publishing Readiness Checklist (PWA, SEO, Security, QA)](#7-publishing-readiness-checklist-pwa-seo-security-qa)
8. [Verification & Acceptance Protocol](#8-verification--acceptance-protocol)

---

## 1. Executive Summary & Scope

This plan unifies **all** visual, ergonomic, functional, engineering, and pre-launch requirements across the entire Dhyaan Mudra codebase:

1. **Mobile-First Navigation & Responsive Rescue**: Fix clipped/truncated routine titles (`4...` on narrow mobile, left-clipped header bar at `1024px` split-pane), eliminate landscape vertical collisions, and adopt a thumb-friendly mobile navigation pattern within the 15% sticky height budget.
2. **Breath Hold Relocation (`Insights` → `Explore`)**: Move the interactive BOLT / Max Hold test stopwatch and calibration runner out of `InsightsView` into a dedicated assessment modal launched from **Explore**, keeping **Insights** focused purely on progress graphs, KPIs, demographic lung norms, and history logs.
3. **Explore Action Deck Redesign**: Replace the cramped wrapping row (`[Search] [Stacks] [Mood] [+ Custom]`) with a clean full-width search bar above a symmetrical **2×2 Bento Tool Grid** (`Breath Hold Test`, `Stacks`, `Mood Guide`, `Custom Studio`).
4. **Universal `(i)` Feature & Control Education**: Add accessible `(i)` info triggers beside every advanced feature and audio/mechanics setting (what it is, physiological mechanism, best timing/use-case, and when/who should avoid).
5. **Missing Smooth Transitions & Animations**: Animate expansion/collapse inside `PlaylistsModal` (Stacks), `BreathHoldLab` protocol guides, conditional sliders in `ControlsBento`, and pre-session check-in drawers using compositor-friendly CSS Grid accordions (`0fr → 1fr`) and curves.
6. **Profile Chip Arrow Fix + Elevated 3D Tactile Depth**: Fix the non-rotating chevron in `UserAuthChip`, refine recessed/resting/elevated/CTA shadow tokens across both **Botanical Dark** and **Sage Daylight**, and give every modal sculpted depth.
7. **Developer Bug Fixes & Structural Hardening**: Fix IndexedDB delete desync for breath-hold records, resolve idle somatic audio preview vs. playback effect conflict, persist last-used technique across reloads, make SVG chart nodes touch/keyboard accessible, extract `App.tsx` side-pane/zen logic cleanly, and add a top-level React Error Boundary.
8. **Publishing Readiness**: Complete SEO/OpenGraph/JSON-LD metadata, verify PWA manifest/icons/offline caching, run full automated test + lint + production build suites, and verify Firestore rules deployment readiness.

---

## 2. UI/UX Overhaul & Visual Fixes (Screenshot Audit)

### 2.1 Practice Stage Top Bar Truncation & Clipping
- **Observed Defects**:
  - *Mobile Portrait (`<390px`)*: Active routine name crushes to `4...` inside a crowded single-row scrollable pill (`PracticeStage.tsx`).
  - *Compact Desktop / Tablet Split Pane (`~1024px`)*: `4–7–8 Relaxing Breath` is clipped completely off the left edge because `mx-auto` + `overflow-x-auto` overflows inside a ~`354px` center column (`1024px - 340px - 330px`).
- **Engineering Fix**:
  1. Replace the single horizontal scrolling pill in `PracticeStage.tsx` with a **Two-Tier Adaptive Stage Anchor**:
     - **Tier 1 (Primary Routine Anchor — Never Clipped)**: Dedicated full-width centered row showing the **complete active routine name** (`font-serif-display` or clean crisp sans, wrapping gracefully up to 2 lines if needed via `text-wrap: balance`, **zero single-word truncation like `4...`**), total cycle duration, and `(i)` Guide trigger—flanked on `lg+` screens by collapsed Left/Right pane reopen buttons.
     - **Tier 2 (Session Parameter Strip)**: Compact row directly beneath with balanced interactive chips: Cycles (`16c`), Prep (`3s`), Auto-Ramp (`Ramp` + `(i)` explainer), and `Stacks` (or active Playlist stage badge when a stack is running).
  2. Adjust desktop split-pane column widths in `src/App.tsx`:
     - Use `lg:w-[276px] xl:w-[356px]` for left (`Explore`) and right (`Controls`) panes so at `1024px` the center `PracticeStage` retains **`472px`** of horizontal room instead of `354px`.

### 2.2 Mobile Landscape & Short Viewport Vertical Collisions
- **Observed Defect**: At landscape heights (`~360px–480px`), the Practice header bar, visualizer sub-label (`Soft posture · Relax your shoulders`), `Settle In`, `Before: Calm Focus Energized 1 2 3 4 5`, and play controls overlap vertically.
- **Engineering Fix**:
  1. **Adaptive Visualizer Scaling (`BreathVisualizer.tsx`)**:
     - Account for short landscape viewports using CSS viewport-height-aware sizing or a height media query class (`[@media(max-height:540px)]:w-[min(36vh,54vw)]`) so the canvas orb/rings shrink proportionally without colliding with top or bottom bars.
     - Clamp internal HUD typography smoothly on compact viewports (`max-h-[540px]`).
  2. **Collapsible Pre-Session Baseline Check-In (`PracticeStage.tsx`)**:
     - Instead of rendering the full multi-row `Before: Calm Focus Energized [1][2][3][4][5]` container permanently over the stage when idle, render a sleek 1-line toggle button (`Check in before practice` or showing the active rating `Calm 3/5 · Edit`) that smoothly expands the dimension/score picker upward or inline on tap—keeping idle Zen calm intact and saving ~68px on small screens.
     - On short landscape heights (`max-height <= 500px`), hide the passive footer shortcut/instruction text (`Tap Start or switch view above`).

### 2.3 Mobile-First Header & Bottom Thumb-Zone Navigation (`AppHeader.tsx` + `MobileBottomNav`)
- **Observed Defects**:
  - Mobile `<768px` currently renders a 2-tier ~`108px` top header (exceeding the 15% mobile sticky surface budget and eating prime vertical stage area).
  - Tablet `768px–1023px` crowds Menu + Brand + 3 Tabs + Controls + Guest Chip on one tight row.
- **Engineering Fix**:
  1. **Mobile (`<md` / `<768px`)**:
     - Keep Top Bar to a single sleek `52px` (`h-13`) bar: `[Menu]` · centered `[Logo + Dhyaan Mudra]` · `[Controls + Compact Profile Avatar]`.
     - Move `Practice · Explore · Insights` tabs into a clean, thumb-reachable **Bottom Navigation Bar** (`h-14 pb-safe`, `fixed`/`sticky` bottom inside the `100dvh` flex shell). During `activeView === 'practice' && isZenDimmed`, fade it cleanly to `opacity-0 pointer-events-none` (or collapse height smoothly) alongside the header. On landscape mobile (`max-height: 460px`), auto-compact or fold view switching neatly so total chrome never exceeds 15% of viewport height.
  2. **Tablet (`md` `768px–1023px`)**:
     - Tune horizontal gaps (`px-4 gap-3`), keep nav pills crisp (`px-3 py-1.5 whitespace-nowrap shrink-0`), and hide redundant labels on ultra-tight widths where icons + concise labels keep everything cleanly spaced.

### 2.4 Explore Action Hub Redesign (`ExploreBento.tsx`)
- **Observed Defect**: `[Search] [Stacks] [Mood]` + orphan `[+ Custom]` button wraps awkwardly on both desktop sidebars (`340px`) and mobile.
- **Engineering Fix**:
  - Row 1: Clean full-width **Search Bar** (`Search rhythms, goals, or pace...`).
  - Row 2: Symmetrical **2×2 Bento Tool Grid** (`grid-cols-2 gap-2`):
    1. **Breath Hold Test** (`HeartPulse` / `Wind` icon — launches new `BreathHoldTestModal`)
    2. **Breathwork Stacks** (`ListMusic` icon — launches `PlaylistsModal`)
    3. **Mood Guide** (`Compass` icon — launches `MoodRecommenderModal`)
    4. **Custom Studio** (`Plus` icon — launches `CustomPatternStudio`)
  - Each tile includes a subtle corner/inline `(i)` micro-info icon (stopPropagation so tapping `(i)` explains the tool, tapping the tile launches the tool) and `min-h-[48px]` touch compliance.

### 2.5 Profile Dropdown Chevron Fix (`UserAuthChip.tsx`)
- **Observed Defect**: Clicking the Guest / Cloud profile pill opens the popover, but `<ChevronDown />` never rotates (`user` reported arrow not inverting on expand/collapse).
- **Engineering Fix**:
  - Add `aria-expanded={isOpen}`, `aria-haspopup="menu"`, and smooth chevron rotation classes:
    - Standard `bottom-*` placements: `isOpen ? 'rotate-180 text-[var(--accent)]' : 'rotate-0'`
    - Inverted `top-*` drawer placements: point up by default (`rotate-180`) and flip smoothly (`rotate-0`) when open upward, using `transition-transform duration-200 ease-apple`.

---

## 3. Feature Architecture & Contextual Education System

### 3.1 Separating Breath Hold Execution (`Explore`) vs. Lung Analytics (`Insights`)
- **Problem**: Users cannot discover or start a Breath Hold Test from Explore or Practice; the stopwatch is trapped inside `InsightsView`.
- **Target Split Architecture**:
  - **`BreathHoldTestModal.tsx` (Launched from Explore 2×2 Grid & optional "New Test" shortcut inside Insights)**:
    - Focus-trapped elevated modal (`useFocusTrap`).
    - Protocol Tabs: `BOLT Test (CO₂ Tolerance)` & `Max Breath Hold (Endurance)` + `(i)` button explaining test science & differences.
    - Demographic Calibration Strip (`Age Group`, `Biological Profile`, `Activity Level`) synced to `lungProfile`.
    - Smoothly animated collapsible Step-by-Step Safety Instructions.
    - High-precision `performance.now()` rAF Stopwatch (`Start Test` · `Stop & Save` · `Cancel`), auto-saving to state + `localStorage` + IndexedDB + Cloud Sync.
    - Instant post-test **Calibrated Evaluation Card** (Percentile estimate, Tier badge, Respiratory insight, Healthy target zone, and 1-tap `Train with <Recommended Technique>` CTA).
  - **`BreathHoldTracker.tsx` (Rendered inside `InsightsView.tsx` — Zero Test Stopwatch)**:
    - Header with demographic profile selector (to inspect calibrated bands) + quiet `"Take Breath Hold Test"` action button (opens `BreathHoldTestModal`).
    - Mode Toggle (`BOLT` / `Max Hold`) + 4 KPI Cards (`Latest`, `Personal Best`, `Mean Hold`, `Last Change`).
    - Touch- & Keyboard-Interactive SVG Trend Chart (`onClick`, `onMouseEnter`, `onFocus` on data points + shaded demographic target zone).
    - Calibrated Normative Reference Table + Scrollable Trial History Log with Delete capability.

### 3.2 Universal `(i)` Contextual Explainer System
- **New Data Module (`src/data/featureGuides.ts`) & Component (`src/components/FeatureInfoModal.tsx`)**:
  - Typed `FeatureGuideId` covering **every** non-obvious setting & advanced feature:
    - `auto-ramp` — Auto-Ramp Pace Ladder (`+0.5s` exhale/hold progression every 2 cycles)
    - `stacks` — Breathwork Stacks & Multi-Stage Flow Builder
    - `mood-guide` — Mood-to-Protocol Recommender
    - `breath-hold` — BOLT vs. Max Hold Respiratory Testing & Lung Norms
    - `custom-studio` — Custom Pattern Architect (Clone, Edit & Micro-Inhale Builder)
    - `pre-post-checkin` — Pre/Post State Check-In & Personal Effectiveness Analytics
    - `voice-guidance` — Spoken Voice Instructions
    - `phase-chimes` — Phase Transition Chimes (Singing Bowl 4 Hz binaural, Zen Bell, Warm Synth)
    - `airflow-biofeedback` — Organic Nasal/Mouth Airflow Textural Biofeedback
    - `ambient-soundscape` — Ambient Soundscapes (Brown Noise vs. Ocean Surge)
    - `somatic-frequency` — Somatic Harmonic Tuning (`432 Hz`, `528 Hz`, `396 Hz`)
    - `stereo-binaural` — True Stereo Binaural Panning (Headphones vs. Speaker Mono)
    - `visualizer-geometry` — Fluid Orb vs. Zen Rings
    - `prep-countdown` — Preparation Countdown (`0s / 3s / 5s / 10s`)
    - `haptics-wakelock` — Haptic Phase Pulses & Screen Wake Lock
    - `daily-goal-grace` — Daily Minute Target & Weekly Streak Grace Day
    - `safety-filter` — Gentle Safety Filter (Excludes High-Intensity Protocols)
  - Each guide item renders **4 structured cards**:
    1. **What It Is** (concise plain-English definition)
    2. **How It Helps** (physiological / acoustic / behavioral mechanism)
    3. **Best Scenario & Timing** (who benefits most & ideal practice moment)
    4. **When to Avoid / Practical Caution** (e.g., tinnitus sensitivity for somatic tones, speaker-mono switching without headphones, medical advisories for holds/vigorous paces)
  - Rendered via reusable `<InfoTriggerButton guideId="..." onOpen={...} />` placed inline beside section/control headers cleanly without visual badge clutter.

---

## 4. Developer Engineering Audit, Bug Fixes & Code Structure

Code inspection surfaced **7 concrete engineering issues** to fix alongside the UI overhaul:

1. **Bug: IndexedDB Delete Desync (`src/utils/storage.ts` & `src/utils/indexedDb.ts`)**:
   - *Cause*: `recordBreathHoldTest` writes to both `localStorage` and `STORES.BREATH_HOLD_TESTS` in IndexedDB, whereas `deleteBreathHoldRecord(id)` only filters `localStorage`. Deleted guest records resurrect during future IndexedDB `dumpGuestData()` cloud migrations.
   - *Fix*: Add `deleteIdbBreathHoldRecord(id)` (using a `readwrite` transaction deleting by `id` or cursor/key) and invoke it inside `deleteBreathHoldRecord`.

2. **Bug: Somatic Frequency Idle Audio Conflict (`ControlsBento.tsx` vs `useBreathSession.ts`)**:
   - *Cause*: Clicking `432 Hz` / `528 Hz` / `396 Hz` in `ControlsBento` directly calls `audioEngine.setSomaticFrequency(...)`, starting continuous audio even while the session is paused/idle—contradicting `useBreathSession`'s effect that silences somatic audio when `!isRunning`.
   - *Fix*: Remove direct `audioEngine.setSomaticFrequency` side-effect calls from `ControlsBento` when `!isRunning` (or route through a clean 1.8s `previewSomaticFrequency` method when paused, leaving `useBreathSession` as the single source of truth for active continuous playback). Also add a smooth `stopAmbientSound` / `stopSomaticFrequency` isolated per-instance gain node so rapid toggling within `<200ms` never mutes the newly started oscillator.

3. **Bug: Mobile/Touch & Keyboard Accessibility on Breath Hold SVG Chart (`BreathHoldLab.tsx`)**:
   - *Cause*: Data points only listen to `onMouseEnter` / `onMouseLeave`, making chart point inspection unusable on mobile touchscreens or keyboard navigation.
   - *Fix*: Expand hit radius (`14px` transparent tap target circle over each `4px/6px` visible dot), add `onClick`, `onFocus`, `tabIndex={0}`, and `aria-label` per trial node.

4. **Bug: Non-Reactive Custom Count in Milestones (`InsightsView.tsx`)**:
   - *Cause*: `evaluateAchievements(stats, loadCustomTechniques().length)` reads directly from `localStorage` instead of reactive state/prop.
   - *Fix*: Pass `customTechniquesCount={customTechniques.length}` from `App.tsx` into `InsightsView`.

5. **Enhancement: Persist Last-Selected Technique (`src/App.tsx` & `src/utils/storage.ts`)**:
   - *Cause*: Reloading the PWA always resets the stage to `allTechniques[0]` instead of remembering the practitioner's active technique.
   - *Fix*: Store `lastTechniqueId` safely in `localStorage` and restore it on boot (falling back safely if filtered by `safetyFilter`).

6. **Enhancement: iOS / Mobile AudioContext Auto-Resume (`src/audio/audioEngine.ts`)**:
   - *Cause*: Mobile Safari/Chrome often suspends `AudioContext` after screen lock or app switching.
   - *Fix*: Wire a `visibilitychange` hook (or expose `audioEngine.resumeIfRunning()` called inside `useBreathSession`'s visibility handler) so audio resumes cleanly when returning to an active session.

7. **Maintainability & Resilience Refactoring (`src/App.tsx` + `ErrorBoundary.tsx`)**:
   - *Cause*: `App.tsx` (`~968` lines) mixes Zen inactivity timers, keyboard shortcuts, cloud-sync wiring, and modal orchestration.
   - *Fix*:
     - Create `src/components/ErrorBoundary.tsx` wrapping `<MainApp />` with a calm botanical recovery UI (`Reload Sanctuary` + `Export Backup JSON` safety button so users never lose data on an unexpected crash).
     - Extract `src/hooks/useZenMode.ts` (4s idle dimming & wake listeners) and `src/hooks/useAppKeyboardShortcuts.ts` to reduce `App.tsx` complexity cleanly without changing working contracts.
     - Add explicit `FeatureGuideId` support across `App.tsx` / `ControlsBento.tsx` / `PracticeStage.tsx` / `ExploreBento.tsx`.

---

## 5. Design System Tokens, Elevated 3D Depth & Animations

### 5.1 Elevated 3D Tactile Surface Hierarchy (`src/index.css`)
- **Level 0 — Canvas (`--canvas`)**: Deep botanical forest (`#06130d` dark) / soft mineral sage (`#eef4ef` light).
- **Level -1 — Recessed Wells (`--shadow-inset`)**: Inner shadow depth + hairline bottom edge for search bars, segmented tab rails, and KPI mini-tiles.
- **Level 1 — Sculpted Cards (`--shadow-card`)**: `1px` specular top inner highlight (`rgba(167,243,208,0.11)` dark / `rgba(255,255,255,0.92)` light) + tight contact shadow + soft ambient spread.
- **Level 2 — Floating Modals & Popovers (`--shadow-elevated`)**: Stronger specular upper rim + crisp elevation separation + high-opacity `--scrim` backdrop blur so modals feel physically lifted off the sanctuary stage.
- **Level 3 — Tactile Primary CTAs (`--shadow-cta`)**: Inner top highlight bevel + botanical emerald depth shadow + subtle `:active` physical press (`translateY(1px) scale(0.98)`).

### 5.2 Smooth Transitions & Accordion Mechanics
- **Replace Instant Conditional Mounts (`{isOpen && ...}`) with CSS Grid Accordions**:
  - `.bento-accordion` (`grid-template-rows: 0fr → 1fr`, `opacity: 0 → 1`, `240ms cubic-bezier(0.16, 1, 0.3, 1)`) applied uniformly to:
    - **Stacks Modal (`PlaylistsModal.tsx`)**: Smooth card expand/collapse for Stage Timeline, Key Benefits, Why It Works, Timing, and Contraindications + smooth chevron rotation.
    - **Breath Hold Guide (`BreathHoldTestModal.tsx`)**: Smooth expand/collapse of the 4-step clinical instructions.
    - **Controls (`ControlsBento.tsx`)**: Smooth reveal of Voice Preview card and Ambient/Somatic volume sliders when enabled.
    - **Pre-Session Check-In (`PracticeStage.tsx`)**: Smooth expand/collapse on tap (`animate-fade-scale` / grid transition).
- **Zero Layout-Thrash Rule**: Animate only `transform`, `opacity`, and CSS Grid track `0fr/1fr`—never `height: auto`, `margin`, or `filter: blur()` on loops. Honor `@media (prefers-reduced-motion: reduce)`.

---

## 6. Module-by-Module Implementation Map

| Module / Area | Planned Changes |
| :--- | :--- |
| `src/index.css` | Refine `--shadow-card`, `--shadow-elevated`, `--shadow-inset`, `--shadow-cta` 3D bevels; add `.accordion-smooth` utility & short-landscape responsive stage helpers. |
| `src/types/breathwork.ts` | Add `FeatureGuideId` & `FeatureGuideEntry` interfaces cleanly. |
| `src/data/featureGuides.ts` *(New)* | Authoritative clinical & practical explainer entries for all 17+ features, sound modes, and mechanics. |
| `src/components/FeatureInfoModal.tsx` *(New)* | Reusable focus-trapped `(i)` Knowledge Modal + `<InfoTriggerButton />` helper with crisp 4-section layout and optional quick-action button. |
| `src/components/ErrorBoundary.tsx` *(New)* | Production crash guard offering safe Reload + Emergency JSON Export. |
| `src/components/BreathHoldTestModal.tsx` *(New)* | Relocated interactive BOLT & Max Hold Assessment Lab modal launched from Explore (and quick-launch button). |
| `src/components/BreathHoldTracker.tsx` *(Refactored from `BreathHoldLab.tsx`)* | Pure Analytics, SVG Trend Chart (with mobile tap + keyboard focus), Normative Reference Table, Trial Log, and `"Take New Test"` trigger for `InsightsView`. |
| `src/components/ExploreBento.tsx` | Full-width search + symmetrical **2×2 Action Grid** (`Breath Hold Test`, `Stacks`, `Mood Guide`, `Custom`) with `(i)` explainers on each tool. |
| `src/components/PracticeStage.tsx` | **Two-Tier Adaptive Top Bar** (full exercise name always legible!), `(i)` trigger on `Auto-Ramp` & `Stacks`, collapsible Pre-Check-In pill, landscape clearance. |
| `src/components/BreathVisualizer.tsx` | Short-viewport landscape responsive orb/ring sizing so text and controls never collide. |
| `src/components/AppHeader.tsx` & Mobile Nav | Compact `52px` single-row mobile top bar + Mobile Thumb Bottom Tab Bar (`Practice` / `Explore` / `Insights`) fading cleanly in Zen mode + relaxed tablet spacing. |
| `src/components/UserAuthChip.tsx` | Fix chevron inversion (`rotate-180` / `rotate-0` based on `isOpen` & placement) + `aria-expanded` + refined shadow elevation. |
| `src/components/ControlsBento.tsx` | Add `(i)` info triggers to every voice, soundscape, somatic frequency, stereo binaural, visualizer, prep, ramp, goal, grace day, and safety control; smooth slider reveal transitions; fix idle somatic audio conflict. |
| `src/components/PlaylistsModal.tsx` | Add smooth `.bento-accordion` expand/collapse transitions + chevron rotation + `(i)` explainer for Stacks/Stage builder. |
| `src/components/InsightsView.tsx` | Swap `BreathHoldLab` for pure `BreathHoldTracker`, pass reactive `customTechniquesCount`, add `(i)` explainers on Goal Ring / Streak Grace / Check-In ROI. |
| `src/audio/audioEngine.ts` | Per-instance gain fade-out isolation on stop, `previewSomaticFrequency()`, `resumeIfNeeded()`, remove dead `airflowPanner`. |
| `src/utils/storage.ts` & `indexedDb.ts` | Fix `deleteBreathHoldRecord` IndexedDB sync bug; persist/load `lastTechniqueId`. |
| `src/hooks/useZenMode.ts` & `useAppKeyboardShortcuts.ts` *(New)* | Cleanly extract Zen timer + shortcuts from `App.tsx`. |
| `src/App.tsx` | Wire new modals (`BreathHoldTestModal`, `FeatureInfoModal`), `MobileBottomNav`, `ErrorBoundary`, narrower `lg:w-[276px]` side panes, and `lastTechniqueId` persistence. |
| `index.html`, `public/manifest.webmanifest`, `vite.config.ts` | Complete OpenGraph/Twitter/canonical tags, JSON-LD `WebApplication` schema, verify PWA icons & metadata. |

---

## 7. Publishing Readiness Checklist (PWA, SEO, Security, QA)

- **SEO & Social Metadata (`index.html`)**:
  - Keep `metadata.json` compliant (`MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` preserved, name intact).
  - Add complete `og:site_name`, `og:title`, `og:description`, `twitter:title`, `twitter:description`, and `<script type="application/ld+json">` `WebApplication` structured data in `index.html`.
- **PWA & Offline Verification**:
  - Confirm `public/manifest.webmanifest` (`id: "/"`, `short_name: "Dhyaan Mudra"` = 12 chars, `display: "standalone"`, separate `any` and `maskable` icon entries) and `apple-touch-icon` PNG pointing to a valid PNG.
  - Ensure `vite-plugin-pwa` builds clean Service Worker (`sw.js`) caching all app assets & fonts cleanly, with `OfflineIndicator` and `PWAInstallButton` functioning seamlessly.
- **Security & Privacy**:
  - Zero hardcoded secrets, zero client-side API keys beyond public Firebase web config, strict owner-only Firestore rules (`firestore.rules` already authored for `custom_playlists`, `profile/lung_profile`, `breath_hold_tests`), safe file import validation.
  - **Pre-Launch Deployment Reminder**: Before publishing publicly or testing cloud sync on a new deployment, run Firebase rules deployment (`deploy_firebase`) so `firestore.rules` on the live project includes `custom_playlists`, `profile`, and `breath_hold_tests`.
- **Resilience & Accessibility**:
  - Global `ErrorBoundary`, focus traps (`useFocusTrap`) on all modals/drawers, `aria-expanded` / `aria-pressed` / `aria-live` transitions, `>= 44px` mobile hit targets, and `prefers-reduced-motion` support.

---

## 8. Verification & Acceptance Protocol

Once the user approves this plan and implementation finishes:

1. **Automated Checks**:
   - `npm run lint` (`tsc --noEmit`) — zero TypeScript errors.
   - `npm test` (`vitest run`) — add unit tests for IndexedDB breath-hold deletion, `lastTechniqueId` persistence, and `featureGuides` completeness alongside existing suite; all green.
   - `npm run build` (`vite build`) — zero Vite / Workbox PWA build errors.
2. **Visual & Viewport Verification (Real Screenshots on Dev Server Port 3000)**:
   - Verify **Mobile Portrait (`375×667`)**: Full routine title visible (never `4...`), clean 2×2 Explore grid, bottom thumb nav fits cleanly within 15% cap, Profile dropdown chevron rotates properly.
   - Verify **Mobile Landscape (`667×375`)**: Zero collision between Practice header, Visualizer orb/text, pre-check-in trigger, and Play transport buttons.
   - Verify **Compact Laptop Split-Pane (`1024×768`)**: Center stage shows full `4–7–8 Relaxing Breath` title unclipped; side panels align cleanly.
   - Verify **Desktop (`1440×900`)**: Elevated 3D shadows across modals/cards, smooth Stacks card accordion animation, `(i)` Feature Guide popovers in both **Botanical Dark** and **Sage Daylight**, and idle Zen collapsing left/right columns + header while darkening the backdrop.
