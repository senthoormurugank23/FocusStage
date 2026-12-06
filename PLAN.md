# FocusStage — Project & Implementation Plan

## Overview
* **Project Name:** FocusStage
* **Title:** Ambient Workspace & Task-Boxed Pomodoro Studio
* **Target Audience:** Remote workers, students, and developers looking for a calm, distraction-free focus environment without signups or subscriptions.
* **Problem It Solves:** Eliminates tab-switching between separate timer apps, to-do lists, and ambient audio streams by combining a customizable Pomodoro timer, a session task-boxing workflow, and a procedural Web Audio sound mixer into a single, fast, 100% client-side static web app.
* **Tech Stack:** Angular 21 (Standalone Components, Signals), SCSS, Web Audio API, `localStorage`, Notification API.

---

## Phase-Wise Implementation Plan

### Phase 1: Base Project & Design System Foundation
- [x] **Step 1.1:** Initialize base Angular 21 project in `E:\FocusStage` with SCSS styling.
- [x] **Step 1.2:** Configure global CSS custom properties for curated themes (*Midnight Studio*, *Warm Paper*, *Forest Calm*).
- [x] **Step 1.3:** Set up typography, spacing tokens, and a responsive two-column / mobile-stacked studio shell.
- [x] **Step 1.4:** Build a reusable top header with theme switcher, Zen Mode toggle, and keyboard shortcut help trigger.

### Phase 2: Core Pomodoro Timer Engine
- [x] **Step 2.1:** Create `TimerService` using Angular Signals for reactive state (`mode`, `remainingSeconds`, `isRunning`, `completedPomodoros`).
- [x] **Step 2.2:** Build `TimerRingComponent` with a smooth animated SVG circular progress ring.
- [x] **Step 2.3:** Support **Focus (25m)**, **Short Break (5m)**, and **Long Break (15m)** presets plus custom duration settings persisted in `localStorage`.
- [x] **Step 2.4:** Sync remaining time to the browser tab title (`24:12 — FocusStage`) and trigger optional desktop notifications + a gentle Web Audio chime on completion.

### Phase 3: Procedural Ambient Sound Mixer (Web Audio API)
- [x] **Step 3.1:** Create `AudioMixerService` using the native Web Audio API (zero external audio files required).
- [x] **Step 3.2:** Implement procedural sound generators: **Brown Noise**, **Rain**, **Cafe Hum**, and **Lo-Fi Drone**.
- [x] **Step 3.3:** Build `SoundMixerComponent` with per-channel play/pause toggles, individual volume sliders, and a master mute control with smooth gain ramping.

### Phase 4: Task-Boxed Session Checklist
- [x] **Step 4.1:** Create `TaskService` with `localStorage` persistence for session tasks and completed counts.
- [x] **Step 4.2:** Build `TaskPanelComponent` to add, complete, reorder/pin, and delete tasks with estimated Pomodoro counts.
- [x] **Step 4.3:** Display the currently pinned **"Active Focus Task"** directly beneath the main timer ring and auto-increment completed Pomodoros when a Focus session finishes.

### Phase 5: Zen Mode, Keyboard Shortcuts & UI/UX Polish
- [x] **Step 5.1:** Implement **Zen Mode** (`Z`) that smoothly hides sidebars and chrome, leaving only the timer ring and active task.
- [x] **Step 5.2:** Add global keyboard shortcuts (`Space` = Start/Pause, `R` = Reset, `M` = Mute audio, `Z` = Zen Mode, `?` = Shortcut Modal).
- [x] **Step 5.3:** Build an accessible Keyboard Shortcuts modal and refine focus rings, `aria-label`s, and micro-interactions.

### Phase 6: Static Build, Verification & Deployment
- [ ] **Step 6.1:** Run `ng build` and verify zero TypeScript/template errors and clean bundle size.
- [ ] **Step 6.2:** Test responsiveness across desktop, tablet, and mobile viewports, plus `localStorage` and Web Audio behavior.
- [ ] **Step 6.3:** Add deployment configuration (Vercel / Netlify / GitHub Pages) and a portfolio-ready `README.md`.
