# Dhyaan Mudra — Mobile-First UI/UX Overhaul, Feature Education & Publishing Plan

A comprehensive redesign and pre-launch polish plan addressing viewport clipping and mobile crowding observed in live testing, relocating the Breath Hold Test launcher into Explore, adding contextual `(i)` education across every advanced control, restoring smooth accordion and modal animations, fixing profile dropdown arrow behavior, and completing production publishing checks.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Please review and confirm this plan before implementation begins.** No application code has been modified in this planning pass. Every item below reflects direct diagnosis of the uploaded screenshots, your latest feedback, and a complete audit against all prior requests.

- **Confirmed Core Scope**:
  1. **Practice Stage Header & Mobile/Tablet Layout Rescue**: Guarantee the full active exercise name is always legible on every viewport (`320px` mobile portrait, mobile landscape, `1024px` split-pane, and `1440px` desktop)—eliminating `4...` truncation, left-edge clipping, and vertical collisions.
  2. **Mobile-First Navigation & Ergonomic Thumb Zone**: Compact mobile chrome to stay strictly within the 15% sticky viewport budget, using a clean single-row top bar and thumb-reachable bottom navigation on small screens while keeping tablet/desktop headers uncrowded.
  3. **Relocate Breath Hold Test Runner (`Insights` → `Explore`)**: Move the interactive BOLT / Max Hold test timer and protocol runner into a dedicated modal launched from **Explore**, leaving **Insights** cleanly dedicated to historical records, progression charts, demographic lung norms, and analytics.
  4. **Explore Action Hub Redesign (2×2 Mobile-First Grid)**: Replace the cramped `[Search] [Stacks] [Mood] [+ Custom]` wrapping row with a full-width search bar above a balanced 2×2 action deck (`Breath Hold Test`, `Breathwork Stacks`, `Mood Guide`, `Custom Studio`).
  5. **Universal `(i)` Contextual Knowledge System**: Add an interactive `(i)` explainer trigger beside every advanced feature and control (`Auto-Ramp`, `Stacks`, `Live Voice`, `Chimes`, `Airflow Biofeedback`, `Ambient Soundscapes`, `Somatic Frequencies`, `True Stereo Binaural`, `Prep Countdown`, `Grace Day`, `Safety Filter`, `Visualizer Modes`, `Pre/Post Check-In`) detailing what it is, physiological benefits, best use timing, and when to avoid.
  6. **Missing Smooth Animations & Accordion Transitions**: Animate expanded/collapsed cards inside **Stacks**, Breath Hold guides, conditional audio sliders, modal sheets, and stage transitions smoothly using compositor-friendly transforms and CSS grid height transitions.
  7. **Profile Dropdown Chevron Fix + Elevated 3D Tactile Depth**: Fix the profile chip dropdown chevron so it rotates smoothly when expanded/collapsed, and upgrade shadows, specular rim bevels, and modal elevation across both **Botanical Dark** and **Sage Daylight** themes.
  8. **Gap Closure & Publishing Readiness**: Verify every previously requested feature, add a top-level crash recovery boundary, optimize SEO/OpenGraph/structured metadata and PWA assets, and prepare for production deployment.

- **Design Gate — Mobile Navigation Placement (Recommended Default Applied)**:
  - *Chosen Default*: On mobile portrait (`<768px`), move `Practice · Explore · Insights` into a sleek fixed bottom thumb bar (auto-hidden during idle Zen dimming and compactly adjusted on short landscape heights) while keeping the top bar to a single clean `52px` row (Menu · Brand · Controls & Profile). If you prefer keeping tabs at the top on mobile instead of a bottom thumb bar, let me know before approving.

---

## 1. Overview & Core Concept

- **What This Overhaul Delivers**:
  Transforms Dhyaan Mudra from a feature-rich prototype with tight responsive collisions into a calm, sculpted, mobile-first breathwork sanctuary. Every control is self-explanatory via inline `(i)` guides, every routine title and button remains crisp and unclipped at any screen width, and testing respiratory fitness sits naturally alongside discovering breathwork protocols in **Explore**.
- **Target Experience**:
  - **Mobile First (`360px–430px` portrait & landscape)**: Instant one-handed thumb access to Practice/Explore/Insights, generous breathing visualizer clearance, and sheet-style modals with physical depth.
  - **Tablet & Compact Laptop (`768px–1279px`)**: Balanced split-pane proportions so side drawers never crush the center Practice Stage below readable thresholds.
  - **Desktop Sanctuary (`1280px–1600px+`)**: Elevated three-column Bento workspace that smoothly collapses sidebars and dims the backdrop during active meditation.

---

## 2. User Experience & Visual Design

### Root Causes Diagnosed from Live Screenshots & Fixes

1. **Practice Stage Active Routine Bar Clipping (`4...` on Mobile & Left-Clipped at `1024px`)**
   - *Why it broke*: Combining a centered auto-margin capsule (`mx-auto`) with `overflow-x-auto` forced Routine Name, Cycle Seconds, `(i)`, Cycles, Prep, Ramp, and Stacks onto one horizontal track. On narrow mobile, the title crushed to `4...`; at `1024px` (where `340px` + `330px` sidebars left only `~354px` in the middle), flexbox centering clipped the left side of the routine name out of view.
   - *Fix*: Split the Practice Stage top bar into a **Two-Tier Adaptive Anchor**:
     - **Row 1 (Primary Title Anchor — Zero Clipping)**: Displays the **full active routine name** (allowing balanced 2-line wrap on ultra-narrow viewports, never shrinking to `4...`), cycle duration, and `(i)` Guide button, flanked by desktop Left/Right pane reopen buttons when collapsed.
     - **Row 2 (Quick Session Parameters — Tactile Control Pill Strip)**: Compact, evenly spaced action buttons (`16c` Cycles, `3s` Prep, `Ramp` + `(i)`, `Stacks`) cleanly wrapping or fitting on one unobstructed row below the title.
     - Adjust desktop `lg` (`1024px–1279px`) sidebars from `340px`/`330px` down to `280px`/`280px` (expanding back to `368px` at `xl`), giving the center Practice Stage `464px+` of breathing room at `1024px`.

2. **Mobile Landscape & Short-Viewport Vertical Collisions**
   - *Why it broke*: Visualizer sizing scaled solely off `43vh` while fixed header height + pre-session `Before: Calm Focus Energized 1–5` pill + footer controls competed for ~`380px` vertical height.
   - *Fix*:
     - Add responsive short-height rules (`max-height <= 540px`): scale the Breath Visualizer conservatively (`min(34vh, 62vw)`), tighten vertical stage gaps, hide passive shortcut captions on short heights, and collapse the pre-session baseline rating into a sleek 1-tap toggle chip (`Pre-check-in`) that expands smoothly on tap instead of sitting permanently expanded over the stage.

3. **Mobile & Tablet Navigation Clutter**
   - *Why it broke*: Mobile stacked a `56px` top bar and a `52px` segmented tab bar (`108px` stacked chrome at the top), while `768px` tablet squeezed 6 elements onto a single bar.
   - *Fix*:
     - **Mobile (`<768px`)**: Single `52px` top bar (`Menu` · centered `Dhyaan Mudra` · `Controls` + compact `Avatar` trigger) paired with an ergonomic `56px` **Bottom Thumb Navigation Bar** (`Practice` · `Explore` · `Insights`) in the natural reach zone—staying cleanly under the 15% mobile sticky cap during practice and fading smoothly in idle Zen mode.
     - **Tablet (`768px–1023px`)**: Refine horizontal padding, compact segmented tab widths, and single-line (`whitespace-nowrap shrink-0`) labels so every zone breathes comfortably.

4. **Explore Quick-Action Hub (2×2 Mobile-First Tool Deck)**
   - *Why it broke*: Placing Search + 3 action buttons in a wrapping flex container caused `[+ Custom]` to dangle awkwardly onto an orphan line.
   - *Fix*:
     - Full-width tactile **Search Bar** at top.
     - Symmetrical **2×2 Bento Tool Grid** underneath:
       - **Breath Hold Test** (opens the new dedicated BOLT & Max Hold Assessment modal)
       - **Breathwork Stacks** (multi-stage guided sequences & Flow Builder)
       - **Mood Guide** (smart protocol matcher by state, time & conditions)
       - **Custom Rhythm** (pattern architect to build, clone, or edit routines)
     - Every tool tile stays crisp, balanced, equal-height, and thumb-friendly (`>= 44px` hitboxes) across both the narrow Practice sidebar and the full Explore view.

5. **Breath Hold Relocation (`Explore` Runs Tests · `Insights` Tracks Progress)**
   - **Explore → Breath Hold Assessment Modal**: Dedicated focused lab modal featuring protocol tabs (`BOLT CO₂ Tolerance` / `Max Hold Endurance`), demographic calibration selectors (Age Group, Biological Profile, Activity Level) with `(i)` explanation of lung norms, collapsible step-by-step safety instructions, tactile Start / Stop & Save / Cancel stopwatch, immediate percentile + lung condition evaluation, and 1-tap `"Train Recommended Technique"` launch.
   - **Insights → Lung Health & Progress Tracker**: Removes the active test stopwatch from Insights so the view remains pure analytics: KPI summary cards (Latest Score, Personal Best, Mean Hold, Last Change), SVG Progression Graph with calibrated target band, Normative Reference Table, Trial History log, and a clear `"Take New Test"` trigger that launches the Breath Hold Test flow cleanly.

6. **Universal `(i)` Contextual Knowledge System**
   - Consistent `(i)` icon buttons (`min-w-[32px] min-h-[32px]` visual with expanded touch hitbox) embedded across:
     - **Practice Stage & Explore Modals**: Auto-Ramp Pace Ladder, Breathwork Stacks, Mood Guide, Breath Hold Protocols (BOLT vs Max Hold), Custom Pattern Studio, Pre/Post Check-In.
     - **Voice, Sound & Atmosphere**: Live Voice Instructions, Phase Transition Chimes, Airflow Biofeedback, Ambient Soundscapes (Brown Noise vs Ocean), Somatic Frequencies (`432 Hz` / `528 Hz` / `396 Hz`), True Stereo Binaural Panning, Visualizer Geometry (Fluid Orb vs Zen Rings).
     - **Mechanics & Habits**: Preparation Countdown, Haptic Pulses, Screen Wake Lock, Daily Practice Goal, Weekly Streak Grace Day, Gentle Safety Filter.
   - Opens a focused, lightweight **Feature Guide Modal / Popover** structured clearly with: **What It Is**, **How It Helps**, **When to Use**, and **When to Avoid / Safety**.

7. **Smooth Missing Transitions, Animations & Profile Chevron Fix**
   - **Stacks Modal Expansion/Collapse**: Replace abrupt conditional rendering inside stack cards with smooth CSS Grid `0fr -> 1fr` accordion height + opacity transitions (`240ms cubic-bezier(0.16, 1, 0.3, 1)`) and smooth chevron rotation.
   - **Breath Hold Guide, Conditional Audio Sliders, Pre-Check-In & Custom Studio Rows**: Animate reveal/collapse transitions cleanly with `prefers-reduced-motion` compliance.
   - **Profile Dropdown Chevron**: Add explicit smooth rotation (`rotate-180` when expanded, `rotate-0` when collapsed) alongside `aria-expanded` and `aria-haspopup` on the profile chip button, fixing the non-inverting arrow across both header and drawer placements.

8. **Visual Identity, Typography & Elevated 3D Depth**
   - Preserve the calibrated dual-theme palette (**Botanical Dark** & **Sage Daylight**), pairing **Playfair Display** display headings with **Plus Jakarta Sans** body copy and tabular monospace (`tabular-nums`) for all timers, ratios, and metrics.
   - Upgrade surface depth tokens:
     - **Recessed Wells**: Subtle inner top/bottom shadows for segmented controls, inputs, and secondary KPI trays.
     - **Elevated Cards & Bento Tiles**: Crisp `1px` top-edge inner highlight bevel + grounded dual-layer ambient/contact shadows for tactile 3D lift without nested-card visual noise.
     - **Floating Modals & Popovers**: Deep sculpted shadow stack + subtle specular rim light + blurred backdrop scrim so every modal feels tactile and clearly separated from the canvas.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Separating Test Execution (`Explore`) from Progress Analytics (`Insights`)**
  - *Chosen Approach*: Launch the interactive Breath Hold Test from Explore inside a focused assessment modal, while Insights hosts graphs, historical records, and demographic norm tables.
  - *Why*: Practitioners think of **Explore** as *"What can I do or test right now?"* and **Insights** as *"How am I progressing over time?"*. Having a stopwatch buried inside Insights hurt discovery and cluttered analytics.
  - *Alternatives Considered*: Duplicating the full stopwatch in both views (rejected to avoid redundant UI weight and conflicting state).

- **Decision 2 — Two-Tier Practice Stage Header + Collapsible Pre-Session Check-In**
  - *Chosen Approach*: Dedicate the top row solely to the full routine name + `(i)` guide, place session parameters on a secondary compact strip, and collapse the `Before:` mood rating into an optional compact trigger on idle.
  - *Why*: Eliminates `4...` truncation and `1024px` horizontal clipping permanently while reclaiming vertical space on landscape phones.
  - *Alternatives Considered*: Keeping everything in one scrollable pill (rejected—visually proved broken in 3 separate screenshots).

- **Decision 3 — Unified Contextual Feature Info Modal vs Native Browser Tooltips**
  - *Chosen Approach*: Interactive `(i)` buttons opening a rich dual-theme modal/sheet with structured guidance (`What it is`, `How it helps`, `Best scenario`, `When to avoid`).
  - *Why*: Native hover tooltips do not work on mobile touchscreens and cannot hold nuanced safety or physiological explanations (e.g., speaker vs. headphone requirement for True Stereo Binaural or contraindications for Somatic/Breath Hold modes).

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Conceptual Component & Navigation Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       Error Boundary + Auth Provider                    │
└────────────────────────────────────┬────────────────────────────────────┘
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                 Responsive Application Shell (MainApp)                  │
│  • Dual-Theme Sync (Botanical Dark / Sage Daylight)                     │
│  • Idle Zen Monitor (4s inactivity -> collapse panes + dim veil)        │
│  • Global Shortcuts, Audio Engine & Wall-Clock Breath Timer Hook        │
└──────┬─────────────────────────────┬─────────────────────────────┬──────┘
       │                             │                             │
       ▼                             ▼                             ▼
┌──────────────┐             ┌───────────────┐             ┌──────────────┐
│  App Header  │             │ Active View   │             │ Mobile Thumb │
│  • Menu      │             │ Router        │             │ Bottom Bar   │
│  • Brand     │             │               │             │ (<768px only)│
│  • Controls  │             └──┬────┬────┬──┘             │ • Practice   │
│  • Profile   │                │    │    │                │ • Explore    │
│   (Chevron   │     ┌──────────┘    │    └──────────┐     │ • Insights   │
│    Fixed!)   │     ▼               ▼               ▼     └──────────────┘
└──────────────┘ ┌──────────┐  ┌───────────┐   ┌──────────┐
                 │ Practice │  │  Explore  │   │ Insights │
                 │  Stage   │  │  Library  │   │ Analytics│
                 └────┬─────┘  └─────┬─────┘   └────┬─────┘
                      │              │              │
    ┌─────────────────┴──┐     ┌─────┴───────────┐  └────────────────┐
    ▼                    ▼     ▼                 ▼                   ▼
┌─────────┐        ┌───────────────────┐  ┌──────────────┐   ┌────────────────┐
│Two-Tier │        │ 2x2 Action Deck   │  │ Bento Groups │   │ Pure Tracker   │
│Header + │        │ • Breath Hold Test│  │ • Essentials │   │ • Goal Ring    │
│Visualizer        │ • Stacks & Flows  │  │ • Calm/Sleep │   │ • Check-in ROI │
│+ Pre/   │        │ • Mood Guide      │  │ • Vitality   │   │ • Hold Charts  │
│Post Poll│        │ • Custom Studio   │  │ • Custom     │   │ • 30d & Norms  │
└─────────┘        └─────────┬─────────┘  └──────────────┘   └────────────────┘
                             │
                             ▼
   ┌─────────────────────────────────────────────────────────────────────┐
   │                Elevated Modal & Education Layer                     │
   │ • Breath Hold Test Modal (BOLT & Max Hold Stopwatch + Calibration)  │
   │ • Stacks Modal (Smooth Grid Accordion Expansion + Flow Builder)     │
   │ • Feature Info Modal (All 14+ settings & advanced feature guides)   │
   │ • Routine Info Modal · Mood Recommender · Custom Studio · Profile   │
   └─────────────────────────────────────────────────────────────────────┘
```

### Interactive Flows & Handler Verification

- **Breath Hold Flow (Explore → Save → Insights)**:
  - User taps **Breath Hold Test** in the 2×2 Explore grid (desktop left pane or Explore view) → opens Breath Hold Assessment Modal → user calibrates demographic profile (persisted to IndexedDB + synced to cloud) → starts BOLT or Max Hold timer → stops & saves → record saves immediately to shared app state, updates Insights trend chart & records list, and displays tailored respiratory feedback with a 1-click **Train Now** launcher.
- **Contextual `(i)` Education Flow**:
  - User taps any `(i)` button next to a control, stage toggle, or tool → opens Feature Guide Modal keyed by feature ID → focus-trapped sheet renders 4 structured sections + Escape/Backdrop dismiss + quick toggle/action link when applicable.
- **Stacks Expansion & Playback Flow**:
  - Clicking any Stack header smoothly animates the accordion container (`0fr -> 1fr`) and rotates its chevron without layout jump; clicking **Start Sequence** loads Stage 1 immediately onto the Practice Stage and advances automatically across stages with transition chimes.
- **Profile Dropdown & Data Portability Flow**:
  - Tapping the Profile Chip rotates the chevron `180°` smoothly, displays Guest/Cloud status, JSON Export/Import controls, and Sign-In/Profile modal trigger; importing a backup refreshes settings, custom patterns, playlists, breath-hold records, and stats immediately across all views.

### Complete Gap Audit & Pre-Publish Checklist

| Area | Audit Check & Action Planned |
| :--- | :--- |
| **Previous Requests 1–6** | Idle Zen collapses left/right columns + header + dims screen; Breath Hold Test (BOLT & Max Hold) + Demographic Norms + Graphs; Elevated 3D shadows; Comprehensive routine guidance (what, how, when/stomach, who avoids); Mood Recommender; Voice cadence options removed. |
| **Backup & Heavy-User Features** | JSON Export/Import inside Profile popover & Auth modal; 6 Curated Playlists + Flow Builder; Auto-Ramp Pace Ladder; Pre/Post 1–5 State Check-In & Analytics; Edit/Clone in Custom Pattern Studio; Daily Goal Ring & Weekly Streak Grace Day. |
| **New UX/UI & Polish Items** | Breath Hold Test moved from Insights to Explore; Explore 2×2 Action Grid; Full Routine Title visibility across 320px/landscape/1024px/1440px; Mobile-first thumb navigation (<15% sticky cap); Universal `(i)` guides on all features/controls; Stacks & modal smooth animations; Profile chevron rotation fix; 3D modal/card depth overhaul. |
| **Publishing Readiness** | Top-level Error Boundary with safe recovery; Complete SEO / OpenGraph / Twitter cards / JSON-LD WebApplication schema; Verified PWA manifest, 192/512 PNG icons, offline banner & Workbox caching; Zero console warnings/build errors (`tsc --noEmit`, `vite build`, `vitest run`); Remind/deploy Firestore security rules prior to public release. |
