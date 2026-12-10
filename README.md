# AETHERIS // 3D Spatial Motion Laboratory

> Touchless 3D spatial object manipulation driven by local webcam computer vision, pure geometric gesture recognition, and Three.js physics.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Launch_AETHERIS-00f0ff?style=for-the-badge&logo=githubpages&logoColor=050811)](https://subhajitpalit2006-alt.github.io/aetheris-3d-motion-tracker/)
![Stack](https://img.shields.io/badge/Stack-React_18_%7C_Three.js_%7C_MediaPipe_%7C_Vite_%7C_TypeScript-00f0ff?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)
![Status](https://img.shields.io/badge/Build-Passing-10b981?style=for-the-badge)

**Open directly in your browser (no cloning or setup required):** [https://subhajitpalit2006-alt.github.io/aetheris-3d-motion-tracker/](https://subhajitpalit2006-alt.github.io/aetheris-3d-motion-tracker/)

---

## Overview

**AETHERIS** is an educational 3D spatial interaction workbench. Standing in front of a standard laptop webcam, you can inspect and manipulate complex scientific models (such as Bohr atomic structures with quantum electron shells and water molecular bonds) using natural hand gestures.

### Complete Processing Pipeline
$$\text{Webcam (640}\times\text{480)} \longrightarrow \text{MediaPipe HandLandmarker} \longrightarrow \text{Scale Invariant Geometry} \longrightarrow \text{Interaction Engine} \longrightarrow \text{Three.js WebGL} \longrightarrow \text{Display}$$

- **100% Client-Side & Private**: Camera frames never leave your local device.
- **Zero Runtime CDNs**: MediaPipe WASM and model binaries are bundled locally in `/public`.
- **60 FPS Render / 30 FPS Vision**: High-frequency tracking bypasses React state, running directly in the WebGL `useFrame` loop with vector object pooling.

---

## Gesture Guide

All gesture thresholds are computed as ratios of the **Hand Reference Scale** (distance between wrist landmark `0` and middle finger MCP `9`), guaranteeing distance-invariant recognition:

| Gesture | Hand Posture | Action |
|---|---|---|
| **Point** | Index extended, other fingers curled | Controls the 3D reticle cursor; highlights nearest subatomic particle within hover radius ($60\text{ px}$). |
| **Pinch Target** | Thumb + Index closed on highlighted particle | Grabs and drags individual subatomic particles (e.g., electrons, bonded hydrogen atoms). On release, particles spring back to orbit with damped harmonic oscillation. |
| **Pinch Space** | Thumb + Index closed on empty space / nucleus | Grabs and translates the entire 3D model across world coordinates. |
| **Fist Rotation** | Closed fist near model ($< 260\text{ px}$) | Rotates the model along yaw and pitch axes with smooth inertial damping. Gimbal flip is clamped at $\pm 79^\circ$. |
| **Two-Hand Scale** | Both hands pinching simultaneously | Scales model proportionally to inter-hand distance expansion/contraction ($0.4\times$ to $3.5\times$). Single-hand gestures are safely locked out. |

---

## Getting Started

### Prerequisites
- Node.js `20.x` or higher
- npm `10.x` or higher
- A modern desktop browser supporting WebRTC and WebGL (Google Chrome or Microsoft Edge recommended)

### Quick Start
```bash
# 1. Install dependencies
npm install

# 2. Fetch local MediaPipe wasm & models (automated)
npm run fetch-assets

# 3. Start local development server
npm run dev
```

Open your browser at `http://localhost:3000`.

### Production Build & Preview
```bash
# Production typecheck and optimized bundling
npm run build

# Preview static distribution locally
npm run preview
```

### Running Unit Tests
A full test suite verifies scale invariance, hysteresis, debouncing, one-euro filters, and raycast projections:
```bash
npm run test
```

---

## Developer Testing Fallback (`?dev=1`)

To test the application without a physical webcam, append `?dev=1` to the URL:
```
http://localhost:3000/?dev=1
```
- **Mouse Movement**: Moves the 3D cursor across the scene.
- **Hold `Shift`**: Simulates a Pinch gesture.
- **Hold `Ctrl`**: Simulates a Fist gesture.
- **Normal Mouse Drag**: Rotates/zooms scene via Three.js OrbitControls fallback.

---

## Browser Support & Permissions

| Browser | Support Level | Hardware Acceleration |
|---|---|---|
| **Google Chrome (100+)** | Optimal | WebGL GPU Delegate + rVFC |
| **Microsoft Edge (100+)** | Optimal | WebGL GPU Delegate + rVFC |
| **Mozilla Firefox (100+)** | Supported | WebGL GPU / CPU Fallback |
| **Apple Safari (15.4+)** | Supported | WebGL / CPU Fallback |

### Troubleshooting Camera Permissions
If camera access is blocked:
1. Click the **Camera icon** or **Lock icon** in the browser URL bar.
2. Select **Allow** for Camera permissions.
3. Reload the tab or click **Retry Connection** in the CameraGate modal.
4. If running remotely, ensure the site is served over **HTTPS** (WebRTC requires a secure origin).

---

## Project Structure

```
├── docs/
│   ├── ARCHITECTURE.md      # Pipeline diagrams, state separation, and matrix flows
│   ├── DECISIONS.md         # Architectural decisions log with rationales
│   ├── GESTURES.md          # Tuned thresholds, hysteresis rules, and state machines
│   ├── ADDING_A_MODEL.md    # Guide for adding new 3D models in 2 steps
│   └── DEPLOY.md            # Free Cloudflare Pages / Netlify / Vercel guide
├── public/
│   ├── models/              # hand_landmarker.task local model
│   ├── wasm/                # MediaPipe tasks-vision WebAssembly binaries
│   ├── _headers             # Cloudflare Pages camera permissions policy
│   └── _redirects           # SPA fallback rule
├── src/
│   ├── config/              # Tunable gesture, scene, and UI parameters
│   ├── tracking/            # WebRTC cameraService, landmarkStore, handTracker
│   ├── gestures/            # geometry.ts, oneEuroFilter.ts, handPose.ts, stateMachine.ts
│   ├── interaction/         # interactionEngine.ts, hitTesting.ts, coordinateMapping.ts
│   ├── scene/               # SceneCanvas.tsx, ModelRoot.tsx, Cursor3D.tsx, effects/
│   ├── models/              # registry.ts, atoms/, molecules/, biology/, physics/
│   ├── data/                # elements.ts (First 20 elements + Iron)
│   ├── store/               # useAppStore.ts (low-frequency Zustand state)
│   ├── ui/                  # Hud.tsx, InfoPanel.tsx, ModelPicker.tsx, HowToInteract.tsx
│   └── utils/               # fps.ts, webgl.ts, browserSupport.ts
└── tests/                   # Vitest unit test suites
```

---

## License
MIT License.
