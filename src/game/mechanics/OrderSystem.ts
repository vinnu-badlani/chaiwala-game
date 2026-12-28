import { PRICE } from './config';
import type { Cup, Flavor, Issue, Order, Recipe } from './types';

export type Rng = () => number;

const FLAVORS: Flavor[] = ['adrak', 'elaichi', 'masala'];
const FLAVOR_NAME: Record<Flavor, string> = { adrak: 'Adrak', elaichi: 'Elaichi', masala: 'Masala' };

export function priceOf(o: Pick<Order, 'size' | 'flavors' | 'special'>): number {
  if (o.special) return PRICE.special;
  if (o.size === 'full') return o.flavors.length ? PRICE.fullFlavor : PRICE.full;
  return o.flavors.length ? PRICE.cuttingFlavor : PRICE.cutting;
}

export function titleOf(o: Pick<Order, 'size' | 'tea' | 'milk' | 'flavors' | 'special'>): string {
  if (o.special) return 'Special Tapri';
  const bits: string[] = [];
  if (o.tea === 2) bits.push('Kadak');
  if (o.milk === 2) bits.push('Doodh');
  for (const f of o.flavors) bits.push(FLAVOR_NAME[f]);
  bits.push(o.size === 'full' ? 'Full' : 'Cutting');
  return bits.join(' ');
}

export function makeOrder(p: Partial<Order> = {}): Order {
  const base = {
    size: p.size ?? 'cutting',
    tea: p.tea ?? 1,
    milk: p.milk ?? 1,
    sugar: p.sugar ?? 2,
    flavors: [...(p.flavors ?? [])].sort() as Flavor[],
    special: p.special ?? false,
  } as const;
  return { ...base, flavors: [...base.flavors], title: titleOf(base), price: priceOf(base) };
}

export const specialOrder = () =>
  makeOrder({ size: 'full', flavors: [...FLAVORS], sugar: 2, special: true });

/** difficulty: 0 = first seconds, 1 = full madness. */
export function randomOrder(difficulty: number, rng: Rng, bias: Partial<Order> = {}): Order {
  const d = Math.min(1, Math.max(0, difficulty));
  if (d > 0.35 && !bias.size && rng() < 0.09) return specialOrder();
  const flavored = rng() < 0.15 + d * 0.4;
  const flavors: Flavor[] = flavored ? [FLAVORS[Math.floor(rng() * 3)]] : [];
  if (flavored && d > 0.7 && rng() < 0.18) {
    const second = FLAVORS[Math.floor(rng() * 3)];
    if (!flavors.includes(second)) flavors.push(second);
  }
  const s = rng();
  const sugar = (s < 0.5 - d * 0.12 ? 2 : s < 0.76 ? 1 : s < 0.92 ? 3 : 0) as Order['sugar'];
  return makeOrder({
    size: rng() < 0.22 + d * 0.16 ? 'full' : 'cutting',
    tea: rng() < d * 0.3 ? 2 : 1,
    milk: d > 0.3 && rng() < 0.11 ? 2 : 1,
    sugar,
    flavors,
    ...bias,
  });
}

/** Compares what was actually cooked with what was asked. Empty list = correct. */
export function findIssues(order: Order, cup: Pick<Cup, 'size'> & { recipe: Recipe | null }): Issue[] {
  const r = cup.recipe;
  const out: Issue[] = [];
  if (cup.size !== order.size) out.push('size');
  if (!r) return ['tea-less', ...out];
  if (r.tea < order.tea) out.push('tea-less');
  if (r.tea > order.tea) out.push('tea-more');
  if (r.milk < order.milk) out.push('milk-less');
  if (r.milk > order.milk) out.push('milk-more');
  if (r.sugar < order.sugar) out.push('sugar-less');
  if (r.sugar > order.sugar) out.push('sugar-more');
  if (order.flavors.some((f) => !r.flavors.includes(f))) out.push('flavor-missing');
  if (r.flavors.some((f) => !order.flavors.includes(f))) out.push('flavor-extra');
  return out;
}

export const ISSUE_LINES: Record<Issue, string> = {
  size: 'Glass ka size galat hai!',
  'tea-less': 'Patti kam hai, paani lag raha hai!',
  'tea-more': 'Itni kadak? Neend udd gayi!',
  'milk-less': 'Doodh toh daalo bhaiya!',
  'milk-more': 'Ye chai hai ya doodh?',
  'sugar-less': 'Chini kam hai!',
  'sugar-more': 'Itni meethi? Sugar ho jaayegi!',
  'flavor-missing': 'Masala / adrak / elaichi bhool gaye!',
  'flavor-extra': 'Ye extra kya daal diya?',
};
