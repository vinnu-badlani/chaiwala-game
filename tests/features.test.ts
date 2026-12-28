import { describe, expect, it } from 'vitest';
import { Engine } from '../src/game/engine';
import { makeOrder } from '../src/game/mechanics/OrderSystem';
import { BISCUIT } from '../src/game/mechanics/config';
import { ACHIEVEMENTS, dailyFor, RECIPES } from '../src/services/progress';
import { recordRound, useSave } from '../src/store/saveStore';
import { play, seeded } from './bot';

const run = (e: Engine, secs: number) => { for (let i = 0; i < secs * 60; i++) e.tick(1 / 60); };

describe('rush stages', () => {
  it('announces each of the three later stages once, at 15, 30 and 45 s', () => {
    const e = new Engine(seeded(4));
    const at: [number, number][] = [];
    e.bus.on((v) => { if (v.type === 'rush') at.push([v.stage, Math.round(e.timer.elapsed)]); });
    e.start('classic'); run(e, 63);
    expect(at).toEqual([[1, 15], [2, 30], [3, 45]]);
  });
  it('keeps two seats until the second half', () => {
    const e = new Engine(seeded(4)); e.start('classic'); run(e, 22);
    expect([0, 1, 2].filter((s) => e.atSlot(s)).length).toBeLessThanOrEqual(2);
  });
});

describe('biscuits', () => {
  it('pays once, adds patience, and is refused when nobody asked', () => {
    const e = new Engine(seeded(2)); e.start('classic'); run(e, 4);
    const c = e.atSlot(1)!;
    c.biscuit = false;
    expect(e.giveBiscuit(1)).toBe(false);
    c.biscuit = true; c.patience = c.maxPatience / 2;
    expect(e.giveBiscuit(1)).toBe(true);
    expect(e.giveBiscuit(1)).toBe(false);
    expect(e.ledger.coins).toBe(BISCUIT.price);
    expect(c.patience).toBeCloseTo(c.maxPatience * (0.5 + BISCUIT.patience));
  });
});

describe('difficulty levels', () => {
  const patience = (level: 'aaram' | 'normal' | 'ustaad') => { const e = new Engine(seeded(9)); e.start('classic', level); return e.customers[0].maxPatience; };
  it('changes patience', () => {
    expect(patience('aaram')).toBeGreaterThan(patience('normal'));
    expect(patience('ustaad')).toBeLessThan(patience('normal'));
  });
  it('never applies to challenges', () => {
    const e = new Engine(seeded(9)); e.start('ch-clean5', 'ustaad'); expect(e.level).toBe('normal');
  });
});

describe('recipes and progress', () => {
  it('names Doodh Chai', () => expect(makeOrder({ milk: 2 }).title).toBe('Doodh Cutting'));
  it('every recipe can be matched by a real order', () => {
    const titles = [makeOrder(), makeOrder({ size: 'full' }), makeOrder({ tea: 2 }), makeOrder({ milk: 2 }), makeOrder({ flavors: ['adrak'] }), makeOrder({ flavors: ['elaichi'] }), makeOrder({ flavors: ['masala'] })].map((o) => o.title).concat('Special Tapri');
    for (const r of RECIPES) expect(titles.some(r.match), r.name).toBe(true);
  });
  it('gives the same daily challenge all day', () => expect(dailyFor('2026-12-29')).toEqual(dailyFor('2026-12-29')));
  it('banks achievements and recipes only once', () => {
    const result = play('classic', 3, 0.25).e.result!;
    const first = recordRound(result);
    expect(first.awards).toContain('Bohni');
    expect(recordRound(result).awards).toEqual([]);
    expect(new Set(useSave.getState().achievements).size).toBe(useSave.getState().achievements.length);
    expect(useSave.getState().achievements.every((id) => ACHIEVEMENTS.some((a) => a.id === id))).toBe(true);
  });
});
