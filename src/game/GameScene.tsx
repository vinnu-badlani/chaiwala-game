import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraRig } from './CameraRig';
import { ChaiStall } from './environment/ChaiStall';
import { Extras } from './environment/Extras';
import { Lighting } from './environment/Lighting';
import { StreetEnvironment } from './environment/StreetEnvironment';
import { CustomerQueue } from './customers/CustomerQueue';
import { Particles } from './fx/Particles';
import { PostFX } from './fx/PostFX';
import { THEME } from './fx/themes';
import { useGameLoop } from '../hooks/useGameLoop';
import { useSave, type Quality } from '../store/saveStore';

/**
 * Quality ladder, best first. Auto starts high on a computer and one step down on a phone, then
 * steps down while the frame rate stays low. It never climbs back, so it cannot flap.
 */
const LADDER = [
  { ao: true, post: true, shadows: true, dpr: 1.75 },
  { ao: false, post: true, shadows: true, dpr: 1.5 },
  { ao: false, post: false, shadows: true, dpr: 1.5 },
  { ao: false, post: false, shadows: true, dpr: 1.15 },
  { ao: false, post: false, shadows: false, dpr: 1.15 },
  { ao: false, post: false, shadows: false, dpr: 0.8 },
] as const;
const START: Record<Quality, number> = { high: 0, auto: 0, low: 4 };

function useQuality() {
  const setDpr = useThree((s) => s.setDpr);
  const quality = useSave((s) => s.quality);
  const first = () => (quality === 'auto' && matchMedia('(pointer: coarse)').matches ? 1 : START[quality]);
  const [level, setLevel] = useState(first);
  const q = useRef({ frames: 0, time: 0, warm: 0 });
  useEffect(() => { setLevel(first()); q.current = { frames: 0, time: 0, warm: 0 }; }, [quality]);
  // Dev playtests choose their own tiny resolution with ?q=.
  useEffect(() => { if (!(import.meta.env.DEV && location.search.includes('q='))) setDpr(Math.min(devicePixelRatio, LADDER[level].dpr)); }, [level, setDpr]);
  useFrame((_, dt) => {
    const s = q.current;
    s.warm += dt;
    if (quality !== 'auto' || s.warm < 2.5 || dt > 0.5 || level >= LADDER.length - 1) return;
    s.frames++;
    s.time += dt;
    if (s.time < 1.5) return;
    const fps = s.frames / s.time;
    s.frames = 0;
    s.time = 0;
    if (fps <= 46) setLevel((l) => l + 1);
  });
  return LADDER[level];
}

export function GameScene({ onReady }: { onReady: () => void }) {
  useGameLoop();
  const quality = useQuality();
  const theme = THEME[useSave((s) => s.theme)];
  const { gl, scene, camera } = useThree();
  if (import.meta.env.DEV) (globalThis as Record<string, unknown>).__gl = gl;
  const n = useRef(0);
  useEffect(() => { gl.compile(scene, camera); }, [gl, scene, camera]);
  useFrame(() => { if (n.current < 3 && ++n.current === 3) onReady(); });
  return (
    <>
      <fog attach="fog" args={[theme.fog, 15, 44]} />
      <CameraRig />
      <Lighting shadows={quality.shadows} theme={theme} />
      <StreetEnvironment sky={theme.sky} />
      <ChaiStall />
      <Extras theme={theme} />
      <CustomerQueue />
      <Particles />
      {quality.post && <PostFX ao={quality.ao} theme={theme} />}
    </>
  );
}
