export type Flavor = 'adrak' | 'elaichi' | 'masala';
export type CupSize = 'cutting' | 'full';
export type Ingredient = 'water' | 'tea' | 'milk' | 'sugar' | Flavor;

/** Exactly what is inside the patila (or a poured glass). */
export interface Recipe {
  water: number;
  tea: number;
  milk: number;
  sugar: number;
  flavors: Flavor[];
}

export interface Order {
  size: CupSize;
  /** 1 = normal, 2 = kadak */
  tea: 1 | 2;
  /** 1 = normal, 2 = extra milk */
  milk: 1 | 2;
  /** 0 none, 1 kam, 2 normal, 3 zyada */
  sugar: 0 | 1 | 2 | 3;
  flavors: Flavor[];
  special: boolean;
  title: string;
  /** Rupees. Always one of PRICES in config.ts. */
  price: number;
}

export type Issue =
  | 'size' | 'tea-less' | 'tea-more' | 'milk-less' | 'milk-more'
  | 'sugar-less' | 'sugar-more' | 'flavor-missing' | 'flavor-extra';

export interface Cup {
  id: number;
  size: CupSize;
  recipe: Recipe | null;
  /** The batch boiled over before this was poured. */
  spilled: boolean;
  /** Seconds since it was poured. */
  age: number;
}

export type Flame = 'off' | 'high' | 'low';
export type PotStage = 'empty' | 'mixing' | 'heating' | 'ready' | 'alert';

export type ModeId = 'classic' | 'endless' | 'tutorial' | 'ch-perfect10' | 'ch-clean5' | 'ch-rush10';
export type Phase = 'menu' | 'countdown' | 'playing' | 'paused' | 'over';

export type ChaosId =
  | 'overflow' | 'doodh' | 'anger' | 'special' | 'traffic' | 'expert' | 'vip' | 'blast';
