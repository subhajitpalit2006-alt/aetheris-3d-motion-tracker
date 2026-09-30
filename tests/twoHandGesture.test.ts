import { describe, it, expect } from 'vitest';
import { TwoHandGestureTracker } from '../src/gestures/twoHandGesture';
import { GESTURE_CONFIG } from '../src/config/gestureConfig';

describe('TwoHandGestureTracker', () => {
  it('activates scaling when both hands are pinching and calculates scale ratio correctly', () => {
    const tracker = new TwoHandGestureTracker();

    const hand0 = { x: 200, y: 300 };
    const hand1 = { x: 400, y: 300 }; // initial distance = 200 px

    const res1 = tracker.update(true, hand0, true, hand1, 1.0, 33);
    expect(res1.isScaling).toBe(true);
    expect(res1.scale).toBeCloseTo(1.0);

    // Now hands move apart to distance = 300 px (ratio = 300 / 200 = 1.5)
    const hand1Moved = { x: 500, y: 300 };
    const res2 = tracker.update(true, hand0, true, hand1Moved, 1.0, 33);
    expect(res2.isScaling).toBe(true);
    expect(res2.scale).toBeCloseTo(1.5);
    expect(res2.ratio).toBeCloseTo(1.5);
  });

  it('clamps model scale within [MIN_SCALE, MAX_SCALE]', () => {
    const tracker = new TwoHandGestureTracker();
    const hand0 = { x: 200, y: 300 };
    const hand1 = { x: 400, y: 300 }; // initial distance = 200 px

    tracker.update(true, hand0, true, hand1, 1.0, 33);

    // Expand enormously (distance = 2000 px, ratio = 10)
    const handFar = { x: 2200, y: 300 };
    const resMax = tracker.update(true, hand0, true, handFar, 1.0, 33);
    expect(resMax.scale).toBe(GESTURE_CONFIG.MAX_SCALE);

    // Contract extremely (distance = 20 px, ratio = 0.1)
    const handClose = { x: 220, y: 300 };
    const resMin = tracker.update(true, hand0, true, handClose, 1.0, 33);
    expect(resMin.scale).toBe(GESTURE_CONFIG.MIN_SCALE);
  });

  it('triggers cooldown when either hand releases', () => {
    const tracker = new TwoHandGestureTracker();
    const hand0 = { x: 200, y: 300 };
    const hand1 = { x: 400, y: 300 };

    tracker.update(true, hand0, true, hand1, 1.0, 33);
    expect(tracker.active).toBe(true);

    // Hand 1 releases pinch
    const resRelease = tracker.update(true, hand0, false, hand1, 1.0, 33);
    expect(resRelease.isScaling).toBe(false);
    expect(resRelease.isCoolingDown).toBe(true);
    expect(tracker.coolingDown).toBe(true);

    // Advancing past cooldown
    const resAfterCooldown = tracker.update(false, hand0, false, hand1, 1.0, GESTURE_CONFIG.TWO_HAND_PINCH_COOLDOWN_MS + 10);
    expect(resAfterCooldown.isCoolingDown).toBe(false);
    expect(tracker.coolingDown).toBe(false);
  });
});
