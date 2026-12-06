import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../services/task.service';

@Component({
  selector: 'app-task-panel',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './task-panel.component.html',
  styleUrl: './task-panel.component.scss',
})
export class TaskPanelComponent {
  protected readonly taskService = inject(TaskService);

  protected newTaskTitle = '';
  protected newTaskEstimate = signal<number>(1);

  protected adjustEstimate(delta: number): void {
    this.newTaskEstimate.update((val) => Math.min(12, Math.max(1, val + delta)));
  }

  protected submitTask(): void {
    const title = this.newTaskTitle.trim();
    if (!title) {
      return;
    }
    this.taskService.addTask(title, this.newTaskEstimate());
    this.newTaskTitle = '';
    this.newTaskEstimate.set(1);
  }
}
