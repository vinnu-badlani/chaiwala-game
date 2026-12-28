/** Every balance number in one place. */
export const ROUND_SECONDS = 60;
export const COUNTDOWN_SECONDS = 2;

export const SLOT_X = [-1.5, 0, 1.5] as const;
export const SLOT_Z = -1.3;
export const QUEUE_SPOTS = [
  { x: -0.76, z: -2.55 },
  { x: 0.8, z: -2.65 },
] as const;

export const BATCH_SERVINGS = 4;
export const SERVINGS_PER = { cutting: 1, full: 2 } as const;
export const MAX_CUPS = 3;
export const LIMITS = { water: 1, tea: 3, milk: 3, sugar: 5 } as const;

/** Seconds on a high flame until the chai is ready. */
export const BOIL_SECONDS = 1.35;
/** Seconds a ready pot can sit on a high flame before it spills. */
export const FOAM_SECONDS = 5.2;
export const FOAM_ALERT = 0.5;
export const MILK_REFILL_SECONDS = 0.7;

export const POINTS = {
  cutting: 100,
  full: 150,
  special: 200,
  fast: 50,
  perfect: 50,
  vip: 200,
  wrong: -50,
  left: -75,
  overflow: -30,
} as const;

export const OVERFLOW_TIME_PENALTY = 2;

/** Patience ratios needed for the bonuses. */
export const FAST_RATIO = 0.62;
export const PERFECT_RATIO = 0.4;

export const PRICE = { cutting: 10, cuttingFlavor: 20, full: 20, fullFlavor: 30, special: 50 } as const;
/** Totals that have a recorded announcement. A test proves no other total can happen. */
export const ANNOUNCED_AMOUNTS = [10, 15, 20, 25, 30, 35, 50, 60, 100] as const;

export const ENDLESS_LIVES = 3;

/** The 60 seconds in four acts of 15 s each. `seats` is how many customers may stand at the counter. */
export const RUSH_SECONDS = 15;
export const RUSH_STAGES = [
  { name: 'Aaram se', seats: 2, drain: 1, cooldown: 1 },
  { name: 'Garam ho raha hai', seats: 2, drain: 1, cooldown: 1 },
  { name: 'Full busy', seats: 3, drain: 1.05, cooldown: 1.2 },
  { name: 'CHAOS MODE', seats: 3, drain: 1.2, cooldown: 2 },
] as const;

export const LEVELS = {
  aaram: { name: 'Aaram', hint: 'Customers wait longer. Score x0.8', patience: 1.35, score: 0.8 },
  normal: { name: 'Normal', hint: 'The real tapri', patience: 1, score: 1 },
  ustaad: { name: 'Ustaad', hint: 'Short tempers. Score x1.3', patience: 0.78, score: 1.3 },
} as const;
export type Level = keyof typeof LEVELS;

/** An optional extra some customers ask for. Paid on the spot, separately from the chai. */
export const BISCUIT = { price: 5, points: 30, patience: 0.2, chance: 0.28 } as const;
