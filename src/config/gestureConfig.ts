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
  FIST_THRESHOLD: 0.42,

  // Pointing Detection
  POINT_EXTENSION_THRESHOLD: 0.85,
  POINT_OTHER_CURL_THRESHOLD: 0.50,

  // Open Palm Detection (All fingers extended beyond threshold)
  OPEN_PALM_EXTENSION_THRESHOLD: 0.72,

  // Screen Proximity & Hit Testing (in CSS Pixels)
  OBJECT_SELECTION_RADIUS: 75,
  ATOM_HOVER_RADIUS: 60,
  ATOM_HOVER_HYSTERESIS: 1.35, // Distance multiplier before dropping active hover

  // Model Engagement Boundary for Fist Rotation:
  // A closed fist only rotates the model when the hand/cursor is within this screen distance
  // of the model center when the fist is formed. This prevents accidental background spins.
  MODEL_ENGAGEMENT_RADIUS: 260,

  // Temporal Debouncing & Grace Period
  ENTER_FRAMES: 3,       // Consecutive frames required to enter a gesture state
  EXIT_FRAMES: 3,        // Consecutive frames required to exit a gesture state
  TRACKING_LOSS_GRACE_MS: 350, // Grace time in ms to bridge tracking dropouts

  // Rotation Physics
  ROTATION_SENSITIVITY: 2.4,
  ROTATION_INERTIA_DAMPING: 0.90, // Velocity multiplier per frame on release
  PITCH_CLAMP_MIN: -Math.PI * 0.44, // -79 degrees (prevents gimbal flip)
  PITCH_CLAMP_MAX: Math.PI * 0.44,  // +79 degrees

  // Two-Hand Scaling
  MIN_SCALE: 0.4,
  MAX_SCALE: 3.5,
  TWO_HAND_PINCH_COOLDOWN_MS: 350, // Cooldown after two-hand pinch before single-hand reactivates

  // Spring Physics for Released Particles (Damped harmonic oscillator)
  SPRING_STIFFNESS: 0.12,
  SPRING_DAMPING: 0.82,

  // One Euro Adaptive Filter Parameters
  ONE_EURO_MIN_CUTOFF: 1.0, // Minimum cutoff frequency (Hz) for low jitter at rest
  ONE_EURO_BETA: 0.007,     // Velocity adaptation coefficient for zero latency in motion
  ONE_EURO_D_CUTOFF: 1.0,   // Cutoff frequency for the derivative
} as const;

export type GestureConfig = typeof GESTURE_CONFIG;
