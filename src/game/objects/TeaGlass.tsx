import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, backOut, chaiColor, damp, G, lathe, mats } from '../fx/kit';
import { ANCHORS, TOP, TRAY_X, TRAY_Z } from '../fx/anchors';
import { engine, visualScale } from '../instance';
import { SLOT_X, SLOT_Z } from '../mechanics/config';
import type { CupSize } from '../mechanics/types';
import { useCue } from './IngredientJar';

/** Cutting glass: short and faceted. Full glass: tall with a gold rim. The two never look alike. */
const cuttingGeo = lathe([[0, 0], [0.095, 0], [0.105, 0.02], [0.145, 0.27], [0.135, 0.27], [0.095, 0.035], [0, 0.03]], 10);
const fullGeo = lathe([[0, 0], [0.13, 0], [0.14, 0.02], [0.175, 0.5], [0.163, 0.5], [0.128, 0.035], [0, 0.03]], 10);
const rim = bake([{ g: G.torus, c: '#ffcf33', p: [0, 0.5, 0], r: [Math.PI / 2, 0, 0], s: [0.17, 0.17, 0.09] }, { g: G.torus, c: '#ffcf33', p: [0, 0.36, 0], r: [Math.PI / 2, 0, 0], s: [0.166, 0.166, 0.06] }]);
const teaC = new THREE.CylinderGeometry(0.125, 0.095, 1, 14).translate(0, 0.5, 0);
const teaF = new THREE.CylinderGeometry(0.155, 0.128, 1, 14).translate(0, 0.5, 0);
const H: Record<CupSize, number> = { cutting: 0.2, full: 0.41 };

function Glass({ size, teaRef }: { size: CupSize; teaRef?: (m: THREE.Mesh | null) => void }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c47a3a', roughness: 0.25 }), []);
  return (
    <>
      <mesh ref={teaRef} geometry={size === 'full' ? teaF : teaC} material={mat} position={[0, 0.035, 0]} scale={[1, 0.001, 1]} />
      <mesh geometry={size === 'full' ? fullGeo : cuttingGeo} material={mats.facet} renderOrder={2} />
      {size === 'full' && <mesh geometry={rim} material={mats.gloss} />}
    </>
  );
}

const tray = bake([
  { g: G.round, c: '#cfd6dc', p: [0, 0.02, 0], s: [1.72, 0.04, 0.52] },
  { g: G.round, c: '#e9eef2', p: [0, 0.03, 0], s: [1.6, 0.04, 0.42] },
]);

/** The three-glass serving tray. Reads the engine each frame, so it never re-renders React. */
export function CupTray() {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const kinds = useRef<Record<string, THREE.Group | null>>({});
  const teas = useRef<Record<string, THREE.Mesh | null>>({});
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const st = useRef([0, 1, 2].map(() => ({ id: 0, born: 0, fill: 0 })));
  const col = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }, raw) => {
    const dt = raw * visualScale();
    for (let i = 0; i < 3; i++) {
      const cup = engine.cups[i];
      const g = groups.current[i];
      const s = st.current[i];
      if (!g) continue;
      g.visible = !!cup;
      const ring = rings.current[i];
      if (ring) ring.visible = !!cup?.recipe && engine.selected === i;
      if (!cup) { s.id = 0; continue; }
      if (s.id !== cup.id) { s.id = cup.id; s.born = 0; s.fill = 0; }
      s.born += raw / 0.28;
      const pop = backOut(Math.min(1, s.born));
      g.position.set(TRAY_X[i], TOP + 0.05 + (1 - Math.min(1, s.born)) * 0.6, TRAY_Z);
      g.scale.setScalar(Math.max(0.01, pop));
      const k = cup.recipe ? 1 : 0;
      s.fill = k ? Math.min(1, damp(s.fill, 1.05, 7, dt)) : 0;
      for (const size of ['cutting', 'full'] as const) {
        const on = cup.size === size;
        kinds.current[size + i]!.visible = on;
        const tea = teas.current[size + i]!;
        tea.visible = on && s.fill > 0.01;
        tea.scale.set(0.93 + s.fill * 0.07, Math.max(0.001, s.fill * H[size]), 0.93 + s.fill * 0.07);
        if (cup.recipe) (tea.material as THREE.MeshStandardMaterial).color.copy(chaiColor(cup.recipe, col));
      }
      if (cup.recipe && engine.selected === i) g.position.y += Math.abs(Math.sin(clock.elapsedTime * 4)) * 0.03;
    }
  });
  return (
    <>
      <mesh geometry={tray} material={mats.metal} position={[0, TOP, TRAY_Z]} receiveShadow castShadow />
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <mesh ref={(m) => { rings.current[i] = m; }} position={[TRAY_X[i], TOP + 0.056, TRAY_Z]} rotation-x={-Math.PI / 2} visible={false}>
            <ringGeometry args={[0.19, 0.235, 28]} /><meshBasicMaterial color="#e5186e" toneMapped={false} />
          </mesh>
          <>
            <group ref={(g) => { groups.current[i] = g; }} visible={false}>
              {(['cutting', 'full'] as const).map((size) => (
                <group key={size} ref={(g) => { kinds.current[size + i] = g; }}><Glass size={size} teaRef={(m) => { teas.current[size + i] = m; }} /></group>
              ))}
            </group>
          </>
        </group>
      ))}
      <Flying />
    </>
  );
}

/** Glasses sliding from the tray to a customer. */
function Flying() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const list = useRef([0, 1, 2, 3].map(() => ({ t: 9, from: 0, to: 0, size: 'cutting' as CupSize })));
  const next = useRef(0);
  useEffect(() => engine.bus.on((e) => {
    if (e.type !== 'serve') return;
    Object.assign(list.current[next.current++ % 4], { t: 0, from: e.index, to: e.slot, size: e.size });
  }), []);
  useFrame((_, dt) => {
    list.current.forEach((f, i) => {
      const g = refs.current[i];
      if (!g) return;
      f.t += dt / 0.24;
      g.visible = f.t < 1;
      if (f.t >= 1) return;
      const k = f.t * f.t * (3 - 2 * f.t);
      g.position.set(THREE.MathUtils.lerp(TRAY_X[f.from], SLOT_X[f.to], k), TOP + 0.05 + Math.sin(f.t * Math.PI) * 0.75 + k * 0.1, THREE.MathUtils.lerp(TRAY_Z, SLOT_Z + 0.35, k));
      g.rotation.z = Math.sin(f.t * 9) * 0.12;
      g.children[0].visible = f.size === 'cutting';
      g.children[1].visible = f.size === 'full';
    });
  });
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} ref={(g) => { refs.current[i] = g; }} visible={false}>
          {(['cutting', 'full'] as const).map((size) => (
            <group key={size}><Glass size={size} teaRef={(m) => { m?.scale.set(1, H[size], 1); }} /></group>
          ))}
        </group>
      ))}
    </>
  );
}

/** Glass stacks you grab from. */
export function CupStacks() {
  return (<><Stack size="cutting" /><Stack size="full" /></>);
}
function Stack({ size }: { size: CupSize }) {
  const g = useRef<THREE.Group>(null);
  const cue = useCue((e) => e.type === 'cup' && e.size === size, 0.3);
  const no = useCue((e) => e.type === 'reject' && e.what === size, 0.3);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo<[number, number, number][]>(() => size === 'cutting'
    ? [[-0.16, 0, 0.1], [0.16, 0, 0.1], [0, 0, -0.17], [0, 0.275, 0.01]]
    : [[-0.17, 0, 0], [0.18, 0, 0.02]], [size]);
  useEffect(() => {
    const o = new THREE.Object3D();
    spots.forEach((p, i) => {
      o.position.set(p[0], p[1] + (size === 'cutting' ? 0.27 : 0), p[2]);
      o.rotation.x = size === 'cutting' ? Math.PI : 0;
      o.updateMatrix();
      mesh.current!.setMatrixAt(i, o.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
  }, [spots, size]);
  useFrame(() => {
    if (!g.current) return;
    const u = Math.min(1, cue.current);
    const s = 1 + Math.sin(u * Math.PI * 2) * 0.12 * (1 - u);
    g.current.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    g.current.position.x = ANCHORS[size][0] + (no.current < 1 ? Math.sin(no.current * 28) * (1 - no.current) * 0.05 : 0);
  });
  return (
    <>
      <group ref={g} position={ANCHORS[size]}>
        <mesh position={[0, 0.012, 0]} receiveShadow><cylinderGeometry args={[0.35, 0.37, 0.024, 26]} /><meshStandardMaterial color={size === 'cutting' ? '#e5186e' : '#ffb703'} roughness={0.4} /></mesh>
        <group position={[0, 0.025, 0]}>
          <instancedMesh ref={mesh} args={[size === 'cutting' ? cuttingGeo : fullGeo, mats.facet, spots.length]} renderOrder={2} />
          {size === 'full' && spots.map((p, i) => <mesh key={i} geometry={rim} material={mats.gloss} position={p} />)}
        </group>
      </group>
    </>
  );
}
