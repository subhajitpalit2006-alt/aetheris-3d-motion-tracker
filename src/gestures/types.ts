export interface Landmark3D {
  x: number;
  y: number;
  z: number;
}

export type Handedness = 'Left' | 'Right';

export type HandPoseType = 'IDLE' | 'POINT' | 'OPEN_PALM' | 'FIST' | 'PINCH';

export type GestureState = 'IDLE' | 'HOVER' | 'PINCH_ACTIVE' | 'FIST_ROTATE';

export type TwoHandGestureState = 'IDLE' | 'SCALING' | 'COOLDOWN';

export interface SingleHandPoseResult {
  pose: HandPoseType;
  referenceScale: number;
  pinchRatio: number;
  fistCurlRatio: number;
  isIndexExtended: boolean;
  confidence: number;
}

export interface HandTrackingData {
  id: number; // 0 for Hand 1, 1 for Hand 2
  handedness: Handedness;
  rawLandmarks: Landmark3D[];
  smoothedLandmarks: Landmark3D[];
  referenceScale: number;
  poseResult: SingleHandPoseResult;
  gestureState: GestureState;
  screenCursor: { x: number; y: number };
  lastActiveTimestamp: number;
  isEngagedWithModel: boolean;
}

export interface TwoHandState {
  state: TwoHandGestureState;
  startDistance: number;
  currentDistance: number;
  scaleRatio: number;
  initialModelScale: number;
  smoothedScale: number;
  cooldownRemainingMs: number;
}

export interface InteractableInfo {
  id: string;
  type: 'nucleus' | 'electron';
  elementKey?: string;
  shellIndex?: number;
  electronIndex?: number;
  charge?: string;
  title: string;
  description: string;
}
