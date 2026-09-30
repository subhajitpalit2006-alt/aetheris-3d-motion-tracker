import React, { useRef, useEffect } from 'react';
import { SceneCanvas } from './scene/SceneCanvas';
import { Hud } from './ui/Hud';
import { GestureStatus } from './ui/GestureStatus';
import { InfoPanel } from './ui/InfoPanel';
import { ModelPicker } from './ui/ModelPicker';
import { HowToInteract } from './ui/HowToInteract';
import { PerfMeter } from './ui/PerfMeter';
import { CameraGate } from './ui/CameraGate';
import { WebcamOverlay } from './ui/WebcamOverlay';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { useAppStore } from './store/useAppStore';
import { landmarkStore } from './tracking/landmarkStore';
import './ui/styles/hud.css';

export const App: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const devMode = useAppStore((state) => state.devMode);

  // Optional Dev Mode mouse gesture simulator (?dev=1)
  useEffect(() => {
    if (!devMode) return;

    const handleMouseMove = (e: MouseEvent) => {
      const normX = 1.0 - (e.clientX / window.innerWidth);
      const normY = e.clientY / window.innerHeight;

      const landmarks = landmarkStore.hands[0].smoothedLandmarks;
      // Index tip
      landmarks[8].x = normX;
      landmarks[8].y = normY;
      landmarks[8].z = 0;

      // Wrist
      landmarks[0].x = normX;
      landmarks[0].y = normY + 0.2;
      landmarks[0].z = 0;

      // Middle MCP
      landmarks[9].x = normX;
      landmarks[9].y = normY + 0.05;
      landmarks[9].z = 0;

      // Simulate pinch with Shift key
      if (e.shiftKey) {
        landmarks[4].x = normX + 0.02; // Close to tip 8 -> PINCH
        landmarks[4].y = normY;
      } else {
        landmarks[4].x = normX + 0.15; // Away -> NOT pinch
        landmarks[4].y = normY + 0.1;
      }

      // Simulate fist with Ctrl key
      if (e.ctrlKey) {
        for (let i = 5; i < 21; i++) {
          landmarks[i].x = normX + (i % 2 === 0 ? 0.01 : -0.01);
          landmarks[i].y = normY + 0.03;
        }
      }

      landmarkStore.hands[0].lastActiveTimestamp = performance.now();
      landmarkStore.activeHandCount = 1;
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [devMode]);

  return (
    <ErrorBoundary>
      <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', backgroundColor: '#050811' }}>
        {/* 3D WebGL Canvas */}
        <SceneCanvas />

        {/* UI HUD & Modals */}
        <Hud />
        <ModelPicker />
        <InfoPanel />
        <GestureStatus />
        <PerfMeter />
        <WebcamOverlay videoRef={videoRef} canvasRef={canvasRef} />
        <CameraGate videoRef={videoRef} canvasRef={canvasRef} />
        <HowToInteract />

        {/* Dev Mode Banner */}
        {devMode && (
          <div
            style={{
              position: 'absolute',
              top: 52,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(239, 68, 68, 0.85)',
              color: '#ffffff',
              padding: '2px 12px',
              borderRadius: 4,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.1em',
              zIndex: 100,
              pointerEvents: 'none',
            }}
          >
            DEV MODE ACTIVE: [Shift = Pinch, Ctrl = Fist]
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
};

export default App;
