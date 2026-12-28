import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, G, mats, type Part, type V3 } from '../fx/kit';
import { shopSign, skyTexture } from '../fx/textures';
import { engine } from '../instance';
import { puff } from '../fx/Particles';

const SHOPS: { name: string; sub: string; bg: string; fg: string; wall: string; w: number; h: number; awn: string }[] = [
  { name: 'Lucky Mobile', sub: 'Sirf original duplicate', bg: '#123a7a', fg: '#ffe066', wall: '#f2a65a', w: 3.6, h: 5.2, awn: '#d62828' },
  { name: 'Sharma Sweets', sub: 'शुद्ध देसी घी', bg: '#d62828', fg: '#fff4dc', wall: '#f7c8d4', w: 3.8, h: 4.3, awn: '#ffb703' },
  { name: 'Dr. Dabba Dental', sub: 'Chai ke daag? Aa jao', bg: '#fff4dc', fg: '#00897b', wall: '#7cc6b8', w: 3.4, h: 5.8, awn: '#00897b' },
  { name: 'Bunty Band Baja', sub: 'Shaadi • Baraat • Breakup', bg: '#5b2a86', fg: '#ffb703', wall: '#ffd9a0', w: 3.8, h: 4.6, awn: '#e5186e' },
  { name: 'Royal Tailors', sub: 'Kal pakka mil jaayega', bg: '#0f5132', fg: '#fff4dc', wall: '#e58f6f', w: 3.4, h: 5.4, awn: '#1b7fb5' },
];
const Z = -10.4;

function useStreet() {
  return useMemo(() => {
    const p: Part[] = [];
    const signs: { x: number; w: number; map: THREE.Texture }[] = [];
    let x = -9.1;
    SHOPS.forEach((s, i) => {
      const cx = x + s.w / 2;
      p.push({ g: G.box, c: s.wall, p: [cx, s.h / 2, Z - 1], s: [s.w - 0.06, s.h, 2] });
      p.push({ g: G.box, c: '#fff4dc', p: [cx, s.h + 0.06, Z - 0.95], s: [s.w + 0.08, 0.16, 2.15] });
      p.push({ g: G.box, c: '#6b5a50', p: [cx, 0.85, Z + 0.01], s: [s.w * 0.74, 1.7, 0.06] });
      for (let k = 0; k < 7; k++) p.push({ g: G.box, c: k % 2 ? '#8d9aa3' : '#7b8790', p: [cx + s.w * 0.14, 0.15 + k * 0.22, Z + 0.06], s: [s.w * 0.44, 0.2, 0.04] });
      // Awning
      for (let k = 0; k < 6; k++) p.push({ g: G.box, c: k % 2 ? '#fff4dc' : s.awn, p: [cx - s.w * 0.4 + (k + 0.5) * s.w * 0.8 / 6, 1.95, Z + 0.42], r: [0.5, 0, 0], s: [s.w * 0.8 / 6, 0.05, 1] });
      // Upper windows, sills, a balcony and somebody's laundry
      const n = 2;
      for (let row = 0; row < (s.h > 5 ? 2 : 1); row++) for (let k = 0; k < n; k++) {
        const wx = cx + (k - 0.5) * s.w * 0.46; const wy = 3.55 + row * 1.25;
        if (wy + 0.5 > s.h) continue;
        p.push({ g: G.box, c: '#fff4dc', p: [wx, wy, Z + 0.02], s: [0.86, 0.92, 0.07] }, { g: G.box, c: (i + k + row) % 3 ? '#2b5a6b' : '#ffd77a', p: [wx, wy, Z + 0.05], s: [0.7, 0.76, 0.06] }, { g: G.box, c: '#fff4dc', p: [wx, wy, Z + 0.09], s: [0.05, 0.76, 0.03] }, { g: G.box, c: s.awn, p: [wx, wy + 0.53, Z + 0.16], r: [0.45, 0, 0], s: [0.94, 0.04, 0.34] });
      }
      if (i % 2 === 0) for (let k = 0; k < 4; k++) p.push({ g: G.box, c: ['#e5186e', '#ffffff', '#1b7fb5', '#ffb703'][k], p: [cx - 0.75 + k * 0.5, 3.0, Z + 0.34], s: [0.34, 0.4, 0.02] });
      if (i % 2) p.push({ g: G.cyl, c: '#23262b', p: [cx + 0.6, s.h + 0.55, Z - 1.1], s: [0.5, 0.9, 0.5] });
      signs.push({ x: cx, w: Math.min(s.w - 0.3, 3.1), map: shopSign(s.name, s.sub, s.bg, s.fg) });
      x += s.w;
    });
    // Far skyline
    for (let i = 0; i < 12; i++) p.push({ g: G.box, c: i % 2 ? '#e9a27c' : '#d98f7a', p: [-15 + i * 2.8, 2.6 + ((i * 5) % 4) * 0.8, -17 - (i % 3)], s: [2.4, 6 + ((i * 7) % 5), 2] });
    // Ground
    p.push({ g: G.box, c: '#b98b6b', p: [0, -0.1, -1.5], s: [44, 0.2, 5.0] });
    p.push({ g: G.box, c: '#a6785a', p: [0, -0.1, 6], s: [44, 0.2, 10] });
    p.push({ g: G.box, c: '#4c4a52', p: [0, -0.14, -6.4], s: [44, 0.2, 4.9] });
    p.push({ g: G.box, c: '#c99d7b', p: [0, -0.08, -10.5], s: [44, 0.2, 3.4] });
    for (let i = 0; i < 40; i++) for (const z of [-3.98, -8.82]) p.push({ g: G.box, c: i % 2 ? '#1f1d22' : '#ffc928', p: [-19.5 + i, 0.0, z], s: [1, 0.18, 0.2] });
    for (let i = 0; i < 12; i++) p.push({ g: G.box, c: '#efe7d6', p: [-16.5 + i * 3, -0.035, -6.4], s: [1.3, 0.01, 0.12] });
    for (let i = 0; i < 22; i++) p.push({ g: G.box, c: i % 2 ? '#c49a79' : '#ae805f', p: [-10.5 + i, 0.003, -1.6 - (i % 3) * 0.8], s: [0.96, 0.006, 0.76] });
    // Trees
    for (const [tx, tz, k] of [[-5.4, -9.3, 1], [6.2, -9.2, 1.15], [-9.5, -3.2, 1.2], [9.6, -3, 1.2]] as const) {
      p.push({ g: G.cyl8, c: '#6b4226', p: [tx, 1.1 * k, tz], r: [0, 0, 0.05], s: [0.13 * k, 2.2 * k, 0.13 * k] }, { g: G.cyl8, c: '#fff4dc', p: [tx, 0.35, tz], s: [0.15 * k, 0.5, 0.15 * k] });
      for (let i = 0; i < 9; i++) p.push({ g: G.lowBall, c: ['#3f8f3a', '#57a844', '#2f7a34'][i % 3], p: [tx + Math.cos(i * 2.4) * 0.7 * k, 2.5 * k + Math.sin(i * 1.9) * 0.45 * k, tz + Math.sin(i * 2.4) * 0.5 * k], s: (0.6 + (i % 3) * 0.12) * k });
    }
    // Electric poles with the famous tangle
    for (const px of [-7.4, 3.2]) {
      p.push({ g: G.cyl8, c: '#7d7f86', p: [px, 2.7, -8.9], s: [0.07, 5.4, 0.07] }, { g: G.box, c: '#7d7f86', p: [px, 4.9, -8.9], s: [1.2, 0.08, 0.08] }, { g: G.box, c: '#5c6068', p: [px + 0.14, 3.6, -8.8], s: [0.4, 0.55, 0.25] });
      for (let i = 0; i < 5; i++) p.push({ g: G.torus, c: '#1b1a1f', p: [px, 4.4 + i * 0.05, -8.8], r: [i, i * 0.7, 0], s: [0.24, 0.3, 0.1] });
    }
    for (let i = 0; i < 6; i++) {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-20, 5 - i * 0.12, -8.9), new THREE.Vector3(-7.4, 4.95 - i * 0.07, -8.9), new THREE.Vector3(-2, 4.2 - i * 0.16, -8.9), new THREE.Vector3(3.2, 4.95 - i * 0.07, -8.9), new THREE.Vector3(20, 4.8 - i * 0.12, -8.9)]);
      p.push({ g: new THREE.TubeGeometry(curve, 40, 0.014, 4), c: '#1b1a1f' });
    }
    // Bunting across the road
    for (let i = 0; i < 26; i++) {
      const u = i / 25;
      p.push({ g: G.cone, c: ['#e5186e', '#ffb703', '#00897b', '#ffffff', '#ff6b35'][i % 5], p: [-8 + u * 16, 4.7 - Math.sin(u * Math.PI * 2 + 0.6) * 0.28 - Math.sin(u * Math.PI) * 0.7, -9.4], r: [Math.PI, 0, 0], s: [0.17, 0.32, 0.02] });
    }
    return { geo: bake(p), signs };
  }, []);
}

const wheel = (x: number, z: number, r = 0.2): Part[] => [{ g: G.cyl, c: '#1b1a1f', p: [x, r, z], r: [Math.PI / 2, 0, 0], s: [r, 0.12, r] }, { g: G.cyl, c: '#c9ced3', p: [x, r, z], r: [Math.PI / 2, 0, 0], s: [r * 0.5, 0.13, r * 0.5] }];
const rider = (c: string, h: string, x = 0): Part[] => [{ g: G.capsule, c, p: [x, 0.95, 0], r: [0, 0, -0.15], s: [0.16, 0.24, 0.15] }, { g: G.ball, c: h, p: [x + 0.03, 1.44, 0], s: 0.18 }, { g: G.box, c: '#1d2a33', p: [x + 0.15, 1.44, 0], s: [0.1, 0.1, 0.24] }, { g: G.capsule, c, p: [x + 0.22, 1.02, 0], r: [0, 0, 1.1], s: [0.06, 0.24, 0.17] }];

/** Every vehicle faces +x. */
export const VEHICLES = {
  auto: bake([
    { g: G.round, c: '#2f9e44', p: [-0.05, 0.52, 0], s: [1.75, 0.5, 1.02] }, { g: G.round, c: '#2f9e44', p: [0.78, 0.55, 0], s: [0.5, 0.55, 0.72] },
    { g: G.round, c: '#ffd43b', p: [-0.12, 1.42, 0], s: [1.62, 0.22, 1.06] }, { g: G.box, c: '#ffd43b', p: [-0.86, 1.05, 0], s: [0.12, 0.72, 1.0] },
    { g: G.box, c: '#1c2b33', p: [0.62, 1.07, 0], r: [0, 0, 0.18], s: [0.05, 0.55, 0.9] },
    ...[[0.62, 0.48], [0.62, -0.48], [-0.2, 0.5], [-0.2, -0.5]].map(([x, z]) => ({ g: G.box, c: '#2b2b2b', p: [x, 1.07, z] as V3, s: [0.05, 0.62, 0.05] as V3 })),
    { g: G.box, c: '#7d2b2b', p: [-0.5, 0.86, 0], s: [0.4, 0.34, 0.86] }, ...rider('#b98b4a', '#a8683f', 0.2).slice(0, 2),
    { g: G.ball, c: '#fff7c2', p: [1.03, 0.58, 0], s: [0.05, 0.11, 0.11] }, { g: G.box, c: '#e5186e', p: [-0.05, 0.44, 0.515], s: [1.4, 0.07, 0.01] }, { g: G.box, c: '#e5186e', p: [-0.05, 0.44, -0.515], s: [1.4, 0.07, 0.01] },
    ...wheel(0.8, 0), ...wheel(-0.6, 0.42), ...wheel(-0.6, -0.42),
  ]),
  taxi: bake([
    { g: G.round, c: '#16161a', p: [0, 0.55, 0], s: [2.5, 0.5, 1.1] }, { g: G.round, c: '#ffc928', p: [-0.1, 0.98, 0], s: [1.35, 0.5, 1.0] },
    { g: G.box, c: '#27404c', p: [0.585, 0.98, 0], r: [0, 0, 0.15], s: [0.04, 0.34, 0.84] }, { g: G.box, c: '#27404c', p: [-0.1, 1.0, 0.505], s: [1.1, 0.28, 0.02] }, { g: G.box, c: '#27404c', p: [-0.1, 1.0, -0.505], s: [1.1, 0.28, 0.02] },
    { g: G.box, c: '#fff4dc', p: [-0.1, 1.28, 0], s: [0.4, 0.14, 0.2] }, { g: G.ball, c: '#fff7c2', p: [1.25, 0.6, 0.36], s: [0.05, 0.1, 0.1] }, { g: G.ball, c: '#fff7c2', p: [1.25, 0.6, -0.36], s: [0.05, 0.1, 0.1] },
    ...wheel(0.8, 0.5, 0.23), ...wheel(0.8, -0.5, 0.23), ...wheel(-0.8, 0.5, 0.23), ...wheel(-0.8, -0.5, 0.23),
  ]),
  scooter: bake([
    { g: G.round, c: '#17a3b8', p: [-0.3, 0.52, 0], s: [0.8, 0.34, 0.34] }, { g: G.round, c: '#17a3b8', p: [0.4, 0.6, 0], r: [0, 0, 0.25], s: [0.12, 0.72, 0.38] }, { g: G.box, c: '#17a3b8', p: [0.08, 0.28, 0], s: [0.6, 0.07, 0.28] },
    { g: G.round, c: '#3b2418', p: [-0.3, 0.72, 0], s: [0.7, 0.1, 0.28] }, { g: G.ball, c: '#fff7c2', p: [0.4, 0.98, 0], s: 0.09 }, ...rider('#ff6b35', '#e5186e', -0.12),
    { g: G.round, c: '#ffb703', p: [-0.72, 1.0, 0], s: [0.42, 0.44, 0.44] }, ...wheel(0.52, 0, 0.21), ...wheel(-0.5, 0, 0.21),
  ]),
  bike: bake([
    { g: G.capsule, c: '#c2203d', p: [0.05, 0.62, 0], r: [0, 0, 1.45], s: [0.13, 0.4, 0.13] }, { g: G.box, c: '#2b2b2b', p: [-0.3, 0.68, 0], s: [0.55, 0.08, 0.2] }, { g: G.cyl8, c: '#9aa1a8', p: [0.45, 0.6, 0], r: [0, 0, 0.35], s: [0.03, 0.7, 0.03] },
    { g: G.cyl8, c: '#9aa1a8', p: [-0.3, 0.28, 0.12], r: [0, 0, 1.5], s: [0.05, 0.6, 0.05] }, ...rider('#f3e6c4', '#1b1b22', -0.12), ...rider('#7a2fb5', '#ffb703', -0.46), ...wheel(0.58, 0, 0.25), ...wheel(-0.52, 0, 0.25),
  ]),
  cow: bake([
    { g: G.capsule, c: '#fbf6ec', p: [0, 0.85, 0], r: [0, 0, Math.PI / 2], s: [0.31, 0.62, 0.29] }, { g: G.ball, c: '#8a5a3a', p: [-0.2, 1.0, 0.1], s: [0.25, 0.18, 0.23] }, { g: G.ball, c: '#fbf6ec', p: [0.35, 1.13, 0], s: [0.2, 0.18, 0.18] },
    { g: G.ball, c: '#fbf6ec', p: [0.78, 1.2, 0], s: [0.2, 0.2, 0.16] }, { g: G.ball, c: '#e9b7a4', p: [0.94, 1.1, 0], s: [0.12, 0.1, 0.12] }, { g: G.cone, c: '#ff8a3c', p: [0.74, 1.46, 0.13], r: [0.4, 0, 0], s: [0.04, 0.22, 0.04] }, { g: G.cone, c: '#ff8a3c', p: [0.74, 1.46, -0.13], r: [-0.4, 0, 0], s: [0.04, 0.22, 0.04] },
    { g: G.ball, c: '#fbf6ec', p: [0.68, 1.24, 0.22], s: [0.05, 0.06, 0.12] }, { g: G.ball, c: '#fbf6ec', p: [0.68, 1.24, -0.22], s: [0.05, 0.06, 0.12] }, { g: G.lowBall, c: '#1b1210', p: [0.9, 1.26, 0.1], s: 0.028 }, { g: G.lowBall, c: '#1b1210', p: [0.9, 1.26, -0.1], s: 0.028 },
    { g: G.torus, c: '#ffb703', p: [0.55, 1.08, 0], r: [0, 1.2, 0.3], s: [0.21, 0.23, 0.3] }, ...[[0.42, 0.16], [0.42, -0.16], [-0.42, 0.16], [-0.42, -0.16]].map(([x, z]) => ({ g: G.cyl8, c: '#efe5d4', p: [x, 0.3, z] as V3, s: [0.07, 0.6, 0.07] as V3 })), { g: G.cyl8, c: '#efe5d4', p: [-0.72, 0.75, 0], r: [0, 0, -0.25], s: [0.025, 0.6, 0.025] },
  ]),
};
type Veh = keyof typeof VEHICLES;

const LANES = [{ z: -5.15, dir: 1 }, { z: -7.5, dir: -1 }] as const;
interface Car { kind: Veh; lane: number; x: number; v: number; wait: number }

function Traffic() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const chaos = useRef<THREE.Group>(null);
  const chaosT = useRef(9);
  const cars = useRef<Car[]>([
    { kind: 'auto', lane: 0, x: -7, v: 4.4, wait: 0 }, { kind: 'scooter', lane: 1, x: 5, v: 5.2, wait: 0 },
    { kind: 'taxi', lane: 1, x: 14, v: 4.2, wait: 2 }, { kind: 'bike', lane: 0, x: -14, v: 6, wait: 5 }, { kind: 'cow', lane: 0, x: -13, v: 0.85, wait: 14 },
  ]);
  useEffect(() => engine.bus.on((e) => { if (e.type === 'chaos' && e.id === 'traffic') chaosT.current = 0; }), []);
  useFrame(({ clock, camera }, raw) => {
    if (engine.phase === 'paused') return;
    const dt = Math.min(raw, 0.1);
    const t = clock.elapsedTime;
    cars.current.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      const lane = LANES[c.lane];
      if (c.wait > 0) { c.wait -= dt; g.visible = false; c.x = -lane.dir * 13; return; }
      g.visible = true;
      // Everybody brakes for the cow.
      const ahead = cars.current.find((o) => o !== c && o.wait <= 0 && o.lane === c.lane && (o.x - c.x) * lane.dir > 0 && Math.abs(o.x - c.x) < 3.1);
      c.x += lane.dir * (ahead ? Math.min(c.v, ahead.v) : c.v) * dt;
      if (c.x * lane.dir > 13) { c.wait = c.kind === 'cow' ? 18 + Math.random() * 14 : 0.8 + Math.random() * 4; c.x = -lane.dir * 13; }
      // Keep the menu shot clear of anything about to fill the lens.
      if (engine.phase === 'menu' && Math.hypot(c.x - camera.position.x, lane.z - camera.position.z) < 5) { g.visible = false; return; }
      const bob = c.kind === 'cow' ? Math.abs(Math.sin(t * 4)) * 0.03 : Math.abs(Math.sin(t * 13 + i)) * 0.03;
      g.position.set(c.x, -0.03 + bob, lane.z);
      g.rotation.set(0, lane.dir > 0 ? 0 : Math.PI, c.kind === 'cow' ? Math.sin(t * 4) * 0.015 : Math.sin(t * 17 + i) * 0.012);
    });
    // The event auto mounts the kerb right behind the customers.
    const g = chaos.current;
    if (!g) return;
    chaosT.current += dt / 2.1;
    const u = chaosT.current;
    g.visible = u < 1;
    if (u >= 1) return;
    g.position.set(-10 + u * 20, 0.1 + Math.abs(Math.sin(u * 34)) * 0.22, -3.6 + Math.sin(u * 6.3) * 0.35);
    g.rotation.set(Math.sin(u * 40) * 0.09, Math.sin(u * 12) * 0.2, Math.sin(u * 37) * 0.1);
    for (let i = 0; i < 2; i++) puff({ x: g.position.x - 1, y: 0.35 + Math.random() * 0.4, z: g.position.z + Math.random() * 0.4, vx: -1.4, vy: 0.7, size: 0.8 + Math.random() * 0.7, life: 1.3, color: '#6d6470', alpha: 0.55 });
  });
  return (
    <>
      {cars.current.map((c, i) => (
        <group key={i} ref={(g) => { refs.current[i] = g; }} visible={false}><mesh geometry={VEHICLES[c.kind]} material={mats.gloss} /></group>
      ))}
      <group ref={chaos} visible={false}><mesh geometry={VEHICLES.auto} material={mats.gloss} scale={1.05} castShadow /></group>
    </>
  );
}

export function StreetEnvironment({ sky: tint }: { sky: string }) {
  const { geo, signs } = useStreet();
  const sky = useMemo(() => skyTexture(), []);
  return (
    <>
      <mesh rotation-y={Math.PI}><sphereGeometry args={[46, 24, 16]} /><meshBasicMaterial map={sky} color={tint} side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} /></mesh>
      <mesh geometry={geo} material={mats.matte} receiveShadow />
      {signs.map((s, i) => (
        <mesh key={i} position={[s.x, 1.2, Z + 0.17]}><planeGeometry args={[s.w, s.w / 4]} /><meshStandardMaterial map={s.map} roughness={0.6} emissive="#ffffff" emissiveMap={s.map} emissiveIntensity={0.14} /></mesh>
      ))}
      <Traffic />
    </>
  );
}
