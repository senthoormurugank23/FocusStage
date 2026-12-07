import { Injectable, OnDestroy, computed, signal } from '@angular/core';

export type SoundChannelId = 'brown' | 'rain' | 'cafe' | 'drone';

export interface SoundChannel {
  id: SoundChannelId;
  label: string;
  subtitle: string;
  active: boolean;
  volume: number; // 0 to 1
}

interface ChannelGraph {
  gain: GainNode;
  stop: () => void;
}

const MIXER_STORAGE_KEY = 'focusstage_mixer_volumes';

const INITIAL_CHANNELS: readonly SoundChannel[] = [
  { id: 'brown', label: 'Brown Noise', subtitle: 'Deep warm rumble', active: false, volume: 0.55 },
  { id: 'rain', label: 'Soft Rain', subtitle: 'Steady window rain', active: false, volume: 0.5 },
  { id: 'cafe', label: 'Cafe Hum', subtitle: 'Distant room warmth', active: false, volume: 0.4 },
  { id: 'drone', label: 'Lo-Fi Drone', subtitle: 'Calm harmonic pad', active: false, volume: 0.35 },
];

@Injectable({
  providedIn: 'root',
})
export class AudioMixerService implements OnDestroy {
  readonly channels = signal<SoundChannel[]>(this.loadInitialChannels());
  readonly isMuted = signal<boolean>(false);

  readonly activeCount = computed(() => this.channels().filter((c) => c.active).length);

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeGraphs = new Map<SoundChannelId, ChannelGraph>();

  ngOnDestroy(): void {
    this.stopAll();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  toggleChannel(id: SoundChannelId): void {
    const channel = this.channels().find((c) => c.id === id);
    if (!channel) {
      return;
    }

    const nextActive = !channel.active;
    this.channels.update((list) =>
      list.map((item) => (item.id === id ? { ...item, active: nextActive } : item))
    );

    if (nextActive) {
      this.startChannel(id, channel.volume);
    } else {
      this.stopChannel(id);
    }
  }

  setChannelVolume(id: SoundChannelId, volume: number): void {
    const clamped = Math.min(1, Math.max(0, volume));
    this.channels.update((list) =>
      list.map((item) => (item.id === id ? { ...item, volume: clamped } : item))
    );
    this.saveVolumes();

    const graph = this.activeGraphs.get(id);
    if (graph && this.ctx) {
      graph.gain.gain.setTargetAtTime(this.scaledGain(clamped), this.ctx.currentTime, 0.05);
    }
  }

  toggleMute(): void {
    const nextMuted = !this.isMuted();
    this.isMuted.set(nextMuted);

    if (this.masterGain && this.ctx) {
      const target = nextMuted ? 0 : 1;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    }
  }

  stopAll(): void {
    for (const id of Array.from(this.activeGraphs.keys())) {
      this.stopChannel(id);
    }
    this.channels.update((list) => list.map((item) => ({ ...item, active: false })));
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted() ? 0 : 1, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      return this.ctx;
    } catch {
      return null;
    }
  }

  private startChannel(id: SoundChannelId, volume: number): void {
    if (this.activeGraphs.has(id)) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      return;
    }

    const channelGain = ctx.createGain();
    channelGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    channelGain.gain.setTargetAtTime(this.scaledGain(volume), ctx.currentTime, 0.08);
    channelGain.connect(this.masterGain);

    let stopFn: () => void;
    switch (id) {
      case 'brown':
        stopFn = this.buildBrownNoise(ctx, channelGain);
        break;
      case 'rain':
        stopFn = this.buildRain(ctx, channelGain);
        break;
      case 'cafe':
        stopFn = this.buildCafeHum(ctx, channelGain);
        break;
      case 'drone':
        stopFn = this.buildLoFiDrone(ctx, channelGain);
        break;
    }

    this.activeGraphs.set(id, { gain: channelGain, stop: stopFn });
  }

  private stopChannel(id: SoundChannelId): void {
    const graph = this.activeGraphs.get(id);
    if (!graph || !this.ctx) {
      return;
    }
    this.activeGraphs.delete(id);

    const now = this.ctx.currentTime;
    graph.gain.gain.setTargetAtTime(0.0001, now, 0.04);
    setTimeout(() => {
      try {
        graph.stop();
        graph.gain.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }, 180);
  }

  private scaledGain(volume: number): number {
    // Gentle exponential-like curve so mid-slider levels stay soft and non-fatiguing
    return Math.pow(volume, 1.4) * 0.18;
  }

  private buildBrownNoise(ctx: AudioContext, destination: AudioNode): () => void {
    const buffer = this.createNoiseBuffer(ctx, 4, 'brown');
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    filter.Q.value = 0.5;

    source.connect(filter);
    filter.connect(destination);
    source.start();

    return () => {
      source.stop();
      source.disconnect();
      filter.disconnect();
    };
  }

  private buildRain(ctx: AudioContext, destination: AudioNode): () => void {
    const buffer = this.createNoiseBuffer(ctx, 5, 'pink');
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 180;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 880;
    lowpass.Q.value = 0.4;

    const trimGain = ctx.createGain();
    trimGain.gain.value = 0.55;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.1;
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(trimGain);
    trimGain.connect(destination);

    source.start();
    lfo.start();

    return () => {
      source.stop();
      lfo.stop();
      source.disconnect();
      highpass.disconnect();
      lowpass.disconnect();
      trimGain.disconnect();
      lfo.disconnect();
      lfoGain.disconnect();
    };
  }

  private buildCafeHum(ctx: AudioContext, destination: AudioNode): () => void {
    const buffer = this.createNoiseBuffer(ctx, 5, 'pink');
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 260;
    bandpass.Q.value = 0.6;

    const modGain = ctx.createGain();
    modGain.gain.value = 0.7;

    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoDepth.gain.value = 0.08;
    lfo.connect(lfoDepth);
    lfoDepth.connect(modGain.gain);

    source.connect(bandpass);
    bandpass.connect(modGain);
    modGain.connect(destination);

    source.start();
    lfo.start();

    return () => {
      source.stop();
      lfo.stop();
      source.disconnect();
      bandpass.disconnect();
      modGain.disconnect();
      lfo.disconnect();
      lfoDepth.disconnect();
    };
  }

  private buildLoFiDrone(ctx: AudioContext, destination: AudioNode): () => void {
    const freqs = [130.81, 196.0, 261.63]; // C3, G3, C4 soft pure-sine pad
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.18;

    const oscs = freqs.map((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (index - 1) * 2.5;
      osc.connect(filter);
      osc.start();
      return osc;
    });

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.06;
    lfoGain.gain.value = 60;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    filter.connect(padGain);
    padGain.connect(destination);

    return () => {
      oscs.forEach((osc) => {
        osc.stop();
        osc.disconnect();
      });
      lfo.stop();
      lfo.disconnect();
      lfoGain.disconnect();
      filter.disconnect();
      padGain.disconnect();
    };
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    seconds: number,
    kind: 'brown' | 'pink'
  ): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      }
      return buffer;
    }

    // Pink noise (Paul Kellet's refined method)
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private loadInitialChannels(): SoundChannel[] {
    try {
      const raw = localStorage.getItem(MIXER_STORAGE_KEY);
      if (!raw) {
        return INITIAL_CHANNELS.map((c) => ({ ...c }));
      }
      const saved = JSON.parse(raw) as Partial<Record<SoundChannelId, number>>;
      return INITIAL_CHANNELS.map((c) => {
        const v = saved[c.id];
        return {
          ...c,
          volume: typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : c.volume,
        };
      });
    } catch {
      return INITIAL_CHANNELS.map((c) => ({ ...c }));
    }
  }

  private saveVolumes(): void {
    try {
      const volumes: Record<string, number> = {};
      for (const ch of this.channels()) {
        volumes[ch.id] = ch.volume;
      }
      localStorage.setItem(MIXER_STORAGE_KEY, JSON.stringify(volumes));
    } catch {
      // Ignore storage errors
    }
  }
}
