import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { TimerService } from '../../timer/services/timer.service';

export interface FocusTask {
  id: string;
  title: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  completed: boolean;
  pinned: boolean;
}

const TASKS_STORAGE_KEY = 'focusstage_tasks';

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  private readonly timer = inject(TimerService);

  readonly tasks = signal<FocusTask[]>(this.loadTasks());

  readonly pinnedTask = computed(
    () => this.tasks().find((task) => task.pinned && !task.completed) ?? null
  );

  readonly activeTasks = computed(() => this.tasks().filter((task) => !task.completed));
  readonly completedTasks = computed(() => this.tasks().filter((task) => task.completed));

  private lastSeenPomodoros = this.timer.completedPomodoros();

  constructor() {
    effect(() => {
      this.saveTasks(this.tasks());
    });

    effect(() => {
      const current = this.timer.completedPomodoros();
      if (current > this.lastSeenPomodoros) {
        const delta = current - this.lastSeenPomodoros;
        this.lastSeenPomodoros = current;
        this.incrementPinnedTask(delta);
      } else {
        this.lastSeenPomodoros = current;
      }
    });
  }

  addTask(title: string, estimatedPomodoros = 1): void {
    const trimmed = title.trim();
    if (!trimmed) {
      return;
    }
    const estimate = Math.min(12, Math.max(1, Math.round(estimatedPomodoros || 1)));
    const hasPinned = this.pinnedTask() !== null;

    const newTask: FocusTask = {
      id: this.createId(),
      title: trimmed,
      estimatedPomodoros: estimate,
      completedPomodoros: 0,
      completed: false,
      pinned: !hasPinned,
    };

    this.tasks.update((list) => [newTask, ...list]);
  }

  toggleComplete(id: string): void {
    this.tasks.update((list) =>
      list.map((task) => {
        if (task.id !== id) {
          return task;
        }
        const completed = !task.completed;
        return {
          ...task,
          completed,
          pinned: completed ? false : task.pinned,
        };
      })
    );
  }

  pinTask(id: string): void {
    this.tasks.update((list) =>
      list.map((task) => ({
        ...task,
        pinned: task.id === id && !task.completed ? !task.pinned : false,
      }))
    );
  }

  deleteTask(id: string): void {
    this.tasks.update((list) => list.filter((task) => task.id !== id));
  }

  clearCompleted(): void {
    this.tasks.update((list) => list.filter((task) => !task.completed));
  }

  private incrementPinnedTask(delta: number): void {
    const pinned = this.pinnedTask();
    if (!pinned) {
      return;
    }
    this.tasks.update((list) =>
      list.map((task) =>
        task.id === pinned.id
          ? { ...task, completedPomodoros: task.completedPomodoros + delta }
          : task
      )
    );
  }

  private createId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  private loadTasks(): FocusTask[] {
    try {
      const raw = localStorage.getItem(TASKS_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter(
        (item): item is FocusTask =>
          typeof item === 'object' &&
          item !== null &&
          typeof item.id === 'string' &&
          typeof item.title === 'string'
      );
    } catch {
      return [];
    }
  }

  private saveTasks(tasks: FocusTask[]): void {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage errors
    }
  }
}
