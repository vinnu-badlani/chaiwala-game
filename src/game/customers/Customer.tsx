import { memo, useRef } from 'react';
import * as THREE from 'three';
import { BLOB_GEO, damp, mats } from '../fx/kit';
import { engine, fx, visualScale } from '../instance';
import { mood, type Customer as C } from './CustomerAI';
import { HandGlass, Person, type Rig } from './Person';
import { puff } from '../fx/Particles';

const ANGRY = new THREE.Color('#ff8a72');
const WHITE = new THREE.Color('#ffffff');

/** One animated customer. Position and mood come from the engine; everything here is acting. */
export const Customer = memo(function Customer({ c }: { c: C }) {
  const group = useRef<THREE.Group>(null);
  const glass = useRef<THREE.Group>(null);
  const spot = useRef<THREE.Mesh>(null);
  const walk = useRef(0);
  const turn = useRef(0);
  const last = useRef({ x: c.x, z: c.z });
  const steam = useRef(0);

  const drive = (r: Rig, rawDt: number, t: number) => {
    const g = group.current;
    if (!g) return;
    const dt = rawDt * visualScale();
    const m = mood(c);
    const vx = (c.x - last.current.x) / Math.max(rawDt, 0.001);
    const vz = (c.z - last.current.z) / Math.max(rawDt, 0.001);
    last.current = { x: c.x, z: c.z };
    const moving = Math.hypot(vx, vz) > 0.4 && engine.phase !== 'paused';
    const final = engine.phase === 'playing' && engine.timer.finalTen && c.state === 'waiting';

    g.position.x = c.x;
    g.position.z = c.z;
    turn.current = damp(turn.current, moving ? Math.atan2(vx, vz) : 0, 9, dt);
    g.rotation.y = turn.current;

    let y = 0, bodyRotZ = 0, bodyRotX = 0, squash = 1, headZ = 0, headX = 0, headY = 0;
    let aL = 0.12, aR = -0.12, xL = 0, xR = 0;
    let brow = 0, browY = 0.455;
    let mouth: Parameters<Rig['setMouth']>[0] = 'smile';

    if (moving) {
      walk.current += dt * (c.state === 'storming' ? 17 : 12);
      const s = Math.sin(walk.current);
      y = Math.abs(Math.cos(walk.current)) * 0.06;
      r.legL.rotation.x = s * 0.75;
      r.legR.rotation.x = -s * 0.75;
      xL = -s * 0.7; xR = s * 0.7;
      bodyRotX = 0.08;
    } else {
      r.legL.rotation.x = damp(r.legL.rotation.x, 0, 10, dt);
      r.legR.rotation.x = damp(r.legR.rotation.x, 0, 10, dt);
      squash = 1 + Math.sin(t * 2.4) * 0.012;
      bodyRotZ = Math.sin(t * 1.2) * 0.02;
    }

    if (c.state === 'happy') {
      const k = c.t * (fx.now < fx.slowUntil ? 0.6 : 1);
      y = Math.abs(Math.sin(k * 7.4)) * 0.42;
      squash = 1 + Math.sin(k * 14.8) * 0.09;
      aL = 2.5 + Math.sin(k * 20) * 0.3; aR = -2.3;
      mouth = 'grin'; browY = 0.49;
    } else if (c.state === 'leaving') {
      mouth = 'grin'; xR = -1.25;
    } else if (m === 'angry') {
      const s = t * 15;
      mouth = 'open'; brow = 0.55; browY = 0.42;
      if (!moving) {
        y = Math.max(0, Math.sin(s)) * 0.09;
        r.legR.rotation.x = -Math.max(0, Math.sin(s)) * 0.7;
        aL = 0.9 + Math.sin(s) * 0.3; aR = -0.9 - Math.cos(s) * 0.3; xL = -1; xR = -1;
        headZ = Math.sin(t * 24) * 0.05;
      } else { xL = -1.6; xR = -1.6 + Math.sin(s) * 0.4; }
      steam.current -= dt;
      if (steam.current < 0) {
        steam.current = 0.28;
        for (const sx of [-1, 1]) puff({ x: c.x + sx * 0.42, y: 1.86 * c.def.height, z: c.z, vx: sx * 0.9, vy: 0.5, size: 0.2, life: 0.5, color: '#ffffff', alpha: 0.75 });
      }
    } else if (m === 'worried') {
      mouth = 'sad'; brow = -0.3; browY = 0.475;
      headY = Math.sin(t * 1.7) * 0.35;
      // Checking an invisible watch, the universal sign.
      xL = -1.35; aL = -0.35 + Math.sin(t * 5) * 0.06; headX = 0.18;
    } else if (c.state === 'waiting') {
      if (c.def.id === 'influencer') { xR = -2.0; aR = -0.25; headZ = Math.sin(t * 1.5) * 0.14; mouth = 'grin'; }
      else if (c.def.id === 'gym') { const f = 0.5 + 0.5 * Math.sin(t * 2.6); aL = 2.55 + f * 0.35; aR = -2.55 - f * 0.35; xL = xR = 0; squash = 1 - f * 0.05; }
      else if (c.vip) { aL = 0.85; xL = -0.2; headZ = Math.sin(t * 1.1) * 0.08; mouth = 'grin'; }
      else if (c.expert) { xR = -1.75; aR = 0.25; headX = 0.1; browY = 0.48 + Math.sin(t * 2) * 0.015; mouth = 'flat'; }
      else { headZ = Math.sin(t * 1.3) * 0.07; headY = Math.sin(t * 0.8) * 0.25; }
      const talk = c.bubble && c.t < c.bubble.until - 0.6;
      if (talk) mouth = Math.sin(t * 20) > 0 ? 'open' : 'flat';
    }
    if (final && m !== 'angry') { y += Math.abs(Math.sin(t * 9)) * 0.05; }

    r.body.position.y = damp(r.body.position.y, y, 26, dt);
    g.position.y = c.state === 'happy' ? r.body.position.y * 0.5 : 0;
    r.body.scale.set(2 - squash, squash, 2 - squash);
    r.body.rotation.z = bodyRotZ;
    r.body.rotation.x = damp(r.body.rotation.x, bodyRotX, 8, dt);
    r.head.rotation.z = damp(r.head.rotation.z, headZ, 12, dt);
    r.head.rotation.x = damp(r.head.rotation.x, headX, 8, dt);
    r.head.rotation.y = damp(r.head.rotation.y, headY, 6, dt);
    r.armL.rotation.z = damp(r.armL.rotation.z, -aL, 14, dt);
    r.armR.rotation.z = damp(r.armR.rotation.z, -aR, 14, dt);
    r.armL.rotation.x = damp(r.armL.rotation.x, xL, 14, dt);
    r.armR.rotation.x = damp(r.armR.rotation.x, xR, 14, dt);
    r.browL.rotation.z = damp(r.browL.rotation.z, -brow, 14, dt);
    r.browR.rotation.z = damp(r.browR.rotation.z, brow, 14, dt);
    r.browL.position.y = r.browR.position.y = damp(r.browL.position.y, browY, 14, dt);
    r.setMouth(mouth);
    r.headMat.color.lerp(m === 'angry' ? ANGRY : WHITE, 1 - Math.exp(-6 * dt));
    if (glass.current) glass.current.visible = c.hasCup;
    if (spot.current) spot.current.rotation.y += dt * 1.4;
  };

  return (
    <group ref={group} position={[c.x, 0, c.z]}>
      <mesh geometry={BLOB_GEO} material={mats.blob} position={[0, 0.012, 0]} scale={0.42} />
      {c.vip && (
        <mesh ref={spot} position={[0, 0.03, 0]} rotation-x={0}>
          <torusGeometry args={[0.55, 0.035, 6, 5]} />
          <meshBasicMaterial color="#ffd84a" toneMapped={false} />
        </mesh>
      )}
      <group scale={1.2}><Person def={c.def} drive={drive}>
        <group ref={glass} visible={false}><HandGlass /></group>
      </Person></group>
    </group>
  );
});
