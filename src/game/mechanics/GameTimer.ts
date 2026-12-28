/**
 * The only clock. It has no interval of its own: the single game loop feeds it time,
 * so it cannot be started twice.
 */
export class GameTimer {
  elapsed = 0;
  left: number;
  constructor(readonly limit: number) {
    this.left = limit;
  }
  get finite() {
    return Number.isFinite(this.limit);
  }
  get finalTen() {
    return this.finite && this.left <= 10;
  }
  /** Returns the whole seconds that were crossed (for ticks and the 3-2-1). */
  tick(dt: number): number[] {
    this.elapsed += dt;
    if (!this.finite) return [];
    const before = Math.ceil(this.left);
    this.left = Math.max(0, this.left - dt);
    const now = Math.ceil(this.left);
    const crossed: number[] = [];
    for (let s = before - 1; s >= now; s--) crossed.push(s);
    return crossed;
  }
  lose(seconds: number) {
    if (this.finite) this.left = Math.max(0, this.left - seconds);
  }
  get done() {
    return this.finite && this.left <= 0;
  }
}
