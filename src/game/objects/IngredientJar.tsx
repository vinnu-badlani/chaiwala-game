import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, G, lathe, mats } from '../fx/kit';
import { ANCHORS, POT } from '../fx/anchors';
import { jarLabel } from '../fx/textures';
import { engine, visualScale } from '../instance';

/** Plays 0..1 whenever `match` sees its event. Returns a getter. */
export function useCue(match: (e: import('../events').GameEvent) => boolean, seconds: number) {
  const t = useRef(9);
  const m = useRef(match);
  m.current = match;
  useEffect(() => engine.bus.on((e) => { if (m.current(e)) t.current = 0; }), []);
  useFrame((_, dt) => { t.current = Math.min(9, t.current + (dt * visualScale()) / seconds); });
  return t;
}

/** Lifts its child over the patila, tips it, and brings it home. */
export function Tipper({ id, tip = 1.9, lift = 0.95, seconds = 0.4, children, stream }: { id: string; tip?: number; lift?: number; seconds?: number; children: ReactNode; stream?: string }) {
  const g = useRef<THREE.Group>(null);
  const s = useRef<THREE.Mesh>(null);
  const base = ANCHORS[id];
  const dir = base[0] < 0 ? -1 : 1;
  const cue = useCue((e) => e.type === 'add' && e.what === id, seconds);
  const no = useCue((e) => e.type === 'reject' && e.what === id, 0.3);
  useFrame(() => {
    if (!g.current) return;
    const u = Math.min(1, cue.current);
    const k = Math.sin(u * Math.PI);
    const n = no.current < 1 ? Math.sin(no.current * 28) * (1 - no.current) * 0.05 : 0;
    g.current.position.set(
      THREE.MathUtils.lerp(base[0], POT[0] + dir * 0.62, k) + n,
      base[1] + k * lift, THREE.MathUtils.lerp(base[2], POT[2] + 0.02, k));
    g.current.rotation.z = dir * k * tip;
    const sq = u < 1 ? 1 + Math.sin(u * Math.PI * 2) * 0.08 : 1;
    g.current.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    if (s.current) {
      s.current.visible = u > 0.24 && u < 0.86;
      const w = 0.045 + Math.sin(u * 50) * 0.008;
      s.current.scale.set(w, 0.66, w);
    }
  });
  return (
    <>
      <group ref={g} position={base}>{children}</group>
      {stream && (
        <mesh ref={s} position={[POT[0] + dir * 0.2, 1.86, POT[2]]} visible={false}>
          <cylinderGeometry args={[1, 0.7, 1, 10]} />
          <meshStandardMaterial color={stream} roughness={0.2} />
        </mesh>
      )}
    </>
  );
}

const jarGlass = lathe([[0, 0], [0.235, 0], [0.25, 0.04], [0.25, 0.42], [0.2, 0.48], [0.2, 0.52]], 24);

export function IngredientJar({ id, hindi, latin, color, lid, fill }: { id: string; hindi: string; latin: string; color: string; lid: string; fill: 'tea' | 'sugar' | 'adrak' | 'elaichi' | 'masala' }) {
  const label = useMemo(() => jarLabel(hindi, latin, color), [hindi, latin, color]);
  const inside = useMemo(() => {
    const lidP = [{ g: G.cyl, c: lid, p: [0, 0.55, 0] as [number, number, number], s: [0.225, 0.09, 0.225] as [number, number, number] }, { g: G.ball, c: lid, p: [0, 0.62, 0] as [number, number, number], s: [0.07, 0.05, 0.07] as [number, number, number] }];
    const lumps = (c: string[], n: number, s: [number, number, number]) => Array.from({ length: n }, (_, i) => {
      const a = i * 2.4; const r = 0.17 * Math.sqrt(((i * 7) % n) / n);
      return { g: G.lowBall, c: c[i % c.length], p: [Math.cos(a) * r, 0.07 + (i / n) * 0.3, Math.sin(a) * r] as [number, number, number], r: [i, i * 2, 0] as [number, number, number], s };
    });
    const body = {
      tea: [{ g: G.cyl, c: '#2c1108', p: [0, 0.19, 0], s: [0.215, 0.32, 0.215] }],
      sugar: [{ g: G.cyl, c: '#fffdf6', p: [0, 0.19, 0], s: [0.215, 0.32, 0.215] }],
      masala: [{ g: G.cyl, c: '#c8641c', p: [0, 0.18, 0], s: [0.215, 0.3, 0.215] }],
      adrak: lumps(['#d9b06a', '#c99a50', '#e6c485'], 22, [0.085, 0.055, 0.06]),
      elaichi: lumps(['#86b34e', '#6f9c3c', '#a3c96a'], 36, [0.055, 0.03, 0.03]),
    }[fill] as Parameters<typeof bake>[0];
    return bake([...lidP, ...body]);
  }, [fill, lid]);
  return (
    <>
      <Tipper id={id}>
        <mesh geometry={inside} material={mats.gloss} castShadow />
        <mesh geometry={jarGlass} material={mats.glass} />
        <mesh position={[0, 0.23, 0]}>
          <cylinderGeometry args={[0.256, 0.256, 0.27, 20, 1, true, -0.95, 1.9]} />
          <meshStandardMaterial map={label} roughness={0.7} />
        </mesh>
      </Tipper>
    </>
  );
}
