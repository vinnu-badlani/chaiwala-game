import { create } from 'zustand';
import { engine } from './instance';
import { anchorScreen, ANCHORS, toScreen, view } from './fx/anchors';
import type { CupSize, Flavor, Ingredient } from './mechanics/types';

/** One place that turns a target name into a game action. 3D objects, dock and keys all use it. */
export function act(id: string): boolean {
  if (id.startsWith('customer-')) return engine.serve(Number(id.slice(9)));
  // The B key serves whoever asked for one.
  if (id === 'biscuit') return engine.giveBiscuit(Math.max(0, [0, 1, 2].findIndex((n) => engine.atSlot(n)?.biscuit)));
  if (id.startsWith('biscuit-')) return engine.giveBiscuit(Number(id.slice(8)));
  if (id.startsWith('cup-')) return engine.tapCup(Number(id.slice(4)));
  switch (id) {
    case 'cutting': case 'full': return engine.takeCup(id as CupSize);
    case 'flame': return engine.toggleFlame();
    case 'pot': return engine.pot.ready ? engine.pour() : engine.pot.flame === 'off' ? engine.toggleFlame() : engine.pour();
    case 'pour': return engine.pour();
    case 'main': return engine.mainAction();
    case 'dump': return engine.dump();
    default: return engine.add(id as Ingredient | Flavor);
  }
}

interface DragState { id: string | null; x: number; y: number; active: boolean; over: string | null }
export const useDrag = create<DragState>(() => ({ id: null, x: 0, y: 0, active: false, over: null }));

let start = { x: 0, y: 0 };

function dropTarget(id: string, x: number, y: number): string | null {
  const options = id.startsWith('cup-') ? ['customer-0', 'customer-1', 'customer-2', 'pot'] : ['pot'];
  let best: string | null = null;
  let bestD = Math.max(80, Math.min(innerWidth, innerHeight) * 0.14);
  for (const o of options) {
    const p = anchorScreen(o);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = o; }
  }
  return best;
}

export function press(id: string, x: number, y: number) {
  if (engine.phase !== 'playing') return;
  start = { x, y };
  useDrag.setState({ id, x, y, active: false, over: null });
}

/** How big each target feels to a finger: [world radius, height of its middle above the anchor]. */
const REACH: Record<string, [number, number]> = {
  water: [0.4, 0.28], milk: [0.38, 0.3], tea: [0.33, 0.36], sugar: [0.33, 0.36], adrak: [0.31, 0.36], elaichi: [0.31, 0.36], masala: [0.31, 0.36],
  cutting: [0.4, 0.2], full: [0.42, 0.26], pot: [0.62, -0.1], flame: [0.42, 0.08], 'cup-0': [0.3, 0.02], 'cup-1': [0.3, 0.02], 'cup-2': [0.3, 0.02],
  'customer-0': [0.72, 0.35], 'customer-1': [0.72, 0.35], 'customer-2': [0.72, 0.35],
};

/** The interactive prop under a point. Nearest centre wins, scaled by reach, so neighbours never steal taps. */
export function pickAt(x: number, y: number): string | null {
  let best: string | null = null;
  let score = 1.15;
  for (const [id, [r, lift]] of Object.entries(REACH)) {
    if (id.startsWith('cup-') && !engine.cups[Number(id.slice(4))]) continue;
    if (id.startsWith('customer-') && !engine.atSlot(Number(id.slice(9)))) continue;
    const a = ANCHORS[id];
    const p = toScreen(a[0], a[1] + lift, a[2]);
    const e = toScreen(a[0] + r, a[1] + lift, a[2]);
    const d = Math.hypot(p.x - x, p.y - y) / Math.max(22, e.x - p.x);
    if (d < score) { score = d; best = id; }
  }
  return best;
}
const DRAGGABLE = (id: string) => !id.startsWith('customer-') && id !== 'pot' && id !== 'flame' && id !== 'cutting' && id !== 'full';

/** Pointer handlers for the canvas itself. */
export function canvasDown(e: { clientX: number; clientY: number; button: number }) {
  if (engine.phase !== 'playing' || e.button > 0 || !view.camera) return;
  const id = pickAt(e.clientX, e.clientY);
  if (!id) return;
  if (DRAGGABLE(id)) press(id, e.clientX, e.clientY);
  else act(id);
}
export function canvasHover(e: { clientX: number; clientY: number; pointerType: string; currentTarget: HTMLElement }) {
  if (e.pointerType !== 'mouse') return;
  const id = engine.phase === 'playing' ? pickAt(e.clientX, e.clientY) : null;
  e.currentTarget.style.cursor = id ? (DRAGGABLE(id) ? 'grab' : 'pointer') : '';
}
if (import.meta.env.DEV) (globalThis as Record<string, unknown>).__pick = pickAt;

export function installDrag() {
  const move = (e: PointerEvent) => {
    const d = useDrag.getState();
    if (!d.id) return;
    const active = d.active || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 14;
    if (active) useDrag.setState({ active, x: e.clientX, y: e.clientY, over: dropTarget(d.id, e.clientX, e.clientY) });
  };
  const up = (e: PointerEvent) => {
    const d = useDrag.getState();
    if (!d.id) return;
    useDrag.setState({ id: null, active: false, over: null });
    if (!d.active) return void act(d.id);
    const over = dropTarget(d.id, e.clientX, e.clientY);
    if (!over) return;
    if (d.id.startsWith('cup-')) {
      const i = Number(d.id.slice(4));
      if (over === 'pot') engine.pour(engine.cups[i]?.recipe ? -1 : i);
      else engine.serve(Number(over.slice(9)), i);
    } else act(d.id);
  };
  const cancel = () => useDrag.setState({ id: null, active: false, over: null });
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', cancel);
  addEventListener('blur', cancel);
  return () => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', cancel);
    removeEventListener('blur', cancel);
  };
}

export const KEYS: Record<string, string> = {
  KeyW: 'water', KeyT: 'tea', KeyD: 'milk', KeyS: 'sugar', KeyA: 'adrak', KeyE: 'elaichi', KeyM: 'masala',
  KeyC: 'cutting', KeyF: 'full', Space: 'main', KeyX: 'dump', Digit1: 'customer-0', Digit2: 'customer-1', Digit3: 'customer-2', KeyB: 'biscuit',
};
export const KEY_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(KEYS).map(([k, v]) => [v, k === 'Space' ? 'Space' : k.replace(/Key|Digit/, '')]),
);
