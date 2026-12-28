import { CLIPS } from './clips';
import { announcer } from './announcer';
import { engine } from '../game/instance';
import { useSave } from '../store/saveStore';
import type { GameEvent } from '../game/events';

/**
 * All sound. Effects, music and street ambience are synthesised, voices are short clips.
 * Nothing is created until the first tap, so the page never autoplays.
 *
 *   sfx ─┐
 *   music ─ duck ─┤─ game (sound toggle) ─┐
 *   ambience ─────┘                       ├─ limiter ─ out
 *   voice ─────────────── (voice toggle) ─┘
 */
class AudioEngine {
  ctx: AudioContext | null = null;
  private sfx!: GainNode;
  /** Where one-shot effects go right now: the effects bus, or a panner toward one counter slot. */
  private out!: AudioNode;
  private music!: GainNode;
  private duck!: GainNode;
  private amb!: GainNode;
  private game!: GainNode;
  private voice!: GainNode;
  master!: AudioNode;
  private noise!: AudioBuffer;
  private raw: Record<string, Promise<ArrayBuffer>> = {};
  private clips: Record<string, AudioBuffer> = {};
  private boil: { g: GainNode } | null = null;
  private seq = { next: 0, step: 0, timer: 0 };
  private lastCustomerVoice = 0;

  /** Called at load: downloads the clips so the first payment has no delay. */
  preload() {
    for (const [k, url] of Object.entries(CLIPS)) {
      const p = url.startsWith('data:')
        ? Promise.resolve(Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer as ArrayBuffer)
        : fetch(url).then((r) => { if (!r.ok) throw new Error(`${k}: ${r.status}`); return r.arrayBuffer(); });
      p.catch(() => {});
      this.raw[k] = p;
    }
  }

  /** Must run inside a user gesture. Safe to call every time. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    const gain = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9; limiter.ratio.value = 12; limiter.attack.value = 0.003; limiter.release.value = 0.18;
    limiter.connect(ctx.destination);
    this.master = limiter;
    this.game = gain(1, limiter);
    this.voice = gain(0.92, limiter);
    this.sfx = gain(0.55, this.game);
    this.out = this.sfx;
    this.duck = gain(1, this.game);
    this.music = gain(0.24, this.duck);
    this.amb = gain(0.2, this.duck);
    const n = (this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate));
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.applySettings();
    for (const [k, p] of Object.entries(this.raw)) {
      p.then((b) => ctx.decodeAudioData(b.slice(0))).then((buf) => { this.clips[k] = buf; }).catch(() => {});
    }
    announcer.speak = (amount, rate) => this.sayPayment(amount, rate);
    this.startAmbience();
    this.seq.next = ctx.currentTime + 0.1;
    this.seq.timer = window.setInterval(() => this.schedule(), 60);
    void ctx.resume();
  }

  applySettings() {
    if (!this.ctx) return;
    const s = useSave.getState();
    const t = this.ctx.currentTime;
    this.game.gain.setTargetAtTime(s.sound ? 1 : 0, t, 0.02);
    this.voice.gain.setTargetAtTime(s.voice ? 0.92 : 0, t, 0.02);
  }
  suspend() { void this.ctx?.suspend(); }
  resume() { void this.ctx?.resume(); }

  // ------------------------------------------------------------- voices

  private playClip(key: string, to: AudioNode, vol: number, rate = 1): Promise<void> {
    const buf = this.clips[key];
    if (!this.ctx || !buf) return new Promise((r) => setTimeout(r, 900));
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    s.connect(g).connect(to);
    s.start();
    return new Promise((r) => {
      s.onended = () => r();
      // Safety net if the context is suspended mid-clip.
      setTimeout(r, (buf.duration / rate) * 1000 + 400);
    });
  }

  private async sayPayment(amount: number, rate: number) {
    if (!this.ctx) return;
    const { voice } = useSave.getState();
    if (!voice) return new Promise<void>((r) => setTimeout(r, 1100));
    const t = this.ctx.currentTime;
    // Two-note chime of our own, then the voice, with the music ducked under both.
    this.tone(784, 0.11, 'sine', 0.3, 0, this.voice); this.tone(1175, 0.2, 'sine', 0.3, 0.09, this.voice);
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setTargetAtTime(0.35, t, 0.04);
    await new Promise((r) => setTimeout(r, 170));
    await this.playClip(`pay-${amount}`, this.voice, 1, rate);
    if (this.ctx && announcer.waiting === 0) this.duck.gain.setTargetAtTime(1, this.ctx.currentTime, 0.25);
  }

  private customerVoice(key: string, chance = 1) {
    const now = performance.now();
    if (!useSave.getState().sound || announcer.current || now - this.lastCustomerVoice < 3600 || Math.random() > chance) return;
    this.lastCustomerVoice = now;
    void this.playClip(key, this.out, 1.25, 0.97 + Math.random() * 0.08);
  }

  // ------------------------------------------------------------- synth bricks

  private tone(f: number, dur: number, type: OscillatorType = 'sine', vol = 0.3, delay = 0, to: AudioNode = this.out, slide = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  private hiss(dur: number, freq: number, q: number, vol: number, delay = 0, type: BiquadFilterType = 'bandpass', slide = 0, to: AudioNode = this.out) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(to);
    s.start(t, Math.random());
    s.stop(t + dur + 0.02);
  }
  private horn(vol: number, base = 420, to: AudioNode = this.out, pattern = [0, 0.16, 0.32], dur = 0.11) {
    for (const d of pattern) { this.tone(base, dur, 'sawtooth', vol, d, to); this.tone(base * 1.26, dur, 'square', vol * 0.5, d, to); }
  }
  private clink(d = 0, v = 0.16) { const k = 0.94 + Math.random() * 0.12; this.tone(2350 * k, 0.16, 'sine', v, d); this.tone(3900 * k, 0.09, 'sine', v * 0.6, d); }

  // ------------------------------------------------------------- music and street

  private startAmbience() {
    const ctx = this.ctx!;
    const bed = (freq: number, q: number, vol: number, lfo: number, depth: number) => {
      const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = vol;
      const l = ctx.createOscillator(); l.frequency.value = lfo;
      const lg = ctx.createGain(); lg.gain.value = depth;
      l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(this.amb);
      s.start(); l.start();
      return g;
    };
    bed(130, 0.5, 0.9, 0.13, 0.35); // traffic rumble
    bed(520, 2.2, 0.16, 3.1, 0.12); bed(760, 3, 0.1, 4.3, 0.09); // crowd murmur
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; // pot bubbling, opened by the boil level
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 7;
    const w = ctx.createOscillator(); w.frequency.value = 9; const wg = ctx.createGain(); wg.gain.value = 210; w.connect(wg).connect(f.frequency);
    const g = ctx.createGain(); g.gain.value = 0;
    s.connect(f).connect(g).connect(this.sfx); s.start(); w.start();
    this.boil = { g };
  }

  /** Original 16-step groove: keherwa-style tabla under a plucked tune. Speeds up at the end. */
  private schedule() {
    const ctx = this.ctx!;
    if (ctx.state !== 'running') return;
    const playing = engine.phase === 'playing';
    const final = playing && engine.timer.finalTen && engine.timer.limit > 30;
    const chaos = playing && engine.rush === 3;
    const bpm = final ? 168 : chaos ? 150 : engine.phase === 'menu' ? 96 : 112 + engine.difficulty * 18;
    const step = 60 / bpm / 4;
    if (this.boil) {
      const b = engine.phase === 'playing' && engine.pot.flame !== 'off' ? engine.pot.boil * (0.5 + engine.pot.foam) : 0;
      this.boil.g.gain.setTargetAtTime(b * 0.5, ctx.currentTime, 0.1);
    }
    if (this.seq.next < ctx.currentTime - 0.3) this.seq.next = ctx.currentTime + 0.05;
    while (this.seq.next < ctx.currentTime + 0.16) {
      const i = this.seq.step % 64;
      const d = this.seq.next - ctx.currentTime;
      const s = i % 16;
      if ('x..x..x.x..x....'[s] === 'x') { this.tone(s % 8 ? 120 : 92, 0.22, 'sine', 0.75, d, this.music, -45); }
      if ('..x.x.xx..x.x.x.'[s] === 'x') { this.tone(430 + (s % 3) * 24, 0.07, 'triangle', 0.36, d, this.music); this.hiss(0.03, 3200, 2, 0.12, d, 'bandpass', 0, this.music); }
      if ((final || chaos) && s % 2 === 0) this.hiss(0.03, 7000, 1, 0.16, d, 'highpass', 0, this.music);
      // Bilawal-ish tune in D, four bars.
      const tune = 'a..c.d..f...d.c.a..c.d.f.h..f.d.h..j.h.f.d.f.c..a.c.d...a.......';
      const n = tune[i];
      if (n !== '.' && engine.phase !== 'paused' && engine.phase !== 'over') {
        const semis: Record<string, number> = { a: 0, c: 2, d: 4, f: 7, h: 9, j: 12 };
        const f = 293.66 * 2 ** (semis[n] / 12);
        this.tone(f, 0.34, 'sawtooth', 0.13, d, this.music); this.tone(f * 2.003, 0.18, 'triangle', 0.14, d, this.music);
      }
      if (i === 0 && Math.random() < 0.5) this.horn(0.05, 300 + Math.random() * 200, this.amb, Math.random() < 0.5 ? [0.4, 0.6] : [0.4], 0.16);
      this.seq.next += step;
      this.seq.step++;
    }
  }

  // ------------------------------------------------------------- what each event sounds like

  onEvent(e: GameEvent) {
    if (!this.ctx) return;
    // Sounds that happen at a customer come from that side of the counter.
    const slot = 'slot' in e ? e.slot : undefined;
    this.out = this.sfx;
    if (slot !== undefined && slot >= 0 && this.ctx.createStereoPanner) {
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = (slot - 1) * 0.65;
      pan.connect(this.sfx);
      this.out = pan;
    }
    this.play(e);
    this.out = this.sfx;
    if (e.type === 'paid') announcer.push(e.amount);
  }

  private play(e: GameEvent) {
    switch (e.type) {
      case 'biscuit': for (let i = 0; i < 4; i++) this.hiss(0.05, 2600 + Math.random() * 1800, 1.5, 0.35, i * 0.07); this.tone(1320, 0.14, 'triangle', 0.2, 0.3); break;
      case 'rush': if (e.stage === 3) { this.tone(220, 0.7, 'sawtooth', 0.2, 0, this.out, 660); this.horn(0.12, 500, this.out, [0.5, 0.64, 0.78]); } else if (e.stage) { this.tone(520, 0.1, 'triangle', 0.2); this.tone(780, 0.16, 'triangle', 0.2, 0.1); } break;
      case 'add':
        if (e.what === 'water') { this.hiss(0.34, 900, 1.4, 0.5, 0, 'bandpass', 700); }
        else if (e.what === 'milk') { this.hiss(0.32, 600, 1.2, 0.5, 0, 'bandpass', 500); this.tone(300, 0.2, 'sine', 0.12, 0.05, this.out, 240); }
        else if (e.what === 'sugar') { this.hiss(0.08, 5200, 2, 0.34); this.tone(900 + engine.pot.recipe.sugar * 130, 0.08, 'triangle', 0.22); }
        else { this.hiss(0.13, 2600, 1.2, 0.36); this.tone({ tea: 520, adrak: 620, elaichi: 740, masala: 460 }[e.what as 'tea'] ?? 520, 0.09, 'triangle', 0.24); }
        this.tone(190, 0.07, 'sine', 0.3, 0.16, this.out, 160);
        break;
      case 'reject': if (e.what !== 'milk-refill') this.tone(170, 0.11, 'square', 0.13, 0, this.out, -50); else this.tone(420, 0.3, 'triangle', 0.2, 0, this.out, 380); break;
      case 'milk-refilled': this.tone(660, 0.1, 'triangle', 0.25); this.tone(990, 0.14, 'triangle', 0.25, 0.08); break;
      case 'flame':
        if (e.to === 'high') { for (let i = 0; i < 3; i++) this.hiss(0.02, 4200, 3, 0.5, i * 0.05); this.hiss(0.35, 300, 0.8, 0.8, 0.15, 'lowpass', 500); }
        else this.hiss(0.2, 700, 0.8, 0.4, 0, 'lowpass', -400);
        break;
      case 'ready': this.tone(1480, 0.42, 'sine', 0.13, 0, this.out, 420); this.tone(1490, 0.42, 'triangle', 0.08, 0, this.out, 460); this.hiss(0.4, 5200, 5, 0.12); break;
      case 'alert': for (let i = 0; i < 3; i++) this.tone(880, 0.09, 'square', 0.14, i * 0.14); break;
      case 'spill': this.hiss(0.9, 2400, 0.7, 0.8, 0, 'bandpass', -1700); this.tone(220, 0.5, 'sawtooth', 0.2, 0, this.out, -140); break;
      case 'dump': this.hiss(0.35, 1200, 1, 0.5, 0, 'bandpass', -800); break;
      case 'cup': this.clink(); break;
      case 'pour': this.hiss(0.42, 700, 2.4, 0.6, 0.1, 'bandpass', 1500); this.clink(0.42, 0.1); break;
      case 'serve': this.hiss(0.16, 1500, 1, 0.22, 0, 'bandpass', 1500); this.clink(0.2, 0.12); break;
      case 'arrive': if (e.voice) this.customerVoice(e.voice, 0.5); else this.tone(600, 0.07, 'triangle', 0.12); break;
      case 'correct':
        [0, 4, 7].forEach((s, i) => this.tone(523 * 2 ** ((s + Math.min(engine.combo.count, 9)) / 12), 0.16, 'triangle', 0.24, i * 0.055));
        if (e.perfect && engine.combo.count % 4 === 0) this.customerVoice('v-happy');
        break;
      case 'paid': for (let i = 0; i < 5; i++) this.tone(1500 + Math.random() * 900, 0.07, 'square', 0.055, 0.35 + i * 0.05); break;
      case 'wrong': this.tone(150, 0.32, 'sawtooth', 0.24); this.tone(113, 0.34, 'sawtooth', 0.22, 0.04); this.customerVoice('v-wrong', 0.8); break;
      case 'left': this.tone(260, 0.5, 'sawtooth', 0.2, 0, this.out, -170); this.customerVoice('v-angry', 0.5); break;
      case 'combo': [0, 4, 7, 12, 16, 19].forEach((s, i) => this.tone(440 * 2 ** (s / 12), 0.22, 'square', 0.12, i * 0.06)); this.hiss(0.6, 6000, 0.6, 0.2, 0.3, 'highpass'); break;
      case 'combo-break': this.tone(330, 0.3, 'triangle', 0.2, 0, this.out, -200); break;
      case 'chaos':
        if (e.id === 'traffic') { this.horn(0.3, 415, this.out, [0, 0.2, 0.4, 0.95, 1.1], 0.16); this.hiss(1.6, 160, 0.8, 0.7, 0, 'lowpass', 160); }
        else if (e.id === 'anger') { this.tone(200, 0.25, 'sawtooth', 0.2); this.customerVoice('v-angry'); }
        else if (e.id === 'vip') [0, 5, 9, 12, 17].forEach((s, i) => this.tone(392 * 2 ** (s / 12), 0.3, 'sawtooth', 0.1, i * 0.09));
        else if (e.id === 'blast') { this.tone(70, 0.5, 'sine', 0.9, 0, this.out, -35); this.horn(0.16, 520, this.out, [0.1, 0.25, 0.4]); }
        else [660, 520].forEach((f, i) => this.tone(f, 0.14, 'square', 0.13, i * 0.13));
        break;
      case 'second':
        if (e.left <= 3 && e.left > 0) { this.tone(880, 0.16, 'square', 0.22); this.tone(440, 0.16, 'square', 0.16); }
        else if (e.left < 10 && e.left > 0) this.tone(e.left % 2 ? 1250 : 1000, 0.05, 'square', 0.13);
        break;
      case 'final-ten': this.tone(330, 0.5, 'sawtooth', 0.2, 0, this.out, 330); this.lastCustomerVoice = 0; this.customerVoice('v-last10'); break;
      case 'go': [0, 7, 12].forEach((s, i) => this.tone(392 * 2 ** (s / 12), 0.2, 'square', 0.13, i * 0.08)); this.clink(0.2); break;
      case 'over': [12, 7, 4, 0].forEach((s, i) => this.tone(330 * 2 ** (s / 12), 0.36, 'triangle', 0.26, i * 0.15)); this.hiss(1, 6000, 3, 0.1, 0.2); this.tone(1700, 0.9, 'sine', 0.1, 0.1, this.out, 500); break;
      default:
    }
  }
  click() { if (this.ctx) { this.tone(620, 0.05, 'triangle', 0.2); this.tone(930, 0.06, 'triangle', 0.14, 0.035); } }
}

export const audio = new AudioEngine();
if (import.meta.env.DEV) (globalThis as Record<string, unknown>).__audio = audio;
