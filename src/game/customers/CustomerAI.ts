import type { CharacterDef } from './characters';
import type { Order } from '../mechanics/types';
import { SLOT_X, SLOT_Z } from '../mechanics/config';

export type CustomerState = 'queue' | 'arriving' | 'waiting' | 'happy' | 'leaving' | 'storming';

export interface Bubble { text: string; until: number; tone: 'talk' | 'angry' | 'happy' }

export interface Customer {
  id: number;
  def: CharacterDef;
  order: Order;
  state: CustomerState;
  /** Seconds in the current state. */
  t: number;
  slot: number;
  x: number;
  z: number;
  tx: number;
  tz: number;
  speed: number;
  /** Remaining patience in seconds. */
  patience: number;
  maxPatience: number;
  /** >1 while the anger event is on. */
  drain: number;
  vip: boolean;
  expert: boolean;
  wrongs: number;
  bubble: Bubble | null;
  nextTalk: number;
  hasCup: boolean;
  /** Asked for a biscuit and has not had one yet. */
  biscuit: boolean;
  /** Seconds since the last wrong cup, for the stomp. */
  stomp: number;
  gone: boolean;
}

let nextId = 1;

export function spawnCustomer(def: CharacterDef, order: Order, fromX: number, maxPatience: number): Customer {
  return {
    id: nextId++, def, order, state: 'queue', t: 0, slot: -1,
    x: fromX, z: -2.7, tx: fromX, tz: -2.7, speed: 3.6,
    patience: maxPatience, maxPatience, drain: 1, vip: def.id === 'vip', expert: def.id === 'expert',
    wrongs: 0, bubble: null, nextTalk: 6, hasCup: false, biscuit: false, stomp: 9, gone: false,
  };
}

export function setState(c: Customer, s: CustomerState) {
  c.state = s;
  c.t = 0;
}

export function sendToSlot(c: Customer, slot: number, speed = 4.2) {
  c.slot = slot;
  c.tx = SLOT_X[slot];
  c.tz = SLOT_Z;
  c.speed = speed;
  setState(c, 'arriving');
}

export function sendAway(c: Customer, storming: boolean) {
  const dir = c.x === 0 ? (c.id % 2 ? 1 : -1) : Math.sign(c.x);
  c.tx = dir * 7.5;
  c.tz = -2.2;
  c.speed = storming ? 4.6 : 3.2;
  setState(c, storming ? 'storming' : 'leaving');
}

export const mood = (c: Customer): 'happy' | 'calm' | 'worried' | 'angry' => {
  if (c.state === 'happy' || c.state === 'leaving') return 'happy';
  if (c.state === 'storming' || c.stomp < 1.4) return 'angry';
  const r = c.patience / c.maxPatience;
  if (c.state === 'waiting' && (r < 0.3 || c.drain > 1.5)) return 'angry';
  if (c.state === 'waiting' && r < 0.55) return 'worried';
  return 'calm';
};

/** Moves and ages one customer. Returns true on the tick their patience runs out. */
export function tickCustomer(c: Customer, dt: number, drain: number): boolean {
  c.t += dt;
  c.stomp += dt;
  const dx = c.tx - c.x;
  const dz = c.tz - c.z;
  const d = Math.hypot(dx, dz);
  const step = c.speed * dt;
  if (d > 0.001) {
    const k = Math.min(1, step / d);
    c.x += dx * k;
    c.z += dz * k;
  }
  const arrived = d <= step + 0.02;
  if (c.state === 'arriving' && arrived) setState(c, 'waiting');
  if (c.state === 'happy' && c.t > 0.85) sendAway(c, false);
  if ((c.state === 'leaving' || c.state === 'storming') && arrived) c.gone = true;
  if (c.state !== 'waiting' || drain <= 0) return false;
  c.patience = Math.max(0, c.patience - dt * drain * c.drain);
  return c.patience <= 0;
}
