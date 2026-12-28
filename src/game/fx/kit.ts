import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];
export interface Part { g: THREE.BufferGeometry; c: string; p?: V3; r?: V3; s?: number | V3 }

/**
 * Merges many coloured primitives into one geometry with vertex colours, so a whole character
 * torso or shop front is a single draw call. Undersides and the lowest part are darkened,
 * which gives baked ambient occlusion without a post-processing pass.
 */
export function bake(parts: Part[], ao: { from: number; to: number; amount?: number } | null = null) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const col = new THREE.Color();
  const done = parts.map(({ g, c, p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => {
    const geo = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
    m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...r)), sc);
    geo.applyMatrix4(m);
    col.set(c);
    const pos = geo.attributes.position;
    const nor = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      let k = 1 - 0.28 * Math.max(0, -nor.getY(i));
      if (ao) {
        const t = THREE.MathUtils.smoothstep(pos.getY(i), ao.from, ao.to);
        k *= 1 - (ao.amount ?? 0.4) * (1 - t);
      }
      colors.set([col.r * k, col.g * k, col.b * k], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  });
  const out = mergeGeometries(done)!;
  done.forEach((d) => d.dispose());
  return out;
}

/** Shared primitives, created once. */
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  round: new RoundedBoxGeometry(1, 1, 1, 3, 0.12),
  ball: new THREE.SphereGeometry(1, 18, 12),
  lowBall: new THREE.SphereGeometry(1, 10, 8),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 16),
  capsule: new THREE.CapsuleGeometry(1, 1, 5, 14),
  torus: new THREE.TorusGeometry(1, 0.12, 8, 28),
  half: new THREE.TorusGeometry(1, 0.22, 8, 16, Math.PI),
  dome: new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  plane: new THREE.PlaneGeometry(1, 1),
  disc: new THREE.CircleGeometry(1, 28),
  tet: new THREE.TetrahedronGeometry(1),
};

export const lathe = (pts: [number, number][], seg = 32) =>
  new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

export const mats = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.9 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  glass: new THREE.MeshStandardMaterial({
    color: '#e9fbff', transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0.1, depthWrite: false, envMapIntensity: 2.2,
  }),
  facet: new THREE.MeshStandardMaterial({
    color: '#eafcff', transparent: true, opacity: 0.38, roughness: 0.03, metalness: 0.15, depthWrite: false, flatShading: true, envMapIntensity: 2.6,
  }),
  blob: new THREE.MeshBasicMaterial({ color: '#2a0d08', transparent: true, opacity: 0.3, depthWrite: false }),
};

export const BLOB_GEO = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);

/** Frame-rate independent approach. */
export const damp = (a: number, b: number, lambda: number, dt: number) => THREE.MathUtils.damp(a, b, lambda, dt);

export const backOut = (t: number) => {
  const c = 1.9;
  const x = Math.min(1, Math.max(0, t)) - 1;
  return 1 + (c + 1) * x * x * x + c * x * x;
};

const CHAI = {
  water: new THREE.Color('#9fd8e6'), tea: new THREE.Color('#5a1f08'), strong: new THREE.Color('#320d03'),
  chai: new THREE.Color('#c47a3a'), kadak: new THREE.Color('#9a4f1c'), milky: new THREE.Color('#e0aa72'), milk: new THREE.Color('#fbf6ea'),
};
export function chaiColor(r: { water: number; tea: number; milk: number }, out = new THREE.Color()) {
  if (r.tea === 0 && r.milk === 0) return out.copy(CHAI.water);
  if (r.tea === 0) return out.copy(CHAI.milk);
  if (r.milk === 0) return out.copy(r.tea > 1 ? CHAI.strong : CHAI.tea);
  return out.copy(r.tea > r.milk ? CHAI.kadak : r.milk > r.tea ? CHAI.milky : CHAI.chai);
}
