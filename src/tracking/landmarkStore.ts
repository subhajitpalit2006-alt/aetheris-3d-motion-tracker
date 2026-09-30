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
   * Updates hand tracking data from fresh MediaPipe detection results.
   */
  public updateDetections(detections: RawHandDetection[], timestamp: number): void {
    this.lastDetectionTimestamp = timestamp;
    this.activeHandCount = Math.min(detections.length, 2);

    for (let h = 0; h < 2; h++) {
      const hand = this.hands[h];
      if (h < detections.length) {
        const det = detections[h];
        hand.handedness = det.handedness;
        hand.lastActiveTimestamp = timestamp;

        const filters = h === 0 ? this.filtersHand0 : this.filtersHand1;

        // Copy landmarks and apply OneEuroFilter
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
      } else {
        // Inactive hand
        hand.poseResult.confidence = 0;
      }
    }
  }

  public reset(): void {
    this.activeHandCount = 0;
    this.lastDetectionTimestamp = 0;
    this.filtersHand0.forEach((f) => f.reset());
    this.filtersHand1.forEach((f) => f.reset());
  }
}

export const landmarkStore = new LandmarkStore();
