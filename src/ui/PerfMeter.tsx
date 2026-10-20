import React from 'react';
import { useAppStore } from '../store/useAppStore';

export const PerfMeter: React.FC = () => {
  const isPerfMeterOpen = useAppStore((state) => state.isPerfMeterOpen);
  const fpsData = useAppStore((state) => state.fpsData);
  const cameraStatus = useAppStore((state) => state.cameraStatus);

  if (!isPerfMeterOpen) return null;

  const renderColor = fpsData.renderFps >= 50 ? '#10b981' : fpsData.renderFps >= 30 ? '#ffaa00' : '#ef4444';
  const trackingColor = fpsData.trackingFps >= 24 ? '#10b981' : fpsData.trackingFps >= 15 ? '#ffaa00' : '#94a3b8';

  return (
    <div
      className="glass-panel"
      style={{
        position: 'absolute',
        top: 72,
        right: 360,
        zIndex: 25,
        borderRadius: 6,
        padding: '8px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        fontSize: 11,
        fontFamily: 'monospace',
      }}
    >
      <div>
        <span style={{ color: '#94a3b8', fontSize: 10, marginRight: 6 }}>RENDER:</span>
        <span style={{ color: renderColor, fontWeight: 700 }}>{fpsData.renderFps} FPS</span>
      </div>

      {cameraStatus === 'granted' && (
        <>
          <div style={{ width: 1, height: 12, background: 'rgba(0, 240, 255, 0.2)' }} />
          <div>
            <span style={{ color: '#94a3b8', fontSize: 10, marginRight: 6 }}>VISION:</span>
            <span style={{ color: trackingColor, fontWeight: 700 }}>{fpsData.trackingFps} FPS</span>
          </div>
          <div style={{ width: 1, height: 12, background: 'rgba(0, 240, 255, 0.2)' }} />
          <div>
            <span style={{ color: '#94a3b8', fontSize: 10, marginRight: 6 }}>LATENCY:</span>
            <span style={{ color: '#38bdf8', fontWeight: 700 }}>{fpsData.latencyMs} ms</span>
          </div>
          <div style={{ width: 1, height: 12, background: 'rgba(0, 240, 255, 0.2)' }} />
          <div>
            <span style={{ color: '#94a3b8', fontSize: 10, marginRight: 6 }}>HANDS:</span>
            <span
              style={{
                color: fpsData.detectedHands >= 2 ? '#c084fc' : fpsData.detectedHands === 1 ? '#00f0ff' : '#94a3b8',
                fontWeight: 700,
              }}
            >
              {fpsData.detectedHands}
            </span>
          </div>
        </>
      )}
    </div>
  );
};
