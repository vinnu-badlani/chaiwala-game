export const COMBO_TIERS = [
  { at: 10, mult: 3, label: 'CHAI GOD COMBO!' },
  { at: 5, mult: 2, label: 'DHAMAKA COMBO!' },
  { at: 3, mult: 1.5, label: 'MAST COMBO!' },
] as const;

export const multiplierFor = (combo: number) => COMBO_TIERS.find((t) => combo >= t.at)?.mult ?? 1;

export class Combo {
  count = 0;
  best = 0;
  get mult() {
    return multiplierFor(this.count);
  }
  /** Returns the tier reached on exactly this serve, if any. */
  hit() {
    this.count += 1;
    this.best = Math.max(this.best, this.count);
    return COMBO_TIERS.find((t) => t.at === this.count) ?? null;
  }
  break() {
    const had = this.count;
    this.count = 0;
    return had;
  }
}
