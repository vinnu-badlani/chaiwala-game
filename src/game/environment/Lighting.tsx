import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Theme } from '../fx/themes';

export function Lighting({ shadows, theme }: { shadows: boolean; theme: Theme }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    return () => { scene.environment = null; rt.dispose(); pmrem.dispose(); };
  }, [gl, scene]);
  useEffect(() => { scene.environmentIntensity = theme.env; }, [scene, theme]);
  return (
    <>
      <hemisphereLight args={theme.hemi} />
      <directionalLight position={[-4.5, 8, 5.5]} color={theme.sun[0]} intensity={theme.sun[1]} castShadow={shadows}
        shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.03}
        shadow-camera-left={-4.2} shadow-camera-right={4.2} shadow-camera-top={3.6} shadow-camera-bottom={-3.8} shadow-camera-near={2} shadow-camera-far={18} />
      {/* Low sun from the street, so faces and the shop front read from the menu camera too. */}
      <directionalLight position={[5, 4, -8]} color={theme.back[0]} intensity={theme.back[1]} />
      {/* The stall's own bulbs warming the counter after sunset. */}
      {theme.lamps > 1 && <pointLight position={[0, 2.7, -0.7]} color="#ffb15c" intensity={theme.lamps * 1.3} distance={6} decay={1.6} />}
    </>
  );
}
