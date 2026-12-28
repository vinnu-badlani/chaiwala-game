import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, G, mats, type Part, type V3 } from '../fx/kit';
import { engine } from '../instance';
import type { Theme } from '../fx/themes';

/** Tapri furniture: fridge, bench, hanging snack strips, the fan, street lamps, walkers and rain. */

const FRIDGE: V3 = [-4.35, 0, -0.55];
const still = bake([
  // Cold-drink fridge
  { g: G.round, c: '#c8202f', p: [FRIDGE[0], 0.78, FRIDGE[2]], s: [0.82, 1.56, 0.68] },
  { g: G.box, c: '#173142', p: [FRIDGE[0], 0.76, FRIDGE[2] - 0.345], s: [0.62, 1.08, 0.02] },
  { g: G.box, c: '#fff4dc', p: [FRIDGE[0], 1.43, FRIDGE[2] - 0.35], s: [0.6, 0.14, 0.02] },
  { g: G.box, c: '#d9dee3', p: [FRIDGE[0] + 0.27, 0.8, FRIDGE[2] - 0.385], s: [0.035, 0.6, 0.04] },
  ...[0, 1, 2].flatMap((row) => [
    { g: G.box, c: '#d9dee3', p: [FRIDGE[0], 0.3 + row * 0.34, FRIDGE[2] - 0.362] as V3, s: [0.6, 0.02, 0.02] as V3 },
    ...[0, 1, 2, 3, 4].map((i) => ({ g: G.capsule, c: ['#ff7a1a', '#3a1a10', '#2f9e44', '#e5186e', '#ffcf33'][(i + row) % 5], p: [FRIDGE[0] - 0.22 + i * 0.11, 0.42 + row * 0.34, FRIDGE[2] - 0.365] as V3, s: [0.035, 0.055, 0.02] as V3 })),
  ]),
  // Bench for regulars
  { g: G.round, c: '#9a5a2b', p: [4.15, 0.48, -1.9], r: [0, -0.35, 0], s: [1.5, 0.08, 0.42] },
  ...[-0.62, 0.62].map((d) => ({ g: G.box, c: '#6b3a1e', p: [4.15 + d * 0.94, 0.23, -1.9 + d * 0.34] as V3, r: [0, -0.35, 0] as V3, s: [0.08, 0.46, 0.36] as V3 })),
  { g: G.box, c: '#efe7d6', p: [4.35, 0.53, -1.83], r: [0, 0.2, 0], s: [0.34, 0.02, 0.26] },
  // Fan stand
  { g: G.cyl, c: '#2b2b33', p: [3.55, 0.04, -0.4], s: [0.24, 0.08, 0.24] },
  { g: G.cyl8, c: '#9aa1a8', p: [3.55, 0.78, -0.4], s: [0.035, 1.5, 0.035] },
  { g: G.cyl, c: '#2b6c8f', p: [3.55, 1.55, -0.34], r: [Math.PI / 2, 0, 0], s: [0.12, 0.2, 0.12] },
  // Street lamp posts
  ...[-6.3, 6.3].flatMap((x): Part[] => [
    { g: G.cyl8, c: '#3d4550', p: [x, 2, -3.85], s: [0.07, 4, 0.07] },
    { g: G.box, c: '#3d4550', p: [x - Math.sign(x) * 0.34, 3.98, -3.85], s: [0.74, 0.07, 0.07] },
    { g: G.dome, c: '#3d4550', p: [x - Math.sign(x) * 0.68, 3.9, -3.85], s: [0.22, 0.14, 0.22] },
  ]),
]);

const blades = bake([0, 1, 2].map((i) => ({ g: G.ball, c: '#8fd3e8', p: [Math.cos(i * 2.094) * 0.17, Math.sin(i * 2.094) * 0.17, 0] as V3, r: [0.3, 0, i * 2.094] as V3, s: [0.17, 0.085, 0.012] as V3 })));
const guard = bake([
  ...[0.36, 0.24, 0.12].map((r) => ({ g: G.torus, c: '#d9dee3', s: [r, r, 0.08] as V3 })),
  ...[0, 1, 2, 3].map((i) => ({ g: G.box, c: '#d9dee3', r: [0, 0, (i * Math.PI) / 4] as V3, s: [0.72, 0.008, 0.008] as V3 })),
]);

/** A string of foil snack packets, as every tapri has. */
const packets = bake([
  { g: G.box, c: '#2b0913', p: [0, -0.62, 0], s: [0.012, 1.24, 0.012] },
  ...Array.from({ length: 5 }, (_, i): Part => ({ g: G.round, c: ['#ffb703', '#e5186e', '#00897b', '#d62828', '#5b2a86'][i], p: [(i % 2 ? 0.02 : -0.02), -0.18 - i * 0.25, 0], r: [0, 0, i % 2 ? 0.13 : -0.13], s: [0.19, 0.22, 0.05] })),
  ...Array.from({ length: 5 }, (_, i): Part => ({ g: G.lowBall, c: '#fff4dc', p: [(i % 2 ? 0.02 : -0.02), -0.18 - i * 0.25, -0.025], s: [0.055, 0.045, 0.01] })),
]);

const walker = (shirt: string, pants: string, skin: string) => bake([
  { g: G.capsule, c: shirt, p: [0, 0.95, 0], s: [0.2, 0.2, 0.15] }, { g: G.ball, c: skin, p: [0, 1.44, 0], s: 0.19 },
  { g: G.dome, c: '#1d1512', p: [0, 1.48, 0], s: [0.2, 0.19, 0.2] },
  { g: G.capsule, c: pants, p: [-0.09, 0.34, 0], r: [0, 0, -0.14], s: [0.075, 0.24, 0.075] }, { g: G.capsule, c: pants, p: [0.09, 0.34, 0], r: [0, 0, 0.14], s: [0.075, 0.24, 0.075] },
]);
const WALKERS = [
  { geo: walker('#e5186e', '#2d3558', '#c98a5b'), v: 0.9, x: -6, z: -9.35 }, { geo: walker('#1b7fb5', '#3b2418', '#a96f45'), v: -0.7, x: 2, z: -9.75 },
  { geo: walker('#ffb703', '#23262f', '#d59a6a'), v: 1.15, x: 7, z: -9.55 }, { geo: walker('#f3e6c4', '#6a5a4a', '#b97a4e'), v: -1.0, x: -2, z: -9.2 },
  { geo: walker('#7a2fb5', '#5d1f8f', '#c4875c'), v: 0.6, x: 10, z: -9.9 },
];

const DROPS = 420;
function Rain() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(() => Array.from({ length: DROPS }, () => ({ x: Math.random() * 20 - 10, y: Math.random() * 7, z: Math.random() * 11 - 10, v: 7 + Math.random() * 4 })), []);
  useFrame((_, raw) => {
    const m = ref.current;
    if (!m) return;
    const dt = engine.phase === 'paused' ? 0 : Math.min(raw, 0.1);
    drops.forEach((d, i) => {
      d.y -= d.v * dt;
      if (d.y < 0) d.y += 7;
      o.position.set(d.x, d.y, d.z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[G.box, undefined, DROPS]} frustumCulled={false} geometry={dropGeo}>
      <meshBasicMaterial color="#dff1ff" transparent opacity={0.42} depthWrite={false} />
    </instancedMesh>
  );
}
const dropGeo = new THREE.BoxGeometry(0.008, 0.24, 0.008);

export function Extras({ theme }: { theme: Theme }) {
  const fan = useRef<THREE.Mesh>(null);
  const strips = useRef<(THREE.Mesh | null)[]>([]);
  const people = useRef<(THREE.Mesh | null)[]>([]);
  const lamp = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  useEffect(() => { lamp.color.set('#ffd98a').multiplyScalar(0.55 + theme.lamps * 0.6); }, [lamp, theme]);
  useFrame(({ clock }, raw) => {
    if (engine.phase === 'paused') return;
    const dt = Math.min(raw, 0.1);
    const t = clock.elapsedTime;
    if (fan.current) fan.current.rotation.z += dt * (engine.rush === 3 && engine.phase === 'playing' ? 22 : 11);
    strips.current.forEach((s, i) => { if (s) s.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.045; });
    people.current.forEach((p, i) => {
      if (!p) return;
      const w = WALKERS[i];
      p.position.x = ((((w.x + t * w.v + 13) % 26) + 26) % 26) - 13;
      p.position.y = Math.abs(Math.sin(t * 7 * Math.abs(w.v) + i)) * 0.06;
      p.rotation.z = Math.sin(t * 7 * Math.abs(w.v) + i) * 0.035;
    });
  });
  return (
    <>
      <mesh geometry={still} material={mats.gloss} castShadow receiveShadow />
      <group position={[3.55, 1.55, -0.52]}>
        <mesh ref={fan} geometry={blades} material={mats.gloss} />
        <mesh geometry={guard} material={mats.metal} />
      </group>
      {[-3.12, 3.1].flatMap((x, side) => [0, 1].map((i) => (
        <mesh key={x + ':' + i} ref={(m) => { strips.current[side * 2 + i] = m; }} position={[x + (side ? 1 : -1) * i * 0.22, 2.5 - i * 0.12, -0.62]} geometry={packets} material={mats.gloss} />
      )))}
      {WALKERS.map((w, i) => <mesh key={i} ref={(m) => { people.current[i] = m; }} position={[w.x, 0, w.z]} geometry={w.geo} material={mats.matte} />)}
      {[-5.62, 5.62].map((x) => (
        <group key={x} position={[x, 3.86, -3.85]}>
          <mesh geometry={G.lowBall} material={lamp} scale={[0.14, 0.09, 0.14]} />
          {theme.lamps > 1 && (
            <mesh position={[0, -1.9, 0]}>
              <coneGeometry args={[1.15, 3.8, 24, 1, true]} />
              <meshBasicMaterial color="#ffcf7a" transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>
      ))}
      {theme.rain && <Rain />}
    </>
  );
}
