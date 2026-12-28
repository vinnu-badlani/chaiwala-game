import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLayout } from '../hooks/useLayout';
import { engine, fx } from './instance';
import { damp } from './fx/kit';
import { view } from './fx/anchors';

const S = new THREE.Vector3();
const target = new THREE.Vector3();

/**
 * Two shots: a street-side beauty shot for the menu, and a fixed three-quarter view behind the
 * counter for play. Moving between them orbits around the stall. The play shot is solved so the
 * whole counter fits the part of the screen the HUD leaves free, on any aspect ratio.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const cur = useRef({ az: Math.PI + 0.3, el: 0.12, d: 8, tx: 0, ty: 1.7, tz: 0, fov: 42, ox: 0, oy: 0 });
  const t = useRef(0);
  const shakeT = useRef(0);
  // A quick push-in that rewards a combo or a perfect cup.
  const punch = useRef(0);
  useEffect(() => engine.bus.on((e) => {
    if (e.type === 'combo') punch.current = 1;
    else if (e.type === 'correct' && e.perfect) punch.current = Math.max(punch.current, 0.4);
  }), []);

  useEffect(() => { view.camera = camera; }, [camera]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1);
    fx.now += dt;
    t.current += dt;
    view.w = size.width; view.h = size.height;
    const { insets, kind } = useLayout.getState();
    const c = cur.current;
    const aspect = size.width / size.height;
    let g: typeof c;
    if (engine.phase === 'menu') {
      const tall = aspect < 0.8;
      g = { az: Math.PI + 0.3 + Math.sin(t.current * 0.22) * 0.16, el: 0.07 + Math.sin(t.current * 0.17) * 0.02, d: tall ? 9.2 : 7.4, tx: tall ? 0.1 : aspect > 1.2 ? 1.75 : 0, ty: tall ? 2.05 : 1.8, tz: 0, fov: tall ? 50 : 42, ox: 0, oy: 0 };
    } else {
      const el = kind === 'portrait' ? 0.72 : 0.6;
      const halfW = kind === 'portrait' ? 2.42 : 2.95;
      const halfH = kind === 'portrait' ? 1.72 : kind === 'landscape' ? 1.62 : 1.52;
      const fov = 34;
      const freeW = size.width - insets.left - insets.right;
      const freeH = size.height - insets.top - insets.bottom;
      const ppu = Math.min(freeW / (halfW * 2), freeH / (halfH * 2));
      const d = size.height / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * ppu);
      g = { az: 0, el, d, tx: 0, ty: 1.02, tz: 0.35, fov, ox: insets.left + freeW / 2 - size.width / 2, oy: insets.top + freeH / 2 - size.height / 2 + Math.max(0, freeH - halfH * 2 * ppu) * 0.3 };
    }
    const k = engine.phase === 'menu' ? 3 : 4.2;
    (Object.keys(g) as (keyof typeof g)[]).forEach((key) => { c[key] = damp(c[key], g[key], k, dt); });
    if (engine.phase !== 'menu' && Math.abs(c.az) < 0.002) c.az = 0;

    target.set(c.tx, c.ty, c.tz);
    // Lift over the stall mid-orbit instead of clipping through its posts.
    const lift = Math.sin(Math.min(1, Math.abs(c.az) / Math.PI) * Math.PI) * 0.35;
    S.set(Math.sin(c.az) * Math.cos(c.el + lift), Math.sin(c.el + lift), Math.cos(c.az) * Math.cos(c.el + lift)).multiplyScalar(c.d);
    camera.position.copy(target).add(S);
    camera.up.set(0, 1, 0);
    camera.lookAt(target);

    // Trauma shake: squared, decaying in real time.
    fx.trauma = Math.max(0, fx.trauma - dt * 1.7);
    const s = fx.trauma * fx.trauma * (engine.phase === 'paused' ? 0 : 1);
    shakeT.current += dt * 30;
    camera.position.x += Math.sin(shakeT.current * 1.7) * 0.16 * s;
    camera.position.y += Math.sin(shakeT.current * 2.3) * 0.13 * s;
    camera.rotation.z += Math.sin(shakeT.current * 1.1) * 0.022 * s;

    punch.current = Math.max(0, punch.current - dt * 3);
    const fov = c.fov - (fx.reduced ? 0 : punch.current * punch.current * 1.4);
    if (Math.abs(camera.fov - fov) > 0.01 || camera.aspect !== aspect) { camera.fov = fov; camera.aspect = aspect; }
    camera.setViewOffset(size.width, size.height, -c.ox, -c.oy, size.width, size.height);
    camera.updateMatrixWorld();
  }, -1);
  return null;
}
