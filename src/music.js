// Фоновая музыка «В ЩЕПКИ! 3D»: всё синтезируется в браузере (WebAudio), без файлов.
// У каждого фона своя тема: темп, аккорды, бас, арпеджио, мелодия и барабаны.

const NOTE = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// chords: аккорды { r: бас (midi), notes: [midi...] } по одному на такт.
// Паттерны — 16 шагов на такт (шестнадцатые).
const TRACKS = {
  // 1. Ветреная пустыня — тёплый электро-бит с восточным оттенком
  wind: {
    name: 'Ветреная пустыня',
    bpm: 100,
    delayBeats: 0.75, delayFb: 0.34,
    pad: { wave: 'sawtooth', cut: 1100, vol: 0.07, attack: 0.35 },
    chords: [
      { r: 38, notes: [50, 57, 62, 65] }, // Dm
      { r: 34, notes: [46, 53, 58, 62] }, // Bb
      { r: 41, notes: [53, 57, 60, 65] }, // F
      { r: 36, notes: [48, 55, 60, 64] }, // C
    ],
    bass: { wave: 'sawtooth', cut: 420, vol: 0.2, oct: 12, pat: [0, -1, 0, -1, 0, -1, 0, 7, 0, -1, 0, -1, 12, -1, 7, -1] },
    arp: { wave: 'triangle', vol: 0.085, cut: 2600, oct: 12, pat: [0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 4, 2, 3, 1, 2, 0] },
    lead: null,
    kick: 'x...x...x..x....',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.',
    clap: false,
  },

  // 2. Северное сияние — эфирный эмбиент с колокольчиками
  aurora: {
    name: 'Северное сияние',
    bpm: 84,
    delayBeats: 1.5, delayFb: 0.45,
    pad: { wave: 'sawtooth', cut: 900, vol: 0.065, attack: 0.9 },
    chords: [
      { r: 42, notes: [54, 57, 61, 64] }, // F#m
      { r: 38, notes: [50, 57, 61, 66] }, // D
      { r: 45, notes: [52, 57, 61, 64] }, // A
      { r: 40, notes: [47, 52, 56, 59] }, // E
    ],
    bass: { wave: 'sine', cut: 300, vol: 0.24, oct: 12, pat: [0, -1, -1, -1, -1, -1, -1, -1, 0, -1, -1, -1, -1, -1, 7, -1] },
    arp: { wave: 'triangle', vol: 0.11, cut: 3200, oct: 24, pat: [0, -1, 2, -1, 3, -1, 1, -1, 4, -1, 2, -1, 3, -1, 1, -1] },
    lead: { wave: 'sine', vol: 0.075, cut: 2200, oct: 12, pat: [7, null, null, null, null, null, 3, null, null, null, 10, null, null, null, null, null, 12, null, null, null, null, null, 10, null, null, null, 7, null, null, null, null, null] },
    kick: 'x.......x.......',
    snare: '................',
    hat: '....x.......x...',
    clap: false,
  },

  // 3. Орбита — космический электро-транс
  space: {
    name: 'Орбита пустынной планеты',
    bpm: 112,
    delayBeats: 0.75, delayFb: 0.38,
    pad: { wave: 'sawtooth', cut: 1500, vol: 0.06, attack: 0.25 },
    chords: [
      { r: 40, notes: [52, 59, 64, 67] }, // Em
      { r: 36, notes: [48, 55, 60, 64] }, // C
      { r: 43, notes: [50, 55, 59, 62] }, // G
      { r: 38, notes: [50, 57, 62, 66] }, // D
    ],
    bass: { wave: 'sawtooth', cut: 520, vol: 0.22, oct: 12, pat: [0, 0, -1, 0, 0, 12, -1, 0, 0, 0, -1, 0, 0, 7, 12, -1] },
    arp: { wave: 'square', vol: 0.06, cut: 2400, oct: 12, pat: [0, 1, 2, 3, 2, 1, 0, 2, 1, 2, 3, 4, 3, 2, 1, 0] },
    lead: { wave: 'sawtooth', vol: 0.05, cut: 2000, oct: 12, pat: [7, null, null, 3, null, 7, 10, null, 12, null, 10, 7, null, 3, null, null, 7, null, null, 3, null, 7, 12, null, 15, null, 14, 12, null, 10, null, null] },
    kick: 'x...x...x...x...',
    snare: '....x.......x...',
    hat: 'x.xxx.xxx.xxx.xx',
    clap: '....x.......x...',
  },

  // 4. Закат в каньоне — synthwave
  sunset: {
    name: 'Закат в каньоне',
    bpm: 104,
    delayBeats: 0.75, delayFb: 0.36,
    pad: { wave: 'sawtooth', cut: 1400, vol: 0.06, attack: 0.3 },
    chords: [
      { r: 37, notes: [49, 56, 61, 64] }, // C#m
      { r: 33, notes: [45, 52, 57, 61] }, // A
      { r: 40, notes: [47, 52, 56, 59] }, // E
      { r: 35, notes: [47, 54, 59, 63] }, // B
    ],
    bass: { wave: 'sawtooth', cut: 460, vol: 0.21, oct: 12, pat: [0, -1, 0, -1, 0, -1, 12, -1, 0, -1, 0, -1, 0, -1, 12, 7] },
    arp: { wave: 'sawtooth', vol: 0.045, cut: 2600, oct: 24, pat: [0, 2, 1, 3, 2, 4, 3, 1, 2, 0, 2, 3, 4, 2, 1, 0] },
    lead: { wave: 'triangle', vol: 0.075, cut: 2400, oct: 12, pat: [12, null, null, 15, null, 12, null, 10, null, null, 7, null, null, 10, 12, null, 15, null, null, 12, null, 10, null, 7, null, null, 5, null, 7, null, null, null] },
    kick: 'x...x...x.x.....',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.',
    clap: false,
  },

  // 5. Ледяная лунная ночь — холодный спокойный бит
  moon: {
    name: 'Ледяная лунная ночь',
    bpm: 92,
    delayBeats: 1.0, delayFb: 0.42,
    pad: { wave: 'triangle', cut: 1000, vol: 0.085, attack: 0.7 },
    chords: [
      { r: 42, notes: [54, 61, 66, 69] }, // F#m
      { r: 38, notes: [50, 57, 62, 66] }, // D
      { r: 45, notes: [52, 57, 61, 64] }, // A
      { r: 40, notes: [52, 56, 59, 64] }, // E
    ],
    bass: { wave: 'sine', cut: 320, vol: 0.25, oct: 12, pat: [0, -1, -1, -1, -1, -1, -1, -1, 0, -1, -1, -1, 0, -1, 7, -1] },
    arp: { wave: 'triangle', vol: 0.1, cut: 3000, oct: 24, pat: [0, -1, 3, -1, 2, -1, 1, -1, 0, -1, 3, -1, 4, -1, 2, -1] },
    lead: null,
    kick: 'x.......x.......',
    snare: '....x.......x...',
    hat: '..x...x...x...x.',
    clap: false,
  },
};

const VOL = 0.8;

export class Music {
  constructor() {
    this.ctx = null;
    this.out = null;
    this.analyser = null;
    this.timer = null;
    this.key = 'wind';
    this.tr = null;
    this.step = 0;
    this.nextTime = 0;
    this.stepDur = 0.15;
    this.duckK = 1;
    this.enabled = true;
    this.pending = null;
    this.noise = null;
    this.freq = null;
  }

  attach(ctx, master) {
    if (this.ctx || !ctx || !master) return;
    try {
      this.ctx = ctx;
      this.out = ctx.createGain();
      this.out.gain.value = 0;
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.out.connect(this.analyser);
      this.analyser.connect(master);
      this.freq = new Uint8Array(this.analyser.frequencyBinCount);
      // дилей-шина: вход -> линия задержки -> фильтр -> обратно в линию и в выход
      const d = ctx.createDelay(1.5);
      d.delayTime.value = 0.3;
      const fb = ctx.createGain();
      fb.gain.value = 0.35;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2300;
      this.delayIn = ctx.createGain();
      this.delayIn.gain.value = 1;
      this.delayIn.connect(d);
      d.connect(lp);
      lp.connect(fb);
      fb.connect(d);
      d.connect(this.out);
      this.delay = d;
      this.delayFb = fb;
      const len = Math.floor(ctx.sampleRate * 0.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      this.noise = buf;
    } catch (e) {
      this.ctx = null;
      this.out = null;
      this.analyser = null;
    }
  }

  // какой теме играть (ключ панорамы уровня)
  setTrack(key) {
    if (!TRACKS[key]) key = 'wind';
    if (key === this.key && (this.tr || !this.ctx || !this.enabled)) return;
    this.key = key;
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (!this.timer || !this.tr) {
      this.applyTrack(key);
      this.start();
      return;
    }
    // плавная смена темы
    this.pending = { key, at: now + 0.4 };
    try {
      this.out.gain.cancelScheduledValues(now);
      this.out.gain.setValueAtTime(this.out.gain.value, now);
      this.out.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    } catch (e) {}
  }

  applyTrack(key) {
    this.key = TRACKS[key] ? key : 'wind';
    this.tr = TRACKS[this.key];
    this.trKey = this.key;
    this.step = 0;
    this.stepDur = 60 / this.tr.bpm / 4;
    const beat = 60 / this.tr.bpm;
    if (this.delay) this.delay.delayTime.value = Math.min(1.4, beat * this.tr.delayBeats);
    if (this.delayFb) this.delayFb.gain.value = this.tr.delayFb;
  }

  sync(enabled) {
    this.enabled = !!enabled;
    if (!this.ctx) return;
    if (this.enabled) {
      if (!this.timer || this.trKey !== this.key) {
        if (!this.tr || this.trKey !== this.key) {
          this.applyTrack(this.key);
          this.pending = null;
          this.nextTime = this.ctx.currentTime + 0.06;
        }
        if (!this.timer) this.start();
        else {
          try {
            const now = this.ctx.currentTime;
            this.out.gain.cancelScheduledValues(now);
            this.out.gain.setValueAtTime(Math.max(0.0001, this.out.gain.value), now);
            this.out.gain.linearRampToValueAtTime(VOL * this.duckK, now + 0.4);
          } catch (e) {}
        }
      }
    } else {
      this.stop();
    }
  }

  start() {
    if (!this.ctx || !this.tr || !this.enabled) return;
    if (this.timer) return;
    const now = this.ctx.currentTime;
    this.nextTime = now + 0.08;
    try {
      this.out.gain.cancelScheduledValues(now);
      this.out.gain.setValueAtTime(Math.max(0.0001, this.out.gain.value), now);
      this.out.gain.linearRampToValueAtTime(VOL * this.duckK, now + 0.5);
    } catch (e) {}
    this.timer = setInterval(() => this.tick(), 40);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.pending = null;
    if (this.ctx && this.out) {
      try {
        const now = this.ctx.currentTime;
        this.out.gain.cancelScheduledValues(now);
        this.out.gain.setValueAtTime(this.out.gain.value, now);
        this.out.gain.linearRampToValueAtTime(0.0001, now + 0.18);
      } catch (e) {}
    }
  }

  // приглушить музыку (пауза)
  duck(k) {
    this.duckK = k;
    if (!this.ctx || !this.out) return;
    try {
      const now = this.ctx.currentTime;
      this.out.gain.cancelScheduledValues(now);
      this.out.gain.setValueAtTime(this.out.gain.value, now);
      this.out.gain.linearRampToValueAtTime(this.timer ? VOL * k : 0.0001, now + 0.2);
    } catch (e) {}
  }

  tick() {
    const ctx = this.ctx;
    if (!ctx || !this.tr) return;
    const now = ctx.currentTime;
    if (this.pending && now >= this.pending.at) {
      const key = this.pending.key;
      this.pending = null;
      this.applyTrack(key);
      this.trKey = key;
      this.nextTime = now + 0.05;
      try {
        this.out.gain.cancelScheduledValues(now);
        this.out.gain.setValueAtTime(Math.max(0.0001, this.out.gain.value), now);
        this.out.gain.linearRampToValueAtTime(VOL * this.duckK, now + 0.5);
      } catch (e) {}
    }
    if (ctx.state !== 'running') return;
    if (this.nextTime < now - 0.25) this.nextTime = now + 0.06; // вкладка спала — догоняем без каши
    let guard = 0;
    while (this.nextTime < now + 0.12 && guard++ < 8) {
      this.playStep(this.step, this.nextTime);
      this.step++;
      this.nextTime += this.stepDur;
    }
  }

  playStep(step, t) {
    const tr = this.tr;
    const ctx = this.ctx;
    const chord = tr.chords[Math.floor(step / 16) % tr.chords.length];
    const st = step % 16;
    const barDur = this.stepDur * 16;
    if (st === 0) this.pad(chord, t, barDur, tr.pad);
    if (tr.bass) {
      const o = tr.bass.pat[st];
      if (o >= 0) this.bass(NOTE(chord.r + o + tr.bass.oct), t, this.stepDur * 1.7, tr.bass);
    }
    if (tr.arp) {
      const idx = tr.arp.pat[st];
      if (idx >= 0) {
        const n = chord.notes[idx % chord.notes.length] + tr.arp.oct + 12 * Math.floor(idx / chord.notes.length);
        this.pluck(NOTE(n), t, tr.arp.wave, tr.arp.vol, tr.arp.cut, 0.22, 0.45, st % 2 ? -0.35 : 0.35);
      }
    }
    if (tr.lead) {
      const o = tr.lead.pat[step % tr.lead.pat.length];
      if (o !== null && o !== undefined) {
        const n = chord.r + o + tr.lead.oct + 12;
        this.pluck(NOTE(n), t, tr.lead.wave, tr.lead.vol, tr.lead.cut, this.stepDur * 2.2, 0.6, 0);
      }
    }
    if (tr.kick && tr.kick[st] === 'x') this.kick(t, st % 4 === 0 ? 1 : 0.8);
    if (tr.snare && tr.snare[st] === 'x') this.snare(t, 0.16);
    if (tr.clap && tr.clap[st] === 'x') this.noiseHit(t, 0.1, 1400, 1.4, 0.07, 0.0);
    if (tr.hat && tr.hat[st] === 'x') this.noiseHit(t, 0.045, 8200, 0.8, 0.045 * (st % 2 ? 0.6 : 1), st % 2 ? -0.25 : 0.25);
  }

  // общий голос с огибающей
  voice(type, freq, t, dur, vol, cut, attack, decay, dest, send) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.max(0.004, attack));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.03, dur));
    let node = o;
    if (cut) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(cut, t);
      f.Q.value = 0.9;
      o.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(dest || this.out);
    o.start(t);
    o.stop(t + dur + attack + 0.05);
  }

  pad(chord, t, barDur, cfg) {
    const ctx = this.ctx;
    for (let i = 0; i < chord.notes.length; i++) {
      const f = NOTE(chord.notes[i]);
      const vol = cfg.vol / Math.sqrt(chord.notes.length);
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = cfg.wave;
        o.frequency.setValueAtTime(f, t);
        o.detune.setValueAtTime(det, t);
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(cfg.cut * 0.7, t);
        flt.frequency.linearRampToValueAtTime(cfg.cut, t + barDur * 0.5);
        flt.frequency.linearRampToValueAtTime(cfg.cut * 0.75, t + barDur);
        flt.Q.value = 0.6;
        const g = ctx.createGain();
        const atk = cfg.attack;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + atk);
        g.gain.setValueAtTime(vol, t + barDur * 0.9);
        g.gain.linearRampToValueAtTime(0.0001, t + barDur * 1.18);
        o.connect(flt);
        flt.connect(g);
        g.connect(this.out);
        o.start(t);
        o.stop(t + barDur * 1.22);
      }
    }
  }

  bass(freq, t, dur, cfg) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = cfg.wave;
    o.frequency.setValueAtTime(freq, t);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cfg.cut * 1.6, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(80, cfg.cut * 0.7), t + dur);
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(cfg.vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(cfg.vol * 0.55, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f);
    f.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  // короткий щипок / колокольчик с посылом в дилей
  pluck(freq, t, wave, vol, cut, dur, send, pan) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(freq, t);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cut, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.35), t + dur);
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f);
    f.connect(g);
    let out = g;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      out = p;
    }
    out.connect(this.out);
    if (send > 0 && this.delayIn) {
      const s = ctx.createGain();
      s.gain.value = send;
      out.connect(s);
      s.connect(this.delayIn);
    }
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  kick(t, vel = 1) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.62 * vel, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + 0.27);
  }

  snare(t, vol) {
    this.noiseHit(t, 0.13, 1900, 0.9, vol, 0.05);
    this.voice('triangle', 190, t, 0.09, 0.09, 900, 0.004, 0.08);
  }

  noiseHit(t, dur, freq, q, vol, send) {
    const ctx = this.ctx;
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0003, vol), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.out);
    if (send > 0 && this.delayIn) {
      const s = ctx.createGain();
      s.gain.value = send;
      g.connect(s);
      s.connect(this.delayIn);
    }
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  // громкость для проверки (RMS выхода)
  level() {
    if (!this.analyser || !this.ctx) return 0;
    try {
      this.analyser.getByteTimeDomainData(this.freq);
      let sum = 0;
      for (let i = 0; i < this.freq.length; i++) {
        const v = (this.freq[i] - 128) / 128;
        sum += v * v;
      }
      return Math.sqrt(sum / this.freq.length);
    } catch (e) {
      return 0;
    }
  }

  info() {
    return {
      track: this.key,
      name: this.tr ? this.tr.name : null,
      playing: !!this.timer,
      ctx: this.ctx ? this.ctx.state : 'none',
      rms: +this.level().toFixed(4),
      gain: this.out ? +this.out.gain.value.toFixed(4) : 0,
      step: this.step,
    };
  }
}

export const MUSIC_TRACKS = TRACKS;
