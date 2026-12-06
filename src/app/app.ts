import { Component, HostListener, inject } from '@angular/core';
import { HeaderComponent } from './core/components/header/header.component';
import { ThemeService } from './core/services/theme.service';
import { SoundMixerComponent } from './features/mixer/components/sound-mixer/sound-mixer.component';
import { AudioMixerService } from './features/mixer/services/audio-mixer.service';
import { TaskPanelComponent } from './features/tasks/components/task-panel/task-panel.component';
import { TimerRingComponent } from './features/timer/components/timer-ring/timer-ring.component';
import { TimerService } from './features/timer/services/timer.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [HeaderComponent, TimerRingComponent, SoundMixerComponent, TaskPanelComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly themeService = inject(ThemeService);
  protected readonly timerService = inject(TimerService);
  protected readonly audioMixer = inject(AudioMixerService);

  @HostListener('document:keydown', ['$event'])
  protected handleKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (event.key === 'Escape') {
      if (this.themeService.shortcutsOpen()) {
        this.themeService.closeShortcuts();
      } else if (this.themeService.zenMode()) {
        this.themeService.setZenMode(false);
      }
      return;
    }

    if (event.key === '?' || (event.shiftKey && event.key === '/')) {
      event.preventDefault();
      this.themeService.toggleShortcuts();
      return;
    }

    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    if (event.code === 'Space' && !this.themeService.shortcutsOpen()) {
      // Avoid hijacking Space when user explicitly focuses a button/link
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'A')) {
        return;
      }
      event.preventDefault();
      this.timerService.toggle();
      return;
    }

    const key = event.key.toLowerCase();
    if (key === 'r') {
      event.preventDefault();
      this.timerService.reset();
      return;
    }

    if (key === 'z') {
      event.preventDefault();
      this.themeService.toggleZenMode();
      return;
    }

    if (key === 'm') {
      event.preventDefault();
      this.audioMixer.toggleMute();
      return;
    }

    if (key === '1') {
      event.preventDefault();
      this.timerService.setMode('focus');
      return;
    }

    if (key === '2') {
      event.preventDefault();
      this.timerService.setMode('shortBreak');
      return;
    }

    if (key === '3') {
      event.preventDefault();
      this.timerService.setMode('longBreak');
    }
  }
}
