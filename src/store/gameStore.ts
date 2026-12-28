import { create } from 'zustand';
import { engine } from '../game/instance';
import type { ChallengeState, RoundResult } from '../game/engine';
import type { Bubble } from '../game/customers/CustomerAI';
import type { Cup, Flame, ModeId, Order, Phase, PotStage, Recipe } from '../game/mechanics/types';
import { recordRound } from './saveStore';
import { leaderboard } from '../services/leaderboard';

export interface SlotView { id: number; name: string; order: Order; vip: boolean; expert: boolean; bubble: Bubble | null; here: boolean; happy: boolean; biscuit: boolean }

/** A copy of the engine for React, refreshed only when something discrete changes. */
export interface GameView {
  phase: Phase;
  mode: ModeId;
  score: number; coins: number; served: number; perfect: number; wrong: number;
  combo: number; mult: number; lives: number;
  recipe: Recipe; flame: Flame; stage: PotStage; servings: number;
  cups: (Cup | null)[];
  selected: number;
  milkEmpty: boolean;
  slots: (SlotView | null)[];
  customerIds: string;
  challenge: ChallengeState | null;
  finalTen: boolean;
  main: ReturnType<typeof engine.mainKind>;
  result: RoundResult | null;
  isBest: boolean;
  awards: string[];
  rush: number;
  firstLoad: boolean;
}

const slotView = (i: number): SlotView | null => {
  const c = engine.atSlot(i);
  return c ? { id: c.id, name: c.def.name, order: c.order, vip: c.vip, expert: c.expert, bubble: c.bubble, here: c.state !== 'arriving', happy: c.state === 'happy', biscuit: c.biscuit && c.state === 'waiting' } : null;
};

const read = (): Omit<GameView, 'isBest' | 'awards' | 'firstLoad'> => ({
  rush: engine.rush,
  phase: engine.phase, mode: engine.mode,
  score: engine.ledger.score, coins: engine.ledger.coins, served: engine.ledger.served, perfect: engine.ledger.perfect, wrong: engine.ledger.wrong,
  combo: engine.combo.count, mult: engine.combo.mult, lives: engine.lives,
  recipe: { ...engine.pot.recipe }, flame: engine.pot.flame, stage: engine.pot.stage, servings: engine.pot.servings,
  cups: engine.cups.map((c) => (c ? { ...c } : null)), selected: engine.selected, milkEmpty: engine.milkEmpty,
  slots: [slotView(0), slotView(1), slotView(2)],
  customerIds: engine.customers.map((c) => c.id).join(','),
  challenge: engine.challenge ? { ...engine.challenge } : null,
  finalTen: engine.phase === 'playing' && engine.timer.finalTen && engine.timer.limit > 30,
  main: engine.mainKind(), result: engine.result,
});

export const useGame = create<GameView>(() => ({ ...read(), isBest: false, awards: [], firstLoad: true }));

let seen = -1;
export function syncStore() {
  if (engine.rev === seen) return;
  seen = engine.rev;
  useGame.setState(read());
}

engine.bus.on((e) => {
  if (e.type !== 'over' || !engine.result || engine.mode === 'tutorial') return;
  const r = engine.result;
  useGame.setState(recordRound(r));
  void leaderboard.submit({ name: 'You', score: r.score, served: r.served, mode: r.mode, at: new Date().toISOString() });
});
