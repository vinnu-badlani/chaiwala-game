import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, G, lathe, mats, type Part } from '../fx/kit';
import type { CharacterDef } from './characters';

export type Mouth = 'smile' | 'flat' | 'open' | 'sad' | 'grin';

export interface Rig {
  root: THREE.Group; body: THREE.Group; head: THREE.Group;
  armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group;
  browL: THREE.Mesh; browR: THREE.Mesh; eyes: THREE.Group; mouth: THREE.Mesh; headMat: THREE.MeshStandardMaterial;
  setMouth: (m: Mouth) => void;
}

const mouthGeo: Record<Mouth, THREE.BufferGeometry> = {
  smile: bake([{ g: G.half, c: '#5b1420', r: [0, 0, Math.PI], s: [0.085, 0.07, 0.05] }]),
  grin: bake([
    { g: G.dome, c: '#6d1220', r: [Math.PI, 0, 0], s: [0.12, 0.11, 0.03] },
    { g: G.box, c: '#ffffff', p: [0, -0.012, 0.012], s: [0.19, 0.03, 0.03] },
    { g: G.lowBall, c: '#ff7b8f', p: [0, -0.075, 0.012], s: [0.055, 0.03, 0.02] },
  ]),
  flat: bake([{ g: G.round, c: '#5b1420', s: [0.13, 0.026, 0.03] }]),
  open: bake([
    { g: G.ball, c: '#5e0f1c', p: [0, -0.03, 0], s: [0.1, 0.095, 0.03] },
    { g: G.box, c: '#ffffff', p: [0, 0.03, 0.02], s: [0.13, 0.028, 0.02] },
    { g: G.lowBall, c: '#ff7b8f', p: [0, -0.08, 0.016], s: [0.055, 0.032, 0.02] },
  ]),
  sad: bake([{ g: G.half, c: '#5b1420', p: [0, -0.05, 0], s: [0.075, 0.055, 0.05] }]),
};
const eyeGeo = bake([
  { g: G.ball, c: '#ffffff', p: [-0.12, 0, 0], s: [0.075, 0.09, 0.04] },
  { g: G.ball, c: '#ffffff', p: [0.12, 0, 0], s: [0.075, 0.09, 0.04] },
  { g: G.ball, c: '#1c0f0c', p: [-0.112, -0.005, 0.028], s: [0.042, 0.052, 0.024] },
  { g: G.ball, c: '#1c0f0c', p: [0.112, -0.005, 0.028], s: [0.042, 0.052, 0.024] },
  { g: G.lowBall, c: '#ffffff', p: [-0.098, 0.018, 0.049], s: 0.013 },
  { g: G.lowBall, c: '#ffffff', p: [0.126, 0.018, 0.049], s: 0.013 },
]);

const cache = new Map<string, ReturnType<typeof build>>();

function build(d: CharacterDef) {
  const has = (e: string) => d.extras.includes(e as never);
  const big = has('muscles');
  const belly = has('belly');
  const torso: Part[] = [
    { g: G.capsule, c: d.shirt, p: [0, 0.86, 0], s: [0.27, 0.22, 0.2] },
    { g: G.cyl, c: d.pants, p: [0, 0.56, 0], s: [0.25, 0.14, 0.19] },
    { g: G.cyl, c: d.skin, p: [0, 1.2, 0], s: [0.085, 0.12, 0.085] },
  ];
  if (big) torso.push({ g: G.ball, c: d.shirt, p: [0, 1.0, 0.02], s: [0.36, 0.2, 0.22] });
  if (belly) torso.push({ g: G.ball, c: d.shirt, p: [0, 0.76, 0.1], s: [0.27, 0.24, 0.23] });
  if (has('tie')) torso.push(
    { g: G.cone, c: d.shirt2, p: [0, 0.94, 0.205], r: [0.1, 0, 0], s: [0.055, 0.32, 0.02] },
    { g: G.box, c: d.shirt2, p: [0, 1.1, 0.185], s: [0.06, 0.05, 0.03] },
    { g: G.box, c: '#ffffff', p: [-0.07, 1.13, 0.16], r: [0, 0, 0.5], s: [0.13, 0.05, 0.03] },
    { g: G.box, c: '#ffffff', p: [0.07, 1.13, 0.16], r: [0, 0, -0.5], s: [0.13, 0.05, 0.03] });
  if (has('pocket')) torso.push({ g: G.box, c: d.shirt2, p: [0.12, 0.98, 0.21], r: [0.05, 0.3, 0], s: [0.1, 0.1, 0.02] }, { g: G.box, c: '#2255cc', p: [0.12, 1.04, 0.225], s: [0.014, 0.08, 0.014] });
  if (has('scarf')) torso.push(
    { g: G.torus, c: d.shirt2, p: [0, 1.15, 0.01], r: [Math.PI / 2 + 0.15, 0, 0], s: [0.15, 0.13, 0.4] },
    { g: G.box, c: d.shirt2, p: [-0.1, 0.94, 0.215], r: [0.08, 0, 0.08], s: [0.09, 0.4, 0.03] });
  if (has('chain')) torso.push({ g: G.torus, c: '#ffd34d', p: [0, 1.03, 0.14], r: [0.35, 0, 0], s: [0.13, 0.16, 0.2] }, { g: G.ball, c: '#ffd34d', p: [0, 0.88, 0.235], s: [0.045, 0.045, 0.02] });
  if (has('backpack')) torso.push(
    { g: G.round, c: d.shirt2, p: [0, 0.92, -0.24], s: [0.42, 0.5, 0.2] },
    { g: G.box, c: d.shirt2, p: [-0.17, 0.98, 0.185], r: [0.05, 0, 0.06], s: [0.055, 0.36, 0.03] },
    { g: G.box, c: d.shirt2, p: [0.17, 0.98, 0.185], r: [0.05, 0, -0.06], s: [0.055, 0.36, 0.03] });
  if (d.id === 'chaiwala') torso.push({ g: G.round, c: '#fff4dc', p: [0, 0.74, 0.12], s: [0.4, 0.5, 0.26] }, { g: G.box, c: '#e5186e', p: [0, 0.94, 0.25], s: [0.38, 0.03, 0.02] });
  if (d.id === 'aunty') torso.push({ g: G.box, c: d.shirt2, p: [0.02, 0.9, 0.2], r: [0.08, 0, 0.62], s: [0.13, 0.62, 0.04] }, { g: G.cyl, c: d.shirt, p: [0, 0.36, 0], s: [0.29, 0.5, 0.23] });

  // --- head, origin at neck
  const hc = d.hairColor;
  const head: Part[] = [
    { g: G.ball, c: d.skin, p: [0, 0.3, 0], s: [0.31, 0.335, 0.29] },
    { g: G.ball, c: d.skin, p: [0, 0.18, 0.05], s: [0.24, 0.19, 0.22] },
    { g: G.lowBall, c: d.skin, p: [-0.31, 0.28, 0], s: [0.055, 0.08, 0.045] },
    { g: G.lowBall, c: d.skin, p: [0.31, 0.28, 0], s: [0.055, 0.08, 0.045] },
    { g: G.ball, c: new THREE.Color(d.skin).offsetHSL(-0.01, 0.05, -0.05).getStyle(), p: [0, 0.255, 0.3], s: [0.05, 0.055, 0.055] },
    { g: G.lowBall, c: new THREE.Color(d.skin).lerp(new THREE.Color('#ff5a4a'), 0.25).getStyle(), p: [-0.19, 0.2, 0.215], s: [0.055, 0.035, 0.03] },
    { g: G.lowBall, c: new THREE.Color(d.skin).lerp(new THREE.Color('#ff5a4a'), 0.25).getStyle(), p: [0.19, 0.2, 0.215], s: [0.055, 0.035, 0.03] },
  ];
  const capHair = (y = 0.36, k = 1) => head.push(
    { g: G.dome, c: hc, p: [0, y, -0.02], r: [-0.18, 0, 0], s: [0.335 * k, 0.31 * k, 0.33 * k] },
    { g: G.ball, c: hc, p: [0, 0.28, -0.12], s: [0.32, 0.27, 0.22] });
  switch (d.hair) {
    case 'short': capHair(); break;
    case 'slick':
      capHair();
      head.push({ g: G.ball, c: hc, p: [0.09, 0.6, 0.13], r: [0, 0, -0.3], s: [0.21, 0.1, 0.18] });
      break;
    case 'spiky':
      capHair();
      for (let i = 0; i < 9; i++) head.push({ g: G.cone, c: hc, p: [Math.sin(i * 0.7 - 2.8) * 0.2, 0.62 + (i % 2) * 0.03, Math.cos(i * 1.3) * 0.15 + 0.02], r: [Math.cos(i) * 0.4, 0, -Math.sin(i * 0.7 - 2.8) * 0.7], s: [0.075, 0.24, 0.075] });
      break;
    case 'bald':
      head.push({ g: G.ball, c: hc, p: [-0.26, 0.27, -0.07], s: [0.09, 0.15, 0.17] }, { g: G.ball, c: hc, p: [0.26, 0.27, -0.07], s: [0.09, 0.15, 0.17] }, { g: G.ball, c: hc, p: [0, 0.22, -0.21], s: [0.24, 0.14, 0.1] });
      break;
    case 'bun':
      capHair();
      head.push({ g: G.ball, c: hc, p: [0, 0.6, -0.24], s: 0.15 }, { g: G.torus, c: '#ff8a3c', p: [0, 0.55, -0.2], r: [0.9, 0, 0], s: [0.13, 0.13, 0.3] });
      break;
    case 'long':
      capHair(0.37, 1.03);
      head.push({ g: G.capsule, c: hc, p: [-0.27, 0.06, -0.07], s: [0.1, 0.3, 0.12] }, { g: G.capsule, c: hc, p: [0.27, 0.06, -0.07], s: [0.1, 0.3, 0.12] }, { g: G.capsule, c: hc, p: [0, 0.05, -0.2], s: [0.25, 0.28, 0.1] });
      break;
    case 'cap':
      head.push({ g: G.ball, c: hc, p: [0, 0.27, -0.12], s: [0.32, 0.24, 0.21] }, { g: G.dome, c: d.shirt2, p: [0, 0.45, -0.02], s: [0.335, 0.24, 0.325] }, { g: G.cyl, c: d.shirt2, p: [0, 0.485, 0.24], r: [-0.12, 0, 0], s: [0.23, 0.025, 0.2] });
      break;
    case 'topi':
      head.push({ g: G.ball, c: '#c9c9c9', p: [0, 0.27, -0.12], s: [0.32, 0.24, 0.21] }, { g: G.cyl, c: d.id === 'chaiwala' ? '#e5186e' : '#ffffff', p: [0, 0.55, -0.01], r: [-0.1, 0, 0], s: [0.27, 0.2, 0.3] });
      break;
    case 'turban':
      for (let i = 0; i < 4; i++) head.push({ g: G.torus, c: i % 2 ? hc : new THREE.Color(hc).offsetHSL(0, 0, 0.07).getStyle(), p: [0, 0.42 + i * 0.075, -0.02], r: [Math.PI / 2 - 0.16 + i * 0.05, 0.12 * (i % 2 ? 1 : -1), 0], s: [0.27 - i * 0.045, 0.26 - i * 0.045, 0.85] });
      head.push({ g: G.dome, c: hc, p: [0, 0.5, -0.02], s: [0.27, 0.22, 0.27] }, { g: G.ball, c: '#ffd34d', p: [0, 0.52, 0.29], s: [0.045, 0.065, 0.03] });
      break;
  }
  if (has('moustache')) {
    const m = d.hair === 'bald' ? '#dcdcdc' : d.hair === 'topi' && d.id !== 'chaiwala' ? '#e4e4e4' : '#1f130e';
    head.push({ g: G.capsule, c: m, p: [-0.075, 0.185, 0.285], r: [0, 0.25, 1.25], s: [0.036, 0.07, 0.035] }, { g: G.capsule, c: m, p: [0.075, 0.185, 0.285], r: [0, -0.25, -1.25], s: [0.036, 0.07, 0.035] });
  }
  if (has('beard')) head.push({ g: G.ball, c: '#2a1c16', p: [0, 0.06, 0.07], s: [0.235, 0.13, 0.2] }, { g: G.ball, c: '#2a1c16', p: [-0.24, 0.17, 0.06], s: [0.06, 0.14, 0.1] }, { g: G.ball, c: '#2a1c16', p: [0.24, 0.17, 0.06], s: [0.06, 0.14, 0.1] });
  if (has('glasses')) for (const x of [-0.12, 0.12]) head.push({ g: G.torus, c: '#20130f', p: [x, 0.325, 0.31], s: [0.095, 0.095, 0.16] });
  if (has('glasses')) head.push({ g: G.box, c: '#20130f', p: [0, 0.335, 0.32], s: [0.06, 0.02, 0.02] });
  if (has('shades')) head.push({ g: G.round, c: '#141018', p: [-0.125, 0.33, 0.29], r: [0, -0.18, 0.04], s: [0.21, 0.135, 0.07] }, { g: G.round, c: '#141018', p: [0.125, 0.33, 0.29], r: [0, 0.18, -0.04], s: [0.21, 0.135, 0.07] }, { g: G.box, c: '#ffcf33', p: [0, 0.37, 0.31], s: [0.3, 0.022, 0.03] });
  if (has('headband')) head.push({ g: G.cyl, c: '#ff3860', p: [0, 0.45, 0], r: [0.1, 0, 0], s: [0.318, 0.07, 0.3] });
  if (has('bindi')) head.push({ g: G.lowBall, c: '#d6122c', p: [0, 0.43, 0.262], s: 0.024 });

  const armW = big ? 0.105 : 0.072;
  const sleeve = big || d.id === 'chaiwala' ? 0.16 : 0.25;
  const arm: Part[] = [
    { g: G.capsule, c: d.skin, p: [0, -0.25, 0], s: [armW * 0.86, 0.26, armW * 0.86] },
    { g: G.capsule, c: d.shirt, p: [0, -sleeve * 0.45, 0], s: [armW * 1.18, sleeve * 0.6, armW * 1.18] },
    { g: G.ball, c: d.skin, p: [0, -0.48, 0.01], s: [0.085, 0.09, 0.08] },
  ];
  const armR = [...arm];
  if (has('phone')) armR.push({ g: G.round, c: '#201a26', p: [0, -0.58, 0.05], r: [0.2, 0, 0], s: [0.12, 0.22, 0.025] }, { g: G.box, c: '#8df0ff', p: [0, -0.578, 0.034], r: [0.2, 0, 0], s: [0.1, 0.18, 0.008] });
  const leg: Part[] = [
    { g: G.capsule, c: d.pants, p: [0, -0.24, 0], s: [0.09, 0.28, 0.09] },
    { g: G.round, c: '#3b2418', p: [0, -0.5, 0.05], s: [0.15, 0.09, 0.25] },
  ];
  const brow = bake([{ g: G.round, c: d.hair === 'bald' ? '#cfcfcf' : '#1f130e', s: [0.13, 0.034, 0.03] }]);
  return {
    torso: bake(torso, { from: 0.45, to: 0.95, amount: 0.35 }), head: bake(head, { from: -0.02, to: 0.22, amount: 0.25 }),
    arm: bake(arm), armR: bake(armR), leg: bake(leg), brow, shoulder: big ? 0.38 : 0.3,
  };
}

const glassBody = lathe([[0.052, 0], [0.075, 0.15], [0.07, 0.15]], 10);
const glassTea = bake([{ g: G.cyl8, c: '#c47a3a', p: [0, 0.065, 0], s: [0.058, 0.11, 0.058] }]);
export const HandGlass = () => (
  <group>
    <mesh geometry={glassTea} material={mats.gloss} />
    <mesh geometry={glassBody} material={mats.facet} />
  </group>
);

export function Person({ def, drive, children }: { def: CharacterDef; drive: (rig: Rig, dt: number, t: number) => void; children?: ReactNode }) {
  const geo = useMemo(() => {
    if (!cache.has(def.id)) cache.set(def.id, build(def));
    return cache.get(def.id)!;
  }, [def]);
  const headMat = useMemo(() => mats.matte.clone(), []);
  const r = useRef<Partial<Rig>>({});
  const mouthNow = useRef<Mouth>('smile');
  const seed = useMemo(() => Math.random() * 10, []);
  r.current.headMat = headMat;
  r.current.setMouth = (m) => {
    if (mouthNow.current === m || !r.current.mouth) return;
    mouthNow.current = m;
    r.current.mouth.geometry = mouthGeo[m];
  };
  useFrame(({ clock }, dt) => {
    const rig = r.current as Rig;
    if (!rig.root) return;
    const t = clock.elapsedTime + seed;
    // Blink.
    rig.eyes.scale.y = t % 3.4 < 0.11 ? 0.12 : 1;
    drive(rig, Math.min(dt, 0.1), t);
  });
  const set = (k: keyof Rig) => (o: unknown) => { if (o) (r.current as Record<string, unknown>)[k] = o; };
  const sh = geo.shoulder;
  return (
    <group ref={set('root')} scale={[def.width, def.height, def.width]}>
      <group ref={set('body')}>
        <mesh geometry={geo.torso} material={mats.matte} castShadow />
        <group ref={set('head')} position={[0, 1.2, 0]}>
          <mesh geometry={geo.head} material={headMat} castShadow />
          <group ref={set('eyes')} position={[0, 0.325, 0.262]}>
            <mesh geometry={eyeGeo} material={mats.gloss} visible={!def.extras.includes('shades')} />
          </group>
          <mesh ref={set('browL')} geometry={geo.brow} material={mats.matte} position={[-0.12, 0.455, 0.27]} />
          <mesh ref={set('browR')} geometry={geo.brow} material={mats.matte} position={[0.12, 0.455, 0.27]} />
          <mesh ref={set('mouth')} geometry={mouthGeo.smile} material={mats.gloss} position={[0, 0.125, 0.285]} />
        </group>
        <group ref={set('armL')} position={[-sh, 1.06, 0]}><mesh geometry={geo.arm} material={mats.matte} castShadow /></group>
        <group ref={set('armR')} position={[sh, 1.06, 0]}>
          <mesh geometry={geo.armR} material={mats.matte} castShadow />
          <group position={[0, -0.5, 0.09]}>{children}</group>
        </group>
      </group>
      <group ref={set('legL')} position={[-0.12, 0.54, 0]}><mesh geometry={geo.leg} material={mats.matte} /></group>
      <group ref={set('legR')} position={[0.12, 0.54, 0]}><mesh geometry={geo.leg} material={mats.matte} /></group>
    </group>
  );
}
