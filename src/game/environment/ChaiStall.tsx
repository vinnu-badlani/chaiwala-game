import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, damp, G, mats, type Part, type V3 } from '../fx/kit';
import { counterTexture, menuBoardTexture, newspaperTexture, signTexture, stripes } from '../fx/textures';
import { TOP } from '../fx/anchors';
import { ChaiPot } from '../objects/ChaiPot';
import { GasStove } from '../objects/GasStove';
import { IngredientJar } from '../objects/IngredientJar';
import { MilkContainer, WaterMatka } from '../objects/MilkContainer';
import { CupStacks, CupTray } from '../objects/TeaGlass';
import { SoundBox } from '../objects/SoundBox';
import { Person, type Rig } from '../customers/Person';
import type { CharacterDef } from '../customers/characters';
import { engine } from '../instance';
import { useCue } from '../objects/IngredientJar';

const W = 5.5;

function useStall() {
  return useMemo(() => {
    const p: Part[] = [
      { g: G.round, c: '#b06a35', p: [0, TOP - 0.05, 0.62], s: [W, 0.1, 2.36] },
      { g: G.box, c: '#7a4420', p: [0, 0.42, 0.62], s: [W - 0.2, 0.84, 2.14] },
      { g: G.box, c: '#d98a4a', p: [0, TOP + 0.03, -0.5], s: [W, 0.06, 0.14] },
    ];
    for (let i = 0; i < 6; i++) p.push({ g: G.box, c: i % 2 ? '#a9622e' : '#bd7640', p: [0, TOP + 0.002, -0.3 + i * 0.36], s: [W - 0.1, 0.006, 0.34] });
    for (const x of [-W / 2 - 0.12, W / 2 + 0.12]) {
      p.push({ g: G.cyl8, c: '#e5186e', p: [x, 1.65, -0.62], s: [0.06, 3.3, 0.06] });
      for (let i = 0; i < 9; i++) p.push({ g: G.cyl8, c: '#ffb703', p: [x, 0.3 + i * 0.36, -0.62], s: [0.064, 0.12, 0.064] });
    }
    // LPG cylinder, kettle, biscuit jars, a stool, a crate and a marigold garland
    p.push({ g: G.cyl, c: '#d62828', p: [3.35, 0.44, 0.7], s: [0.3, 0.56, 0.3] }, { g: G.dome, c: '#e23b3b', p: [3.35, 0.72, 0.7], s: [0.3, 0.2, 0.3] }, { g: G.dome, c: '#b01e1e', p: [3.35, 0.16, 0.7], r: [Math.PI, 0, 0], s: [0.3, 0.1, 0.3] }, { g: G.cyl, c: '#8f1717', p: [3.35, 0.05, 0.7], s: [0.24, 0.1, 0.24] }, { g: G.torus, c: '#8f1717', p: [3.35, 1.06, 0.7], r: [Math.PI / 2, 0, 0], s: [0.16, 0.16, 0.2] }, { g: G.cyl8, c: '#c9a13b', p: [3.35, 0.97, 0.7], s: [0.05, 0.16, 0.05] }, ...[0, 1, 2].map((i) => ({ g: G.cyl8, c: '#8f1717', p: [3.35 + Math.cos(i * 2.1) * 0.16, 0.97, 0.7 + Math.sin(i * 2.1) * 0.16] as V3, s: [0.02, 0.2, 0.02] as V3 })), { g: G.cyl, c: '#fff4dc', p: [3.35, 0.46, 0.7], s: [0.303, 0.1, 0.303] }, { g: G.cyl8, c: '#2b2b2b', p: [3.2, 1.05, 0.7], r: [0, 0, 1.3], s: [0.02, 0.4, 0.02] });
    p.push({ g: G.cyl, c: '#d7a25c', p: [-3.5, 0.58, -1.3], s: [0.25, 0.06, 0.25] }, ...[0, 1, 2].map((i) => ({ g: G.cyl8, c: '#7a4420', p: [-3.5 + Math.cos(i * 2.1) * 0.17, 0.28, -1.3 + Math.sin(i * 2.1) * 0.17] as V3, s: [0.03, 0.56, 0.03] as V3 })));
    p.push({ g: G.box, c: '#c58a4e', p: [3.6, 0.22, -1.2], r: [0, 0.3, 0], s: [0.6, 0.44, 0.44] });
    for (let i = 0; i < 6; i++) p.push({ g: G.cyl8, c: '#6b3a1e', p: [3.42 + (i % 3) * 0.17, 0.5, -1.3 + Math.floor(i / 3) * 0.2], s: [0.06, 0.24, 0.06] });
    for (let i = 0; i < 42; i++) { const u = i / 41; p.push({ g: G.lowBall, c: i % 3 ? '#ff9f1c' : '#ffcf33', p: [(u - 0.5) * W, TOP - 0.06 - Math.abs(Math.sin(u * Math.PI * 5)) * 0.24, -0.62], s: 0.06 }); }
    // Wire for the bulbs
    for (let i = 0; i < 26; i++) { const a = i / 26; const b = (i + 1) / 26; const f = (u: number): V3 => [(u - 0.5) * (W + 0.1), 2.74 - Math.abs(Math.sin(u * Math.PI * 4)) * 0.17, -0.66]; const [A, B] = [f(a), f(b)]; const len = Math.hypot(B[0] - A[0], B[1] - A[1]); p.push({ g: G.box, c: '#2b0913', p: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, -0.66], r: [0, 0, Math.atan2(B[1] - A[1], B[0] - A[0])], s: [len, 0.018, 0.018] }); }
    // Biscuit jars
    for (const [x, c1, c2] of [[-2.36, '#e0a458', '#b5651d'], [-1.86, '#f0c987', '#8a4b22']] as const) {
      for (let i = 0; i < 7; i++) p.push({ g: G.cyl, c: i % 2 ? c1 : c2, p: [x + (i % 3 - 1) * 0.025, TOP + 0.05 + i * 0.05, -0.18], r: [0.05 * (i % 2), 0, 0.06 * (i % 3 - 1)], s: [0.13, 0.04, 0.13] });
      p.push({ g: G.cyl, c: '#e5186e', p: [x, TOP + 0.44, -0.18], s: [0.17, 0.07, 0.17] });
    }
    const metal: Part[] = [
      { g: G.ball, c: '#cfd6dc', p: [-2.62, 0, 0], s: 0.001 },
      { g: G.cyl, c: '#c9d0d6', p: [-2.98, 1.16, 0.1], s: [0.2, 0.3, 0.2] }, { g: G.dome, c: '#dfe5ea', p: [-2.98, 1.31, 0.1], s: [0.2, 0.13, 0.2] }, { g: G.lowBall, c: '#1b1a1f', p: [-2.98, 1.47, 0.1], s: 0.04 },
      { g: G.cone, c: '#c9d0d6', p: [-2.74, 1.26, 0.06], r: [0, 0, -0.9], s: [0.05, 0.3, 0.05] }, { g: G.half, c: '#1b1a1f', p: [-2.98, 1.38, 0.1], s: [0.18, 0.24, 0.12] },
    ];
    p.push({ g: G.box, c: '#7a4420', p: [-3.0, 0.5, 0.1], s: [0.5, 1.0, 0.5] });
    return { wood: bake(p, { from: 0, to: 0.7, amount: 0.35 }), metal: bake(metal), jar: G.cyl };
  }, []);
}

const CHAIWALA: CharacterDef = {
  id: 'chaiwala', name: 'Chaiwala', payer: 'Chaiwala', skin: '#b87a4b', shirt: '#17a3b8', shirt2: '#ff3860', pants: '#5a4630', hair: 'topi', hairColor: '#1d1512',
  extras: ['moustache', 'scarf'], height: 1.06, width: 1.08, patience: 1, bias: {}, hello: [], waiting: [], angry: [], happy: [],
};

function Chaiwala() {
  const g = useRef<THREE.Group>(null);
  const joy = useCue((e) => e.type === 'correct', 0.7);
  const oops = useCue((e) => e.type === 'spill' || e.type === 'wrong' || e.type === 'left', 1);
  const work = useCue((e) => e.type === 'add' || e.type === 'pour' || e.type === 'cup', 0.35);
  const drive = (r: Rig, dt: number, t: number) => {
    const o = g.current;
    if (!o) return;
    const menu = engine.phase === 'menu';
    // In the menu he works the counter facing the street; in play he steps aside.
    o.position.x = damp(o.position.x, menu ? 1.5 : -3.55, 4, dt);
    o.position.z = damp(o.position.z, menu ? 1.15 : 1.35, 4, dt);
    o.position.y = damp(o.position.y, menu ? 0.42 : 0, 4, dt);
    o.rotation.y = damp(o.rotation.y, menu ? Math.PI : 0.95, 5, dt);
    let aL = -0.2, aR = 0.2, xL = -0.6, xR = -0.6, y = 0, mouth: Parameters<Rig['setMouth']>[0] = 'smile', brow = 0;
    if (menu) {
      // A slow show-off pour, then a wave.
      const c = t % 7;
      if (c < 4.6) { xL = -2.5 + Math.sin(c * 1.4) * 0.35; xR = -0.95; aL = -0.1; aR = -0.1; }
      else { aR = -2.6; xR = 0; aR += Math.sin(t * 13) * 0.35; mouth = 'grin'; }
      y = Math.abs(Math.sin(t * 2.2)) * 0.02;
    } else if (joy.current < 1) { aL = 2.6; aR = -2.6; xL = xR = 0; y = Math.abs(Math.sin(joy.current * 9.4)) * 0.22; mouth = 'grin'; }
    else if (oops.current < 1) { aL = 2.35; aR = -2.35; xL = xR = -0.7; mouth = 'open'; brow = -0.5; }
    else if (work.current < 1) { xR = -1.5 - Math.sin(work.current * 6) * 0.5; }
    else { y = Math.abs(Math.sin(t * 3)) * 0.015; }
    r.body.position.y = damp(r.body.position.y, y, 22, dt);
    r.armL.rotation.z = damp(r.armL.rotation.z, -aL, 14, dt); r.armR.rotation.z = damp(r.armR.rotation.z, -aR, 14, dt);
    r.armL.rotation.x = damp(r.armL.rotation.x, xL, 14, dt); r.armR.rotation.x = damp(r.armR.rotation.x, xR, 14, dt);
    r.head.rotation.z = Math.sin(t * 1.4) * 0.06;
    r.browL.rotation.z = -brow; r.browR.rotation.z = brow;
    r.setMouth(mouth);
  };
  return <group ref={g} position={[1.5, 0.42, 1.15]} rotation-y={Math.PI}><Person def={CHAIWALA} drive={drive} /></group>;
}

function Bulbs() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 14;
  const c = useMemo(() => new THREE.Color(), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const hot = engine.combo.mult > 1 && engine.phase === 'playing';
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      o.position.set((u - 0.5) * (W + 0.1), 2.68 - Math.abs(Math.sin(u * Math.PI * 4)) * 0.17, -0.66);
      o.scale.setScalar(0.055);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const on = Math.sin(clock.elapsedTime * (hot ? 14 : 4) + i * 1.7) > -0.2;
      m.setColorAt(i, c.set(['#ffd84a', '#ff5fa2', '#4dffd2'][i % 3]).multiplyScalar(on ? 1.5 : 0.35));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[G.lowBall, undefined, N]} frustumCulled={false}><meshBasicMaterial toneMapped={false} /></instancedMesh>;
}

export function ChaiStall() {
  const { wood, metal } = useStall();
  const camera = useThree((s) => s.camera);
  const roof = useRef<THREE.Group>(null);
  const sign = useRef<THREE.Group>(null);
  const tex = useMemo(() => {
    const cloth = stripes('#e5186e', '#fff4dc');
    cloth.repeat.set(9, 1);
    return { sign: signTexture(), counter: counterTexture(), menu: menuBoardTexture(), news: newspaperTexture(), cloth };
  }, []);
  useFrame(({ clock }) => {
    // The roof and back wall only exist from the street side, so they never block play.
    if (roof.current) roof.current.visible = camera.position.z < 1.2;
    if (sign.current) {
      sign.current.visible = camera.position.z < 1.2;
      sign.current.rotation.z = Math.sin(clock.elapsedTime * 1.6) * 0.012;
      sign.current.rotation.x = Math.sin(clock.elapsedTime * 1.1) * 0.02;
    }
  });
  const jarShell = <cylinderGeometry args={[0.165, 0.165, 0.42, 18, 1, true]} />;
  return (
    <>
      <mesh geometry={wood} material={mats.matte} castShadow receiveShadow />
      <mesh geometry={metal} material={mats.metal} castShadow />
      <mesh position={[0, 0.42, -0.462]} rotation-y={Math.PI}><planeGeometry args={[W - 0.2, 0.84]} /><meshStandardMaterial map={tex.counter} roughness={0.6} /></mesh>
      <mesh position={[0, 0.42, 1.702]}><planeGeometry args={[W - 0.2, 0.84]} /><meshStandardMaterial map={tex.counter} roughness={0.6} /></mesh>
      {[-2.36, -1.86].map((x) => <mesh key={x} position={[x, TOP + 0.21, -0.18]} material={mats.glass}>{jarShell}</mesh>)}
      <mesh position={[0.72, TOP + 0.008, -0.22]} rotation={[-Math.PI / 2, 0, 0.35]} receiveShadow><planeGeometry args={[0.46, 0.46]} /><meshStandardMaterial map={tex.news} roughness={0.9} /></mesh>

      <group ref={sign} position={[0, 3.02, -1.02]}>
        <mesh rotation-y={Math.PI}><planeGeometry args={[4.3, 1.075]} /><meshStandardMaterial map={tex.sign} roughness={0.5} emissive="#ffffff" emissiveMap={tex.sign} emissiveIntensity={0.32} /></mesh>
        <mesh position={[0, 0, 0.045]}><boxGeometry args={[4.36, 1.12, 0.08]} /><meshStandardMaterial color="#e5186e" roughness={0.5} /></mesh>
      </group>
      <group ref={roof}>
        <mesh position={[0, 3.36, 0.9]} rotation-x={0.07}><boxGeometry args={[6.3, 0.07, 3.9]} /><meshStandardMaterial map={tex.cloth} roughness={0.8} /></mesh>
        <mesh position={[0, 1.7, 2.75]} rotation-y={Math.PI}><planeGeometry args={[6, 3.5]} /><meshStandardMaterial color="#1f9c8f" roughness={0.9} /></mesh>
        <mesh position={[-1.75, 1.95, 2.72]} rotation-y={Math.PI}><planeGeometry args={[1.3, 1.62]} /><meshStandardMaterial map={tex.menu} roughness={0.8} /></mesh>
        <mesh position={[1.9, 1.9, 2.62]}><boxGeometry args={[1.5, 0.07, 0.3]} /><meshStandardMaterial color="#8a4b22" /></mesh>
        {[1.35, 1.7, 2.05, 2.4].map((x, i) => <mesh key={x} position={[x, 2.12, 2.6]}><cylinderGeometry args={[0.12, 0.12, 0.36, 14]} /><meshStandardMaterial color={['#ffb703', '#d62828', '#fff4dc', '#5b2a86'][i]} roughness={0.4} /></mesh>)}
      </group>
      <Bulbs />

      <GasStove />
      <ChaiPot />
      <WaterMatka />
      <MilkContainer />
      <IngredientJar id="tea" hindi="पत्ती" latin="PATTI" color="#8a4b22" lid="#d62828" fill="tea" />
      <IngredientJar id="sugar" hindi="चीनी" latin="CHINI" color="#e5186e" lid="#e5186e" fill="sugar" />
      <IngredientJar id="adrak" hindi="अदरक" latin="ADRAK" color="#c27a12" lid="#ffb703" fill="adrak" />
      <IngredientJar id="elaichi" hindi="इलायची" latin="ELAICHI" color="#3f7d2c" lid="#57a844" fill="elaichi" />
      <IngredientJar id="masala" hindi="मसाला" latin="MASALA" color="#b3401a" lid="#ff6b35" fill="masala" />
      <CupTray />
      <CupStacks />
      <SoundBox />
      <Chaiwala />
    </>
  );
}
