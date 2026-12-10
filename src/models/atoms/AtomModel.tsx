import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { ELEMENTS } from '../../data/elements';
import { SCENE_CONFIG } from '../../config/sceneConfig';
import { GESTURE_CONFIG } from '../../config/gestureConfig';
import { ModelInteractable } from '../types';
import { interactionEngine } from '../../interaction/interactionEngine';

// Pre-allocated temporary vectors to eliminate garbage collection
const _tempCurWorld = new THREE.Vector3();
const _tempTargetWorld = new THREE.Vector3();
const _tempTargetLocal = new THREE.Vector3();
const _tempLocalDelta = new THREE.Vector3();
const _tempSpringForce = new THREE.Vector3();
const _tempDampingForce = new THREE.Vector3();
const _tempAccel = new THREE.Vector3();

// Seeded random / deterministic packing on sphere for nucleus nucleons
function generateNucleonPositions(protons: number, neutrons: number, nucleonRadius: number): { pos: [number, number, number]; isProton: boolean }[] {
  const total = protons + neutrons;
  const items: { pos: [number, number, number]; isProton: boolean }[] = [];

  // Determine proton/neutron sequence
  const types: boolean[] = [];
  let p = protons;
  let n = neutrons;
  while (p > 0 || n > 0) {
    if (p > 0) { types.push(true); p--; }
    if (n > 0) { types.push(false); n--; }
  }

  if (total === 1) {
    return [{ pos: [0, 0, 0], isProton: types[0] ?? true }];
  }

  // Fibonacci sphere cluster
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  const clusterRadius = Math.max(nucleonRadius * 1.5, Math.pow(total, 1 / 3) * nucleonRadius * 0.9);

  for (let i = 0; i < total; i++) {
    const theta = 2 * Math.PI * i / goldenRatio;
    const phi = Math.acos(1 - 2 * (i + 0.5) / total);
    // Add subtle variation to layer nucleons inside
    const r = clusterRadius * (0.6 + 0.4 * ((i % 3) / 2));

    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.sin(phi) * Math.sin(theta);
    const z = r * Math.cos(phi);

    items.push({ pos: [x, y, z], isProton: types[i] });
  }

  return items;
}

export interface ElectronState {
  id: string;
  shellIndex: number;
  electronIndex: number;
  shellRadius: number;
  orbitAngle: number;
  meshRef: React.RefObject<THREE.Mesh>;
  dragOffset: THREE.Vector3;
  velocity: THREE.Vector3;
  isDragging: boolean;
}

export const AtomModel: React.FC<{
  modelRef: React.RefObject<THREE.Group>;
  onInteractablesReady?: (interactables: ModelInteractable[]) => void;
}> = ({ modelRef, onInteractablesReady }) => {
  const selectedElementKey = useAppStore((state) => state.selectedElementKey);
  const element = ELEMENTS[selectedElementKey] || ELEMENTS['C'];

  const nucleusGroupRef = useRef<THREE.Group>(null);
  const orbitGroupRef = useRef<THREE.Group>(null);

  // Generate nucleons
  const nucleons = useMemo(() => {
    return generateNucleonPositions(element.protons, element.neutrons, SCENE_CONFIG.ATOM.NUCLEON_RADIUS);
  }, [element.protons, element.neutrons]);

  // Compute shells, electron distribution, and cached orbit line meshes
  const shellsData = useMemo(() => {
    return element.shells.map((count, sIdx) => {
      const radius = SCENE_CONFIG.ATOM.BASE_SHELL_RADIUS + sIdx * SCENE_CONFIG.ATOM.SHELL_SPACING;
      const speed = (SCENE_CONFIG.ATOM.ORBIT_SPEED_BASE / Math.sqrt(sIdx + 1));
      const points: THREE.Vector3[] = [];
      const segments = 64;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(theta) * radius, Math.sin(theta) * radius, 0));
      }
      const ringGeometry = new THREE.BufferGeometry().setFromPoints(points);
      const ringMaterial = new THREE.LineBasicMaterial({
        color: SCENE_CONFIG.ATOM.ORBIT_LINE_COLOR,
        transparent: true,
        opacity: SCENE_CONFIG.ATOM.ORBIT_LINE_OPACITY,
      });
      const lineMesh = new THREE.Line(ringGeometry, ringMaterial);

      return {
        shellIndex: sIdx,
        count,
        radius,
        speed,
        ringGeometry,
        ringMaterial,
        lineMesh,
        tiltX: (sIdx * 0.45) % Math.PI,
        tiltY: (sIdx * 0.35) % Math.PI,
      };
    });
  }, [element.shells]);

  // Dispose Three.js ring geometries/materials when element shells change or unmount
  useEffect(() => {
    return () => {
      shellsData.forEach((shell) => {
        shell.ringGeometry.dispose();
        shell.ringMaterial.dispose();
      });
    };
  }, [shellsData]);

  // Dynamic electron states computed synchronously with shellsData so renders stay exact
  const electrons = useMemo<ElectronState[]>(() => {
    const list: ElectronState[] = [];
    shellsData.forEach((shell) => {
      for (let i = 0; i < shell.count; i++) {
        list.push({
          id: `electron_${shell.shellIndex}_${i}`,
          shellIndex: shell.shellIndex,
          electronIndex: i,
          shellRadius: shell.radius,
          orbitAngle: (i / shell.count) * Math.PI * 2,
          meshRef: React.createRef<THREE.Mesh>(),
          dragOffset: new THREE.Vector3(),
          velocity: new THREE.Vector3(),
          isDragging: false,
        });
      }
    });
    return list;
  }, [shellsData]);

  const electronsRef = useRef<ElectronState[]>(electrons);
  electronsRef.current = electrons;

  // Register interactables with interactionEngine
  useEffect(() => {
    const list = electrons;
    const interactables: ModelInteractable[] = [
      {
        id: 'nucleus',
        worldPosition: new THREE.Vector3(0, 0, 0),
        radius: 1.0,
        screenRadiusPx: 85,
        info: {
          id: 'nucleus',
          type: 'nucleus',
          elementKey: element.symbol,
          title: `${element.name} (${element.symbol}) Nucleus`,
          description: `Z = ${element.atomicNumber} (${element.protons} Protons, ${element.neutrons} Neutrons). Mass: ${element.atomicMass} u. ${element.blurb}`,
        },
      },
    ];

    list.forEach((el) => {
      const shell = shellsData[el.shellIndex];
      const initialNominal = new THREE.Vector3(
        Math.cos(el.orbitAngle) * (shell?.radius ?? 1.5),
        Math.sin(el.orbitAngle) * (shell?.radius ?? 1.5),
        0
      );
      if (shell) {
        initialNominal.applyEuler(new THREE.Euler(shell.tiltX, shell.tiltY, 0));
      }

      interactables.push({
        id: el.id,
        worldPosition: initialNominal,
        radius: 0.45,
        screenRadiusPx: 85, // Generous 85px interactive radius for effortless catching
        info: {
          id: el.id,
          type: 'electron',
          elementKey: element.symbol,
          shellIndex: el.shellIndex,
          electronIndex: el.electronIndex,
          charge: '-1 e',
          title: `Electron [Shell ${el.shellIndex + 1}]`,
          description: `Elementary particle with negative elementary charge (-1 e). Bound in principal energy level n = ${el.shellIndex + 1} of ${element.name} (${element.symbol}).`,
        },
        onDrag: (worldDelta: THREE.Vector3, targetWorldPos?: THREE.Vector3) => {
          if (!el.isDragging) {
            el.isDragging = true;
            el.velocity.set(0, 0, 0);
          }
          // Direct 3D tracking: project target world position directly into shell group local coordinates
          const mesh = el.meshRef.current;
          const parent = mesh?.parent;
          if (mesh && parent) {
            parent.updateWorldMatrix(true, false);
            if (targetWorldPos) {
              _tempTargetLocal.copy(targetWorldPos);
              parent.worldToLocal(_tempTargetLocal);
              const nominalX = Math.cos(el.orbitAngle) * (shellsData[el.shellIndex]?.radius ?? 1.5);
              const nominalY = Math.sin(el.orbitAngle) * (shellsData[el.shellIndex]?.radius ?? 1.5);
              el.dragOffset.set(
                _tempTargetLocal.x - nominalX,
                _tempTargetLocal.y - nominalY,
                _tempTargetLocal.z
              );
            } else {
              mesh.getWorldPosition(_tempCurWorld);
              _tempTargetWorld.copy(_tempCurWorld).add(worldDelta);
              parent.worldToLocal(_tempTargetWorld);
              parent.worldToLocal(_tempCurWorld);
              _tempLocalDelta.subVectors(_tempTargetWorld, _tempCurWorld);
              el.dragOffset.add(_tempLocalDelta);
            }
          } else {
            el.dragOffset.add(worldDelta);
          }
        },
        onRelease: () => {
          el.isDragging = false;
          el.velocity.set(0, 0, 0);
        },
      });
    });

    interactionEngine.setInteractables(interactables);
    if (onInteractablesReady) onInteractablesReady(interactables);
  }, [electrons, shellsData, element, onInteractablesReady]);

  // Frame animation loop: orbits + magnetic deceleration on hover + spring return physics
  useFrame((state, delta) => {
    const elapsed = state.clock.getElapsedTime();

    // Gentle nucleus rotation
    if (nucleusGroupRef.current) {
      nucleusGroupRef.current.rotation.y = elapsed * 0.15;
      nucleusGroupRef.current.rotation.x = elapsed * 0.1;
    }

    const hoveredId = interactionEngine.hoveredId;
    const lockedId = interactionEngine.lockedId;
    const grabbedId = interactionEngine.grabbedId;

    // Update electron positions
    electronsRef.current.forEach((el) => {
      const shell = shellsData[el.shellIndex];
      if (!shell) return;

      const isFocused = el.id === hoveredId || el.id === lockedId || el.id === grabbedId;

      if (el.isDragging) {
        // While dragging: orbital angle is frozen; position follows user hand
        el.velocity.set(0, 0, 0);
      } else {
        // When not dragging:
        // Focused electron decelerates to 5% speed so the reticle stays locked onto it effortlessly!
        const speedMultiplier = isFocused ? 0.05 : 1.0;
        el.orbitAngle += delta * shell.speed * speedMultiplier;

        // Apply damped harmonic spring return to orbit if released from drag
        if (el.dragOffset.lengthSq() > 0.0001 || el.velocity.lengthSq() > 0.0001) {
          _tempSpringForce.copy(el.dragOffset).multiplyScalar(-GESTURE_CONFIG.SPRING_STIFFNESS * 60);
          _tempDampingForce.copy(el.velocity).multiplyScalar(-GESTURE_CONFIG.SPRING_DAMPING);
          _tempAccel.addVectors(_tempSpringForce, _tempDampingForce);

          el.velocity.addScaledVector(_tempAccel, delta);
          el.dragOffset.addScaledVector(el.velocity, delta * 30);

          if (el.dragOffset.lengthSq() < 0.0005 && el.velocity.lengthSq() < 0.0005) {
            el.dragOffset.set(0, 0, 0);
            el.velocity.set(0, 0, 0);
          }
        }
      }

      if (el.meshRef.current) {
        const nominalX = Math.cos(el.orbitAngle) * shell.radius;
        const nominalY = Math.sin(el.orbitAngle) * shell.radius;

        // Final position = nominal orbit position + dragged spring offset
        el.meshRef.current.position.set(
          nominalX + el.dragOffset.x,
          nominalY + el.dragOffset.y,
          el.dragOffset.z
        );

        // Update interactable world position for hit testing
        const interactable = interactionEngine.getInteractableById(el.id);
        if (interactable) {
          el.meshRef.current.getWorldPosition(interactable.worldPosition);
        }
      }
    });

    // Update nucleus world position
    if (nucleusGroupRef.current) {
      const nuc = interactionEngine.getInteractableById('nucleus');
      if (nuc) {
        nucleusGroupRef.current.getWorldPosition(nuc.worldPosition);
      }
    }
  });

  return (
    <group ref={modelRef}>
      {/* 1. Nucleus Cluster */}
      <group ref={nucleusGroupRef}>
        {nucleons.map((n, idx) => (
          <mesh key={idx} position={n.pos}>
            <sphereGeometry args={[SCENE_CONFIG.ATOM.NUCLEON_RADIUS, 16, 16]} />
            <meshStandardMaterial
              color={n.isProton ? SCENE_CONFIG.ATOM.PROTON_COLOR : SCENE_CONFIG.ATOM.NEUTRON_COLOR}
              emissive={n.isProton ? SCENE_CONFIG.ATOM.PROTON_COLOR : SCENE_CONFIG.ATOM.NEUTRON_COLOR}
              emissiveIntensity={0.65}
              roughness={0.2}
              metalness={0.4}
            />
          </mesh>
        ))}

        {/* Nucleus subtle glow aura */}
        <mesh>
          <sphereGeometry args={[Math.max(0.4, nucleons.length * 0.035), 16, 16]} />
          <meshBasicMaterial
            color="#00f0ff"
            transparent
            opacity={0.12}
            wireframe
          />
        </mesh>
      </group>

      {/* 2. Electron Shells & Orbiting Electrons */}
      <group ref={orbitGroupRef}>
        {shellsData.map((shell) => (
          <group
            key={shell.shellIndex}
            rotation={[shell.tiltX, shell.tiltY, 0]}
          >
            {/* Thin glowing orbit ring line */}
            <primitive object={shell.lineMesh} />

            {/* Orbiting electrons */}
            {electrons
              .filter((e) => e.shellIndex === shell.shellIndex)
              .map((el) => (
                <mesh key={el.id} ref={el.meshRef}>
                  <sphereGeometry args={[SCENE_CONFIG.ATOM.ELECTRON_RADIUS, 16, 16]} />
                  <meshStandardMaterial
                    color={SCENE_CONFIG.ATOM.ELECTRON_COLOR}
                    emissive={SCENE_CONFIG.ATOM.ELECTRON_COLOR}
                    emissiveIntensity={1.2}
                    roughness={0.1}
                    metalness={0.6}
                  />
                  {/* Subtle outer halo */}
                  <mesh scale={1.8}>
                    <sphereGeometry args={[SCENE_CONFIG.ATOM.ELECTRON_RADIUS, 8, 8]} />
                    <meshBasicMaterial
                      color="#ffffff"
                      transparent
                      opacity={0.35}
                    />
                  </mesh>
                </mesh>
              ))}
          </group>
        ))}
      </group>
    </group>
  );
};
