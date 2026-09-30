import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { interactionEngine } from '../interaction/interactionEngine';
import { landmarkStore } from '../tracking/landmarkStore';
import { useAppStore } from '../store/useAppStore';

export const Cursor3D: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const dotRef = useRef<THREE.Mesh>(null);
  const cameraStatus = useAppStore((state) => state.cameraStatus);
  const devMode = useAppStore((state) => state.devMode);

  useFrame((state) => {
    if (!groupRef.current) return;

    const isTracking = landmarkStore.activeHandCount > 0 || devMode;
    if (!isTracking || cameraStatus !== 'granted') {
      groupRef.current.visible = false;
      return;
    }

    groupRef.current.visible = true;

    // Follow smoothed cursor world position
    groupRef.current.position.copy(interactionEngine.cursorWorldPosition);

    const hovered = interactionEngine.hoveredId !== null;
    const grabbed = interactionEngine.grabbedId !== null;
    const locked = interactionEngine.lockedId !== null;
    const isScaling = interactionEngine.isScaling;

    const elapsed = state.clock.getElapsedTime();

    if (ringRef.current) {
      ringRef.current.rotation.z = elapsed * (grabbed ? 3.0 : 1.0);
      const ringMat = ringRef.current.material as THREE.MeshBasicMaterial;
      if (ringMat) {
        if (isScaling) {
          ringMat.color.set('#a855f7'); // Purple for two-hand scale
        } else if (grabbed) {
          ringMat.color.set('#ffaa00'); // Amber for grab
        } else if (locked) {
          ringMat.color.set('#10b981'); // Emerald green for locked particle
        } else if (hovered) {
          ringMat.color.set('#ffffff'); // White for hover
        } else {
          ringMat.color.set('#00f0ff'); // Cyan for idle point
        }
      }
    }

    if (dotRef.current) {
      const dotMat = dotRef.current.material as THREE.MeshBasicMaterial;
      if (dotMat) {
        dotMat.color.set(grabbed ? '#ffaa00' : '#00f0ff');
      }
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Outer reticle ring */}
      <mesh ref={ringRef}>
        <ringGeometry args={[0.22, 0.25, 32]} />
        <meshBasicMaterial
          color="#00f0ff"
          transparent
          opacity={0.8}
          side={THREE.DoubleSide}
          depthTest={false}
        />
      </mesh>

      {/* Center cursor dot */}
      <mesh ref={dotRef}>
        <circleGeometry args={[0.045, 16]} />
        <meshBasicMaterial
          color="#00f0ff"
          transparent
          opacity={0.9}
          depthTest={false}
        />
      </mesh>
    </group>
  );
};
