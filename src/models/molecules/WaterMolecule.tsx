import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ModelInteractable } from '../types';
import { interactionEngine } from '../../interaction/interactionEngine';
import { GESTURE_CONFIG } from '../../config/gestureConfig';
import { useAppStore } from '../../store/useAppStore';

const BOND_ANGLE_RAD = (104.45 * Math.PI) / 180;
const HALF_ANGLE = BOND_ANGLE_RAD / 2;
const EQUILIBRIUM_BOND_LENGTH = 1.35;

// Equilibrium offsets relative to Oxygen at origin
const h1Nominal = new THREE.Vector3(
  Math.sin(HALF_ANGLE) * EQUILIBRIUM_BOND_LENGTH,
  -Math.cos(HALF_ANGLE) * EQUILIBRIUM_BOND_LENGTH,
  0
);
const h2Nominal = new THREE.Vector3(
  -Math.sin(HALF_ANGLE) * EQUILIBRIUM_BOND_LENGTH,
  -Math.cos(HALF_ANGLE) * EQUILIBRIUM_BOND_LENGTH,
  0
);

export const WaterMolecule: React.FC<{
  modelRef: React.RefObject<THREE.Group>;
  onInteractablesReady?: (interactables: ModelInteractable[]) => void;
}> = ({ modelRef, onInteractablesReady }) => {
  const oMeshRef = useRef<THREE.Mesh>(null);
  const h1MeshRef = useRef<THREE.Mesh>(null);
  const h2MeshRef = useRef<THREE.Mesh>(null);

  const bondLine1Ref = useRef<THREE.Line>(null);
  const bondLine2Ref = useRef<THREE.Line>(null);

  // Spring physics displacement and velocities for H1 and H2
  const h1Offset = useRef(new THREE.Vector3());
  const h1Vel = useRef(new THREE.Vector3());
  const h1Dragging = useRef(false);

  const h2Offset = useRef(new THREE.Vector3());
  const h2Vel = useRef(new THREE.Vector3());
  const h2Dragging = useRef(false);

  useEffect(() => {
    // Register interactables for H2O
    const interactables: ModelInteractable[] = [
      {
        id: 'water_oxygen',
        worldPosition: new THREE.Vector3(0, 0, 0),
        radius: 0.8,
        screenRadiusPx: 85,
        info: {
          id: 'water_oxygen',
          type: 'nucleus',
          elementKey: 'O',
          title: 'Oxygen Atom (H₂O Core)',
          description: 'Formula: H₂O | Mass: 18.015 g/mol | Geometry: Bent (104.5°) | Bond: Polar Covalent. High electronegativity creates strong partial negative charge.',
        },
      },
      {
        id: 'water_h1',
        worldPosition: new THREE.Vector3(),
        radius: 0.5,
        screenRadiusPx: 80,
        info: {
          id: 'water_h1',
          type: 'nucleus',
          elementKey: 'H',
          title: 'Hydrogen Atom 1 (Covalently Bonded)',
          description: 'Shares an electron pair with Oxygen. Partial positive charge creates hydrogen bonding dipole.',
        },
        onDrag: (worldDelta: THREE.Vector3, targetWorldPos?: THREE.Vector3) => {
          h1Dragging.current = true;
          h1Vel.current.set(0, 0, 0);
          const parent = h1MeshRef.current?.parent;
          if (parent && targetWorldPos) {
            parent.updateWorldMatrix(true, false);
            const targetLocal = parent.worldToLocal(targetWorldPos.clone());
            h1Offset.current.subVectors(targetLocal, h1Nominal);
          } else {
            h1Offset.current.add(worldDelta);
          }
        },
        onRelease: () => {
          h1Dragging.current = false;
          h1Vel.current.set(0, 0, 0);
        },
      },
      {
        id: 'water_h2',
        worldPosition: new THREE.Vector3(),
        radius: 0.5,
        screenRadiusPx: 80,
        info: {
          id: 'water_h2',
          type: 'nucleus',
          elementKey: 'H',
          title: 'Hydrogen Atom 2 (Covalently Bonded)',
          description: 'Shares an electron pair with Oxygen at 104.5° angle. Partial positive charge generates surface tension and solvent capability.',
        },
        onDrag: (worldDelta: THREE.Vector3, targetWorldPos?: THREE.Vector3) => {
          h2Dragging.current = true;
          h2Vel.current.set(0, 0, 0);
          const parent = h2MeshRef.current?.parent;
          if (parent && targetWorldPos) {
            parent.updateWorldMatrix(true, false);
            const targetLocal = parent.worldToLocal(targetWorldPos.clone());
            h2Offset.current.subVectors(targetLocal, h2Nominal);
          } else {
            h2Offset.current.add(worldDelta);
          }
        },
        onRelease: () => {
          h2Dragging.current = false;
          h2Vel.current.set(0, 0, 0);
        },
      },
    ];

    interactionEngine.setInteractables(interactables);
    if (onInteractablesReady) onInteractablesReady(interactables);

    // Set initial info panel to H2O
    useAppStore.getState().setSelectedPartInfo(interactables[0].info);
  }, [onInteractablesReady]);

  useFrame((_, delta) => {
    // Spring physics for H1
    if (!h1Dragging.current && (h1Offset.current.lengthSq() > 0.0001 || h1Vel.current.lengthSq() > 0.0001)) {
      const springForce = h1Offset.current.clone().multiplyScalar(-GESTURE_CONFIG.SPRING_STIFFNESS * 60);
      const dampingForce = h1Vel.current.clone().multiplyScalar(-GESTURE_CONFIG.SPRING_DAMPING);
      const accel = springForce.add(dampingForce);

      h1Vel.current.addScaledVector(accel, delta);
      h1Offset.current.addScaledVector(h1Vel.current, delta * 30);

      if (h1Offset.current.lengthSq() < 0.0005 && h1Vel.current.lengthSq() < 0.0005) {
        h1Offset.current.set(0, 0, 0);
        h1Vel.current.set(0, 0, 0);
      }
    }

    // Spring physics for H2
    if (!h2Dragging.current && (h2Offset.current.lengthSq() > 0.0001 || h2Vel.current.lengthSq() > 0.0001)) {
      const springForce = h2Offset.current.clone().multiplyScalar(-GESTURE_CONFIG.SPRING_STIFFNESS * 60);
      const dampingForce = h2Vel.current.clone().multiplyScalar(-GESTURE_CONFIG.SPRING_DAMPING);
      const accel = springForce.add(dampingForce);

      h2Vel.current.addScaledVector(accel, delta);
      h2Offset.current.addScaledVector(h2Vel.current, delta * 30);

      if (h2Offset.current.lengthSq() < 0.0005 && h2Vel.current.lengthSq() < 0.0005) {
        h2Offset.current.set(0, 0, 0);
        h2Vel.current.set(0, 0, 0);
      }
    }

    // Update positions
    if (h1MeshRef.current) {
      h1MeshRef.current.position.set(
        h1Nominal.x + h1Offset.current.x,
        h1Nominal.y + h1Offset.current.y,
        h1Nominal.z + h1Offset.current.z
      );
      const item = interactionEngine.getInteractableById('water_h1');
      if (item) h1MeshRef.current.getWorldPosition(item.worldPosition);
    }

    if (h2MeshRef.current) {
      h2MeshRef.current.position.set(
        h2Nominal.x + h2Offset.current.x,
        h2Nominal.y + h2Offset.current.y,
        h2Nominal.z + h2Offset.current.z
      );
      const item = interactionEngine.getInteractableById('water_h2');
      if (item) h2MeshRef.current.getWorldPosition(item.worldPosition);
    }

    if (oMeshRef.current) {
      const item = interactionEngine.getInteractableById('water_oxygen');
      if (item) oMeshRef.current.getWorldPosition(item.worldPosition);
    }

    // Update bond lines
    if (bondLine1Ref.current && h1MeshRef.current) {
      const posAttr = bondLine1Ref.current.geometry.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(0, 0, 0, 0);
      posAttr.setXYZ(1, h1MeshRef.current.position.x, h1MeshRef.current.position.y, h1MeshRef.current.position.z);
      posAttr.needsUpdate = true;
    }

    if (bondLine2Ref.current && h2MeshRef.current) {
      const posAttr = bondLine2Ref.current.geometry.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(0, 0, 0, 0);
      posAttr.setXYZ(1, h2MeshRef.current.position.x, h2MeshRef.current.position.y, h2MeshRef.current.position.z);
      posAttr.needsUpdate = true;
    }
  });

  // Reusable line meshes & GPU resources for bonds
  const { bondLine1, bondLine2, lineGeom1, lineGeom2, bondMat } = useMemo(() => {
    const g1 = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), h1Nominal]);
    const g2 = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), h2Nominal]);
    const mat = new THREE.LineBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.6 });
    return {
      lineGeom1: g1,
      lineGeom2: g2,
      bondMat: mat,
      bondLine1: new THREE.Line(g1, mat),
      bondLine2: new THREE.Line(g2, mat),
    };
  }, []);

  useEffect(() => {
    return () => {
      lineGeom1.dispose();
      lineGeom2.dispose();
      bondMat.dispose();
    };
  }, [lineGeom1, lineGeom2, bondMat]);

  return (
    <group ref={modelRef}>
      {/* Oxygen Atom (Red) */}
      <mesh ref={oMeshRef} position={[0, 0, 0]}>
        <sphereGeometry args={[0.55, 24, 24]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#b91c1c"
          emissiveIntensity={0.6}
          roughness={0.2}
          metalness={0.3}
        />
      </mesh>

      {/* Hydrogen Atom 1 (White) */}
      <mesh ref={h1MeshRef} position={h1Nominal}>
        <sphereGeometry args={[0.32, 20, 20]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#e2e8f0"
          emissiveIntensity={0.5}
          roughness={0.2}
          metalness={0.2}
        />
      </mesh>

      {/* Hydrogen Atom 2 (White) */}
      <mesh ref={h2MeshRef} position={h2Nominal}>
        <sphereGeometry args={[0.32, 20, 20]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#e2e8f0"
          emissiveIntensity={0.5}
          roughness={0.2}
          metalness={0.2}
        />
      </mesh>

      {/* Polar Covalent Bond Lines */}
      <primitive object={bondLine1} ref={bondLine1Ref} />
      <primitive object={bondLine2} ref={bondLine2Ref} />
    </group>
  );
};
