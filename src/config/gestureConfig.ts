/**
 * Central configuration for gesture recognition, thresholds, hysteresis, and interaction tolerances.
 * All spatial thresholds are normalized by the reference scale (wrist [0] to middle finger MCP [9]),
 * ensuring distance-invariant recognition regardless of camera proximity.
 */

export const GESTURE_CONFIG = {
  // Reference Scale Landmarks: Wrist (0) to Middle Finger MCP (9)
  REF_WRIST_INDEX: 0,
  REF_MIDDLE_MCP_INDEX: 9,

  // Pinch Detection & Hysteresis (Ratio: Distance(ThumbTip, IndexTip) / RefScale)
  PINCH_START_THRESHOLD: 0.38,
  PINCH_RELEASE_THRESHOLD: 0.52,

  // Fist Detection (Max curl ratio of fingertips 8, 12, 16, 20 to palm/wrist)
  FIST_THRESHOLD: 0.65,

  // Pointing Detection
  POINT_EXTENSION_THRESHOLD: 0.65,
  POINT_OTHER_CURL_THRESHOLD: 0.65,

  // Open Palm Detection (All fingers extended beyond threshold)
  OPEN_PALM_EXTENSION_THRESHOLD: 0.65,

  // Screen Proximity & Hit Testing (in CSS Pixels)
  OBJECT_SELECTION_RADIUS: 85,
  ATOM_HOVER_RADIUS: 70,
  ATOM_HOVER_HYSTERESIS: 1.40, // Distance multiplier before dropping active hover

  // Model Engagement Boundary for Fist Rotation:
  // Generous interactive envelope covering model and electron shells (750px)
  MODEL_ENGAGEMENT_RADIUS: 750,

  // Temporal Debouncing & Grace Period
  ENTER_FRAMES: 3,       // 3 frames (~90ms) for stable, debounced gesture engagement
  EXIT_FRAMES: 3,        // 3 frames (~90ms) to prevent flicker upon release
  TRACKING_LOSS_GRACE_MS: 400, // Grace time in ms to bridge tracking dropouts

  // Rotation Physics
  ROTATION_SENSITIVITY: 2.0,
  ROTATION_INERTIA_DAMPING: 0.88, // Velocity multiplier per frame on release
  PITCH_CLAMP_MIN: -Math.PI * 0.44, // -79 degrees (prevents gimbal flip)
  PITCH_CLAMP_MAX: Math.PI * 0.44,  // +79 degrees

  // Two-Hand Scaling
  MIN_SCALE: 0.4,
  MAX_SCALE: 3.5,
  TWO_HAND_PINCH_COOLDOWN_MS: 300, // Cooldown after two-hand pinch before single-hand reactivates

  // Spring Physics for Released Particles (Damped harmonic oscillator)
  SPRING_STIFFNESS: 0.12,
  SPRING_DAMPING: 0.82,

  // One Euro Adaptive Filter Parameters
  ONE_EURO_MIN_CUTOFF: 0.8, // Minimum cutoff frequency (Hz) for low jitter at rest
  ONE_EURO_BETA: 0.015,     // Adaptive velocity coefficient
  ONE_EURO_D_CUTOFF: 1.0,   // Cutoff frequency for the derivative
} as const;

export type GestureConfig = typeof GESTURE_CONFIG;
