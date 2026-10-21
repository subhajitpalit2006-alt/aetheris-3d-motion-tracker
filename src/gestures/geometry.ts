import { Landmark3D } from './types';
import { GESTURE_CONFIG } from '../config/gestureConfig';

/**
 * Computes 3D Euclidean distance between two landmarks.
 */
export function distance3D(p1: Landmark3D, p2: Landmark3D): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = p1.z - p2.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Computes 2D Euclidean distance between two coordinates.
 */
export function distance2D(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Computes the scale-invariant reference distance of the hand:
 * Distance between wrist (0) and middle finger MCP (9).
 * Returns a fallback minimum of 0.001 to prevent division by zero.
 */
export function calculateReferenceScale(landmarks: Landmark3D[]): number {
  if (!landmarks || landmarks.length < 21) return 0.1;
  const wrist = landmarks[GESTURE_CONFIG.REF_WRIST_INDEX];
  const middleMcp = landmarks[GESTURE_CONFIG.REF_MIDDLE_MCP_INDEX];
  const dist = distance3D(wrist, middleMcp);
  return Math.max(dist, 0.001);
}

/**
 * Ratio of distance between thumb tip (4) and index tip (8) to hand reference scale.
 * Evaluates both 3D and 2D projections and takes the minimum, eliminating depth noise when touching.
 */
export function calculatePinchRatio(landmarks: Landmark3D[], refScale: number): number {
  if (!landmarks || landmarks.length < 21 || refScale <= 0) return 999;
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const dist3D = distance3D(thumbTip, indexTip) / refScale;
  const dist2D = distance2D(thumbTip.x, thumbTip.y, indexTip.x, indexTip.y);

  const wrist = landmarks[GESTURE_CONFIG.REF_WRIST_INDEX];
  const middleMcp = landmarks[GESTURE_CONFIG.REF_MIDDLE_MCP_INDEX];
  const ref2D = Math.max(distance2D(wrist.x, wrist.y, middleMcp.x, middleMcp.y), 0.001);
  const ratio2D = dist2D / ref2D;

  return Math.min(dist3D, ratio2D);
}

/**
 * Computes the maximum finger curl ratio for fist classification.
 * Compares fingertip distances to MCP joints against reference scale.
 */
export function calculateFistCurlRatio(landmarks: Landmark3D[], refScale: number): number {
  if (!landmarks || landmarks.length < 21 || refScale <= 0) return 999;

  // Fingertip to corresponding MCP distances
  // Index: tip 8 to mcp 5
  // Middle: tip 12 to mcp 9
  // Ring: tip 16 to mcp 13
  // Pinky: tip 20 to mcp 17
  const pairs = [
    [8, 5],
    [12, 9],
    [16, 13],
    [20, 17],
  ];

  let maxRatio = 0;
  for (const [tip, mcp] of pairs) {
    const d3 = distance3D(landmarks[tip], landmarks[mcp]) / refScale;
    const d2 = distance2D(landmarks[tip].x, landmarks[tip].y, landmarks[mcp].x, landmarks[mcp].y) / refScale;
    const d = Math.min(d3, d2);
    if (d > maxRatio) maxRatio = d;
  }

  return maxRatio;
}

/**
 * Determines whether a finger is extended relative to the palm.
 */
export function isFingerExtended(tipIdx: number, mcpIdx: number, landmarks: Landmark3D[], refScale: number): boolean {
  if (!landmarks || landmarks.length < 21 || refScale <= 0) return false;
  const wrist = landmarks[0];
  const tip = landmarks[tipIdx];
  const mcp = landmarks[mcpIdx];

  const tipToWrist3D = distance3D(tip, wrist);
  const mcpToWrist3D = distance3D(mcp, wrist);

  const tipToWrist2D = distance2D(tip.x, tip.y, wrist.x, wrist.y);
  const mcpToWrist2D = distance2D(mcp.x, mcp.y, wrist.x, wrist.y);

  const extended3D = tipToWrist3D > mcpToWrist3D && (tipToWrist3D - mcpToWrist3D) / refScale > 0.35;
  const extended2D = tipToWrist2D > mcpToWrist2D && (tipToWrist2D - mcpToWrist2D) / refScale > 0.35;

  return extended3D || extended2D;
}

/**
 * Determines whether a finger is curled into the palm.
 */
export function isFingerCurled(tipIdx: number, mcpIdx: number, landmarks: Landmark3D[], refScale: number): boolean {
  if (!landmarks || landmarks.length < 21 || refScale <= 0) return false;
  const tip = landmarks[tipIdx];
  const mcp = landmarks[mcpIdx];
  const pip = landmarks[mcpIdx + 1];
  const wrist = landmarks[0];

  const tipToMcp = Math.min(
    distance3D(tip, mcp) / refScale,
    distance2D(tip.x, tip.y, mcp.x, mcp.y) / refScale
  );

  const tipToWrist = distance3D(tip, wrist);
  const pipToWrist = distance3D(pip, wrist);

  return tipToMcp < 0.65 || tipToWrist < pipToWrist * 1.05;
}

/**
 * Maps normalized camera coordinates [0..1] to mirrored screen pixel coordinates.
 * Mirrored on the X axis so user movement feels intuitive (like a mirror).
 */
export function projectNormalizedToScreen(
  normX: number,
  normY: number,
  screenWidth: number,
  screenHeight: number,
  mirrorX = false
): { x: number; y: number } {
  const x = mirrorX ? (1.0 - normX) * screenWidth : normX * screenWidth;
  const y = normY * screenHeight;
  return { x, y };
}
