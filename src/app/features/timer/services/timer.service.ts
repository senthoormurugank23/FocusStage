import { Injectable, OnDestroy, computed, effect, signal } from '@angular/core';

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

export interface TimerDurations {
  focus: number;
  shortBreak: number;
  longBreak: number;
}

const DEFAULT_DURATIONS: TimerDurations = {
  focus: 25,
  shortBreak: 5,
  longBreak: 15,
};

const SETTINGS_STORAGE_KEY = 'focusstage_timer_settings';
const DEFAULT_PAGE_TITLE = 'FocusStage — Ambient Workspace & Pomodoro Studio';

@Injectable({
  providedIn: 'root',
})
export class TimerService implements OnDestroy {
  readonly durations = signal<TimerDurations>(this.loadDurations());
  readonly mode = signal<TimerMode>('focus');
  readonly remainingSeconds = signal<number>(this.durations().focus * 60);
  readonly isRunning = signal<boolean>(false);
  readonly completedPomodoros = signal<number>(0);
  readonly notificationsEnabled = signal<boolean>(this.hasNotificationPermission());

  readonly totalSeconds = computed(() => this.durations()[this.mode()] * 60);

  readonly progress = computed(() => {
    const total = this.totalSeconds();
    if (total <= 0) {
      return 0;
    }
    return Math.min(1, Math.max(0, (total - this.remainingSeconds()) / total));
  });

  readonly formattedTime = computed(() => {
    const secs = Math.max(0, this.remainingSeconds());
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  });

  readonly modeLabel = computed(() => {
    switch (this.mode()) {
      case 'focus':
        return 'Focus Session';
      case 'shortBreak':
        return 'Short Break';
      case 'longBreak':
        return 'Long Break';
    }
  });

  readonly isBreak = computed(() => this.mode() !== 'focus');

  private intervalId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      const running = this.isRunning();
      const time = this.formattedTime();
      const label = this.modeLabel();
      const isAtStart = this.remainingSeconds() === this.totalSeconds();

      if (running || !isAtStart) {
        document.title = `${time} — ${label} | FocusStage`;
      } else {
        document.title = DEFAULT_PAGE_TITLE;
      }
    });
  }

  ngOnDestroy(): void {
    this.clearInterval();
  }

  start(): void {
    if (this.isRunning()) {
      return;
    }
    if (this.remainingSeconds() <= 0) {
      this.remainingSeconds.set(this.totalSeconds());
    }
    this.isRunning.set(true);
    this.clearInterval();
    this.intervalId = setInterval(() => {
      this.tick();
    }, 1000);
  }

  pause(): void {
    this.isRunning.set(false);
    this.clearInterval();
  }

  toggle(): void {
    if (this.isRunning()) {
      this.pause();
    } else {
      this.start();
    }
  }

  reset(): void {
    this.pause();
    this.remainingSeconds.set(this.totalSeconds());
  }

  setMode(mode: TimerMode): void {
    this.pause();
    this.mode.set(mode);
    this.remainingSeconds.set(this.durations()[mode] * 60);
  }

  skipToNext(): void {
    this.pause();
    const current = this.mode();
    if (current === 'focus') {
      const nextMode =
        (this.completedPomodoros() + 1) % 4 === 0 ? 'longBreak' : 'shortBreak';
      this.mode.set(nextMode);
    } else {
      this.mode.set('focus');
    }
    this.remainingSeconds.set(this.totalSeconds());
  }

  updateDurations(next: TimerDurations): void {
    const sanitized: TimerDurations = {
      focus: this.clampMinutes(next.focus, DEFAULT_DURATIONS.focus),
      shortBreak: this.clampMinutes(next.shortBreak, DEFAULT_DURATIONS.shortBreak),
      longBreak: this.clampMinutes(next.longBreak, DEFAULT_DURATIONS.longBreak),
    };
    this.durations.set(sanitized);
    this.saveDurations(sanitized);
    if (!this.isRunning()) {
      this.remainingSeconds.set(sanitized[this.mode()] * 60);
    }
  }

  resetDefaultDurations(): void {
    this.updateDurations(DEFAULT_DURATIONS);
  }

  async toggleNotifications(): Promise<void> {
    if (typeof Notification === 'undefined') {
      return;
    }
    if (this.notificationsEnabled()) {
      this.notificationsEnabled.set(false);
      return;
    }
    if (Notification.permission === 'granted') {
      this.notificationsEnabled.set(true);
      return;
    }
    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      this.notificationsEnabled.set(permission === 'granted');
    }
  }

  private tick(): void {
    const current = this.remainingSeconds();
    if (current > 1) {
      this.remainingSeconds.set(current - 1);
      return;
    }

    this.remainingSeconds.set(0);
    this.handleSessionComplete();
  }

  private handleSessionComplete(): void {
    this.pause();
    this.playCompletionChime();

    const finishedMode = this.mode();
    if (finishedMode === 'focus') {
      const totalDone = this.completedPomodoros() + 1;
      this.completedPomodoros.set(totalDone);
      const nextMode: TimerMode = totalDone % 4 === 0 ? 'longBreak' : 'shortBreak';
      this.notifyUser(
        'Focus session complete!',
        nextMode === 'longBreak'
          ? 'Great work — time for a long break.'
          : 'Nice focus! Take a short break.'
      );
      this.mode.set(nextMode);
    } else {
      this.notifyUser('Break finished', 'Ready to start your next focus session.');
      this.mode.set('focus');
    }

    this.remainingSeconds.set(this.totalSeconds());
  }

  private notifyUser(title: string, body: string): void {
    if (
      !this.notificationsEnabled() ||
      typeof Notification === 'undefined' ||
      Notification.permission !== 'granted'
    ) {
      return;
    }
    try {
      new Notification(title, { body });
    } catch {
      // Ignore notification errors in restricted contexts
    }
  }

  private playCompletionChime(): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        return;
      }
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const notes = [523.25, 659.25]; // C5 -> E5 gentle chime
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.16;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.8);
      });

      setTimeout(() => {
        void ctx.close();
      }, 1500);
    } catch {
      // Ignore Web Audio errors if blocked
    }
  }

  private clearInterval(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private clampMinutes(value: number, fallback: number): number {
    if (!Number.isFinite(value)) {
      return fallback;
    }
    return Math.min(120, Math.max(1, Math.round(value)));
  }

  private hasNotificationPermission(): boolean {
    return typeof Notification !== 'undefined' && Notification.permission === 'granted';
  }

  private loadDurations(): TimerDurations {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) {
        return DEFAULT_DURATIONS;
      }
      const parsed = JSON.parse(raw) as Partial<TimerDurations>;
      return {
        focus: this.clampMinutes(Number(parsed.focus), DEFAULT_DURATIONS.focus),
        shortBreak: this.clampMinutes(Number(parsed.shortBreak), DEFAULT_DURATIONS.shortBreak),
        longBreak: this.clampMinutes(Number(parsed.longBreak), DEFAULT_DURATIONS.longBreak),
      };
    } catch {
      return DEFAULT_DURATIONS;
    }
  }

  private saveDurations(durations: TimerDurations): void {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(durations));
    } catch {
      // Ignore storage errors
    }
  }
}
