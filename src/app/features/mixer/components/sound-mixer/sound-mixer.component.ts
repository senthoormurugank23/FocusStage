import { Component, inject } from '@angular/core';
import { AudioMixerService, SoundChannelId } from '../../services/audio-mixer.service';

@Component({
  selector: 'app-sound-mixer',
  standalone: true,
  templateUrl: './sound-mixer.component.html',
  styleUrl: './sound-mixer.component.scss',
})
export class SoundMixerComponent {
  protected readonly mixer = inject(AudioMixerService);

  protected onVolumeInput(id: SoundChannelId, event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = Number(input.value) / 100;
    this.mixer.setChannelVolume(id, value);
  }

  protected volumePercent(volume: number): number {
    return Math.round(volume * 100);
  }
}
