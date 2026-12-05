// Sintetizador leve via Web Audio API. Sem arquivos externos.
export type Track = 'town' | 'battle' | 'route' | 'none';
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  volume = 0.5;
  muted = false;
  private ensure() {
    if (!this.ctx) { this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); this.master = this.ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(this.ctx.destination); }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }
  setVolume(v: number) { this.volume = v; if (this.master) this.master.gain.value = this.muted ? 0 : v; }
  toggleMute(): boolean { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : this.volume; return this.muted; }
  private tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.12, when = 0) {
    try {
      const ctx = this.ensure(); const t = ctx.currentTime + when;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.master!); o.start(t); o.stop(t + dur + 0.05);
    } catch { /* áudio indisponível */ }
  }
  footstep() { this.tone(180 + (this.step++ % 2) * 40, 0.06, 'triangle', 0.06); }
  blip() { this.tone(880, 0.05, 'square', 0.06); }
  confirm() { this.tone(660, 0.07, 'square', 0.1); this.tone(990, 0.1, 'square', 0.1, 0.07); }
  capture() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.15, 'sine', 0.12, i * 0.12)); }
  heal() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.1, i * 0.15)); }
  badge() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.12, i * 0.15)); }
  fanfare() { [523, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, 'square', 0.08, i * 0.13)); }
  hit() { this.tone(120, 0.12, 'sawtooth', 0.14); }
  evolve() { [440, 554, 659, 880, 1108].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.1, i * 0.1)); }
  playTrack(track: Track) {
    this.stopTrack();
    if (track === 'none') return;
    const melodies: Record<Exclude<Track, 'none'>, number[]> = {
      town: [523, 659, 784, 659, 587, 659, 523, 392],
      route: [392, 523, 659, 523, 440, 523, 659, 784],
      battle: [440, 440, 523, 440, 659, 587, 523, 392],
    };
    const notes = melodies[track];
    let i = 0;
    const beat = track === 'battle' ? 220 : 340;
    this.musicTimer = window.setInterval(() => { this.tone(notes[i % notes.length], 0.28, 'triangle', 0.05); if (i % 2 === 0) this.tone(notes[i % notes.length] / 2, 0.3, 'sine', 0.05); i++; }, beat);
  }
  stopTrack() { if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; } }
}
export const audio = new AudioEngine();
