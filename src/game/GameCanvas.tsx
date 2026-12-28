import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { GameScene } from './GameScene';
import { canvasDown, canvasHover } from './input';

// Dev only: ?q=0.3 renders small and slow-machine friendly for automated playtests.
const testScale = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('q')) : 0;

export default function GameCanvas({ onReady }: { onReady: () => void }) {
  return (
    <div className="absolute inset-0" style={{ touchAction: 'none' }} onPointerDown={canvasDown} onPointerMove={canvasHover}>
    <Canvas shadows="percentage" dpr={testScale || [1, 1.75]} events={undefined} style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
      camera={{ fov: 42, near: 0.2, far: 70, position: [2, 2.4, -7] }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1 }}
      onContextMenu={(e) => e.preventDefault()}>
      <GameScene onReady={onReady} />
    </Canvas>
    </div>
  );
}
