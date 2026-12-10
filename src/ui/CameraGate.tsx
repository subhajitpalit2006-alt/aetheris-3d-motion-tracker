import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { UI_CONFIG } from '../config/uiConfig';
import { cameraService } from '../tracking/cameraService';
import { handTracker } from '../tracking/handTracker';
import { Video, ShieldCheck, AlertTriangle, MousePointer, ArrowLeft } from 'lucide-react';

export const CameraGate: React.FC = () => {
  const cameraStatus = useAppStore((state) => state.cameraStatus);
  const cameraErrorMessage = useAppStore((state) => state.cameraErrorMessage);
  const setCameraStatus = useAppStore((state) => state.setCameraStatus);
  const [isInitializing, setIsInitializing] = useState(false);

  // If camera is granted or user chose mouse exploration mode, hide the gate
  if (cameraStatus === 'granted' || cameraStatus === 'mouse') return null;

  const handleEnableCamera = async () => {
    setIsInitializing(true);
    try {
      // 1. Initialize MediaPipe HandLandmarker with local wasm/model
      await handTracker.initialize();

      // 2. Request camera stream
      await cameraService.requestCamera();

      // 3. Set camera status to granted - WebcamOverlay will attach stream and run loop
      setCameraStatus('granted');
    } catch (err: any) {
      console.error('Camera initialization failed:', err);
      const msg = err.message || '';
      if (msg.includes('PERMISSION_DENIED')) {
        setCameraStatus('denied', 'Camera permission was denied. Please allow camera access in your browser address bar.');
      } else if (msg.includes('NO_CAMERA_FOUND')) {
        setCameraStatus('error', 'No webcam detected on this device. Connect a camera and reload.');
      } else if (msg.includes('CAMERA_IN_USE')) {
        setCameraStatus('error', 'Camera is currently in use by another application or tab.');
      } else if (msg.includes('UNSUPPORTED')) {
        setCameraStatus('unsupported', 'WebRTC camera access requires HTTPS or localhost.');
      } else {
        setCameraStatus('error', msg || 'Failed to initialize vision tracking.');
      }
    } finally {
      setIsInitializing(false);
    }
  };

  const handleDismissToMouse = () => {
    setCameraStatus('mouse');
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: 'rgba(5, 8, 17, 0.75)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        zIndex: 45,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        className="glass-panel tech-bracket hologram-scan"
        style={{
          maxWidth: 480,
          width: '100%',
          borderRadius: 12,
          padding: '28px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 18,
        }}
      >
        {cameraStatus === 'denied' || cameraStatus === 'error' || cameraStatus === 'unsupported' ? (
          <>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ef4444',
              }}
            >
              <AlertTriangle size={28} />
            </div>

            <div>
              <h3 style={{ margin: '0 0 6px', fontSize: 18, color: '#ffffff' }}>
                Camera Access Needed
              </h3>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#94a3b8' }}>
                {cameraErrorMessage}
              </p>
            </div>

            <div
              style={{
                background: 'rgba(0, 0, 0, 0.3)',
                padding: '12px',
                borderRadius: 6,
                fontSize: 11,
                textAlign: 'left',
                color: '#cbd5e1',
                lineHeight: 1.6,
                width: '100%',
              }}
            >
              <strong style={{ color: '#00f0ff' }}>To enable camera access:</strong>
              <ol style={{ margin: '6px 0 0 16px', padding: 0 }}>
                <li>Click the <strong>camera icon / lock icon</strong> in the browser URL bar.</li>
                <li>Set Camera permission to <strong>Allow</strong>.</li>
                <li>Reload or click <strong>Retry Connection</strong> below.</li>
              </ol>
            </div>

            <div style={{ display: 'flex', gap: 10, width: '100%' }}>
              <button
                className="tech-button"
                onClick={handleEnableCamera}
                disabled={isInitializing}
                style={{ flex: 1, justifyContent: 'center', padding: '10px' }}
              >
                {isInitializing ? 'Connecting...' : 'Retry Connection'}
              </button>
              <button
                className="tech-button"
                onClick={handleDismissToMouse}
                style={{ flex: 1, justifyContent: 'center', padding: '10px', color: '#94a3b8' }}
              >
                Continue with Mouse
              </button>
            </div>

            <a
              href={UI_CONFIG.GITHUB_REPO_URL}
              className="tech-button"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '8px',
                fontSize: 11,
                color: '#94a3b8',
                textDecoration: 'none',
                background: 'transparent',
                borderColor: 'rgba(148, 163, 184, 0.25)',
              }}
            >
              <ArrowLeft size={12} />
              <span>Exit to GitHub Repository</span>
            </a>
          </>
        ) : (
          <>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: 'rgba(0, 240, 255, 0.12)',
                border: '1px solid var(--cyan-accent)',
                boxShadow: '0 0 20px rgba(0, 240, 255, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#00f0ff',
              }}
            >
              <Video size={28} />
            </div>

            <div>
              <div style={{ fontSize: 11, color: '#00f0ff', letterSpacing: '0.15em', fontWeight: 700, marginBottom: 4 }}>
                OPTICAL TRACKING INITIALIZATION
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 20, color: '#ffffff', fontWeight: 600 }}>
                Enable Hand Motion Tracking
              </h2>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#94a3b8' }}>
                Interact with 3D atomic structures using natural pointing, pinching, fist-rotation, and two-hand scaling gestures.
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                padding: '8px 14px',
                borderRadius: 6,
                fontSize: 11,
                color: '#a7f3d0',
              }}
            >
              <ShieldCheck size={16} color="#10b981" />
              <span>Privacy Guaranteed: Video frames are computed entirely on-device and never stored or transmitted.</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', marginTop: 4 }}>
              <button
                className="tech-button"
                onClick={handleEnableCamera}
                disabled={isInitializing}
                style={{
                  justifyContent: 'center',
                  padding: '12px',
                  fontSize: 13,
                  background: 'rgba(0, 240, 255, 0.25)',
                  color: '#ffffff',
                }}
              >
                {isInitializing ? 'Initializing Vision Engine...' : 'Enable Camera & Track Hands'}
              </button>

              <button
                className="tech-button"
                onClick={handleDismissToMouse}
                style={{
                  justifyContent: 'center',
                  padding: '8px',
                  fontSize: 11,
                  color: '#94a3b8',
                  background: 'transparent',
                  border: 'none',
                }}
              >
                <MousePointer size={12} />
                <span>Or explore with mouse orbit / zoom</span>
              </button>

              <a
                href={UI_CONFIG.GITHUB_REPO_URL}
                className="tech-button"
                style={{
                  justifyContent: 'center',
                  padding: '8px',
                  fontSize: 11,
                  color: '#94a3b8',
                  textDecoration: 'none',
                  background: 'transparent',
                  borderColor: 'rgba(148, 163, 184, 0.25)',
                }}
              >
                <ArrowLeft size={12} />
                <span>Exit to GitHub Repository</span>
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
