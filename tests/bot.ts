import { Engine } from '../src/game/engine';
import type { ModeId } from '../src/game/mechanics/types';

export const seeded = (s: number) => () => {
  s |= 0; s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Plays through the public actions only, one tap at a time, with optional slips. */
export function play(mode: ModeId, seed: number, tapEvery: number, slip = 0, maxSeconds = 400) {
  const rng = seeded(seed);
  const e = new Engine(rng);
  const slips = seeded(seed + 999);
  const amounts: number[] = [];
  const chaos: string[] = [];
  e.bus.on((ev) => {
    if (ev.type === 'paid') amounts.push(ev.amount);
    if (ev.type === 'chaos') chaos.push(ev.id);
  });
  e.start(mode);
  const dt = 1 / 60;
  let next = 0;
  let t = 0;
  let focus = -1;
  while (e.phase !== 'over' && t < maxSeconds) {
    e.tick(dt);
    t += dt;
    if (e.phase !== 'playing' || t < next) continue;
    next = t + tapEvery * (0.7 + slips() * 0.6);
    if (e.milkEmpty) { e.add('milk'); continue; }
    const ready = [0, 1, 2].filter((s) => e.atSlot(s)?.state === 'waiting');
    if (!ready.length) { if (e.pot.foam > 0.3) e.toggleFlame(); continue; }
    // Stay on one customer until done, the way a person does.
    if (!ready.includes(focus)) {
      const cheap = ready.map((s) => ({ s, st: e.nextStep(s), p: e.atSlot(s)!.patience }));
      const serveNow = cheap.find((c) => c.st?.target.startsWith('customer'));
      const noDump = cheap.filter((c) => c.st && c.st.target !== 'dump');
      focus = (serveNow ?? (noDump.length ? noDump : cheap).sort((a, b) => a.p - b.p)[0]).s;
    }
    const step = e.nextStep(focus);
    if (!step) { const f = e.cups.findIndex((c) => c?.recipe); if (f >= 0) { e.selected = f; e.cups[f] = null; } continue; }
    if (step.target === 'wait') { if (e.pot.foam > 0.3) e.toggleFlame(); continue; }
    if (slip && slips() < slip) { e.add('sugar'); continue; }
    step.do();
  }
  return { e, amounts, chaos, t };
}
