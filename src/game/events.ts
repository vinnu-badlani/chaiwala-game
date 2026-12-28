import type { ChaosId, CupSize, Flavor, Ingredient, ModeId } from './mechanics/types';

/** Everything the game tells the outside world. Audio, particles and UI all listen here. */
export type GameEvent =
  | { type: 'round-start'; mode: ModeId }
  | { type: 'go' }
  | { type: 'add'; what: Ingredient }
  | { type: 'reject'; what: string; text: string }
  | { type: 'flame'; to: 'off' | 'high' | 'low' }
  | { type: 'ready' }
  | { type: 'alert' }
  | { type: 'spill'; lost: number }
  | { type: 'dump' }
  | { type: 'cup'; size: CupSize; index: number }
  | { type: 'pour'; index: number; size: CupSize }
  | { type: 'arrive'; customerId: number; voice?: string }
  | { type: 'serve'; slot: number; customerId: number; index: number; size: CupSize }
  | { type: 'correct'; slot: number; points: number; perfect: boolean; fast: boolean; special: boolean; vip: boolean; x: number }
  | { type: 'paid'; slot: number; amount: number; tip: number; from: string }
  | { type: 'biscuit'; slot: number; amount: number; points: number }
  | { type: 'rush'; stage: number }
  | { type: 'wrong'; slot: number; text: string; lost: number }
  | { type: 'left'; slot: number; lost: number }
  | { type: 'combo'; label: string; mult: number; count: number }
  | { type: 'combo-break' }
  | { type: 'chaos'; id: ChaosId; slot?: number; extra?: Flavor | 'kadak' }
  | { type: 'milk-refilled' }
  | { type: 'second'; left: number }
  | { type: 'final-ten' }
  | { type: 'over' }
  | { type: 'party' };

type Handler = (e: GameEvent) => void;

class Bus {
  private handlers = new Set<Handler>();
  on(h: Handler) {
    this.handlers.add(h);
    return () => void this.handlers.delete(h);
  }
  emit(e: GameEvent) {
    this.handlers.forEach((h) => h(e));
  }
}
export { Bus };
