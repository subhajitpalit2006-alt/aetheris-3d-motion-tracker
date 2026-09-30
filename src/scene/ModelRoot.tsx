import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { interactionEngine } from '../interaction/interactionEngine';
import { useAppStore } from '../store/useAppStore';
import { getModelById } from '../models/registry';

export const ModelRoot: React.FC = () => {
  const rootGroupRef = useRef<THREE.Group>(null);
  const selectedModelId = useAppStore((state) => state.selectedModelId);
  const model = getModelById(selectedModelId) || getModelById('bohr_atom');
  const { camera, size } = useThree();

  useFrame((_, delta) => {
    // 1. Tick the central Interaction Engine with current camera and viewport dimensions
    interactionEngine.update(camera, size.width, size.height, delta);

    // 2. Synchronize root model transforms directly to Three.js matrices without React renders
    if (rootGroupRef.current) {
      rootGroupRef.current.position.copy(interactionEngine.modelPosition);
      rootGroupRef.current.quaternion.copy(interactionEngine.modelQuaternion);
      const s = interactionEngine.modelScale;
      rootGroupRef.current.scale.set(s, s, s);
    }
  });

  if (!model) return null;

  const Component = model.Component;

  return (
    <group ref={rootGroupRef}>
      <Component modelRef={rootGroupRef} />
    </group>
  );
};
