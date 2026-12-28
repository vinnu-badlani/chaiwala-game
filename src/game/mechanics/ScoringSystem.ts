import { FAST_RATIO, PERFECT_RATIO, POINTS } from './config';
import type { Order } from './types';

export interface ServeContext {
  /** Remaining patience 0..1 */
  patience: number;
  spilled: boolean;
  vip: boolean;
  /** Chai experts also want it fresh. */
  expert: boolean;
  cupAge: number;
  mult: number;
}

export interface ServeResult {
  points: number;
  fast: boolean;
  perfect: boolean;
  tip: number;
  /** Order price + tip. This exact number is paid, shown and announced. */
  paid: number;
}

export const EXPERT_FRESH_SECONDS = 6;

export function scoreServe(order: Order, c: ServeContext): ServeResult {
  const fast = c.patience >= FAST_RATIO;
  const perfect =
    c.patience >= PERFECT_RATIO && !c.spilled && (!c.expert || c.cupAge <= EXPERT_FRESH_SECONDS);
  let base: number = order.special ? POINTS.special : POINTS[order.size];
  if (fast) base += POINTS.fast;
  if (perfect) base += POINTS.perfect;
  if (c.vip && perfect) base += POINTS.vip;
  const tip = !perfect ? 0 : c.vip ? 50 : order.special ? 10 : 5;
  return { points: Math.round((base * c.mult) / 5) * 5, fast, perfect, tip, paid: order.price + tip };
}

/** One mutable ledger per round. Nothing else in the game writes score. */
export class Ledger {
  score = 0;
  coins = 0;
  served = 0;
  perfect = 0;
  wrong = 0;
  left = 0;
  overflows = 0;

  serve(r: ServeResult) {
    this.score += r.points;
    this.coins += r.paid;
    this.served += 1;
    if (r.perfect) this.perfect += 1;
  }
  penalty(kind: 'wrong' | 'left' | 'overflow') {
    const before = this.score;
    this.score = Math.max(0, this.score + POINTS[kind]);
    if (kind === 'wrong') this.wrong += 1;
    if (kind === 'left') this.left += 1;
    if (kind === 'overflow') this.overflows += 1;
    return this.score - before;
  }
}

/** Tuned with the bot runs in tests/balance.test.ts: a careful first-timer lands in tier 2. */
export const RESULT_TIERS = [
  { min: 25, title: 'CHAI GOD 👑', line: 'Poora sheher teri tapri pe line laga raha hai!' },
  { min: 19, title: 'Chai Ka Sultan', line: 'Ambani ne franchise maangi hai.' },
  { min: 14, title: 'Chai Master', line: 'Office waale ab yahin baithte hain.' },
  { min: 9, title: 'Local Tapri Legend', line: 'Uncle log naam se bulaate hain!' },
  { min: 4, title: 'Chaiwala Trainee', line: 'Haath abhi garam ho rahe hain.' },
  { min: 0, title: 'Bhai tapri band kar de 😂', line: 'Ya phir... ek round aur?' },
] as const;

export const tierFor = (served: number) => RESULT_TIERS.find((t) => served >= t.min)!;
