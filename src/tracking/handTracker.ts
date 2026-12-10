import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { landmarkStore, RawHandDetection } from './landmarkStore';
import { Handedness, Landmark3D } from '../gestures/types';

// Bones connectivity for rendering the MediaPipe hand skeleton
export const HAND_CONNECTIONS = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Ring
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm base
  [5, 9], [9, 13], [13, 17],
];

export interface TrackingMetrics {
  trackingFps: number;
  latencyMs: number;
  detectedHands: number;
}

type MetricsCallback = (metrics: TrackingMetrics) => void;

class HandTracker {
  private handLandmarker: HandLandmarker | null = null;
  private isRunning = false;
  private isProcessing = false;
  private videoElement: HTMLVideoElement | null = null;
  private canvasElement: HTMLCanvasElement | null = null;
  private mirrorCanvas: HTMLCanvasElement = document.createElement('canvas');
  private mirrorCtx: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private rVFCId: number | null = null;

  // Latency & FPS profiling
  private frameCount = 0;
  private fpsWindowStart = performance.now();
  private currentTrackingFps = 0;
  private currentLatencyMs = 0;
  private lastActiveHandCount = 0;
  private onMetricsUpdate: MetricsCallback | null = null;
  private lastProcessedTimestamp = 0;

  public async initialize(): Promise<void> {
    if (this.handLandmarker) return;

    // Load local WASM files from public/wasm (respecting Vite BASE_URL for root or subpath hosting)
    const baseUrl = import.meta.env.BASE_URL.endsWith('/')
      ? import.meta.env.BASE_URL
      : `${import.meta.env.BASE_URL}/`;
    const vision = await FilesetResolver.forVisionTasks(`${baseUrl}wasm`);
    const modelAssetPath = `${baseUrl}models/hand_landmarker.task`;

    // Use CPU delegate for robust, bug-free multi-hand tensor tracking on desktop browsers.
    // Desktop WebGL GPU delegate suffers from a known single-texture allocation limitation
    // that drops secondary hands, whereas CPU (WASM SIMD) reliably tracks 2 hands concurrently.
    try {
      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.15,
        minHandPresenceConfidence: 0.15,
        minTrackingConfidence: 0.15,
      });
      console.log('MediaPipe HandLandmarker initialized with CPU delegate (Full 2-Hand Support)');
    } catch (cpuError) {
      console.warn('CPU delegate initialization failed, attempting GPU fallback:', cpuError);
      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.15,
        minHandPresenceConfidence: 0.15,
        minTrackingConfidence: 0.15,
      });
      console.log('MediaPipe HandLandmarker initialized with GPU fallback');
    }
  }

  public start(
    video: HTMLVideoElement,
    canvas: HTMLCanvasElement,
    onMetrics?: MetricsCallback
  ): void {
    if (this.isRunning) return;
    this.videoElement = video;
    this.canvasElement = canvas;
    this.onMetricsUpdate = onMetrics || null;
    this.isRunning = true;
    this.fpsWindowStart = performance.now();
    this.frameCount = 0;

    this.scheduleNextFrame();
  }

  private scheduleNextFrame(): void {
    if (!this.isRunning || !this.videoElement) return;

    if ('requestVideoFrameCallback' in this.videoElement) {
      // Preferred: sync precisely with camera hardware frame arrival
      this.rVFCId = (this.videoElement as any).requestVideoFrameCallback(
        () => {
          this.processVideoFrame(performance.now());
          this.scheduleNextFrame();
        }
      );
    } else {
      // Fallback: requestAnimationFrame
      this.animationFrameId = requestAnimationFrame(() => {
        this.processVideoFrame(performance.now());
        this.scheduleNextFrame();
      });
    }
  }

  private processVideoFrame(timestamp: number): void {
    if (!this.isRunning || !this.videoElement || !this.handLandmarker || this.isProcessing) return;

    // Ensure video has active dimensions
    if (this.videoElement.videoWidth === 0 || this.videoElement.videoHeight === 0) {
      return;
    }

    this.isProcessing = true;
    try {
      const startTime = performance.now();
      let safeTimestamp = Math.round(timestamp);
      if (safeTimestamp <= this.lastProcessedTimestamp) {
        safeTimestamp = this.lastProcessedTimestamp + 1;
      }
      this.lastProcessedTimestamp = safeTimestamp;

      const vw = this.videoElement.videoWidth;
      const vh = this.videoElement.videoHeight;
      if (this.mirrorCanvas.width !== vw || this.mirrorCanvas.height !== vh) {
        this.mirrorCanvas.width = vw;
        this.mirrorCanvas.height = vh;
      }

      if (!this.mirrorCtx) {
        this.mirrorCtx = this.mirrorCanvas.getContext('2d');
      }

      if (this.mirrorCtx) {
        this.mirrorCtx.save();
        this.mirrorCtx.scale(-1, 1);
        this.mirrorCtx.drawImage(this.videoElement, -vw, 0, vw, vh);
        this.mirrorCtx.restore();
      }

      const results = this.handLandmarker.detectForVideo(this.mirrorCanvas, safeTimestamp);

      this.currentLatencyMs = Math.round(performance.now() - startTime);

      // Convert and send detections to landmarkStore
      const detections: RawHandDetection[] = [];

      if (results.landmarks && results.landmarks.length > 0) {
        for (let i = 0; i < results.landmarks.length; i++) {
          const rawLandmarks = results.landmarks[i];
          const handednessCategory = results.handednesses?.[i]?.[0];
          const handedness: Handedness = handednessCategory?.categoryName === 'Left' ? 'Left' : 'Right';
          const score = handednessCategory?.score ?? 0.8;

          detections.push({
            handedness,
            landmarks: rawLandmarks as Landmark3D[],
            confidence: score,
          });
        }
      }

      landmarkStore.updateDetections(detections, safeTimestamp);

      // Measure tracking FPS and metrics
      this.frameCount++;
      const now = performance.now();
      const elapsed = now - this.fpsWindowStart;
      const currentActiveCount = landmarkStore.activeHandCount;
      const handCountChanged = currentActiveCount !== this.lastActiveHandCount;
      this.lastActiveHandCount = currentActiveCount;

      if (elapsed >= 500 || handCountChanged) {
        if (elapsed >= 500) {
          this.currentTrackingFps = Math.round((this.frameCount * 1000) / elapsed);
          this.frameCount = 0;
          this.fpsWindowStart = now;
        }

        if (this.onMetricsUpdate) {
          this.onMetricsUpdate({
            trackingFps: this.currentTrackingFps,
            latencyMs: this.currentLatencyMs,
            detectedHands: currentActiveCount,
          });
        }
      }

      // Render 2D skeleton overlay on preview canvas
      if (this.canvasElement) {
        this.drawSkeletonOverlay(detections);
      }
    } catch (err) {
      console.warn('Error during frame detection:', err);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Draws tracked skeleton and fingertips over mirrored preview canvas.
   * Color-codes Hand 1 (Cyan) and Hand 2 (Magenta) for immediate visual confirmation of dual-tracking.
   */
  private drawSkeletonOverlay(detections: RawHandDetection[]): void {
    const canvas = this.canvasElement;
    if (!canvas || !this.videoElement) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Match canvas buffer size with video element
    if (canvas.width !== this.videoElement.videoWidth || canvas.height !== this.videoElement.videoHeight) {
      canvas.width = this.videoElement.videoWidth || 320;
      canvas.height = this.videoElement.videoHeight || 240;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const w = canvas.width;
    const h = canvas.height;

    for (let d = 0; d < detections.length; d++) {
      const landmarks = detections[d].landmarks;
      if (!landmarks || landmarks.length < 21) continue;

      const handColor = d === 0 ? '#00f0ff' : '#e879f9'; // Cyan for Hand 0, Magenta for Hand 1
      const jointColor = d === 0 ? '#38bdf8' : '#f472b6';

      // Draw bones
      ctx.strokeStyle = handColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (const [i, j] of HAND_CONNECTIONS) {
        const p1 = landmarks[i];
        const p2 = landmarks[j];
        ctx.moveTo(p1.x * w, p1.y * h);
        ctx.lineTo(p2.x * w, p2.y * h);
      }
      ctx.stroke();

      // Draw joints
      for (let i = 0; i < 21; i++) {
        const p = landmarks[i];
        const isFingertip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;

        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, isFingertip ? 4.5 : 2.5, 0, 2 * Math.PI);
        ctx.fillStyle = isFingertip ? jointColor : '#ffffff';
        ctx.fill();
        ctx.strokeStyle = handColor;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw hand identity badge
      const wrist = landmarks[0];
      ctx.fillStyle = handColor;
      ctx.font = 'bold 11px system-ui, sans-serif';
      const label = `${detections[d].handedness.toUpperCase()} HAND`;
      ctx.fillText(label, wrist.x * w - 24, wrist.y * h + 18);
    }
  }

  public stop(): void {
    this.isRunning = false;
    this.isProcessing = false;
    if (this.videoElement && this.rVFCId !== null && 'cancelVideoFrameCallback' in this.videoElement) {
      (this.videoElement as any).cancelVideoFrameCallback(this.rVFCId);
      this.rVFCId = null;
    }
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    landmarkStore.reset();
  }

  public destroy(): void {
    this.stop();
    if (this.handLandmarker) {
      this.handLandmarker.close();
      this.handLandmarker = null;
    }
  }
}

export const handTracker = new HandTracker();
