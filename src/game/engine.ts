import {
  BISCUIT, COUNTDOWN_SECONDS, ENDLESS_LIVES, LEVELS, RUSH_SECONDS, RUSH_STAGES, type Level, MAX_CUPS, MILK_REFILL_SECONDS, OVERFLOW_TIME_PENALTY,
  QUEUE_SPOTS, ROUND_SECONDS, SERVINGS_PER, SLOT_X,
} from './mechanics/config';
import { Patila } from './mechanics/ChaiPreparation';
import { Combo } from './mechanics/ComboSystem';
import { ChaosDirector } from './mechanics/RandomEvents';
import { GameTimer } from './mechanics/GameTimer';
import { Ledger, scoreServe } from './mechanics/ScoringSystem';
import { findIssues, ISSUE_LINES, makeOrder, randomOrder, specialOrder, titleOf, type Rng } from './mechanics/OrderSystem';
import { CHARACTERS, EXPERT_CHARACTER, VIP_CHARACTER, type CharacterDef } from './customers/characters';
import { sendAway, sendToSlot, setState, spawnCustomer, tickCustomer, type Customer } from './customers/CustomerAI';
import type { ChaosId, Cup, CupSize, Flavor, Ingredient, ModeId, Order, Phase } from './mechanics/types';
import { Bus } from './events';

export interface ChallengeState { goal: number; done: number; failed: boolean; won: boolean }

export interface RoundResult {
  mode: ModeId;
  score: number; coins: number; served: number; perfect: number; wrong: number; left: number;
  bestCombo: number; seconds: number; won: boolean | null;
  level: Level; avgServe: number; biscuits: number;
  /** Recipes served at least once this round. */
  recipes: string[];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

/**
 * The whole game, with no rendering in it. The 3D scene and the HUD read from this object and call
 * its action methods; one loop calls tick(). That makes every rule testable without a browser.
 */
export class Engine {
  bus = new Bus();
  phase: Phase = 'menu';
  mode: ModeId = 'classic';
  level: Level = 'normal';
  /** 0..3, see RUSH_STAGES. */
  rush = 0;
  biscuits = 0;
  private serveSeconds = 0;
  private recipes = new Set<string>();
  timer = new GameTimer(ROUND_SECONDS);
  pot = new Patila();
  combo = new Combo();
  ledger = new Ledger();
  cups: (Cup | null)[] = [null, null, null];
  selected = -1;
  customers: Customer[] = [];
  lives = ENDLESS_LIVES;
  milkEmpty = false;
  milkRefill = 0;
  countdown = 0;
  challenge: ChallengeState | null = null;
  result: RoundResult | null = null;
  /** Bumped on every discrete change, so the UI store knows when to copy. */
  rev = 0;

  private chaos: ChaosDirector | null = null;
  private slotCooldown = [0, 0, 0];
  private incoming: CharacterDef[] = [];
  private blastLeft = 0;
  private blastOrder: Order | null = null;
  private lastChar: string[] = [];
  private cupId = 1;
  private side = 1;
  private finalTenSent = false;
  private alerted = false;
  private served1st = false;

  constructor(private rng: Rng = Math.random) {}

  // ---------------------------------------------------------------- lifecycle

  start(mode: ModeId, level: Level = 'normal') {
    this.mode = mode;
    // Challenges and practice are the same for everyone.
    this.level = mode === 'classic' || mode === 'endless' ? level : 'normal';
    this.rush = 0;
    this.biscuits = 0;
    this.serveSeconds = 0;
    this.recipes = new Set();
    const limit =
      mode === 'classic' ? ROUND_SECONDS : mode === 'ch-rush10' ? 30 : mode === 'ch-perfect10' ? 75 : Infinity;
    this.timer = new GameTimer(limit);
    this.pot = new Patila();
    this.combo = new Combo();
    this.ledger = new Ledger();
    this.cups = [null, null, null];
    this.selected = -1;
    this.customers = [];
    this.lives = ENDLESS_LIVES;
    this.milkEmpty = false;
    this.milkRefill = 0;
    this.slotCooldown = [0, 0, 0];
    this.incoming = [];
    this.blastLeft = 0;
    this.blastOrder = null;
    this.lastChar = [];
    this.finalTenSent = false;
    this.alerted = false;
    this.served1st = false;
    this.result = null;
    this.countdown = COUNTDOWN_SECONDS;
    this.challenge =
      mode === 'ch-perfect10' ? { goal: 10, done: 0, failed: false, won: false }
      : mode === 'ch-clean5' ? { goal: 5, done: 0, failed: false, won: false }
      : mode === 'ch-rush10' ? { goal: 10, done: 0, failed: false, won: false } : null;
    this.chaos =
      mode === 'classic' ? new ChaosDirector(this.rng)
      : mode === 'endless' ? new ChaosDirector(this.rng, 14, [7, 12]) : null;
    this.phase = 'countdown';
    this.spawnQueue();
    this.touch();
    this.bus.emit({ type: 'round-start', mode });
  }

  pause() {
    if (this.phase !== 'playing' && this.phase !== 'countdown') return;
    this.resumeTo = this.phase;
    this.phase = 'paused';
    this.touch();
  }
  private resumeTo: Phase = 'playing';
  resume() {
    if (this.phase !== 'paused') return;
    this.phase = this.resumeTo;
    this.touch();
  }
  toMenu() {
    this.phase = 'menu';
    this.customers = [];
    this.cups = [null, null, null];
    this.pot.reset();
    this.touch();
  }

  private finish(won: boolean | null = null) {
    if (this.phase === 'over') return;
    this.phase = 'over';
    const l = this.ledger;
    this.result = {
      mode: this.mode, score: l.score, coins: l.coins, served: l.served, perfect: l.perfect,
      wrong: l.wrong, left: l.left, bestCombo: this.combo.best, seconds: this.timer.elapsed, won,
      level: this.level, avgServe: l.served ? this.serveSeconds / l.served : 0, biscuits: this.biscuits, recipes: [...this.recipes],
    };
    this.pot.flame = 'off';
    this.touch();
    this.bus.emit({ type: 'over' });
  }

  // ---------------------------------------------------------------- the tick

  /** 0 in the opening seconds, 1 at full madness. */
  get difficulty() {
    const t = this.timer.elapsed;
    return this.mode === 'endless' ? Math.min(1, t / 80) : Math.min(1, t / 46);
  }

  tick(rawDt: number) {
    const dt = Math.min(Math.max(rawDt, 0), 0.25);
    if (this.phase === 'countdown') {
      this.countdown -= dt;
      this.tickCustomers(dt, 0);
      if (this.countdown <= 0) {
        this.phase = 'playing';
        this.touch();
        this.bus.emit({ type: 'go' });
      }
      return;
    }
    if (this.phase === 'over' || this.phase === 'menu') {
      this.tickCustomers(dt, 0);
      return;
    }
    if (this.phase !== 'playing') return;

    if (this.mode !== 'tutorial') {
      for (const s of this.timer.tick(dt)) this.bus.emit({ type: 'second', left: s });
      if (this.timer.finalTen && !this.finalTenSent && this.timer.limit > 30) {
        this.finalTenSent = true;
        this.touch();
        this.bus.emit({ type: 'final-ten' });
      }
      if (this.timer.done) return this.finish(this.challenge ? false : null);
    }

    if (this.mode === 'classic' || this.mode === 'endless') {
      const rush = Math.min(RUSH_STAGES.length - 1, Math.floor(this.timer.elapsed / RUSH_SECONDS));
      if (rush !== this.rush) {
        this.rush = rush;
        this.touch();
        this.bus.emit({ type: 'rush', stage: rush });
      }
    }

    for (const c of this.cups) if (c?.recipe) c.age += dt;
    this.tickPot(dt);
    this.tickCustomers(dt, this.drainRate());
    this.tickSpawns(dt);

    const ev = this.chaos?.poll(this.timer.elapsed, this.timer.left, (id) => this.canChaos(id));
    if (ev) this.runChaos(ev);
  }

  private drainRate() {
    if (this.mode === 'tutorial') return 0;
    return this.finalTenSent ? 1.25 : RUSH_STAGES[this.rush].drain;
  }

  private tickPot(dt: number) {
    if (this.milkRefill > 0) {
      this.milkRefill -= dt;
      if (this.milkRefill <= 0) {
        this.milkEmpty = false;
        this.touch();
        this.bus.emit({ type: 'milk-refilled' });
      }
    }
    if (this.mode === 'tutorial' && this.pot.foam > 0.4) this.pot.foam = 0.4;
    const before = this.pot.stage;
    const out = this.pot.tick(dt);
    if (out === 'ready') this.bus.emit({ type: 'ready' });
    if (out === 'spill') {
      const lost = this.ledger.penalty('overflow');
      this.timer.lose(OVERFLOW_TIME_PENALTY);
      this.bus.emit({ type: 'spill', lost });
      if (this.mode === 'ch-clean5') this.failChallenge();
    }
    const after = this.pot.stage;
    if (after === 'alert' && !this.alerted) {
      this.alerted = true;
      this.bus.emit({ type: 'alert' });
    }
    if (after !== 'alert') this.alerted = false;
    if (before !== after || out) this.touch();
  }

  private tickCustomers(dt: number, drain: number) {
    for (const c of this.customers) {
      const was = c.state;
      const gaveUp = tickCustomer(c, dt, drain);
      if (was === 'arriving' && c.state === 'waiting') {
        this.say(c, this.pick(c.def.hello), 'talk', 2.6);
        this.touch();
        this.bus.emit({ type: 'arrive', customerId: c.id, voice: c.def.voice });
        if ((this.mode === 'classic' || this.mode === 'endless') && this.timer.elapsed > RUSH_SECONDS && this.rng() < BISCUIT.chance) {
          c.biscuit = true;
          this.say(c, 'Ek biscuit bhi dena!', 'talk', 2.6);
        }
      }
      if (c.bubble && c.t > c.bubble.until) {
        c.bubble = null;
        this.touch();
      }
      if (c.state === 'waiting' && c.t > c.nextTalk && !c.bubble) {
        const low = c.patience / c.maxPatience < 0.4;
        this.say(c, this.pick(low ? c.def.angry : c.def.waiting), low ? 'angry' : 'talk', 2.2);
        c.nextTalk = c.t + 6 + this.rng() * 4;
        this.touch();
      }
      if (gaveUp) this.customerLeaves(c);
    }
    const n = this.customers.length;
    this.customers = this.customers.filter((c) => !c.gone);
    if (this.customers.length !== n) this.touch();
  }

  private tickSpawns(dt: number) {
    const t = this.timer.elapsed;
    const max = this.mode === 'tutorial' ? 1 : this.mode.startsWith('ch-') || this.blastLeft > 0 ? 3 : t < 2.5 ? 1 : RUSH_STAGES[this.rush].seats;
    let active = SLOT_X.filter((_, i) => this.atSlot(i)).length;
    for (const slot of [1, 0, 2]) {
      this.slotCooldown[slot] -= dt * (this.blastLeft > 0 ? 6 : RUSH_STAGES[this.rush].cooldown);
      if (active >= max || this.atSlot(slot) || this.slotCooldown[slot] > 0) continue;
      if (this.mode === 'tutorial' && this.served1st) continue;
      this.seat(slot);
      active++;
    }
  }

  // ---------------------------------------------------------------- customers

  /** The customer who currently owns a counter slot (walking up or waiting). */
  atSlot(slot: number): Customer | undefined {
    return this.customers.find((c) => c.slot === slot && (c.state === 'waiting' || c.state === 'arriving' || c.state === 'happy'));
  }

  private pick<T>(list: T[]): T {
    return list[Math.floor(this.rng() * list.length)];
  }

  private say(c: Customer, text: string, tone: 'talk' | 'angry' | 'happy', secs: number) {
    c.bubble = { text, tone, until: c.t + secs };
  }

  private patienceSeconds(def: CharacterDef) {
    const base =
      this.mode === 'endless' ? lerp(27, 13, this.timer.elapsed / 150)
      : this.mode === 'ch-rush10' ? 40
      : lerp(27, 19, this.timer.elapsed / ROUND_SECONDS);
    return base * def.patience * LEVELS[this.level].patience;
  }

  private nextCharacter(): CharacterDef {
    if (this.incoming.length) return this.incoming.shift()!;
    const pool = CHARACTERS.filter((c) => !this.lastChar.includes(c.id));
    const c = this.pick(pool);
    this.lastChar = [...this.lastChar, c.id].slice(-5);
    return c;
  }

  private orderFor(def: CharacterDef): Order {
    if (this.mode === 'tutorial') return makeOrder({ sugar: 2 });
    if (this.mode === 'ch-perfect10') return makeOrder({ sugar: (1 + Math.floor(this.rng() * 2)) as 1 | 2 });
    if (this.mode === 'ch-rush10') return makeOrder({ sugar: 1 });
    if (def.id === 'vip') return specialOrder();
    // The opening order is always the simplest one, so nobody is lost in the first seconds.
    if (this.timer.elapsed < 1.5 && !this.customers.some((c) => c.slot >= 0)) return makeOrder({ sugar: 2 });
    const bias = this.rng() < 0.62 ? def.bias : def.bias.sugar !== undefined ? { sugar: def.bias.sugar } : {};
    return randomOrder(this.difficulty, this.rng, bias);
  }

  private newCustomer(def = this.nextCharacter()): Customer {
    this.side = -this.side;
    const c = spawnCustomer(def, this.orderFor(def), this.side * 6.5, this.patienceSeconds(def));
    this.customers.push(c);
    return c;
  }

  private spawnQueue() {
    if (this.mode === 'tutorial') return;
    QUEUE_SPOTS.forEach((spot, i) => {
      if (this.queueAt(i)) return;
      const c = this.newCustomer();
      c.tx = spot.x;
      c.tz = spot.z;
      c.slot = -2 - i;
    });
  }
  private queueAt(i: number) {
    return this.customers.find((c) => c.state === 'queue' && c.slot === -2 - i);
  }

  private seat(slot: number) {
    // VIPs and experts skip the line; everyone else comes from the front of the queue.
    const c = this.incoming.length
      ? this.newCustomer()
      : this.queueAt(0) ?? this.queueAt(1) ?? this.newCustomer();
    c.order = this.blastLeft > 0 && this.blastOrder ? this.blastOrder : this.orderFor(c.def);
    if (this.blastLeft > 0) this.blastLeft--;
    c.maxPatience = c.patience = this.patienceSeconds(c.def);
    sendToSlot(c, slot, this.blastLeft > 0 ? 7 : 4.6 + this.difficulty * 1.4);
    const second = this.queueAt(1);
    if (!this.queueAt(0) && second) {
      second.slot = -2;
      second.tx = QUEUE_SPOTS[0].x;
      second.tz = QUEUE_SPOTS[0].z;
    }
    this.spawnQueue();
    this.touch();
  }

  private freeSlot(slot: number) {
    this.slotCooldown[slot] = lerp(1.1, 0.45, this.difficulty) + this.rng() * 0.4;
  }

  private customerLeaves(c: Customer) {
    const slot = c.slot;
    this.say(c, this.pick(c.def.angry), 'angry', 2);
    sendAway(c, true);
    c.bubble!.until = 2;
    this.freeSlot(slot);
    const lost = this.ledger.penalty('left');
    this.breakCombo();
    this.touch();
    this.bus.emit({ type: 'left', slot, lost });
    this.loseLife();
    if (this.mode === 'ch-clean5') this.failChallenge();
  }

  private breakCombo() {
    if (this.combo.break() >= 3) this.bus.emit({ type: 'combo-break' });
  }

  private loseLife() {
    if (this.mode !== 'endless') return;
    this.lives -= 1;
    this.touch();
    if (this.lives <= 0) this.finish(null);
  }

  private failChallenge() {
    if (!this.challenge) return;
    this.challenge.failed = true;
    this.finish(false);
  }

  // ---------------------------------------------------------------- player actions

  private get live() {
    return this.phase === 'playing';
  }
  private reject(what: string, text: string) {
    this.bus.emit({ type: 'reject', what, text });
    return false;
  }

  add(what: Ingredient): boolean {
    if (!this.live) return false;
    if (what === 'milk' && this.milkEmpty) {
      if (this.milkRefill <= 0) {
        this.milkRefill = MILK_REFILL_SECONDS;
        this.bus.emit({ type: 'reject', what: 'milk-refill', text: 'Doodh aa raha hai…' });
        this.touch();
      }
      return false;
    }
    const res = this.pot.add(what);
    if (res === 'no-water') return this.reject(what, 'Pehle paani daalo!');
    if (res === 'full') return this.reject(what, what === 'water' ? 'Paani already hai!' : 'Bas bas! Aur nahi!');
    if (res === 'dup') return this.reject(what, 'Ye toh daal diya!');
    this.touch();
    this.bus.emit({ type: 'add', what });
    return true;
  }

  toggleFlame(): boolean {
    if (!this.live) return false;
    if (this.pot.recipe.water === 0) return this.reject('flame', 'Khaali patila! Pehle paani.');
    const before = this.pot.flame;
    const now = this.pot.toggleFlame();
    if (before === now) return this.reject('flame', this.pot.hasBase ? 'Ubal raha hai…' : 'Patti aur doodh daalo!');
    this.touch();
    this.bus.emit({ type: 'flame', to: now });
    return true;
  }

  takeCup(size: CupSize): boolean {
    if (!this.live) return false;
    let i = this.cups.findIndex((c) => !c);
    // A full tray with a wrong empty glass: swap it rather than block the player.
    if (i < 0) i = this.cups.findIndex((c) => c && !c.recipe && c.size !== size);
    if (i < 0) return this.reject(size, 'Tray full! Pehle serve karo.');
    this.cups[i] = { id: this.cupId++, size, recipe: null, spilled: false, age: 0 };
    this.selected = i;
    this.touch();
    this.bus.emit({ type: 'cup', size, index: i });
    return true;
  }

  /** Tap on a glass in the tray: empty + ready pot pours, filled selects, otherwise puts it back. */
  tapCup(i: number): boolean {
    if (!this.live || !this.cups[i]) return false;
    const cup = this.cups[i]!;
    if (cup.recipe) {
      this.selected = i;
      this.touch();
      return true;
    }
    if (this.pot.ready) return this.pour(i);
    this.cups[i] = null;
    this.selected = this.cups.findIndex((c) => c);
    this.touch();
    return true;
  }

  pour(at = -1): boolean {
    if (!this.live) return false;
    if (!this.pot.ready) {
      return this.reject('pot', this.pot.recipe.water === 0 ? 'Patila khaali hai!' : 'Abhi ubla nahi hai!');
    }
    const empties = this.cups.map((c, i) => (c && !c.recipe ? i : -1)).filter((i) => i >= 0);
    if (!empties.length) return this.reject('cup', 'Pehle glass uthao!');
    let i = at >= 0 ? at : empties.includes(this.selected) ? this.selected : empties[0];
    if (at < 0 && !this.pot.canPour(this.cups[i]!.size)) i = empties.find((e) => this.pot.canPour(this.cups[e]!.size)) ?? i;
    const cup = this.cups[i]!;
    if (!this.pot.canPour(cup.size)) return this.reject('pot', 'Full glass ke liye chai kam hai!');
    this.pot.pourInto(cup);
    this.selected = i;
    this.touch();
    this.bus.emit({ type: 'pour', index: i, size: cup.size });
    return true;
  }

  /** The big context button and the space bar: light, calm, or pour, whichever makes sense now. */
  mainAction(): boolean {
    if (!this.live) return false;
    const kind = this.mainKind();
    if (kind === 'pour') return this.pour();
    return this.toggleFlame();
  }
  mainKind(): 'light' | 'boiling' | 'pour' | 'calm' | 'cup' {
    if (!this.pot.ready) return this.pot.flame === 'off' ? 'light' : 'boiling';
    const canFill = this.cups.some((c) => c && !c.recipe && this.pot.canPour(c.size));
    if (canFill) return 'pour';
    return this.pot.flame === 'high' ? 'calm' : 'cup';
  }

  dump(): boolean {
    if (!this.live) return false;
    if (this.pot.recipe.water > 0) this.pot.reset();
    else if (this.selected >= 0 && this.cups[this.selected]) {
      this.cups[this.selected] = null;
      this.selected = this.cups.findIndex((c) => c);
    } else return this.reject('dump', 'Phenkne ko kuch nahi!');
    this.touch();
    this.bus.emit({ type: 'dump' });
    return true;
  }

  serve(slot: number, cupIndex = -1): boolean {
    if (!this.live) return false;
    const c = this.atSlot(slot);
    if (!c || c.state === 'happy') return false;
    if (c.state === 'arriving' && Math.hypot(c.tx - c.x, c.tz - c.z) > 0.8) return false;
    const filled = this.cups.map((k, i) => (k?.recipe ? i : -1)).filter((i) => i >= 0);
    if (!filled.length) return this.reject('serve', 'Pehle chai toh banao!');
    // The right glass is picked for you if it is on the tray. What is inside is still checked.
    const match = filled.find((i) => findIssues(c.order, this.cups[i]!).length === 0);
    const i = cupIndex >= 0 && this.cups[cupIndex]?.recipe ? cupIndex : match ?? (filled.includes(this.selected) ? this.selected : filled[0]);
    const cup = this.cups[i]!;
    this.cups[i] = null;
    this.selected = this.cups.findIndex((k) => k?.recipe);
    if (this.selected < 0) this.selected = this.cups.findIndex((k) => k);
    this.bus.emit({ type: 'serve', slot, customerId: c.id, index: i, size: cup.size });

    const issues = findIssues(c.order, cup);
    if (issues.length) {
      c.wrongs++;
      c.stomp = 0;
      c.patience = Math.max(0.01, c.patience - c.maxPatience * 0.3);
      const text = ISSUE_LINES[issues[0]];
      this.say(c, text, 'angry', 2.4);
      const lost = this.ledger.penalty('wrong');
      this.breakCombo();
      this.touch();
      this.bus.emit({ type: 'wrong', slot, text, lost });
      this.loseLife();
      if (this.mode === 'ch-clean5') this.failChallenge();
      return false;
    }

    const tier = this.combo.hit();
    const res = scoreServe(c.order, {
      patience: c.patience / c.maxPatience, spilled: cup.spilled, vip: c.vip, expert: c.expert,
      cupAge: cup.age, mult: this.combo.mult,
    });
    res.points = Math.round((res.points * LEVELS[this.level].score) / 5) * 5;
    this.ledger.serve(res);
    this.serveSeconds += c.state === 'waiting' ? c.t : 0;
    this.recipes.add(c.order.title);
    this.served1st = true;
    c.hasCup = true;
    this.say(c, c.expert && !res.perfect ? 'Theek hai… par taazi nahi thi!' : this.pick(c.def.happy), 'happy', 2.4);
    setState(c, 'happy');
    c.bubble!.until = 2.2;
    this.freeSlot(slot);
    if (this.challenge) {
      if (this.mode !== 'ch-perfect10' || res.perfect) this.challenge.done++;
    }
    this.touch();
    this.bus.emit({ type: 'correct', slot, points: res.points, perfect: res.perfect, fast: res.fast, special: c.order.special, vip: c.vip, x: c.x });
    this.bus.emit({ type: 'paid', slot, amount: res.paid, tip: res.tip, from: c.def.payer });
    if (tier) this.bus.emit({ type: 'combo', label: tier.label, mult: tier.mult, count: this.combo.count });
    if (this.challenge && this.challenge.done >= this.challenge.goal) {
      this.challenge.won = true;
      this.finish(true);
    }
    return true;
  }

  /** Hand over a biscuit: a little money, a little more patience. Never required. */
  giveBiscuit(slot: number): boolean {
    if (!this.live) return false;
    const c = this.atSlot(slot);
    if (!c?.biscuit || c.state !== 'waiting') return this.reject('biscuit', 'Abhi kisi ne biscuit nahi maanga!');
    c.biscuit = false;
    c.patience = Math.min(c.maxPatience, c.patience + c.maxPatience * BISCUIT.patience);
    this.ledger.coins += BISCUIT.price;
    this.ledger.score += BISCUIT.points;
    this.biscuits++;
    this.say(c, 'Wah, biscuit bhi!', 'happy', 1.8);
    this.touch();
    this.bus.emit({ type: 'biscuit', slot, amount: BISCUIT.price, points: BISCUIT.points });
    return true;
  }

  // ---------------------------------------------------------------- chaos

  private waiting() {
    return this.customers.filter((c) => c.state === 'waiting');
  }
  private twistTarget() {
    return this.waiting().find((c) => !c.vip && !c.order.special && c.patience / c.maxPatience > 0.5 && (c.order.tea === 1 || c.order.flavors.length === 0));
  }

  private canChaos(id: ChaosId): boolean {
    switch (id) {
      case 'overflow': return this.pot.recipe.water > 0 && this.pot.flame === 'high' && this.pot.foam < 0.4;
      case 'doodh': return !this.milkEmpty;
      case 'anger': return this.waiting().some((c) => !c.vip && c.patience / c.maxPatience > 0.5);
      case 'special': return !!this.twistTarget();
      case 'expert': case 'vip': return this.timer.left > 16 && this.incoming.length === 0 && this.blastLeft === 0;
      case 'blast': return this.timer.left > 15 && this.blastLeft === 0 && this.incoming.length === 0;
      case 'traffic': return true;
    }
  }

  runChaos(id: ChaosId) {
    let slot: number | undefined;
    let extra: Flavor | 'kadak' | undefined;
    switch (id) {
      case 'overflow':
        this.pot.foamRate = 2.1;
        break;
      case 'doodh':
        this.milkEmpty = true;
        break;
      case 'anger': {
        const c = this.waiting().find((k) => !k.vip && k.patience / k.maxPatience > 0.5);
        if (!c) return;
        c.drain = 2;
        slot = c.slot;
        this.say(c, this.pick(c.def.angry), 'angry', 2.4);
        break;
      }
      case 'special': {
        const c = this.twistTarget();
        if (!c) return;
        const o = c.order;
        extra = !o.flavors.length ? 'adrak' : 'kadak';
        const next = { ...o, flavors: extra === 'adrak' ? (['adrak'] as Flavor[]) : o.flavors, tea: extra === 'kadak' ? (2 as const) : o.tea };
        c.order = makeOrder(next);
        c.order.title = titleOf(c.order);
        c.patience = Math.min(c.maxPatience, c.patience + c.maxPatience * 0.35);
        slot = c.slot;
        this.say(c, extra === 'adrak' ? 'Suno! Adrak bhi daal dena!' : 'Ruko! Ekdum KADAK karna!', 'talk', 2.6);
        break;
      }
      case 'traffic':
        break;
      case 'expert':
        this.incoming.push(EXPERT_CHARACTER);
        break;
      case 'vip':
        this.incoming.push(VIP_CHARACTER);
        break;
      case 'blast':
        this.blastLeft = 4;
        this.blastOrder = makeOrder({ sugar: this.rng() < 0.5 ? 1 : 2, flavors: this.rng() < 0.5 ? ['adrak'] : [] });
        break;
    }
    this.touch();
    this.bus.emit({ type: 'chaos', id, slot, extra });
  }

  private touch() {
    this.rev++;
  }

  // ---------------------------------------------------------------- coaching

  /** What a good player would tap next for this customer. Drives the tutorial and the test bot. */
  nextStep(slot: number): { target: string; do: () => void } | null {
    const c = this.atSlot(slot);
    if (!c || c.state === 'happy') return null;
    const o = c.order;
    const done = this.cups.findIndex((k) => k?.recipe && findIssues(o, k).length === 0);
    if (done >= 0) return { target: `customer-${slot}`, do: () => void this.serve(slot) };
    const r = this.pot.recipe;
    const cupAt = this.cups.findIndex((k) => k && !k.recipe && k.size === o.size);
    const spoiled =
      r.tea > o.tea || r.milk > o.milk || r.sugar > o.sugar || r.flavors.some((f) => !o.flavors.includes(f)) ||
      (r.water > 0 && this.pot.servings < SERVINGS_PER[o.size]);
    if (r.water > 0 && spoiled) return { target: 'dump', do: () => void this.dump() };
    if (cupAt < 0) {
      if (this.cups.filter(Boolean).length >= MAX_CUPS && !this.cups.some((k) => k && !k.recipe && k.size !== o.size))
        return null;
      return { target: o.size, do: () => void this.takeCup(o.size) };
    }
    const need = (w: Ingredient) => ({ target: w, do: () => void this.add(w) });
    if (r.water < 1) return need('water');
    if (r.tea < o.tea) return need('tea');
    if (r.milk < o.milk) return need('milk');
    if (r.sugar < o.sugar) return need('sugar');
    const f = o.flavors.find((k) => !r.flavors.includes(k));
    if (f) return need(f);
    if (!this.pot.ready) {
      if (this.pot.flame !== 'high') return { target: 'flame', do: () => void this.toggleFlame() };
      return { target: 'wait', do: () => {} };
    }
    return { target: 'pour', do: () => void this.pour(cupAt) };
  }
}
