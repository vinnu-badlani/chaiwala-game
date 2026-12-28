import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, damp, G, mats } from '../fx/kit';
import { POT, TOP } from '../fx/anchors';
import { engine } from '../instance';

const body = bake([
  { g: G.round, c: '#3a4048', p: [0, 0.07, 0], s: [1.42, 0.14, 1.06] },
  { g: G.box, c: '#ff5a36', p: [0, 0.075, 0.532], s: [1.34, 0.07, 0.01] },
  { g: G.cyl, c: '#17191d', p: [0, 0.15, -0.05], s: [0.3, 0.05, 0.3] },
  { g: G.torus, c: '#0d0e11', p: [0, 0.2, -0.05], r: [Math.PI / 2, 0, 0], s: [0.46, 0.46, 0.22] },
  ...[0, 1, 2, 3].map((i) => ({ g: G.box, c: '#0d0e11', p: [Math.cos(i * 1.571 + 0.785) * 0.42, 0.175, Math.sin(i * 1.571 + 0.785) * 0.42 - 0.05] as [number, number, number], r: [0, -(i * 1.571 + 0.785), 0] as [number, number, number], s: [0.24, 0.07, 0.04] as [number, number, number] })),
]);
const knob = bake([{ g: G.cyl, c: '#f3f3f3', r: [Math.PI / 2, 0, 0], s: [0.1, 0.07, 0.1] }, { g: G.box, c: '#e5186e', p: [0, 0.05, 0.045], s: [0.024, 0.09, 0.02] }]);

const N = 14;
export function GasStove() {
  const flames = useRef<THREE.InstancedMesh>(null);
  const inner = useRef<THREE.InstancedMesh>(null);
  const dial = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.PointLight>(null);
  const h = useRef(0);
  const o = useMemo(() => new THREE.Object3D(), []);
  const geo = useMemo(() => new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0), []);
  useFrame(({ clock }, dt) => {
    const f = engine.phase === 'menu' ? 'low' : engine.pot.flame;
    h.current = damp(h.current, f === 'high' ? 1 : f === 'low' ? 0.42 : 0, 12, dt);
    const t = clock.elapsedTime;
    for (const [m, k] of [[flames.current, 1], [inner.current, 0.5]] as const) {
      if (!m) continue;
      m.visible = h.current > 0.03;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const s = h.current * (0.8 + 0.3 * Math.sin(t * 21 + i * 2.3) + 0.16 * Math.sin(t * 37 + i));
        o.position.set(Math.cos(a) * 0.31, 0.15, Math.sin(a) * 0.31 - 0.05);
        o.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
        o.scale.set(0.055 * k * (0.7 + h.current * 0.4), 0.24 * s * (k < 1 ? 0.6 : 1), 0.055 * k * (0.7 + h.current * 0.4));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }
    if (dial.current) dial.current.rotation.z = damp(dial.current.rotation.z, f === 'high' ? -1.6 : f === 'low' ? -0.8 : 0, 12, dt);
    if (glow.current) glow.current.intensity = h.current * (0.8 + Math.sin(t * 30) * 0.25);
  });
  return (
    <group position={[POT[0], TOP - 0.06, POT[2]]}>
      <mesh geometry={body} material={mats.gloss} castShadow receiveShadow />
      <instancedMesh ref={flames} args={[geo, undefined, N]} frustumCulled={false}><meshBasicMaterial color="#2f8bff" transparent opacity={0.85} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} /></instancedMesh>
      <instancedMesh ref={inner} args={[geo, undefined, N]} frustumCulled={false}><meshBasicMaterial color="#d8f3ff" toneMapped={false} /></instancedMesh>
      <pointLight ref={glow} position={[0, 0.25, 0.5]} color="#5aa6ff" distance={2.4} decay={2} intensity={0} />
      <mesh ref={dial} geometry={knob} material={mats.gloss} position={[0.46, 0.08, 0.56]} />
    </group>
  );
}
