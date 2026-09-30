# Adding a New Educational Model

Adding a new 3D model to **AETHERIS** requires only two simple steps:
1. Creating the model component in `src/models/<category>/<ModelName>.tsx`.
2. Registering it in `src/models/registry.ts`.

---

## 1. Create the Model Component

Create a file such as `src/models/astronomy/SolarSystem.tsx`:

```tsx
import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ModelInteractable } from '../types';
import { interactionEngine } from '../../interaction/interactionEngine';
import { useAppStore } from '../../store/useAppStore';

export const SolarSystem: React.FC<{
  modelRef: React.RefObject<THREE.Group>;
  onInteractablesReady?: (interactables: ModelInteractable[]) => void;
}> = ({ modelRef, onInteractablesReady }) => {
  const sunMeshRef = useRef<THREE.Mesh>(null);
  const earthMeshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const interactables: ModelInteractable[] = [
      {
        id: 'sun',
        worldPosition: new THREE.Vector3(0, 0, 0),
        radius: 1.2,
        info: {
          id: 'sun',
          type: 'nucleus',
          title: 'The Sun (Sol)',
          description: 'G-type main-sequence star comprising 99.86% of the solar system mass.',
        },
      },
      {
        id: 'earth',
        worldPosition: new THREE.Vector3(3.0, 0, 0),
        radius: 0.5,
        info: {
          id: 'earth',
          type: 'electron',
          title: 'Planet Earth',
          description: 'Third planet from the Sun; supports liquid oceans and life.',
        },
        onDrag: (worldDelta) => {
          // Custom drag behavior
        },
        onRelease: () => {
          // Elastic return to orbital path
        },
      },
    ];

    interactionEngine.setInteractables(interactables);
    if (onInteractablesReady) onInteractablesReady(interactables);
  }, [onInteractablesReady]);

  useFrame((state, delta) => {
    // Animate orbits and sync world positions:
    if (earthMeshRef.current) {
      const earthItem = interactionEngine.getInteractableById('earth');
      if (earthItem) {
        earthMeshRef.current.getWorldPosition(earthItem.worldPosition);
      }
    }
  });

  return (
    <group ref={modelRef}>
      <mesh ref={sunMeshRef}>
        <sphereGeometry args={[1.0, 32, 32]} />
        <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.8} />
      </mesh>
      <mesh ref={earthMeshRef} position={[3.0, 0, 0]}>
        <sphereGeometry args={[0.3, 24, 24]} />
        <meshStandardMaterial color="#3b82f6" roughness={0.3} />
      </mesh>
    </group>
  );
};
```

---

## 2. Register in `src/models/registry.ts`

Add your model to the `MODEL_REGISTRY` object:

```typescript
import { SolarSystem } from './astronomy/SolarSystem';

export const MODEL_REGISTRY: Record<string, EducationalModel> = {
  // Existing models...
  solar_system: {
    id: 'solar_system',
    name: 'Solar System Planetary Orbits',
    category: 'astronomy',
    description: 'Dynamic gravitational orbital mechanics of the inner solar system.',
    Component: SolarSystem,
  },
};
```

---

## 3. GLTF / GLB Support
When loading external GLTF assets, use `@react-three/drei`'s `useGLTF` wrapped in a standard React `Suspense` boundary:

```tsx
import { useGLTF } from '@react-three/drei';

export const CellOrganelle = () => {
  const { scene } = useGLTF('/models/cell.glb');
  return <primitive object={scene} />;
};
```
Preload assets with `useGLTF.preload('/models/cell.glb')`.
