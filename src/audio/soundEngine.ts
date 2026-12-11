import { GameSettings } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private isMusicPlaying = false;
  private settings: GameSettings = {
    soundEnabled: true,
    musicEnabled: true,
    soundVolume: 0.75,
    musicVolume: 0.35,
    vibrationEnabled: true,
    language: 'en',
    colorblindMode: false,
    animationSpeed: 'normal',
    personalizedAds: false,
    adConsentGranted: true,
  };

  public updateSettings(next: GameSettings): void {
    const musicWasOn = this.settings.musicEnabled;
    this.settings = { ...next };
    if (!next.musicEnabled && musicWasOn) {
      this.stopMusic();
    } else if (next.musicEnabled && !this.isMusicPlaying && this.ctx) {
      this.startMusic();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAudio(): void {
    const ctx = this.ensureContext();
    if (ctx && this.settings.musicEnabled && !this.isMusicPlaying) {
      this.startMusic();
    }
  }

  public playButton(): void {
    if (!this.settings.soundEnabled || this.settings.soundVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.045);
    const vol = 0.08 * this.settings.soundVolume;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playSelect(): void {
    if (!this.settings.soundEnabled || this.settings.soundVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Glass clink harmonic
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(1120, now);
    osc2.frequency.setValueAtTime(1680, now);
    const vol = 0.1 * this.settings.soundVolume;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.13);
    osc2.stop(now + 0.13);
  }

  public playInvalid(): void {
    if (!this.settings.soundEnabled || this.settings.soundVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.14);
    gain.gain.setValueAtTime(0.12 * this.settings.soundVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playPour(layerCount = 1): void {
    if (!this.settings.soundEnabled || this.settings.soundVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = Math.min(0.42, 0.22 + layerCount * 0.05);

    // Filtered noise stream for realistic water flow
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.6;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(1180, now + duration);

    const gain = ctx.createGain();
    const vol = 0.22 * this.settings.soundVolume;
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);

    // ASMR droplet blips during pour
    const drops = Math.min(4, layerCount + 1);
    for (let d = 0; d < drops; d++) {
      const t = now + (d * duration) / drops + 0.03;
      const dropOsc = ctx.createOscillator();
      const dropGain = ctx.createGain();
      dropOsc.type = 'sine';
      const baseF = 440 + d * 110 + (Math.random() * 40 - 20);
      dropOsc.frequency.setValueAtTime(baseF, t);
      dropOsc.frequency.exponentialRampToValueAtTime(baseF * 1.45, t + 0.045);
      dropGain.gain.setValueAtTime(0.08 * this.settings.soundVolume, t);
      dropGain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      dropOsc.connect(dropGain);
      dropGain.connect(ctx.destination);
      dropOsc.start(t);
      dropOsc.stop(t + 0.06);
    }
  }

  public playBottleComplete(): void {
    if (!this.settings.soundEnabled || this.settings.soundVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1 * this.settings.soundVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playWin(): void {
    if (!this.settings.soundEnabled || this.settings.soundVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14 * this.settings.soundVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public startMusic(): void {
    if (this.isMusicPlaying || !this.settings.musicEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.isMusicPlaying = true;

    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    let step = 0;

    const tick = () => {
      if (!this.isMusicPlaying || !this.settings.musicEnabled || !this.ctx) {
        return;
      }
      if (this.settings.musicVolume > 0.01 && this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const freq = scale[(step * 2 + (step % 3)) % scale.length];
        osc.frequency.setValueAtTime(freq, now);
        const peak = 0.045 * this.settings.musicVolume;
        gain.gain.setValueAtTime(0.0005, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 2.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 2.3);
        step++;
      }
      this.musicTimer = window.setTimeout(tick, 1800);
    };

    tick();
  }

  public stopMusic(): void {
    this.isMusicPlaying = false;
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();

export function triggerHaptic(
  pattern: 'light' | 'medium' | 'success' | 'error',
  enabled: boolean
): void {
  if (!enabled || typeof navigator === 'undefined') return;
  try {
    if ('vibrate' in navigator) {
      if (pattern === 'light') navigator.vibrate(12);
      else if (pattern === 'medium') navigator.vibrate(24);
      else if (pattern === 'success') navigator.vibrate([20, 40, 35]);
      else if (pattern === 'error') navigator.vibrate([30, 30, 30]);
    }
  } catch {
    // Ignore unsupported devices
  }
}
