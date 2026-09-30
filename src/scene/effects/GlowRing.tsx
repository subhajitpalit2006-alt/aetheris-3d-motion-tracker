import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { interactionEngine } from '../../interaction/interactionEngine';

export const GlowRing: React.FC = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  const targetPos = useRef(new THREE.Vector3());

  useFrame((state) => {
    if (!meshRef.current) return;

    const hoveredId = interactionEngine.hoveredId;
    const grabbedId = interactionEngine.grabbedId;
    const lockedId = interactionEngine.lockedId;
    const activeId = grabbedId || lockedId || hoveredId;

    if (!activeId || activeId === 'MODEL_BODY') {
      meshRef.current.visible = false;
      return;
    }

    const item = interactionEngine.getInteractableById(activeId);
    if (!item) {
      meshRef.current.visible = false;
      return;
    }

    meshRef.current.visible = true;
    targetPos.current.copy(item.worldPosition);
    meshRef.current.position.copy(targetPos.current);

    // Dynamic pulse and spin
    const elapsed = state.clock.getElapsedTime();
    meshRef.current.rotation.z = elapsed * 1.5;
    const scale = item.radius * (1.6 + 0.15 * Math.sin(elapsed * 6));
    meshRef.current.scale.set(scale, scale, scale);

    const mat = meshRef.current.material as THREE.MeshBasicMaterial;
    if (mat) {
      if (grabbedId) {
        mat.color.set('#ffaa00'); // Amber for grab
      } else if (lockedId === activeId) {
        mat.color.set('#10b981'); // Emerald green for locked particle
      } else {
        mat.color.set('#00f0ff'); // Cyan for hover
      }
    }
  });

  return (
    <mesh ref={meshRef} visible={false}>
      <ringGeometry args={[0.9, 1.0, 32]} />
      <meshBasicMaterial
        color="#00f0ff"
        transparent
        opacity={0.7}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};
