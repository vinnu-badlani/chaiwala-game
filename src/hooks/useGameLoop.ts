import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { engine } from '../game/instance';
import { syncStore } from '../store/gameStore';

/** The one and only loop. Mounted once, inside the canvas. */
export function useGameLoop() {
  useFrame((_, dt) => {
    engine.tick(import.meta.env.DEV ? dt * ((globalThis as { __speed?: number }).__speed ?? 1) : dt);
    syncStore();
  }, -2);
  useEffect(() => {
    const hide = () => { if (document.hidden) { engine.pause(); syncStore(); } };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);
}
