import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { Minimize2, Maximize2, Camera } from 'lucide-react';

export const WebcamOverlay: React.FC<{
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
}> = ({ videoRef, canvasRef }) => {
  const isWebcamPreviewOpen = useAppStore((state) => state.isWebcamPreviewOpen);
  const setWebcamPreviewOpen = useAppStore((state) => state.setWebcamPreviewOpen);
  const cameraStatus = useAppStore((state) => state.cameraStatus);

  const isVisible = cameraStatus === 'granted';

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
        height: isVisible ? (isWebcamPreviewOpen ? 165 : 44) : 0,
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
          height: 137,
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
            transform: 'scaleX(-1)', // Mirrored skeleton overlay
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  );
};
