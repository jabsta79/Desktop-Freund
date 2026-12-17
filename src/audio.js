class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  _tone(freq, endFreq, dur, type = 'sine', gain = 0.09, delay = 0) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  click() { this._tone(740, 980, 0.06, 'sine', 0.06); }
  step() { this._tone(130, 75, 0.045, 'triangle', 0.035); }
  pet() { this._tone(520, 780, 0.12, 'sine', 0.07); this._tone(780, 1040, 0.12, 'sine', 0.06, 0.08); }
  munch() {
    this._tone(340, 190, 0.07, 'triangle', 0.08, 0);
    this._tone(390, 210, 0.07, 'triangle', 0.08, 0.11);
    this._tone(450, 240, 0.08, 'triangle', 0.07, 0.22);
  }
  bubble() { this._tone(420, 980, 0.11, 'sine', 0.06); }
  bounce() { this._tone(210, 480, 0.11, 'sine', 0.09); }
  bonk() { this._tone(280, 72, 0.18, 'triangle', 0.15); this._tone(620, 440, 0.12, 'sine', 0.06, 0.05); }
  pow() { this._tone(190, 52, 0.16, 'sawtooth', 0.12); }
  anvil() { this._tone(120, 42, 0.28, 'square', 0.13); this._tone(880, 660, 0.24, 'triangle', 0.07, 0.02); }
  zap() {
    for (let i = 0; i < 4; i++) {
      this._tone(900 + (i % 2) * 520, 320, 0.05, 'sawtooth', 0.07, i * 0.055);
    }
  }
  levelUp() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this._tone(f, f * 1.01, 0.18, 'triangle', 0.08, i * 0.085));
  }
}

export const sfx = new SoundEngine();
