import { expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { Announcer } from '../src/audio/announcer';
import { ANNOUNCED_AMOUNTS } from '../src/game/mechanics/config';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

it('never overlaps and keeps the order', async () => {
  let live = 0;
  let worst = 0;
  const said: number[] = [];
  const a = new Announcer(async (n) => { live++; worst = Math.max(worst, live); said.push(n); await wait(15); live--; });
  a.push(20); a.push(15); a.push(60);
  await wait(5); a.push(100);
  expect(a.current).toBe(20);
  await wait(120);
  expect(worst).toBe(1);
  expect(said).toEqual([20, 15, 60, 100]);
  expect(a.current).toBe(0);
});
it('a failed clip does not jam the queue', async () => {
  const said: number[] = [];
  const a = new Announcer(async (n) => { if (n === 20) throw new Error('missing'); said.push(n); });
  a.push(20); a.push(30);
  await wait(10);
  expect(said).toEqual([30]);
});
it('has a recording for every amount', () => {
  for (const n of ANNOUNCED_AMOUNTS) expect(existsSync(`src/assets/audio/pay-${n}.mp3`)).toBe(true);
});
