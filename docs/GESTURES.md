# Gesture Recognition & Interaction Guide

This document specifies the mathematical formulations, state machines, and tuned thresholds governing spatial hand interaction in **AETHERIS**.

---

## Scale Invariance Metric

Raw pixel distances are distance-dependent. To ensure interactions work identically whether standing close to the camera or far away, all spatial thresholds are normalized by the **Hand Reference Scale**:

$$\text{RefScale} = \|\mathbf{P}_{\text{wrist}} - \mathbf{P}_{\text{middle\_mcp}}\| = \sqrt{(x_0 - x_9)^2 + (y_0 - y_9)^2 + (z_0 - z_9)^2}$$

Where landmark `0` is the wrist and landmark `9` is the middle finger metacarpophalangeal (MCP) joint.

---

## Tuned Thresholds & Parameters

| Constant | Value | Description |
|---|---|---|
| `PINCH_START_THRESHOLD` | `0.40` | Ratio of $\|\mathbf{P}_4 - \mathbf{P}_8\| / \text{RefScale}$ to enter pinch state. |
| `PINCH_RELEASE_THRESHOLD` | `0.55` | Ratio required to exit pinch state (Hysteresis gap prevents edge chatter). |
| `FIST_THRESHOLD` | `0.48` | Maximum curl ratio of fingertips (8, 12, 16, 20) to MCPs for fist recognition. |
| `POINT_EXTENSION_THRESHOLD` | `0.85` | Index fingertip extension ratio relative to palm. |
| `POINT_OTHER_CURL_THRESHOLD` | `0.50` | Maximum extension ratio of middle, ring, pinky when pointing. |
| `ATOM_HOVER_RADIUS` | `60 px` | Screen-space radius around an interactable to trigger hover highlight. |
| `ATOM_HOVER_HYSTERESIS` | `1.35x` | Multiplier ($81\text{ px}$) before losing hover priority on a currently selected part. |
| `MODEL_ENGAGEMENT_RADIUS` | `650 px` | Screen distance from hand center to model center required to activate fist rotation. |
| `ENTER_FRAMES` | `3` | Consecutive frames a gesture must persist to transition state (~100 ms). |
| `EXIT_FRAMES` | `3` | Consecutive frames a condition must break to transition to IDLE. |
| `TRACKING_LOSS_GRACE_MS` | `350 ms` | Milliseconds to hold prior state across momentary landmark dropouts. |
| `ROTATION_SENSITIVITY` | `2.2` | Yaw and pitch rotation multiplier per normalized screen delta. |
| `ROTATION_INERTIA_DAMPING` | `0.90` | Per-frame velocity damping factor applied upon releasing a fist. |
| `PITCH_CLAMP_MIN / MAX` | `±79.2°` | Prevents camera inversion / gimbal lock. |
| `MIN_SCALE / MAX_SCALE` | `0.4x / 3.5x` | Bounds on two-hand pinch model scaling. |
| `TWO_HAND_PINCH_COOLDOWN_MS` | `350 ms` | Single-hand gesture lockout period following two-hand scaling release. |
| `ONE_EURO_MIN_CUTOFF` | `1.0 Hz` | Low-pass filter frequency at rest (eliminates static jitter). |
| `ONE_EURO_BETA` | `0.007` | Velocity adaptation coefficient (zero lag during rapid movement). |

---

## State Machine & Interaction Modes

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> HOVER: Pointing near interactable (<= 60px)
    HOVER --> LOCKED: Point directly at interactable (Locks selection + opens InfoPanel)
    LOCKED --> IDLE: Point deliberately at empty space
    LOCKED --> PINCH_DRAG: Thumb-index distance < 0.40 (Pinch to Drag locked particle)
    PINCH_DRAG --> LOCKED: Thumb-index distance > 0.55 (Release: electron springs back to orbit)
    IDLE --> FIST_ROTATE: Closed fist (Zero translation, pure 3D yaw and pitch rotation)
    LOCKED --> FIST_ROTATE: Closed fist (Holds lock, rotates 3D model)
    FIST_ROTATE --> IDLE: Open fist (Smooth coasting with rotational inertia)
```

---

## Intentional Model Engagement for Fist Rotation
To prevent accidental background spins when a user rests their hand away from the scene:
- Fist rotation activates when the hand center (knuckle MCP landmark 9) is within the model's interactive envelope ($\le 650\text{ px}$).
- **Zero Translation Guarantee**: A closed fist strictly rotates along yaw and pitch. The model position does NOT shift during a fist.
- **Pointing Lock**: Pointing directly at an atom part locks it in place, allowing the user to relax their fingers, inspect educational info, or pinch to drag the locked particle.
