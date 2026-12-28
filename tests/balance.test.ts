import { expect, it } from 'vitest';
import { play } from './bot';

const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const stats = (tap: number, slip: number) => {
  const r = Array.from({ length: 120 }, (_, i) => play('classic', i + 1, tap, slip));
  return {
    tap, slip, served: +avg(r.map((x) => x.e.ledger.served)).toFixed(1), max: Math.max(...r.map((x) => x.e.ledger.served)),
    min: Math.min(...r.map((x) => x.e.ledger.served)), wrong: +avg(r.map((x) => x.e.ledger.wrong)).toFixed(1),
    left: +avg(r.map((x) => x.e.ledger.left)).toFixed(1), score: Math.round(avg(r.map((x) => x.e.ledger.score))),
    combo: +avg(r.map((x) => x.e.combo.best)).toFixed(1), events: +avg(r.map((x) => x.chaos.length)).toFixed(1),
    blast: r.filter((x) => x.chaos.includes('blast')).length,
  };
};

it('difficulty curve', () => {
  const rows = [stats(1.3, 0.06), stats(0.8, 0.05), stats(0.5, 0.03), stats(0.32, 0.02), stats(0.2, 0)];
  console.table(rows);
  expect(rows[0].served).toBeGreaterThan(2);
  expect(rows[4].served).toBeGreaterThan(rows[1].served * 1.5);
});
it('every challenge can be won, and none wins itself', () => {
  for (const m of ['ch-perfect10', 'ch-clean5', 'ch-rush10'] as const) {
    const fast = Array.from({ length: 40 }, (_, i) => play(m, i + 1, 0.25)).filter((r) => r.e.result?.won).length;
    const slow = Array.from({ length: 40 }, (_, i) => play(m, i + 1, 1.3, 0.06)).filter((r) => r.e.result?.won).length;
    console.log(m, 'fast wins', fast, '/40, slow wins', slow, '/40');
    expect(fast).toBeGreaterThan(20);
    expect(slow).toBeLessThan(20);
  }
});
it('endless ends, later for better players', () => {
  const a = avg(Array.from({ length: 30 }, (_, i) => play('endless', i + 1, 0.8, 0.05).t));
  const b = avg(Array.from({ length: 30 }, (_, i) => play('endless', i + 1, 0.3, 0.01).t));
  console.log('endless seconds: average', a.toFixed(0), 'fast', b.toFixed(0));
  expect(b).toBeGreaterThan(a);
});
