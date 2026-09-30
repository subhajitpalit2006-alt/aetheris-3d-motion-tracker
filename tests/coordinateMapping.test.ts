import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { screenToNDC, unprojectToWorldPlane, worldToScreen } from '../src/interaction/coordinateMapping';

describe('coordinateMapping', () => {
  it('converts screen pixels to normalized device coordinates (NDC)', () => {
    // Screen center (960, 540) on 1920x1080 -> NDC (0, 0)
    const center = screenToNDC(960, 540, 1920, 1080);
    expect(center.x).toBeCloseTo(0);
    expect(center.y).toBeCloseTo(0);

    // Top-left (0, 0) -> NDC (-1, 1)
    const topLeft = screenToNDC(0, 0, 1920, 1080);
    expect(topLeft.x).toBeCloseTo(-1);
    expect(topLeft.y).toBeCloseTo(1);

    // Bottom-right (1920, 1080) -> NDC (1, -1)
    const bottomRight = screenToNDC(1920, 1080, 1920, 1080);
    expect(bottomRight.x).toBeCloseTo(1);
    expect(bottomRight.y).toBeCloseTo(-1);
  });

  it('unprojects center NDC through perspective camera onto Z=0 plane', () => {
    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const world = unprojectToWorldPlane(0, 0, camera, 0);
    expect(world.x).toBeCloseTo(0);
    expect(world.y).toBeCloseTo(0);
    expect(world.z).toBeCloseTo(0);
  });

  it('correctly round-trips world to screen and back', () => {
    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const screenWidth = 1920;
    const screenHeight = 1080;

    const originalWorld = new THREE.Vector3(2, 1.5, 0);
    const screen = worldToScreen(originalWorld, camera, screenWidth, screenHeight);

    const ndc = screenToNDC(screen.x, screen.y, screenWidth, screenHeight);
    const roundTrippedWorld = unprojectToWorldPlane(ndc.x, ndc.y, camera, 0);

    expect(roundTrippedWorld.x).toBeCloseTo(originalWorld.x, 2);
    expect(roundTrippedWorld.y).toBeCloseTo(originalWorld.y, 2);
    expect(roundTrippedWorld.z).toBeCloseTo(originalWorld.z, 2);
  });
});
