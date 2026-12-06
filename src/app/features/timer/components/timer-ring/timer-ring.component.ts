import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../../tasks/services/task.service';
import { TimerDurations, TimerMode, TimerService } from '../../services/timer.service';

interface ModeTab {
  id: TimerMode;
  label: string;
}

const MODE_TABS: readonly ModeTab[] = [
  { id: 'focus', label: 'Focus' },
  { id: 'shortBreak', label: 'Short Break' },
  { id: 'longBreak', label: 'Long Break' },
];

@Component({
  selector: 'app-timer-ring',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './timer-ring.component.html',
  styleUrl: './timer-ring.component.scss',
})
export class TimerRingComponent {
  protected readonly timer = inject(TimerService);
  protected readonly taskService = inject(TaskService);
  protected readonly modes = MODE_TABS;
  protected readonly settingsOpen = signal(false);

  protected readonly ringRadius = 124;
  protected readonly circumference = 2 * Math.PI * this.ringRadius;

  protected readonly strokeDashoffset = computed(() => {
    return this.circumference * this.timer.progress();
  });

  protected readonly cycleDots = computed(() => {
    const completedInCycle = this.timer.completedPomodoros() % 4;
    return [0, 1, 2, 3].map((idx) => idx < completedInCycle);
  });

  protected draftDurations: TimerDurations = { ...this.timer.durations() };

  protected toggleSettings(): void {
    const next = !this.settingsOpen();
    if (next) {
      this.draftDurations = { ...this.timer.durations() };
    }
    this.settingsOpen.set(next);
  }

  protected saveSettings(): void {
    this.timer.updateDurations(this.draftDurations);
    this.settingsOpen.set(false);
  }

  protected resetDefaults(): void {
    this.timer.resetDefaultDurations();
    this.draftDurations = { ...this.timer.durations() };
  }
}
