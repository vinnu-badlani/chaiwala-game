/** Queues spoken payments so two customers paying together never talk over each other. */
export type Speak = (amount: number, rate: number) => Promise<void>;

export class Announcer {
  /** The amount being spoken right now, 0 when silent. The 3D speaker reads this. */
  current = 0;
  private queue: number[] = [];
  private busy = false;
  constructor(public speak: Speak = async () => {}) {}

  get waiting() {
    return this.queue.length;
  }
  push(amount: number) {
    this.queue.push(amount);
    // In a big rush keep the newest few, so the voice never lags far behind the game.
    if (this.queue.length > 4) this.queue.splice(0, this.queue.length - 4);
    void this.run();
  }
  clear() {
    this.queue = [];
  }
  private async run() {
    if (this.busy) return;
    this.busy = true;
    while (this.queue.length) {
      const rate = 1 + Math.min(0.22, this.queue.length * 0.08);
      this.current = this.queue.shift()!;
      try { await this.speak(this.current, rate); } catch { /* a missing clip must not stop the queue */ }
    }
    this.current = 0;
    this.busy = false;
  }
}

export const announcer = new Announcer();
