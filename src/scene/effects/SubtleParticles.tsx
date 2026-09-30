import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_CONFIG } from '../../config/sceneConfig';

export const SubtleParticles: React.FC = () => {
  const count = SCENE_CONFIG.PARTICLES_COUNT;
  const bounds = SCENE_CONFIG.PARTICLES_BOUNDS;
  const pointsRef = useRef<THREE.Points>(null);

  const [positions, speeds] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * bounds * 2;
      pos[i * 3 + 1] = (Math.random() - 0.5) * bounds * 2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * bounds * 1.5;
      spd[i] = 0.2 + Math.random() * 0.4;
    }

    return [pos, spd];
  }, [count, bounds]);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    const posAttr = pointsRef.current.geometry.attributes.position;
    const array = posAttr.array as Float32Array;

    for (let i = 0; i < count; i++) {
      array[i * 3 + 1] += speeds[i] * delta * 0.5;
      if (array[i * 3 + 1] > bounds) {
        array[i * 3 + 1] = -bounds;
      }
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        color={SCENE_CONFIG.PARTICLES_COLOR}
        transparent
        opacity={SCENE_CONFIG.PARTICLES_OPACITY}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};
