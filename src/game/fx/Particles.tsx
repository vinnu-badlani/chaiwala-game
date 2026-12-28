import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { softDot } from './textures';
import { engine, fx, shake, visualScale } from '../instance';
import { POT, TOP, TRAY_X, TRAY_Z } from './anchors';
import { chaiColor } from './kit';
import { SLOT_X, SLOT_Z } from '../mechanics/config';

interface P { on: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; g: number; r: number; gr: number; b: number; a: number; spin: number; rot: number; flat: number }
const blank = (): P => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0.1, g: 0, r: 1, gr: 1, b: 1, a: 1, spin: 0, rot: 0, flat: 1 });

const SOFT = 220;
const SOLID = 260;
const soft = Array.from({ length: SOFT }, blank);
const solid = Array.from({ length: SOLID }, blank);
let si = 0;
let di = 0;
const col = new THREE.Color();

interface Spawn { x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; size?: number; life?: number; color?: string | THREE.Color; alpha?: number; g?: number; spin?: number; flat?: number }
const put = (p: P, s: Spawn) => {
  col.set(s.color ?? '#ffffff');
  Object.assign(p, { on: true, x: s.x, y: s.y, z: s.z, vx: s.vx ?? 0, vy: s.vy ?? 0, vz: s.vz ?? 0, life: 0, max: s.life ?? 0.8, size: s.size ?? 0.1, g: s.g ?? 0, r: col.r, gr: col.g, b: col.b, a: s.alpha ?? 0.5, spin: s.spin ?? 0, rot: Math.random() * 6, flat: s.flat ?? 1 });
};
export const puff = (s: Spawn) => put(soft[si++ % SOFT], s);
export const bit = (s: Spawn) => put(solid[di++ % SOLID], { g: 7, ...s });

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const CONFETTI = ['#ffb703', '#e5186e', '#00b4a0', '#ffffff', '#ff6b35', '#8a4bff'];

export function confetti(n: number, x = 0, spread = 2.4) {
  for (let i = 0; i < (fx.reduced ? n / 4 : n); i++) {
    bit({ x: x + rnd(-spread, spread) * 0.4, y: rnd(1.4, 2.2), z: rnd(-1, 0.6), vx: rnd(-spread, spread), vy: rnd(2.5, 5), vz: rnd(-0.6, 1.6), size: rnd(0.035, 0.07), life: rnd(1.1, 1.9), color: CONFETTI[i % 6], spin: rnd(-14, 14), flat: 0.18, g: 5.5 });
  }
}

const GRAIN: Record<string, { c: string; s: number; n: number }> = {
  tea: { c: '#2c1108', s: 0.02, n: 16 }, sugar: { c: '#ffffff', s: 0.026, n: 13 }, adrak: { c: '#d9b06a', s: 0.034, n: 9 },
  elaichi: { c: '#7fae4a', s: 0.028, n: 9 }, masala: { c: '#c8641c', s: 0.02, n: 16 },
};

function onEvent() {
  return engine.bus.on((e) => {
    switch (e.type) {
      case 'add': {
        const g = GRAIN[e.what];
        if (g) for (let i = 0; i < g.n; i++) {
          bit({ x: POT[0] + rnd(-0.16, 0.16), y: 2.05 + rnd(0, 0.35), z: POT[2] + rnd(-0.14, 0.14), vx: rnd(-0.2, 0.2), vy: rnd(-0.4, 0.6), vz: rnd(-0.2, 0.2), size: g.s * rnd(0.7, 1.4), life: 0.42, color: g.c, spin: 8 });
        }
        setTimeout(() => {
          for (let i = 0; i < 5; i++) bit({ x: rnd(-0.2, 0.2), y: 1.5, z: POT[2] + rnd(-0.2, 0.2), vx: rnd(-0.7, 0.7), vy: rnd(1.2, 2), vz: rnd(-0.6, 0.6), size: 0.026, life: 0.4, color: chaiColor(engine.pot.recipe) });
        }, 260);
        break;
      }
      case 'ready':
        for (let i = 0; i < 10; i++) puff({ x: rnd(-0.3, 0.3), y: 1.6, z: POT[2], vx: rnd(-0.5, 0.5), vy: rnd(1, 1.8), size: rnd(0.3, 0.5), life: 0.9, alpha: 0.5 });
        break;
      case 'spill':
        shake(0.75);
        for (let i = 0; i < 44; i++) { const a = Math.random() * 6.3; bit({ x: Math.cos(a) * 0.5, y: 1.55, z: POT[2] + Math.sin(a) * 0.5, vx: Math.cos(a) * rnd(0.8, 2.6), vy: rnd(0.8, 3), vz: Math.sin(a) * rnd(0.8, 2.6), size: rnd(0.03, 0.075), life: rnd(0.5, 0.9), color: i % 3 ? '#c47a3a' : '#f3dcb8' }); }
        for (let i = 0; i < 16; i++) puff({ x: rnd(-0.5, 0.5), y: 1.2, z: POT[2] + rnd(0, 0.6), vx: rnd(-1, 1), vy: rnd(0.8, 2), size: rnd(0.4, 0.8), life: 1.1, alpha: 0.6 });
        break;
      case 'pour':
        for (let i = 0; i < 7; i++) bit({ x: TRAY_X[e.index] + rnd(-0.05, 0.05), y: TOP + 0.28, z: TRAY_Z, vx: rnd(-0.6, 0.6), vy: rnd(0.8, 1.6), vz: rnd(-0.4, 0.6), size: 0.022, life: 0.35, color: '#c47a3a' });
        break;
      case 'correct': {
        const x = SLOT_X[e.slot];
        shake(e.perfect ? 0.22 : 0.12);
        for (let i = 0; i < 8; i++) bit({ x, y: 1.5, z: SLOT_Z + 0.4, vx: rnd(-1.6, 1.6), vy: rnd(2, 3.6), vz: rnd(0, 1.4), size: 0.055, life: 0.8, color: '#ffcf33', spin: 16, flat: 0.25 });
        if (e.perfect) confetti(e.vip || e.special ? 40 : 12, x, 1.5);
        if (e.vip || e.special) { shake(0.3); fx.slowUntil = fx.now + 0.55; }
        break;
      }
      case 'combo':
        shake(0.35);
        confetti(30 + e.mult * 18);
        fx.slowUntil = fx.now + 0.45;
        break;
      case 'wrong': case 'left':
        shake(0.4);
        break;
      case 'dump':
        for (let i = 0; i < 16; i++) bit({ x: rnd(-0.2, 0.2), y: 1.5, z: 0.9, vx: rnd(-1.2, 1.2), vy: rnd(1.5, 3), vz: rnd(1, 3), size: 0.05, life: 0.6, color: '#8a4b22' });
        break;
      case 'chaos':
        if (e.id === 'traffic') shake(0.5);
        if (e.id === 'blast') { shake(0.6); confetti(40); }
        if (e.id === 'vip') confetti(26);
        break;
      case 'go': confetti(24); break;
      case 'party': confetti(60); break;
      case 'final-ten': shake(0.5); break;
      default:
    }
  });
}

export function Particles() {
  const inst = useRef<THREE.InstancedMesh>(null);
  const flame = useRef(0);
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SOFT * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(SOFT * 4), 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(SOFT), 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { map: { value: softDot() }, k: { value: 1 } },
      vertexShader: 'attribute vec4 aColor;attribute float aSize;uniform float k;varying vec4 vC;void main(){vC=aColor;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(aSize*k/-m.z,220.);}',
      fragmentShader: 'uniform sampler2D map;varying vec4 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC.rgb,vC.a*t.a);\n#include <colorspace_fragment>\n}',
    });
    return { geo, mat };
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  useEffect(() => onEvent(), []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);

  useFrame(({ gl, camera, size }, raw) => {
    const dt = Math.min(raw, 0.1) * visualScale();
    const paused = engine.phase === 'paused';
    const cam = camera as THREE.PerspectiveCamera;
    mat.uniforms.k.value = (size.height * gl.getPixelRatio()) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / 2;

    // Steam off the pot, the side kettle and fresh glasses.
    flame.current += dt;
    if (!paused && flame.current > 0.085) {
      flame.current = 0;
      const pot = engine.pot;
      const hot = engine.phase === 'menu' ? 1 : pot.boil;
      if (hot > 0.3) puff({ x: rnd(-0.28, 0.28), y: 1.58, z: POT[2] + rnd(-0.2, 0.2), vx: rnd(-0.12, 0.12), vy: rnd(0.5, 0.9) * (0.6 + hot), size: rnd(0.25, 0.5), life: rnd(0.9, 1.5), alpha: 0.2 + hot * 0.16 });
      if (Math.random() < 0.6) puff({ x: -2.62 + rnd(-0.02, 0.02), y: 1.5, z: -0.05, vx: -0.25, vy: rnd(0.4, 0.7), size: 0.2, life: 0.9, alpha: 0.35 });
      engine.cups.forEach((k, i) => { if (k?.recipe && Math.random() < 0.5) puff({ x: TRAY_X[i], y: TOP + 0.4, z: TRAY_Z, vx: rnd(-0.06, 0.06), vy: 0.4, size: 0.16, life: 0.8, alpha: 0.3 }); });
    }

    const pos = geo.attributes.position.array as Float32Array;
    const cl = geo.attributes.aColor.array as Float32Array;
    const sz = geo.attributes.aSize.array as Float32Array;
    soft.forEach((p, i) => {
      if (p.on && !paused) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.life >= p.max) p.on = false; }
      const k = p.life / p.max;
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.on ? p.y : -99; pos[i * 3 + 2] = p.z;
      cl[i * 4] = p.r; cl[i * 4 + 1] = p.gr; cl[i * 4 + 2] = p.b; cl[i * 4 + 3] = p.on ? p.a * Math.min(1, k * 6) * (1 - k) : 0;
      sz[i] = p.size * (0.6 + k * 1.1);
    });
    geo.attributes.position.needsUpdate = geo.attributes.aColor.needsUpdate = geo.attributes.aSize.needsUpdate = true;

    const m = inst.current;
    if (!m) return;
    solid.forEach((p, i) => {
      if (p.on && !paused) {
        p.life += dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
        if (p.life >= p.max) p.on = false;
      }
      const s = p.on ? p.size * Math.min(1, (1 - p.life / p.max) * 4) : 0;
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(p.rot, p.rot * 0.7, p.rot * 0.4);
      o.scale.set(s, s * p.flat, s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.setRGB(p.r, p.gr, p.b));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <>
      <points geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />
      <instancedMesh ref={inst} args={[undefined, undefined, SOLID]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial roughness={0.5} />
      </instancedMesh>
    </>
  );
}
