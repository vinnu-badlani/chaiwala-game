import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, G, lathe, mats } from '../fx/kit';
import { jarLabel } from '../fx/textures';
import { engine } from '../instance';
import { Tipper } from './IngredientJar';

const can = bake([
  { g: lathe([[0, 0], [0.27, 0], [0.285, 0.04], [0.285, 0.38], [0.18, 0.5], [0.18, 0.56], [0.215, 0.6], [0.2, 0.6], [0.165, 0.56]]), c: '#dfe5ea' },
  { g: G.torus, c: '#cfd6dc', p: [-0.3, 0.33, 0], r: [0, Math.PI / 2, 0], s: [0.07, 0.09, 0.2] },
  { g: G.torus, c: '#cfd6dc', p: [0.3, 0.33, 0], r: [0, Math.PI / 2, 0], s: [0.07, 0.09, 0.2] },
]);
const milkTop = bake([{ g: G.cyl, c: '#fffdf4', p: [0, 0.53, 0], s: [0.165, 0.04, 0.165] }]);
const matka = bake([
  { g: lathe([[0, 0], [0.17, 0], [0.31, 0.14], [0.34, 0.28], [0.28, 0.43], [0.15, 0.51], [0.15, 0.56], [0.2, 0.6], [0.18, 0.61], [0.13, 0.56]]), c: '#c65f2e' },
  { g: G.torus, c: '#fff4dc', p: [0, 0.36, 0], r: [Math.PI / 2, 0, 0], s: [0.312, 0.312, 0.12] },
  { g: G.torus, c: '#fff4dc', p: [0, 0.17, 0], r: [Math.PI / 2, 0, 0], s: [0.318, 0.318, 0.12] },
  ...Array.from({ length: 12 }, (_, i) => ({ g: G.lowBall, c: '#ffb703', p: [Math.sin((i / 12) * 6.283) * 0.342, 0.27, Math.cos((i / 12) * 6.283) * 0.342] as [number, number, number], s: 0.026 })),
]);
const waterTop = bake([{ g: G.cyl, c: '#8fd8ea', p: [0, 0.55, 0], s: [0.13, 0.02, 0.13] }]);

export function MilkContainer() {
  const g = useRef<THREE.Group>(null);
  const top = useRef<THREE.Mesh>(null);
  const label = useMemo(() => jarLabel('दूध', 'DOODH', '#00897b'), []);
  const k = useRef(0);
  useFrame(({ clock }, dt) => {
    if (!g.current || !top.current) return;
    // Empty: the can falls on its side and rocks until it is refilled.
    const down = engine.milkEmpty && engine.milkRefill <= 0;
    k.current = THREE.MathUtils.damp(k.current, down ? 1 : 0, 10, dt);
    g.current.rotation.z = -k.current * 1.35 + (down ? Math.sin(clock.elapsedTime * 14) * 0.06 : 0);
    g.current.position.y = k.current * 0.24;
    top.current.visible = !engine.milkEmpty;
  });
  return (
    <>
      <Tipper id="milk" stream="#fffdf4">
        <group ref={g}>
          <mesh geometry={can} material={mats.metal} castShadow />
          <mesh ref={top} geometry={milkTop} material={mats.gloss} />
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.292, 0.292, 0.25, 20, 1, true, -0.8, 1.6]} />
            <meshStandardMaterial map={label} roughness={0.7} />
          </mesh>
        </group>
      </Tipper>
    </>
  );
}

export function WaterMatka() {
  const label = useMemo(() => jarLabel('पानी', 'PAANI', '#1b7fb5'), []);
  return (
    <>
      <Tipper id="water" stream="#a9e4f2">
        <mesh geometry={matka} material={mats.matte} castShadow />
        <mesh geometry={waterTop} material={mats.gloss} />
        <mesh position={[0, 0.26, 0.335]} rotation-x={-0.04}>
          <planeGeometry args={[0.36, 0.215]} />
          <meshStandardMaterial map={label} roughness={0.7} />
        </mesh>
      </Tipper>
    </>
  );
}
