# System Architecture & Technical Specifications

**AETHERIS** is an on-device 3D spatial motion tracking laboratory for interactive educational modeling.

---

## High-Level Processing Pipeline

```mermaid
flowchart LR
    A[Webcam 640x480] -->|requestVideoFrameCallback| B[@mediapipe/tasks-vision]
    B -->|21 Landmarks x 2| C[LandmarkStore (Zero-Allocation Buffer)]
    C -->|OneEuroFilter| D[Gesture Engine]
    D -->|Debounce & Mutual Exclusion| E[Interaction Engine]
    E -->|Transforms & Spring Dynamics| F[Three.js Scene Graph]
    F -->|60 FPS Canvas| G[Screen Display]
    E -.->|Throttled <= 10 Hz| H[Zustand UI HUD Store]
```

---

## Core Architectural Pillars

### 1. Zero Per-Frame React Re-renders
A common failure mode in React + Three.js applications is feeding per-frame tracking data into React component state. In AETHERIS:
- High-frequency landmark streams, raw vectors, and smoothed transforms are stored in plain mutable module-level objects (`landmarkStore`, `interactionEngine`).
- The R3F render loop reads directly from `interactionEngine` via `useFrame` and applies positions, rotations, and scales directly to Three.js matrices and instance buffers.
- React state (`zustand`) is used **exclusively** for discrete, low-frequency UI events (selection changes, model switching, modal toggles, and status text throttled to 10 Hz).

### 2. Zero External CDN Dependencies
Rather than pulling MediaPipe WASM and models from unversioned CDNs:
- `@mediapipe/tasks-vision` WASM binaries (`vision_wasm_internal.wasm`, etc.) are packaged into `/public/wasm`.
- `hand_landmarker.task` (~7.8 MB) is stored locally in `/public/models`.
- The application executes completely offline with deterministic load times and zero network overhead.

### 3. Coordinate Space Pipelines & Mirroring
- **MediaPipe Coordinate Space**: Normalized [0, 1] relative to webcam video frame ($X=0$ left, $X=1$ right, $Y=0$ top, $Y=1$ bottom).
- **Mirrored Screen Space**: To feel like a natural mirror, $X$ is inverted:
  $$\text{screenX} = (1.0 - \text{normX}) \times \text{windowWidth}$$
  $$\text{screenY} = \text{normY} \times \text{windowHeight}$$
- **Normalized Device Coordinates (NDC)**:
  $$\text{ndcX} = \left(\frac{\text{screenX}}{\text{windowWidth}}\right) \times 2 - 1$$
  $$\text{ndcY} = -\left(\frac{\text{screenY}}{\text{windowHeight}}\right) \times 2 + 1$$
- **World Interaction Plane**: A ray is cast from the perspective camera through the NDC point onto the interaction plane at the model's depth ($Z = \text{model.z}$).

### 4. Mutual Exclusivity & Interaction Hierarchy
To guarantee gestures never fight each other:
1. **Two-Hand Scale**: Highest priority. When both hands are pinching, single-hand translation and rotation are locked out. Exiting two-hand mode activates a cooldown period before single-hand gestures can re-engage.
2. **Intentional Fist Rotation**: A closed fist only triggers rotation if the hand is within `MODEL_ENGAGEMENT_RADIUS` of the model center on screen. Rotating with a fist prevents pinch grabbing.
3. **Pinch Grab**: Grabbing an interactable locks rotation and moves that part or the model with a preserved grab offset.
