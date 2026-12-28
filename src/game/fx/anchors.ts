import type { PerspectiveCamera } from 'three';
import { SLOT_X, SLOT_Z } from '../mechanics/config';

/** World positions the UI, particles, drag-drop and tutorial all agree on. */
export const POT: [number, number, number] = [0, 1.12, 0.42];
export const TOP = 0.92; // counter height
export const TRAY_Z = 1.42;
export const TRAY_X = [-0.52, 0, 0.52] as const;

export const ANCHORS: Record<string, [number, number, number]> = {
  tea: [-1.22, TOP, 0.3], sugar: [-1.86, TOP, 0.3], milk: [-1.36, TOP, 1.12], water: [-2.08, TOP, 1.12],
  adrak: [1.16, TOP, 0.3], elaichi: [1.72, TOP, 0.3], masala: [2.28, TOP, 0.3],
  cutting: [1.32, TOP, 1.14], full: [2.06, TOP, 1.14],
  flame: [0, TOP, 1.0], pour: [0, 1.5, 0.42], pot: [0, 1.5, 0.42], dump: [0, 1.5, 0.42], wait: [0, 1.5, 0.42],
  soundbox: [2.42, TOP + 0.3, -0.2],
  'customer-0': [SLOT_X[0], 1.35, SLOT_Z], 'customer-1': [SLOT_X[1], 1.35, SLOT_Z], 'customer-2': [SLOT_X[2], 1.35, SLOT_Z],
  'cup-0': [TRAY_X[0], TOP + 0.2, TRAY_Z], 'cup-1': [TRAY_X[1], TOP + 0.2, TRAY_Z], 'cup-2': [TRAY_X[2], TOP + 0.2, TRAY_Z],
};

export const view: { camera: PerspectiveCamera | null; w: number; h: number } = { camera: null, w: 1, h: 1 };

export function toScreen(x: number, y: number, z: number) {
  if (!view.camera) return { x: -999, y: -999 };
  // Same maths as Vector3.project, inlined so the menu can load before three.js does.
  const m = view.camera.matrixWorldInverse.elements;
  const p = view.camera.projectionMatrix.elements;
  const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const cz = m[2] * x + m[6] * y + m[10] * z + m[14];
  const w = p[3] * cx + p[7] * cy + p[11] * cz + p[15];
  const nx = (p[0] * cx + p[4] * cy + p[8] * cz + p[12]) / w;
  const ny = (p[1] * cx + p[5] * cy + p[9] * cz + p[13]) / w;
  return { x: ((nx + 1) / 2) * view.w, y: ((1 - ny) / 2) * view.h };
}
export const anchorScreen = (name: string) => {
  const a = ANCHORS[name];
  return a ? toScreen(...a) : { x: -999, y: -999 };
};
if (import.meta.env.DEV) (globalThis as Record<string, unknown>).__anchor = anchorScreen;
