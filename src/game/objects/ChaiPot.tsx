import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, chaiColor, damp, G, lathe, mats } from '../fx/kit';
import { POT, TOP, TRAY_X, TRAY_Z } from '../fx/anchors';
import { engine } from '../instance';
import { useCue } from './IngredientJar';

const Y = TOP + 0.15;
const shell = bake([
  { g: lathe([[0, 0], [0.47, 0], [0.52, 0.05], [0.535, 0.42], [0.6, 0.46], [0.595, 0.475], [0.515, 0.44], [0.5, 0.06], [0, 0.03]], 40), c: '#d9dee3' },
  { g: G.torus, c: '#aeb6bd', p: [-0.6, 0.33, 0], r: [Math.PI / 2, 0, 0], s: [0.1, 0.13, 0.28] },
  { g: G.torus, c: '#aeb6bd', p: [0.6, 0.33, 0], r: [Math.PI / 2, 0, 0], s: [0.1, 0.13, 0.28] },
]);
const lumpGeo = {
  adrak: bake([[-0.16, 0.1], [0.2, -0.06], [0.02, 0.22]].map(([x, z]) => ({ g: G.lowBall, c: '#e0b970', p: [x, 0, z] as [number, number, number], s: [0.075, 0.03, 0.045] as [number, number, number] }))),
  elaichi: bake([[0.12, 0.15], [-0.22, -0.08], [0.05, -0.2], [0.28, 0.08]].map(([x, z]) => ({ g: G.lowBall, c: '#86b34e', p: [x, 0, z] as [number, number, number], s: [0.05, 0.026, 0.028] as [number, number, number] }))),
  masala: bake(Array.from({ length: 14 }, (_, i) => ({ g: G.lowBall, c: '#d9681c', p: [Math.sin(i * 2.4) * 0.09 * Math.sqrt(i), 0, Math.cos(i * 2.4) * 0.09 * Math.sqrt(i)] as [number, number, number], s: 0.017 }))),
};
const BUB = 26;

export function ChaiPot() {
  const g = useRef<THREE.Group>(null);
  const tea = useRef<THREE.Mesh>(null);
  const foam = useRef<THREE.Mesh>(null);
  const drips = useRef<THREE.Group>(null);
  const bubbles = useRef<THREE.InstancedMesh>(null);
  const floats = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const lvl = useRef(0);
  const sieve = useRef<THREE.Group>(null);
  const pourAt = useRef(0);
  const color = useMemo(() => new THREE.Color('#c47a3a'), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.18, envMapIntensity: 1.4 }), []);
  const foamMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.55 }), []);
  const pour = useCue((e) => { if (e.type === 'pour') pourAt.current = e.index; return e.type === 'pour'; }, 0.5);
  const plop = useCue((e) => e.type === 'add', 0.35);
  const dump = useCue((e) => e.type === 'dump', 0.4);
  const no = useCue((e) => e.type === 'reject' && (e.what === 'pot' || e.what === 'flame'), 0.3);
  const o = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => Array.from({ length: BUB }, (_, i) => ({ a: i * 2.4, r: 0.42 * Math.sqrt((i + 0.5) / BUB), s: 0.6 + ((i * 7) % 5) / 6, o: (i * 0.37) % 1 })), []);

  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    const t = clock.elapsedTime;
    const pot = engine.pot;
    const menu = engine.phase === 'menu';
    const r = menu ? { water: 1, tea: 1, milk: 1 } : pot.recipe;
    const boil = menu ? 0.9 : pot.boil * (pot.flame === 'low' ? 0.55 : pot.flame === 'off' ? 0.3 : 1);
    const alert = !menu && pot.stage === 'alert';

    // Level, colour, bubbles.
    lvl.current = damp(lvl.current, menu ? 0.8 : pot.servings / 4, 12, dt);
    const wob = plop.current < 1 ? Math.sin(plop.current * 20) * (1 - plop.current) * 0.03 : 0;
    const y = 0.08 + lvl.current * 0.24 + wob + pot.foam * 0.08;
    tea.current!.visible = lvl.current > 0.02;
    tea.current!.position.y = y;
    color.lerp(chaiColor(r), 1 - Math.exp(-10 * dt));
    mat.color.copy(color);
    foamMat.color.copy(color).lerp(new THREE.Color('#fff0d8'), 0.62);
    foam.current!.visible = pot.foam > 0.08;
    const f = pot.foam;
    foam.current!.position.y = y - 0.02;
    foam.current!.scale.set(0.5 + f * 0.09, f * 0.42 + Math.sin(t * 18) * 0.012 * f, 0.5 + f * 0.09);
    drips.current!.visible = f > 0.72;
    drips.current!.children.forEach((d, i) => { const k = Math.max(0, (f - 0.72) / 0.28); d.scale.set(0.06, 0.1 + k * (0.22 + (i % 3) * 0.07), 0.05); d.position.y = 0.42 - d.scale.y * 0.8; });
    const bm = bubbles.current!;
    bm.visible = boil > 0.35 && lvl.current > 0.02 && f < 0.6;
    seeds.forEach((s, i) => {
      const k = (t * (1 + boil * 1.6) * s.s + s.o) % 1;
      const size = Math.sin(k * Math.PI) * 0.055 * boil * s.s;
      o.position.set(Math.cos(s.a + t * 0.2) * s.r, y + 0.005, Math.sin(s.a + t * 0.2) * s.r);
      o.scale.set(size, size * 0.8, size);
      o.updateMatrix();
      bm.setMatrixAt(i, o.matrix);
    });
    bm.instanceMatrix.needsUpdate = true;
    floats.current!.position.y = y + 0.01;
    floats.current!.rotation.y = t * (0.2 + boil);
    floats.current!.children.forEach((c) => { c.visible = !menu && pot.recipe.flavors.includes(c.name as never); });

    // Body language: rattle when boiling, lift and tilt when pouring or dumping.
    const rattle = alert ? 0.022 : boil > 0.9 && pot.flame === 'high' ? 0.006 : 0;
    const u = Math.min(1, pour.current);
    const k = Math.sin(Math.min(1, u * 1.15) * Math.PI);
    const dk = Math.sin(Math.min(1, dump.current) * Math.PI);
    const n = no.current < 1 ? Math.sin(no.current * 28) * (1 - no.current) * 0.05 : 0;
    const cx = TRAY_X[pourAt.current] ?? 0;
    g.current.position.set(
      POT[0] + Math.sin(t * 61) * rattle + k * cx * 0.92 + n,
      Y + Math.abs(Math.sin(t * 47)) * rattle + k * 0.5 + dk * 0.25,
      POT[2] - 0.05 + k * 0.16);
    g.current.rotation.set(k * 0.78 + dk * 1.5, 0, Math.sin(t * 53) * rattle);
    const st = stream.current!;
    st.visible = u > 0.22 && u < 0.78;
    // Every pour goes through the strainer, held over whichever glass is filling.
    const sv = sieve.current!;
    sv.visible = u > 0.1 && u < 0.92;
    sv.position.set(cx, TOP + 0.66 + Math.sin(t * 38) * 0.012, TRAY_Z);
    if (st.visible) {
      st.position.set(cx, TOP + 0.42, TRAY_Z);
      st.scale.set(0.035 + Math.sin(t * 60) * 0.006, 0.72, 0.035);
      (st.material as THREE.MeshStandardMaterial).color.copy(color);
    }
  });

  return (
    <>
      <group ref={g}>
        <mesh geometry={shell} material={mats.metal} castShadow />
        <mesh ref={tea} material={mat}><cylinderGeometry args={[0.505, 0.495, 0.02, 36]} /></mesh>
        <mesh ref={foam} geometry={G.dome} material={foamMat} />
        <group ref={drips} visible={false}>
          {[0.4, 1.1, 1.8, 2.5, 3.6, 5.2].map((a) => <mesh key={a} geometry={G.lowBall} material={foamMat} position={[Math.cos(a) * 0.57, 0.3, Math.sin(a) * 0.57]} />)}
        </group>
        <instancedMesh ref={bubbles} args={[G.lowBall, undefined, BUB]} frustumCulled={false}><meshStandardMaterial color="#e9b988" roughness={0.15} transparent opacity={0.85} /></instancedMesh>
        <group ref={floats}>
          {(['adrak', 'elaichi', 'masala'] as const).map((k) => <mesh key={k} name={k} geometry={lumpGeo[k]} material={mats.matte} visible={false} />)}
        </group>
      </group>
      <group ref={sieve} visible={false}>
        <mesh rotation-x={Math.PI / 2}><torusGeometry args={[0.15, 0.018, 8, 28]} /><meshStandardMaterial color="#d9dee3" metalness={0.9} roughness={0.25} /></mesh>
        <mesh rotation-x={Math.PI}><sphereGeometry args={[0.145, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2.4]} /><meshStandardMaterial color="#9aa1a8" metalness={0.8} roughness={0.4} side={THREE.DoubleSide} wireframe /></mesh>
        <mesh position={[0.3, 0, 0]}><boxGeometry args={[0.3, 0.025, 0.05]} /><meshStandardMaterial color="#8a4b22" roughness={0.6} /></mesh>
      </group>
      <mesh ref={stream} visible={false}><cylinderGeometry args={[1, 0.8, 1, 10]} /><meshStandardMaterial roughness={0.2} /></mesh>
    </>
  );
}
