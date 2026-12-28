import { describe, expect, it } from 'vitest';
import { Engine } from '../src/game/engine';
import { ANNOUNCED_AMOUNTS } from '../src/game/mechanics/config';
import { findIssues, makeOrder, randomOrder, specialOrder } from '../src/game/mechanics/OrderSystem';
import { scoreServe, Ledger } from '../src/game/mechanics/ScoringSystem';
import { multiplierFor } from '../src/game/mechanics/ComboSystem';
import { GameTimer } from '../src/game/mechanics/GameTimer';
import { play, seeded } from './bot';

const run = (e: Engine, s: number) => { for (let i = 0; i < s * 60; i++) e.tick(1 / 60); };
const boot = (seed = 1) => { const e = new Engine(seeded(seed)); e.start('classic'); run(e, 4); return e; };
const brew = (e: Engine) => { e.takeCup('cutting'); e.add('water'); e.add('tea'); e.add('milk'); e.toggleFlame(); };

describe('orders are validated against what was cooked', () => {
  const o = makeOrder({ size: 'cutting', sugar: 1, flavors: ['adrak'] });
  const r = { water: 1, tea: 1, milk: 1, sugar: 1, flavors: ['adrak' as const] };
  it('accepts an exact match', () => expect(findIssues(o, { size: 'cutting', recipe: r })).toEqual([]));
  it.each([
    ['size', { size: 'full' as const, recipe: r }],
    ['sugar-more', { size: 'cutting' as const, recipe: { ...r, sugar: 2 } }],
    ['sugar-less', { size: 'cutting' as const, recipe: { ...r, sugar: 0 } }],
    ['tea-more', { size: 'cutting' as const, recipe: { ...r, tea: 2 } }],
    ['milk-less', { size: 'cutting' as const, recipe: { ...r, milk: 0 } }],
    ['flavor-missing', { size: 'cutting' as const, recipe: { ...r, flavors: [] } }],
    ['flavor-extra', { size: 'cutting' as const, recipe: { ...r, flavors: ['adrak' as const, 'masala' as const] } }],
  ])('rejects %s', (issue, cup) => expect(findIssues(o, cup)).toContain(issue));
});

describe('serving', () => {
  it('pays for a correct chai and not for a wrong one', () => {
    const e = boot();
    brew(e); run(e, 1.6);
    const slot = [1, 0, 2].find((s) => e.atSlot(s)?.state === 'waiting')!;
    e.pour();
    expect(e.serve(slot)).toBe(false); // no sugar yet
    expect(e.ledger).toMatchObject({ wrong: 1, served: 0, coins: 0, score: 0 });
    e.add('sugar'); e.add('sugar'); e.takeCup('cutting'); e.pour();
    expect(e.serve(slot)).toBe(true);
    expect(e.ledger.served).toBe(1);
    expect(e.ledger.coins).toBeGreaterThanOrEqual(10);
  });
  it('cannot pour raw chai or serve an empty tray', () => {
    const e = boot();
    e.takeCup('cutting'); e.add('water');
    expect(e.pour()).toBe(false);
    expect(e.serve(1)).toBe(false);
    expect(e.ledger.wrong).toBe(0);
  });
  it('one tap serves once', () => {
    const e = boot();
    brew(e); e.add('sugar'); e.add('sugar'); run(e, 1.6); e.pour();
    e.serve(1); e.serve(1); e.serve(1);
    expect(e.ledger.served).toBe(1);
  });
});

describe('pot', () => {
  it('spills if a boiling pot is ignored, and low flame prevents it', () => {
    const a = boot(); brew(a); run(a, 8);
    expect(a.ledger.overflows).toBe(1);
    const b = boot(); brew(b); run(b, 1.8); b.toggleFlame(); run(b, 8);
    expect(b.ledger.overflows).toBe(0);
    expect(b.pot.ready).toBe(true);
  });
  it('a batch is 4 cuttings or 2 fulls', () => {
    const e = boot(); brew(e); run(e, 1.6);
    e.pour(); e.takeCup('full'); e.pour(); expect(e.pot.servings).toBe(1);
    e.takeCup('full'); expect(e.pour()).toBe(false);
  });
  it('milk runs out and refills', () => {
    const e = boot(); e.runChaos('doodh'); e.add('water');
    expect(e.add('milk')).toBe(false); run(e, 0.9); expect(e.add('milk')).toBe(true);
  });
});

describe('scoring', () => {
  const ctx = { patience: 1, spilled: false, vip: false, expert: false, cupAge: 0, mult: 1 };
  it('matches the points table', () => {
    const slow = { ...ctx, patience: 0.1 };
    expect(scoreServe(makeOrder(), slow).points).toBe(100);
    expect(scoreServe(makeOrder({ size: 'full' }), slow).points).toBe(150);
    expect(scoreServe(specialOrder(), slow).points).toBe(200);
    expect(scoreServe(makeOrder(), ctx).points).toBe(200); // +50 fast +50 perfect
    const l = new Ledger(); l.score = 500;
    l.penalty('wrong'); l.penalty('left'); l.penalty('overflow');
    expect(l.score).toBe(500 - 50 - 75 - 30);
  });
  it('combo tiers', () => expect([1, 2, 3, 4, 5, 9, 10, 30].map(multiplierFor)).toEqual([1, 1, 1.5, 1.5, 2, 2, 3, 3]));
  it('every possible payment has a voice clip', () => {
    const rng = seeded(5);
    for (let i = 0; i < 4000; i++) {
      const o = randomOrder(rng(), rng);
      for (const patience of [0.1, 1]) {
        expect(ANNOUNCED_AMOUNTS).toContain(scoreServe(o, { ...ctx, patience }).paid);
      }
    }
    for (const patience of [0.1, 1]) expect(ANNOUNCED_AMOUNTS).toContain(scoreServe(specialOrder(), { ...ctx, patience, vip: true }).paid);
  });
});

describe('timer', () => {
  it('runs 60 s exactly once, and reports each second once', () => {
    const t = new GameTimer(60); const seen: number[] = [];
    let n = 0; while (!t.done) { seen.push(...t.tick(1 / 60)); n++; }
    expect(n / 60).toBeCloseTo(60, 1);
    expect(seen).toEqual(Array.from({ length: 60 }, (_, i) => 59 - i));
  });
  it('restarting or pausing never doubles the clock', () => {
    const e = new Engine(seeded(3));
    e.start('classic'); e.start('classic'); run(e, 2.5); const a = e.timer.elapsed;
    run(e, 5); expect(e.timer.elapsed - a).toBeCloseTo(5, 1);
    e.pause(); run(e, 5); e.resume(); expect(e.timer.elapsed - a).toBeCloseTo(5, 1);
  });
});

describe('customers', () => {
  it('leave when ignored and cost points', () => {
    const e = new Engine(seeded(8)); e.start('classic'); run(e, 45);
    expect(e.ledger.left).toBeGreaterThan(0);
    expect(e.ledger.score).toBe(0);
  });
  it('tutorial never punishes', () => {
    const e = new Engine(seeded(8)); e.start('tutorial'); run(e, 120);
    expect(e.ledger.left).toBe(0); expect(e.phase).toBe('playing'); expect(e.customers.length).toBe(1);
  });
});

describe('full rounds', () => {
  it('always end, for hundreds of seeds, with consistent books', () => {
    for (let s = 1; s <= 300; s++) {
      const { e, amounts } = play('classic', s, 0.3, s % 3 ? 0.03 : 0);
      expect(e.phase).toBe('over');
      expect(amounts.reduce((a, b) => a + b, 0)).toBe(e.ledger.coins);
      expect(e.result!.served).toBe(amounts.length);
      expect(e.timer.elapsed).toBeLessThanOrEqual(60.1);
    }
  });
});
