import { Landmark3D, SingleHandPoseResult } from './types';
import { GESTURE_CONFIG } from '../config/gestureConfig';
import {
  calculateReferenceScale,
  calculatePinchRatio,
  calculateFistCurlRatio,
  isFingerExtended,
  isFingerCurled,
} from './geometry';

/**
 * Classifies a single frame's static hand posture with hysteresis support for pinch.
 */
export function classifyHandPose(
  landmarks: Landmark3D[],
  wasPinching = false
): SingleHandPoseResult {
  if (!landmarks || landmarks.length < 21) {
    return {
      pose: 'IDLE',
      referenceScale: 0.1,
      pinchRatio: 999,
      fistCurlRatio: 999,
      isIndexExtended: false,
      confidence: 0,
    };
  }

  const refScale = calculateReferenceScale(landmarks);
  const pinchRatio = calculatePinchRatio(landmarks, refScale);
  const fistCurlRatio = calculateFistCurlRatio(landmarks, refScale);

  const indexExtended = isFingerExtended(8, 5, landmarks, refScale);
  const middleExtended = isFingerExtended(12, 9, landmarks, refScale);
  const ringExtended = isFingerExtended(16, 13, landmarks, refScale);
  const pinkyExtended = isFingerExtended(20, 17, landmarks, refScale);

  const indexCurled = isFingerCurled(8, 5, landmarks, refScale);
  const middleCurled = isFingerCurled(12, 9, landmarks, refScale);
  const ringCurled = isFingerCurled(16, 13, landmarks, refScale);
  const pinkyCurled = isFingerCurled(20, 17, landmarks, refScale);

  // 1. FIST evaluation (fingers curled into palm)
  const curledCount = (indexCurled ? 1 : 0) + (middleCurled ? 1 : 0) + (ringCurled ? 1 : 0) + (pinkyCurled ? 1 : 0);
  const isFist = (fistCurlRatio < GESTURE_CONFIG.FIST_THRESHOLD || curledCount >= 3) && !indexExtended && !middleExtended;

  if (isFist) {
    return {
      pose: 'FIST',
      referenceScale: refScale,
      pinchRatio,
      fistCurlRatio,
      isIndexExtended: false,
      confidence: 0.95,
    };
  }

  // 2. PINCH evaluation with hysteresis (only when not in a closed fist)
  const pinchThreshold = wasPinching
    ? GESTURE_CONFIG.PINCH_RELEASE_THRESHOLD
    : GESTURE_CONFIG.PINCH_START_THRESHOLD;
  const isPinching = pinchRatio < pinchThreshold;

  if (isPinching) {
    return {
      pose: 'PINCH',
      referenceScale: refScale,
      pinchRatio,
      fistCurlRatio,
      isIndexExtended: indexExtended,
      confidence: 0.95,
    };
  }

  // 3. OPEN_PALM evaluation (all fingers extended)
  const isOpenPalm =
    indexExtended &&
    middleExtended &&
    ringExtended &&
    pinkyExtended;

  if (isOpenPalm) {
    return {
      pose: 'OPEN_PALM',
      referenceScale: refScale,
      pinchRatio,
      fistCurlRatio,
      isIndexExtended: true,
      confidence: 0.90,
    };
  }

  // 4. POINT evaluation (index extended, other fingers curled)
  const isPoint = indexExtended && !middleExtended && (middleCurled || ringCurled || pinkyCurled);

  if (isPoint) {
    return {
      pose: 'POINT',
      referenceScale: refScale,
      pinchRatio,
      fistCurlRatio,
      isIndexExtended: true,
      confidence: 0.92,
    };
  }

  return {
    pose: 'IDLE',
    referenceScale: refScale,
    pinchRatio,
    fistCurlRatio,
    isIndexExtended: indexExtended,
    confidence: 0.5,
  };
}
