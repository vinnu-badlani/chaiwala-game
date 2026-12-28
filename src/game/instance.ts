import { Engine } from './engine';

/** The one running game. */
export const engine = new Engine();
if (import.meta.env.DEV) (globalThis as Record<string, unknown>).__engine = engine;

/** Visual-only knobs. Slow motion never touches the 60-second clock. */
export const fx = { trauma: 0, slowUntil: 0, reduced: false, now: 0 };
export const shake = (amount: number) => {
  fx.trauma = Math.min(1, fx.trauma + (fx.reduced ? amount * 0.15 : amount));
};
export const visualScale = () => (fx.now < fx.slowUntil && !fx.reduced ? 0.3 : 1);
