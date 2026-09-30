import { describe, it, expect } from 'vitest';
import { classifyHandPose } from '../src/gestures/handPose';
import { Landmark3D } from '../src/gestures/types';

function createBaseHand(refScale = 0.3): Landmark3D[] {
  const landmarks: Landmark3D[] = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  landmarks[0] = { x: 0.5, y: 0.8, z: 0 }; // Wrist
  landmarks[9] = { x: 0.5, y: 0.8 - refScale, z: 0 }; // Middle MCP
  return landmarks;
}

describe('handPose classifier', () => {
  it('correctly classifies a POINT gesture', () => {
    const hand = createBaseHand();
    // Index MCP (5) and extended tip (8)
    hand[5] = { x: 0.45, y: 0.55, z: 0 };
    hand[8] = { x: 0.45, y: 0.25, z: 0 }; // Extended!

    // Middle (9, 12), Ring (13, 16), Pinky (17, 20) are curled close to MCP
    hand[12] = { x: 0.5, y: 0.53, z: 0 };
    hand[16] = { x: 0.55, y: 0.53, z: 0 };
    hand[20] = { x: 0.6, y: 0.53, z: 0 };

    // Thumb tip (4) away from index tip
    hand[4] = { x: 0.3, y: 0.6, z: 0 };

    const result = classifyHandPose(hand, false);
    expect(result.pose).toBe('POINT');
  });

  it('correctly classifies an OPEN_PALM gesture', () => {
    const hand = createBaseHand();
    // All finger tips extended high above their MCPs
    hand[5] = { x: 0.45, y: 0.6, z: 0 };
    hand[8] = { x: 0.45, y: 0.25, z: 0 };

    hand[9] = { x: 0.5, y: 0.5, z: 0 };
    hand[12] = { x: 0.5, y: 0.2, z: 0 };

    hand[13] = { x: 0.55, y: 0.52, z: 0 };
    hand[16] = { x: 0.55, y: 0.22, z: 0 };

    hand[17] = { x: 0.6, y: 0.55, z: 0 };
    hand[20] = { x: 0.6, y: 0.25, z: 0 };

    // Thumb tip far away from index tip
    hand[4] = { x: 0.3, y: 0.45, z: 0 };

    const result = classifyHandPose(hand, false);
    expect(result.pose).toBe('OPEN_PALM');
  });

  it('correctly classifies a FIST gesture', () => {
    const hand = createBaseHand();
    // All finger tips curled down near their MCPs
    hand[5] = { x: 0.45, y: 0.55, z: 0 };
    hand[8] = { x: 0.45, y: 0.57, z: 0 };

    hand[9] = { x: 0.5, y: 0.5, z: 0 };
    hand[12] = { x: 0.5, y: 0.52, z: 0 };

    hand[13] = { x: 0.55, y: 0.52, z: 0 };
    hand[16] = { x: 0.55, y: 0.54, z: 0 };

    hand[17] = { x: 0.6, y: 0.55, z: 0 };
    hand[20] = { x: 0.6, y: 0.57, z: 0 };

    hand[4] = { x: 0.48, y: 0.65, z: 0 }; // Thumb folded over fingers

    const result = classifyHandPose(hand, false);
    expect(result.pose).toBe('FIST');
  });

  it('verifies pinch hysteresis: enters at < 0.38, holds state between 0.38-0.52, exits at > 0.52', () => {
    const hand = createBaseHand(0.3); // refScale = 0.3

    // 1. Initial distance = 0.09 (ratio = 0.09 / 0.3 = 0.30 < 0.38) -> PINCH!
    hand[4] = { x: 0.45, y: 0.3, z: 0 };
    hand[8] = { x: 0.54, y: 0.3, z: 0 };
    const res1 = classifyHandPose(hand, false);
    expect(res1.pose).toBe('PINCH');

    // 2. User widens fingers slightly: distance = 0.13 (ratio = 0.13 / 0.3 = 0.433)
    // If wasPinching is true, this should STILL BE PINCH (0.433 < 0.52)
    hand[8] = { x: 0.58, y: 0.3, z: 0 };
    const res2Holding = classifyHandPose(hand, true);
    expect(res2Holding.pose).toBe('PINCH');

    // But if wasPinching was false, 0.433 should NOT trigger pinch
    const res2NotHolding = classifyHandPose(hand, false);
    expect(res2NotHolding.pose).not.toBe('PINCH');

    // 3. User opens fingers wide: distance = 0.18 (ratio = 0.18 / 0.3 = 0.60 > 0.52)
    // Even if wasPinching was true, it must RELEASE
    hand[8] = { x: 0.63, y: 0.3, z: 0 };
    const res3 = classifyHandPose(hand, true);
    expect(res3.pose).not.toBe('PINCH');
  });
});
