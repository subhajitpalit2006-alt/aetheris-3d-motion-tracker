import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { ELEMENTS } from '../../data/elements';
import { SCENE_CONFIG } from '../../config/sceneConfig';
import { GESTURE_CONFIG } from '../../config/gestureConfig';
import { ModelInteractable } from '../types';
import { interactionEngine } from '../../interaction/interactionEngine';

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
  baseAngle: number;
  meshRef: React.RefObject<THREE.Mesh>;
  dragOffset: THREE.Vector3;
  dragFrozenNominal: THREE.Vector3;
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

  // Compute shells and electron distribution
  const shellsData = useMemo(() => {
    return element.shells.map((count, sIdx) => {
      const radius = SCENE_CONFIG.ATOM.BASE_SHELL_RADIUS + sIdx * SCENE_CONFIG.ATOM.SHELL_SPACING;
      const speed = (SCENE_CONFIG.ATOM.ORBIT_SPEED_BASE / Math.sqrt(sIdx + 1));
      // Ring geometry
      const points: THREE.Vector3[] = [];
      const segments = 64;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(theta) * radius, Math.sin(theta) * radius, 0));
      }
      const ringGeometry = new THREE.BufferGeometry().setFromPoints(points);

      return {
        shellIndex: sIdx,
        count,
        radius,
        speed,
        ringGeometry,
        tiltX: (sIdx * 0.45) % Math.PI,
        tiltY: (sIdx * 0.35) % Math.PI,
      };
    });
  }, [element.shells]);

  // Dynamic electron states with spring physics
  const electronsRef = useRef<ElectronState[]>([]);

  // Setup electron references
  useEffect(() => {
    const list: ElectronState[] = [];
    shellsData.forEach((shell) => {
      for (let i = 0; i < shell.count; i++) {
        list.push({
          id: `electron_${shell.shellIndex}_${i}`,
          shellIndex: shell.shellIndex,
          electronIndex: i,
          shellRadius: shell.radius,
          baseAngle: (i / shell.count) * Math.PI * 2,
          meshRef: React.createRef<THREE.Mesh>(),
          dragOffset: new THREE.Vector3(),
          dragFrozenNominal: new THREE.Vector3(),
          velocity: new THREE.Vector3(),
          isDragging: false,
        });
      }
    });
    electronsRef.current = list;

    // Register interactables with interactionEngine
    const interactables: ModelInteractable[] = [
      {
        id: 'nucleus',
        worldPosition: new THREE.Vector3(0, 0, 0),
        radius: 1.0,
        screenRadiusPx: 75,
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
      interactables.push({
        id: el.id,
        worldPosition: new THREE.Vector3(),
        radius: 0.35,
        screenRadiusPx: 45,
        info: {
          id: el.id,
          type: 'electron',
          elementKey: element.symbol,
          shellIndex: el.shellIndex,
          electronIndex: el.electronIndex,
          charge: '-1 e',
          title: `Electron [Shell ${el.shellIndex + 1}]`,
          description: `Elementary particle with negative charge (-1 e). Bound to ${element.symbol} nucleus by electromagnetic force.`,
        },
        onDrag: (worldDelta: THREE.Vector3) => {
          if (!el.isDragging) {
            el.isDragging = true;
            el.velocity.set(0, 0, 0);
          }
          // Transform world delta into shell group local coordinate space
          const mesh = el.meshRef.current;
          const parent = mesh?.parent;
          if (mesh && parent) {
            const curWorld = new THREE.Vector3();
            mesh.getWorldPosition(curWorld);
            const targetWorld = curWorld.clone().add(worldDelta);
            const localTarget = parent.worldToLocal(targetWorld);
            const localCur = parent.worldToLocal(curWorld);
            const localDelta = localTarget.sub(localCur);
            el.dragOffset.add(localDelta);
          } else {
            el.dragOffset.add(worldDelta);
          }
        },
        onRelease: () => {
          el.isDragging = false;
        },
      });
    });

    interactionEngine.setInteractables(interactables);
    if (onInteractablesReady) onInteractablesReady(interactables);
  }, [shellsData, element, onInteractablesReady]);

  // Frame animation loop: orbits + spring return physics
  useFrame((state, delta) => {
    const elapsed = state.clock.getElapsedTime();

    // Gentle nucleus rotation
    if (nucleusGroupRef.current) {
      nucleusGroupRef.current.rotation.y = elapsed * 0.15;
      nucleusGroupRef.current.rotation.x = elapsed * 0.1;
    }

    // Update electron positions
    electronsRef.current.forEach((el) => {
      const shell = shellsData[el.shellIndex];
      if (!shell) return;

      const currentAngle = el.baseAngle + elapsed * shell.speed;
      const nominalX = Math.cos(currentAngle) * shell.radius;
      const nominalY = Math.sin(currentAngle) * shell.radius;
      const nominalZ = 0;

      if (el.isDragging) {
        // While dragging: keep nominal stationary at the initial grasp angle so particle doesn't drift
        // Position follows hand directly via dragOffset
      } else {
        // When not dragging: update frozen reference position to current orbit position
        // If transitioning from dragged to released, adjust dragOffset seamlessly
        if (el.dragFrozenNominal.lengthSq() > 0) {
          const shiftX = el.dragFrozenNominal.x - nominalX;
          const shiftY = el.dragFrozenNominal.y - nominalY;
          el.dragOffset.x += shiftX;
          el.dragOffset.y += shiftY;
        }
        el.dragFrozenNominal.set(nominalX, nominalY, nominalZ);

        // Apply damped spring physics return to orbit
        if (el.dragOffset.lengthSq() > 0.0001 || el.velocity.lengthSq() > 0.0001) {
          // Damped harmonic oscillator: F = -k * x - c * v
          const springForce = el.dragOffset.clone().multiplyScalar(-GESTURE_CONFIG.SPRING_STIFFNESS * 60);
          const dampingForce = el.velocity.clone().multiplyScalar(-GESTURE_CONFIG.SPRING_DAMPING);
          const accel = springForce.add(dampingForce);

          el.velocity.addScaledVector(accel, delta);
          el.dragOffset.addScaledVector(el.velocity, delta * 30);

          if (el.dragOffset.lengthSq() < 0.0005 && el.velocity.lengthSq() < 0.0005) {
            el.dragOffset.set(0, 0, 0);
            el.velocity.set(0, 0, 0);
          }
        }
      }

      if (el.meshRef.current) {
        // Final position = nominal orbit position + dragged spring offset
        el.meshRef.current.position.set(
          el.dragFrozenNominal.x + el.dragOffset.x,
          el.dragFrozenNominal.y + el.dragOffset.y,
          el.dragFrozenNominal.z + el.dragOffset.z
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
        {shellsData.map((shell) => {
          const lineMesh = new THREE.Line(
            shell.ringGeometry,
            new THREE.LineBasicMaterial({
              color: SCENE_CONFIG.ATOM.ORBIT_LINE_COLOR,
              transparent: true,
              opacity: SCENE_CONFIG.ATOM.ORBIT_LINE_OPACITY,
            })
          );

          return (
            <group
              key={shell.shellIndex}
              rotation={[shell.tiltX, shell.tiltY, 0]}
            >
              {/* Thin glowing orbit ring line */}
              <primitive object={lineMesh} />

              {/* Orbiting electrons */}
              {electronsRef.current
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
          );
        })}
      </group>
    </group>
  );
};
