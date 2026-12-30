// Простые звуки на WebAudio: без файлов, всё синтезируется в браузере.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.noiseBuf = null;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.6);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  ok() {
    return this.enabled && this.ctx && this.master;
  }

  tone(freq, dur, type = 'sine', vol = 0.25, slideTo = null, delay = 0) {
    if (!this.ok()) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  noise(dur, vol = 0.3, freq = 800, q = 1, delay = 0) {
    if (!this.ok() || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  click() {
    this.tone(620, 0.06, 'triangle', 0.16, 480);
  }

  shoot() {
    this.tone(150, 0.28, 'sine', 0.7, 38);
    this.noise(0.3, 0.55, 420, 0.7);
  }

  hit(mat) {
    const r = 0.9 + Math.random() * 0.25;
    if (mat === 'ice') {
      this.noise(0.16, 0.38, 3400, 1.6);
      this.tone(1150 * r, 0.12, 'triangle', 0.22, 700);
    } else if (mat === 'stone' || mat === 'sand') {
      this.noise(0.14, 0.4, 500, 0.9);
      this.tone(95 * r, 0.14, 'sine', 0.35, 55);
    } else {
      this.noise(0.12, 0.32, 950, 1.1);
      this.tone(210 * r, 0.09, 'square', 0.14, 110);
    }
  }

  crack(mat) {
    if (mat === 'ice') this.noise(0.09, 0.16, 4200, 2);
    else this.noise(0.08, 0.16, 700, 1.2);
  }

  pop() {
    this.tone(700, 0.09, 'triangle', 0.32, 1080);
    this.tone(1080, 0.1, 'sine', 0.2, 1400, 0.05);
  }

  collapse() {
    this.noise(0.55, 0.34, 190, 0.7);
    this.tone(70, 0.5, 'sine', 0.35, 40);
  }

  win() {
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((n, i) => this.tone(n, 0.22, 'triangle', 0.28, null, i * 0.11));
    this.tone(1319, 0.5, 'sine', 0.18, null, 0.55);
  }

  fail() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => this.tone(n, 0.26, 'sawtooth', 0.13, null, i * 0.13));
  }
}
