# FocusStage

**Ambient Workspace & Task-Boxed Pomodoro Studio** — a zero-signup, 100% client-side focus studio built with Angular 21, SCSS, and the native Web Audio API.

---

## Why FocusStage?

Staying focused often means juggling three separate tabs: a Pomodoro timer, a to-do list, and a background noise stream. **FocusStage** brings all three into a single calm, keyboard-first workspace with instant `localStorage` persistence and zero backend dependencies.

## Key Features

- **Animated SVG Pomodoro Timer:** Focus (`25m`), Short Break (`5m`), and Long Break (`15m`) modes with auto-cycling, customizable durations (`1–120m`), live browser tab title sync, desktop notifications, and a gentle Web Audio completion chime.
- **Procedural Ambient Sound Mixer:** Synthesizes **Brown Noise**, **Soft Rain**, **Cafe Hum**, and **Lo-Fi Drone** in real time using the Web Audio API (`AudioContext`, noise buffers, `BiquadFilterNode`, and LFO modulation) with per-channel volume sliders and smooth gain ramping.
- **Task-Boxed Session Checklist:** Add tasks with estimated Pomodoro counts, pin an **Active Focus Task** directly beneath the timer ring, and automatically track completed Pomodoros per task.
- **Curated Themes & Zen Mode:** Switch between **Midnight Studio**, **Warm Paper**, and **Forest Calm** themes, or press `Z` for distraction-free **Zen Mode**.
- **Keyboard-First Workflow:**
  - `Space` — Start / Pause timer
  - `R` — Reset timer
  - `1` / `2` / `3` — Switch Focus / Short Break / Long Break
  - `M` — Mute / unmute ambient audio
  - `Z` — Toggle Zen Mode
  - `?` — Open Keyboard Shortcuts modal

---

## Tech Stack

- **Framework:** Angular 21 (Standalone Components, Signals, `@angular/forms`)
- **Styling:** SCSS + CSS Custom Properties (multi-theme design tokens)
- **Browser APIs:** Web Audio API, `localStorage`, Notification API

---

## Local Development

```bash
npm install
npm start
```

Open `http://localhost:4200/` in your browser.

## Production Static Build

```bash
npm run build
```

Static output is generated in `dist/focus-stage/browser`.

## Deployment

Pre-configured for zero-config static hosting:
- **Vercel:** Uses [vercel.json](vercel.json) (`dist/focus-stage/browser`).
- **Netlify:** Uses [netlify.toml](netlify.toml).
- **GitHub Pages:** Uses [.github/workflows/deploy.yml](.github/workflows/deploy.yml) on pushes to `main`.
