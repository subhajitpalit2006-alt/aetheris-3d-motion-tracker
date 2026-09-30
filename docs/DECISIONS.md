# Architectural & Engineering Decisions Log

| Decision | Choice | Rationale |
|---|---|---|
| Framework & Toolchain | Vite + React 18 + TypeScript (strict) | React 18 ensures stability and peer-dependency compatibility with @react-three/fiber v8; Vite provides instantaneous HMR. |
| 3D Graphics Engine | three + @react-three/fiber + @react-three/drei (curated) | Declarative 3D scene graph with native WebGL performance, lifecycle safety, and zero overhead when accessing mutable refs. |
| Computer Vision Pipeline | @mediapipe/tasks-vision (HandLandmarker) | Official, current MediaPipe vision package supporting 21 3D landmarks, multi-hand tracking, and WebGL GPU delegation with CPU fallback. |
| Static Asset Strategy | Local /public wasm and hand_landmarker.task model | Eliminates runtime CDN dependencies, ensuring offline reliability, zero bandwidth costs, and deterministic load times. |
| High vs Low Frequency State | Mutable module singletons + useFrame (no React state in frame loop); Zustand for UI | Eliminates React render overhead at 60 FPS; React only updates on discrete events (selection, camera status, drawer toggle) throttled to <= 10 Hz. |
| Gesture Scale Invariance | Hand reference scale = distance(wrist [0], middle_mcp [9]) | Ensures all pinch, fist, and point thresholds work identically regardless of user distance from the webcam. |
| Jitter Suppression | One Euro Filter (adaptive low-pass) on fingertips and palm | Minimizes high-frequency hand jitter when stationary while maintaining near-zero latency during dynamic movement. |
| Gesture Mutual Exclusivity | Two-hand pinch overrides single-hand; Fist-rotate strictly locked out during pinch; Cooldown on transition | Prevents conflicting physics forces and erratic model jumping during gesture switches. |
| Fist-Rotate Engagement | Fist rotation activates only when hand is within model engagement radius | Prevents accidental background camera rotations when a user rests their hand or makes an unrelated fist outside the model boundary. |
| Spring Physics | Damped harmonic oscillator on electron release | Gives tactile, satisfying feedback when releasing grabbed subatomic particles back to their quantum orbits. |
| Camera Stream Lifecycle | Unified inside WebcamOverlay with explicit DOM property muted=true and performance.now() timestamps | Resolves Chromium autoplay policy restrictions and prevents clock skew between vision inference and interaction engine. |
| Model Picker UX | Collapsible pill trigger with explicit close button and auto-close on selection | Eliminates persistent modal overlays that occluded the webcam feed and gesture preview. |
| Deployment Platform | Cloudflare Pages (Free tier) | Free unlimited bandwidth, built-in global CDN edge network, instant Git deployments, and full custom header support for Permissions-Policy. |

---

## Profiling & Performance Notes
- **Render Loop**: Averaging 60 FPS on standard consumer display hardware by avoiding per-frame object instantiations (`Vector3`, `Quaternion`, and `Ray` are allocated once in module pools).
- **Tracking Loop**: MediaPipe GPU delegate executes video inference in ~12–18 ms per frame (55–80 FPS potential), paced to the camera's 30 FPS stream via `requestVideoFrameCallback`.
- **UI Decoupling**: HUD updates and gesture status strings are debounced to 10 Hz (100 ms intervals), ensuring zero React component re-renders during high-frequency hand movement.
