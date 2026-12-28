import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, G, mats } from '../fx/kit';
import { paint, qrTexture } from '../fx/textures';
import { TOP } from '../fx/anchors';
import { announcer } from '../../audio/announcer';

const body = bake([
  { g: G.round, c: '#e5186e', p: [0, 0.2, 0], s: [0.46, 0.4, 0.3] },
  { g: G.round, c: '#fff4dc', p: [0, 0.2, 0.012], s: [0.4, 0.34, 0.3] },
  ...Array.from({ length: 12 }, (_, i) => ({ g: G.lowBall, c: '#4a0f1f', p: [-0.12 + (i % 4) * 0.08, 0.09 + Math.floor(i / 4) * 0.052, 0.164] as [number, number, number], s: 0.016 })),
]);
const stand = bake([{ g: G.round, c: '#8a4b22', p: [0, 0.03, 0], s: [0.34, 0.06, 0.2] }, { g: G.round, c: '#ffb703', p: [0, 0.3, -0.015], r: [-0.12, 0, 0], s: [0.36, 0.46, 0.03] }]);

/** The payment speaker: its screen shows the amount and it jumps while it is talking. */
export function SoundBox() {
  const g = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const qr = useMemo(() => qrTexture(), []);
  const screen = useMemo(() => {
    const t = paint(256, 96, () => {});
    const c = (t.image as HTMLCanvasElement).getContext('2d')!;
    const draw = (text: string, on: boolean) => {
      c.fillStyle = on ? '#0c7a43' : '#2a1016'; c.fillRect(0, 0, 256, 96);
      c.fillStyle = on ? '#ffffff' : '#ffb703'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "800 58px 'Baloo 2', sans-serif"; c.fillText(text, 128, 54);
      t.needsUpdate = true;
    };
    draw('ChaiPay', false);
    return { t, draw };
  }, []);
  const shown = useRef(0);
  useFrame(({ clock }) => {
    const amount = announcer.current;
    if (amount !== shown.current) { shown.current = amount; screen.draw(amount ? `₹${amount}` : 'ChaiPay', amount > 0); }
    const t = clock.elapsedTime;
    if (g.current) {
      const k = amount ? 1 : 0;
      g.current.position.y = TOP + k * Math.abs(Math.sin(t * 16)) * 0.05;
      g.current.rotation.z = k * Math.sin(t * 22) * 0.05;
      g.current.scale.setScalar(1 + k * Math.abs(Math.sin(t * 16)) * 0.06);
    }
    if (rings.current) {
      rings.current.visible = amount > 0;
      rings.current.children.forEach((r, i) => { const u = (t * 1.5 + i / 3) % 1; r.scale.setScalar(0.24 + u * 0.55); ((r as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.8; });
    }
  });
  return (
    <group position={[2.36, 0, -0.16]}>
      <group ref={g} position={[0, TOP, 0]} rotation-y={-0.2}>
        <mesh geometry={body} material={mats.gloss} castShadow />
        <mesh position={[0, 0.3, 0.165]}><planeGeometry args={[0.32, 0.12]} /><meshBasicMaterial map={screen.t} toneMapped={false} /></mesh>
      </group>
      <group ref={rings} position={[0, TOP + 0.24, 0.2]} visible={false}>
        {[0, 1, 2].map((i) => <mesh key={i}><ringGeometry args={[0.92, 1, 32]} /><meshBasicMaterial color="#35e08a" transparent depthWrite={false} toneMapped={false} /></mesh>)}
      </group>
      <group position={[-0.5, TOP, 0]} rotation-y={0.12}>
        <mesh geometry={stand} material={mats.gloss} castShadow />
        <mesh position={[0, 0.3, 0.004]} rotation-x={-0.12}><planeGeometry args={[0.32, 0.4]} /><meshStandardMaterial map={qr} roughness={0.5} /></mesh>
      </group>
    </group>
  );
}
