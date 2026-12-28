import { BATCH_SERVINGS, BOIL_SECONDS, FOAM_ALERT, FOAM_SECONDS, LIMITS, SERVINGS_PER } from './config';
import type { Cup, CupSize, Flame, Flavor, Ingredient, PotStage, Recipe } from './types';

export const emptyRecipe = (): Recipe => ({ water: 0, tea: 0, milk: 0, sugar: 0, flavors: [] });

export type AddResult = 'ok' | 'full' | 'no-water' | 'dup';

/**
 * The patila. One batch = 4 cutting glasses (a full glass uses 2), and you can keep adding
 * sugar or masala between pours. That is the trick good players find.
 */
export class Patila {
  recipe = emptyRecipe();
  flame: Flame = 'off';
  boil = 0; // 0..1, 1 = ready
  foam = 0; // 0..1, 1 = spills
  foamRate = 1;
  servings = 0;
  spilled = false;

  get hasBase() {
    return this.recipe.water > 0 && this.recipe.tea > 0 && this.recipe.milk > 0;
  }
  get ready() {
    return this.boil >= 1 && this.servings > 0;
  }
  get stage(): PotStage {
    if (this.recipe.water === 0) return 'empty';
    if (this.ready) return this.foam >= FOAM_ALERT ? 'alert' : 'ready';
    return this.flame === 'off' ? 'mixing' : 'heating';
  }

  add(what: Ingredient): AddResult {
    const r = this.recipe;
    if (what === 'water') {
      if (r.water >= LIMITS.water) return 'full';
      r.water = 1;
      this.servings = BATCH_SERVINGS;
      return 'ok';
    }
    if (r.water === 0) return 'no-water';
    if (what === 'tea' || what === 'milk' || what === 'sugar') {
      if (r[what] >= LIMITS[what]) return 'full';
      r[what] += 1;
      return 'ok';
    }
    if (r.flavors.includes(what as Flavor)) return 'dup';
    r.flavors = [...r.flavors, what as Flavor].sort();
    return 'ok';
  }

  toggleFlame(): Flame {
    if (this.recipe.water === 0) return (this.flame = 'off');
    this.flame = this.flame === 'high' ? (this.boil > 0.98 ? 'low' : 'high') : 'high';
    return this.flame;
  }

  /** Returns 'ready' or 'spill' on the tick it happens. */
  tick(dt: number): 'ready' | 'spill' | null {
    if (this.recipe.water === 0 || this.flame === 'off') return null;
    if (this.boil < 1) {
      const rate = this.flame === 'high' ? 1 : 0.4;
      // Water can pre-heat, but it only becomes chai once patti and milk are in.
      const cap = this.hasBase ? 1 : 0.6;
      this.boil = Math.min(cap, this.boil + (dt / BOIL_SECONDS) * rate);
      return this.boil >= 1 ? 'ready' : null;
    }
    if (this.flame === 'low') {
      this.foam = Math.max(0, this.foam - dt * 1.6);
      return null;
    }
    this.foam += (dt / FOAM_SECONDS) * this.foamRate;
    if (this.foam < 1) return null;
    this.foam = 0;
    this.foamRate = 1;
    this.flame = 'low';
    this.spilled = true;
    this.servings -= 1;
    if (this.servings <= 0) this.reset();
    return 'spill';
  }

  canPour(size: CupSize) {
    return this.ready && this.servings >= SERVINGS_PER[size];
  }

  pourInto(cup: Cup): boolean {
    if (cup.recipe || !this.canPour(cup.size)) return false;
    cup.recipe = { ...this.recipe, flavors: [...this.recipe.flavors] };
    cup.spilled = this.spilled;
    cup.age = 0;
    this.servings -= SERVINGS_PER[cup.size];
    this.foam = Math.max(0, this.foam - 0.45);
    if (this.servings <= 0) this.reset();
    return true;
  }

  reset() {
    this.recipe = emptyRecipe();
    this.flame = 'off';
    this.boil = 0;
    this.foam = 0;
    this.foamRate = 1;
    this.servings = 0;
    this.spilled = false;
  }
}
