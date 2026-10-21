import { describe, it, expect, beforeEach } from 'vitest';
import { landmarkStore, RawHandDetection } from '../src/tracking/landmarkStore';
import { Landmark3D } from '../src/gestures/types';

function createDummyLandmarks(baseX: number, baseY: number): Landmark3D[] {
  return Array.from({ length: 21 }, (_, i) => ({
    x: baseX + i * 0.001,
    y: baseY + i * 0.001,
    z: 0.01,
  }));
}

describe('LandmarkStore Multi-Hand Continuity', () => {
  beforeEach(() => {
    landmarkStore.reset();
  });

  it('maintains stable hand slot assignment when detection array order inverts', () => {
    const handLeft: RawHandDetection = {
      handedness: 'Left',
      landmarks: createDummyLandmarks(0.2, 0.5),
      confidence: 0.9,
    };
    const handRight: RawHandDetection = {
      handedness: 'Right',
      landmarks: createDummyLandmarks(0.8, 0.5),
      confidence: 0.9,
    };

    // Frame 1: MediaPipe passes [Right, Left]
    landmarkStore.updateDetections([handRight, handLeft], 1000);

    expect(landmarkStore.activeHandCount).toBe(2);
    expect(landmarkStore.hands[0].handedness).toBe('Right');
    expect(landmarkStore.hands[1].handedness).toBe('Left');
    expect(landmarkStore.hands[0].poseResult.confidence).toBe(0.9);
    expect(landmarkStore.hands[1].poseResult.confidence).toBe(0.9);
    expect(landmarkStore.hands[0].smoothedLandmarks[0].x).toBeCloseTo(0.8, 1);
    expect(landmarkStore.hands[1].smoothedLandmarks[0].x).toBeCloseTo(0.2, 1);

    // Frame 2: MediaPipe detection order inverts to [Left, Right]
    const handLeftMoved: RawHandDetection = {
      handedness: 'Left',
      landmarks: createDummyLandmarks(0.21, 0.5),
      confidence: 0.9,
    };
    const handRightMoved: RawHandDetection = {
      handedness: 'Right',
      landmarks: createDummyLandmarks(0.79, 0.5),
      confidence: 0.9,
    };

    landmarkStore.updateDetections([handLeftMoved, handRightMoved], 1033);

    // Hands MUST remain in their original slots without flipping
    expect(landmarkStore.hands[0].handedness).toBe('Right');
    expect(landmarkStore.hands[1].handedness).toBe('Left');
    expect(landmarkStore.hands[0].smoothedLandmarks[0].x).toBeCloseTo(0.79, 1);
    expect(landmarkStore.hands[1].smoothedLandmarks[0].x).toBeCloseTo(0.21, 1);
  });

  it('keeps surviving hand in slot 1 when slot 0 drops out momentarily', () => {
    const hand0: RawHandDetection = {
      handedness: 'Right',
      landmarks: createDummyLandmarks(0.75, 0.5),
      confidence: 0.9,
    };
    const hand1: RawHandDetection = {
      handedness: 'Left',
      landmarks: createDummyLandmarks(0.25, 0.5),
      confidence: 0.9,
    };

    landmarkStore.updateDetections([hand0, hand1], 1000);
    expect(landmarkStore.hands[0].handedness).toBe('Right');
    expect(landmarkStore.hands[1].handedness).toBe('Left');

    // Hand 0 is momentarily occluded, so only Hand 1 is detected
    const hand1FollowUp: RawHandDetection = {
      handedness: 'Left',
      landmarks: createDummyLandmarks(0.26, 0.5),
      confidence: 0.9,
    };

    landmarkStore.updateDetections([hand1FollowUp], 1033);

    // Hand 1 should stay assigned to Slot 1, and not steal Slot 0
    expect(landmarkStore.hands[1].handedness).toBe('Left');
    expect(landmarkStore.hands[1].smoothedLandmarks[0].x).toBeCloseTo(0.26, 1);
    expect(landmarkStore.hands[1].poseResult.confidence).toBe(0.9);
    expect(landmarkStore.hands[0].poseResult.confidence).toBe(0);
  });

  it('assigns single cold Left hand detection directly to slot 1', () => {
    const handLeft: RawHandDetection = {
      handedness: 'Left',
      landmarks: createDummyLandmarks(0.2, 0.5),
      confidence: 0.9,
    };
    landmarkStore.updateDetections([handLeft], 1000);

    expect(landmarkStore.activeHandCount).toBe(1);
    expect(landmarkStore.hands[1].handedness).toBe('Left');
    expect(landmarkStore.hands[1].poseResult.confidence).toBe(0.9);
    expect(landmarkStore.hands[0].poseResult.confidence).toBe(0);
  });
});
