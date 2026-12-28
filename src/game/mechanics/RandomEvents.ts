import type { ChaosId } from './types';
import type { Rng } from './OrderSystem';

const WEIGHTS: Record<ChaosId, number> = {
  overflow: 1, doodh: 1.2, anger: 1, special: 1.1, traffic: 1.2, expert: 0.9, vip: 1.1, blast: 0.6,
};

/**
 * Picks what goes wrong next. Fairness rules: nothing in the opening seconds or the last few,
 * at least 6.5 s between events, and no repeats until everything else has had a chance.
 */
export class ChaosDirector {
  private bag: ChaosId[] = [];
  private last: ChaosId | null = null;
  nextAt: number;
  constructor(private rng: Rng, firstAt = 10, private gap: [number, number] = [6.5, 10]) {
    this.nextAt = firstAt + rng() * 3;
  }

  /** `can` reports whether an event would do something right now. */
  poll(elapsed: number, timeLeft: number, can: (id: ChaosId) => boolean): ChaosId | null {
    if (elapsed < this.nextAt || timeLeft < 5) return null;
    const pick = this.draw(can);
    if (!pick) {
      this.nextAt = elapsed + 1;
      return null;
    }
    this.nextAt = elapsed + this.gap[0] + this.rng() * (this.gap[1] - this.gap[0]);
    return pick;
  }

  private draw(can: (id: ChaosId) => boolean): ChaosId | null {
    if (!this.bag.length) this.bag = (Object.keys(WEIGHTS) as ChaosId[]).filter((k) => k !== this.last);
    let ok = this.bag.filter(can);
    if (!ok.length) ok = can('traffic') ? ['traffic'] : [];
    if (!ok.length) return null;
    let roll = this.rng() * ok.reduce((s, k) => s + WEIGHTS[k], 0);
    let pick = ok[ok.length - 1];
    for (const k of ok) {
      roll -= WEIGHTS[k];
      if (roll <= 0) { pick = k; break; }
    }
    this.bag = this.bag.filter((k) => k !== pick);
    this.last = pick;
    return pick;
  }
}
