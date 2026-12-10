import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { interactionEngine } from '../src/interaction/interactionEngine';
import { unprojectToCameraPlane, worldToScreen } from '../src/interaction/coordinateMapping';
import { useAppStore } from '../src/store/useAppStore';

describe('Mouse exploration mode & camera-plane unprojection', () => {
  beforeEach(() => {
    useAppStore.getState().setCameraStatus('mouse');
    useAppStore.getState().setSelectedPartInfo(null);
    interactionEngine.resetTransform();
  });

  it('unprojects accurately onto a camera-facing plane even when camera is orbited to the side', () => {
    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    camera.position.set(10, 0, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const anchor = new THREE.Vector3(1.5, 2.0, -1.0);
    const screen = worldToScreen(anchor, camera, 1280, 720);
    const ndcX = (screen.x / 1280) * 2 - 1;
    const ndcY = -(screen.y / 720) * 2 + 1;

    const result = unprojectToCameraPlane(ndcX, ndcY, camera, anchor);
    expect(result.x).toBeCloseTo(anchor.x, 2);
    expect(result.y).toBeCloseTo(anchor.y, 2);
    expect(result.z).toBeCloseTo(anchor.z, 2);
  });

  it('allows hovering, clicking, dragging, and releasing an electron in mouse mode', () => {
    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 8.5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    let draggedPos: THREE.Vector3 | null = null;
    let released = false;

    const electronPos = new THREE.Vector3(2, 0, 0);
    interactionEngine.setInteractables([
      {
        id: 'electron_0_0',
        worldPosition: electronPos,
        radius: 0.45,
        screenRadiusPx: 85,
        info: {
          id: 'electron_0_0',
          type: 'electron',
          elementKey: 'C',
          shellIndex: 0,
          electronIndex: 0,
          charge: '-1 e',
          title: 'Electron [Shell 1]',
          description: 'Test electron',
        },
        onDrag: (_delta, targetWorld) => {
          draggedPos = targetWorld ? targetWorld.clone() : null;
        },
        onRelease: () => {
          released = true;
        },
      },
    ]);

    // First frame builds screen projection cache
    interactionEngine.update(camera, 1280, 720, 0.016);

    const screenPos = worldToScreen(electronPos, camera, 1280, 720);

    // Click in empty space -> should NOT start particle drag (leaves OrbitControls free)
    expect(interactionEngine.beginMouseDrag(50, 50)).toBe(false);

    // Click on electron -> starts drag and populates InfoPanel
    expect(interactionEngine.beginMouseDrag(screenPos.x, screenPos.y)).toBe(true);
    expect(interactionEngine.grabbedId).toBe('electron_0_0');
    expect(useAppStore.getState().selectedPartInfo?.id).toBe('electron_0_0');

    // Move mouse 100px right while holding drag
    interactionEngine.setMouseCursor(screenPos.x + 100, screenPos.y);
    interactionEngine.update(camera, 1280, 720, 0.016);
    expect(draggedPos).not.toBeNull();
    expect(draggedPos!.x).toBeGreaterThan(electronPos.x);

    // Release drag -> calls onRelease cleanly
    interactionEngine.endMouseDrag();
    expect(released).toBe(true);
    expect(interactionEngine.grabbedId).toBeNull();
  });
});
