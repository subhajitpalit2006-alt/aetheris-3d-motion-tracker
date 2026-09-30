import { describe, it, expect } from 'vitest';
import {
  distance3D,
  distance2D,
  calculateReferenceScale,
  calculatePinchRatio,
  calculateFistCurlRatio,
  isFingerExtended,
  projectNormalizedToScreen,
} from '../src/gestures/geometry';
import { Landmark3D } from '../src/gestures/types';

describe('geometry math utilities', () => {
  it('computes 2D and 3D Euclidean distances accurately', () => {
    expect(distance2D(0, 0, 3, 4)).toBeCloseTo(5.0);
    expect(distance3D({ x: 0, y: 0, z: 0 }, { x: 1, y: 2, z: 2 })).toBeCloseTo(3.0);
  });

  it('computes scale-invariant reference distance between wrist and middle MCP', () => {
    const landmarks: Landmark3D[] = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
    landmarks[0] = { x: 0.5, y: 0.8, z: 0 };
    landmarks[9] = { x: 0.5, y: 0.5, z: 0 }; // distance = 0.3

    const ref = calculateReferenceScale(landmarks);
    expect(ref).toBeCloseTo(0.3);
  });

  it('calculates pinch ratio correctly based on reference scale', () => {
    const landmarks: Landmark3D[] = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
    // Thumb tip (4) and Index tip (8)
    landmarks[4] = { x: 0.45, y: 0.3, z: 0 };
    landmarks[8] = { x: 0.48, y: 0.3, z: 0 }; // distance = 0.03
    const refScale = 0.3; // ratio = 0.03 / 0.3 = 0.1

    const ratio = calculatePinchRatio(landmarks, refScale);
    expect(ratio).toBeCloseTo(0.1);
  });

  it('calculates fist curl ratio correctly', () => {
    const landmarks: Landmark3D[] = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
    // In a fist, tips (8, 12, 16, 20) are very close to MCPs (5, 9, 13, 17)
    landmarks[5] = { x: 0.4, y: 0.5, z: 0 };
    landmarks[8] = { x: 0.4, y: 0.52, z: 0 }; // distance = 0.02
    landmarks[9] = { x: 0.5, y: 0.5, z: 0 };
    landmarks[12] = { x: 0.5, y: 0.52, z: 0 };
    landmarks[13] = { x: 0.6, y: 0.5, z: 0 };
    landmarks[16] = { x: 0.6, y: 0.52, z: 0 };
    landmarks[17] = { x: 0.7, y: 0.5, z: 0 };
    landmarks[20] = { x: 0.7, y: 0.52, z: 0 };

    const refScale = 0.3;
    const curl = calculateFistCurlRatio(landmarks, refScale);
    expect(curl).toBeCloseTo(0.02 / 0.3);
  });

  it('detects extended vs curled fingers accurately', () => {
    const landmarks: Landmark3D[] = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
    landmarks[0] = { x: 0.5, y: 0.8, z: 0 }; // wrist
    landmarks[5] = { x: 0.5, y: 0.5, z: 0 }; // index MCP
    landmarks[8] = { x: 0.5, y: 0.2, z: 0 }; // index Tip (extended high above MCP)

    const refScale = 0.3;
    expect(isFingerExtended(8, 5, landmarks, refScale)).toBe(true);

    // Now curl the finger
    landmarks[8] = { x: 0.5, y: 0.55, z: 0 };
    expect(isFingerExtended(8, 5, landmarks, refScale)).toBe(false);
  });

  it('projects normalized camera coords to mirrored screen space', () => {
    const screenWidth = 1920;
    const screenHeight = 1080;

    // Center point
    const center = projectNormalizedToScreen(0.5, 0.5, screenWidth, screenHeight, true);
    expect(center.x).toBe(960);
    expect(center.y).toBe(540);

    // Left in camera (normX = 0.2) should map to Right in screen mirror (normX = 0.8 -> 1536)
    const mirrored = projectNormalizedToScreen(0.2, 0.5, screenWidth, screenHeight, true);
    expect(mirrored.x).toBe(1536);
  });
});
