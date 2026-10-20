import React, { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { cameraService } from '../tracking/cameraService';
import { handTracker } from '../tracking/handTracker';
import { Minimize2, Maximize2, Camera } from 'lucide-react';

export const WebcamOverlay: React.FC<{
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
}> = ({ videoRef, canvasRef }) => {
  const isWebcamPreviewOpen = useAppStore((state) => state.isWebcamPreviewOpen);
  const setWebcamPreviewOpen = useAppStore((state) => state.setWebcamPreviewOpen);
  const cameraStatus = useAppStore((state) => state.cameraStatus);
  const activeGestureLabel = useAppStore((state) => state.activeGestureLabel);

  const isVisible = cameraStatus === 'granted';

  // Ensure stream is bound and tracking starts when cameraStatus becomes granted
  useEffect(() => {
    if (cameraStatus !== 'granted') return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const stream = cameraService.getStream();
    if (!stream) return;

    video.srcObject = stream;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    let isCancelled = false;

    const startTracking = () => {
      if (isCancelled) return;
      handTracker.start(video, canvas, (metrics) => {
        const store = useAppStore.getState();
        store.setFpsData({
          renderFps: store.fpsData.renderFps,
          trackingFps: metrics.trackingFps,
          latencyMs: metrics.latencyMs,
          detectedHands: metrics.detectedHands,
        });
      });
    };

    const tryPlay = async () => {
      try {
        video.muted = true;
        await video.play();
        startTracking();
      } catch (err) {
        console.warn('Initial video.play() deferred, waiting for loadeddata:', err);
        video.onloadeddata = () => {
          if (!isCancelled) {
            video.play().then(startTracking).catch(console.error);
          }
        };
      }
    };

    if (video.readyState >= 2) {
      tryPlay();
    } else {
      video.onloadedmetadata = () => {
        tryPlay();
      };
    }

    return () => {
      isCancelled = true;
      handTracker.stop();
    };
  }, [cameraStatus, videoRef, canvasRef]);

  return (
    <div
      className="glass-panel tech-bracket"
      style={{
        position: 'absolute',
        bottom: 20,
        left: 20,
        zIndex: 25,
        borderRadius: 8,
        overflow: 'hidden',
        width: isVisible ? (isWebcamPreviewOpen ? 220 : 44) : 0,
        height: isVisible ? (isWebcamPreviewOpen ? 170 : 44) : 0,
        opacity: isVisible ? 1 : 0,
        pointerEvents: isVisible ? 'auto' : 'none',
        transition: 'width 0.25s ease, height 0.25s ease, opacity 0.25s ease',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header bar */}
      <div
        style={{
          height: 28,
          background: 'rgba(5, 8, 17, 0.9)',
          padding: '0 8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: isWebcamPreviewOpen ? '1px solid rgba(0, 240, 255, 0.15)' : 'none',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Camera size={12} color="#00f0ff" />
          {isWebcamPreviewOpen && (
            <span style={{ fontSize: 10, letterSpacing: '0.08em', fontWeight: 700, color: '#94a3b8' }}>
              VISION SENSOR
            </span>
          )}
        </div>

        <button
          onClick={() => setWebcamPreviewOpen(!isWebcamPreviewOpen)}
          style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
          title={isWebcamPreviewOpen ? 'Minimize Camera Preview' : 'Maximize Camera Preview'}
        >
          {isWebcamPreviewOpen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
        </button>
      </div>

      {/* Video & Canvas Overlay (Mirrored horizontally) */}
      <div
        style={{
          position: 'relative',
          width: 220,
          height: 142,
          backgroundColor: '#000000',
          overflow: 'hidden',
        }}
      >
        <video
          ref={videoRef}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: 'scaleX(-1)', // Mirrored display
            display: 'block',
          }}
          playsInline
          muted
          autoPlay
        />
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: 'scaleX(-1)', // Mirrored skeleton overlay
            pointerEvents: 'none',
          }}
        />

        {/* Visual prompt when hands are not yet in frame */}
        {activeGestureLabel.includes('RAISE HAND') && (
          <div
            style={{
              position: 'absolute',
              bottom: 8,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(5, 8, 17, 0.8)',
              border: '1px solid rgba(0, 240, 255, 0.4)',
              color: '#00f0ff',
              padding: '2px 8px',
              borderRadius: 12,
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: '0.04em',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
            }}
          >
            ✋ Raise hand to track
          </div>
        )}
      </div>
    </div>
  );
};
