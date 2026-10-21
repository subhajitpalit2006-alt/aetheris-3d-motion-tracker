import { Landmark3D, Handedness, HandTrackingData } from '../gestures/types';
import { Landmark3DFilter } from '../gestures/oneEuroFilter';

export interface RawHandDetection {
  handedness: Handedness;
  landmarks: Landmark3D[];
  worldLandmarks?: Landmark3D[];
  confidence: number;
}

class LandmarkStore {
  // Pre-allocated hand tracking data structures for 2 hands
  public readonly hands: [HandTrackingData, HandTrackingData] = [
    {
      id: 0,
      handedness: 'Right',
      rawLandmarks: Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 })),
      smoothedLandmarks: Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 })),
      referenceScale: 0.2,
      poseResult: {
        pose: 'IDLE',
        referenceScale: 0.2,
        pinchRatio: 999,
        fistCurlRatio: 999,
        isIndexExtended: false,
        confidence: 0,
      },
      gestureState: 'IDLE',
      screenCursor: { x: 0, y: 0 },
      lastActiveTimestamp: 0,
      isEngagedWithModel: false,
    },
    {
      id: 1,
      handedness: 'Left',
      rawLandmarks: Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 })),
      smoothedLandmarks: Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 })),
      referenceScale: 0.2,
      poseResult: {
        pose: 'IDLE',
        referenceScale: 0.2,
        pinchRatio: 999,
        fistCurlRatio: 999,
        isIndexExtended: false,
        confidence: 0,
      },
      gestureState: 'IDLE',
      screenCursor: { x: 0, y: 0 },
      lastActiveTimestamp: 0,
      isEngagedWithModel: false,
    },
  ];

  // Filters for landmarks (21 per hand)
  private filtersHand0: Landmark3DFilter[] = Array.from({ length: 21 }, () => new Landmark3DFilter());
  private filtersHand1: Landmark3DFilter[] = Array.from({ length: 21 }, () => new Landmark3DFilter());

  public activeHandCount = 0;
  public lastDetectionTimestamp = 0;

  /**
   * Helper to compute matching cost between a raw detection and a hand slot.
   * Prioritizes spatial proximity between frames over fickle handedness labels.
   */
  private computeMatchCost(det: RawHandDetection, hand: HandTrackingData, timestamp: number): number {
    const isSlotWarm = hand.lastActiveTimestamp > 0 && timestamp - hand.lastActiveTimestamp < 1500;
    if (!isSlotWarm) {
      // Cold slot: match by handedness (Slot 0 = Right, Slot 1 = Left)
      return det.handedness === hand.handedness ? 0 : 0.5;
    }

    // Warm slot: spatial distance squared on wrist (0) and middle MCP (9)
    const dWrist =
      Math.pow(det.landmarks[0].x - hand.smoothedLandmarks[0].x, 2) +
      Math.pow(det.landmarks[0].y - hand.smoothedLandmarks[0].y, 2) +
      Math.pow(det.landmarks[0].z - hand.smoothedLandmarks[0].z, 2);

    const dPalm =
      Math.pow(det.landmarks[9].x - hand.smoothedLandmarks[9].x, 2) +
      Math.pow(det.landmarks[9].y - hand.smoothedLandmarks[9].y, 2) +
      Math.pow(det.landmarks[9].z - hand.smoothedLandmarks[9].z, 2);

    // Keep handedness penalty tiny (0.02) so it never overrides physical spatial continuity
    const handednessPenalty = det.handedness === hand.handedness ? 0 : 0.02;

    return dWrist + dPalm + handednessPenalty;
  }

  /**
   * Applies filtered detection landmarks to the designated hand slot.
   */
  private applyDetectionToSlot(det: RawHandDetection, slotIdx: 0 | 1, timestamp: number): void {
    const hand = this.hands[slotIdx];
    const filters = slotIdx === 0 ? this.filtersHand0 : this.filtersHand1;

    // Reset filters if slot has been inactive to prevent pull from historical positions
    if (hand.lastActiveTimestamp === 0 || timestamp - hand.lastActiveTimestamp > 1000) {
      filters.forEach((f) => f.reset());
    }

    hand.handedness = det.handedness;
    hand.lastActiveTimestamp = timestamp;
    hand.poseResult.confidence = det.confidence;

    for (let i = 0; i < 21; i++) {
      const raw = det.landmarks[i];
      hand.rawLandmarks[i].x = raw.x;
      hand.rawLandmarks[i].y = raw.y;
      hand.rawLandmarks[i].z = raw.z;

      const filtered = filters[i].filter(raw, timestamp);
      hand.smoothedLandmarks[i].x = filtered.x;
      hand.smoothedLandmarks[i].y = filtered.y;
      hand.smoothedLandmarks[i].z = filtered.z;
    }
  }

  /**
   * Updates hand tracking data with spatial continuity and stable slot association.
   * Prevents hand identity flipping and coordinate teleportation across frames.
   */
  public updateDetections(detections: RawHandDetection[], timestamp: number): void {
    this.lastDetectionTimestamp = timestamp;

    if (detections.length === 0) {
      this.hands[0].poseResult.confidence = 0;
      this.hands[1].poseResult.confidence = 0;
    } else if (detections.length === 1) {
      const det = detections[0];
      const slot0Warm = this.hands[0].lastActiveTimestamp > 0 && timestamp - this.hands[0].lastActiveTimestamp < 1200;
      const slot1Warm = this.hands[1].lastActiveTimestamp > 0 && timestamp - this.hands[1].lastActiveTimestamp < 1200;

      let targetSlot: 0 | 1 = 0;

      if (slot0Warm && slot1Warm) {
        // Both were active: choose slot with lowest matching cost
        const cost0 = this.computeMatchCost(det, this.hands[0], timestamp);
        const cost1 = this.computeMatchCost(det, this.hands[1], timestamp);
        targetSlot = cost1 < cost0 ? 1 : 0;
      } else if (!slot0Warm && slot1Warm) {
        // Slot 1 is the actively tracked hand; route detection to Slot 1
        targetSlot = 1;
      } else if (slot0Warm && !slot1Warm) {
        // Slot 0 is the actively tracked hand; route detection to Slot 0
        targetSlot = 0;
      } else {
        // Both cold: match by handedness (Left -> Slot 1, Right -> Slot 0)
        targetSlot = det.handedness === 'Left' ? 1 : 0;
      }

      this.applyDetectionToSlot(det, targetSlot, timestamp);
      const otherSlot = targetSlot === 0 ? 1 : 0;
      this.hands[otherSlot].poseResult.confidence = 0;
    } else {
      // 2 or more detections: solve optimal bipartite assignment
      const det0 = detections[0];
      const det1 = detections[1];

      const costA = this.computeMatchCost(det0, this.hands[0], timestamp) + this.computeMatchCost(det1, this.hands[1], timestamp);
      const costB = this.computeMatchCost(det0, this.hands[1], timestamp) + this.computeMatchCost(det1, this.hands[0], timestamp);

      if (costA <= costB) {
        this.applyDetectionToSlot(det0, 0, timestamp);
        this.applyDetectionToSlot(det1, 1, timestamp);
      } else {
        this.applyDetectionToSlot(det0, 1, timestamp);
        this.applyDetectionToSlot(det1, 0, timestamp);
      }
    }

    // Compute active hand count based on recent activity (within grace window)
    let count = 0;
    if (this.hands[0].lastActiveTimestamp > 0 && timestamp - this.hands[0].lastActiveTimestamp < 400) count++;
    if (this.hands[1].lastActiveTimestamp > 0 && timestamp - this.hands[1].lastActiveTimestamp < 400) count++;
    this.activeHandCount = count;
  }

  public reset(): void {
    this.activeHandCount = 0;
    this.lastDetectionTimestamp = 0;
    this.hands[0].lastActiveTimestamp = 0;
    this.hands[1].lastActiveTimestamp = 0;
    this.hands[0].poseResult.confidence = 0;
    this.hands[1].poseResult.confidence = 0;
    this.filtersHand0.forEach((f) => f.reset());
    this.filtersHand1.forEach((f) => f.reset());
  }
}

export const landmarkStore = new LandmarkStore();
