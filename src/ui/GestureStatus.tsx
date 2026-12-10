import React from 'react';
import { useAppStore } from '../store/useAppStore';

export const GestureStatus: React.FC = () => {
  const activeGestureLabel = useAppStore((state) => state.activeGestureLabel);
  const cameraStatus = useAppStore((state) => state.cameraStatus);

  if (cameraStatus !== 'granted' && cameraStatus !== 'mouse') {
    return (
      <div
        style={{
          position: 'absolute',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          pointerEvents: 'none',
        }}
      >
        <div
          className="glass-panel"
          style={{
            padding: '8px 20px',
            borderRadius: 24,
            fontSize: 12,
            letterSpacing: '0.12em',
            fontWeight: 600,
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#64748b' }} />
          <span>CAMERA INACTIVE // ENABLE CAMERA OR EXPLORE WITH MOUSE</span>
        </div>
      </div>
    );
  }

  // Determine accent color based on active gesture or mouse interaction
  let accentColor = '#00f0ff';
  if (activeGestureLabel.includes('PINCH') || activeGestureLabel.includes('DRAGGING') || activeGestureLabel.includes('MOVING')) {
    accentColor = '#ffaa00';
  } else if (activeGestureLabel.includes('FIST')) {
    accentColor = '#38bdf8';
  } else if (activeGestureLabel.includes('SCALE')) {
    accentColor = '#c084fc';
  } else if (activeGestureLabel.includes('LOST') || activeGestureLabel.includes('AWAITING')) {
    accentColor = '#94a3b8';
  }

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 20,
        pointerEvents: 'none',
      }}
    >
      <div
        className="glass-panel status-active-pulse"
        style={{
          padding: '8px 24px',
          borderRadius: 24,
          fontSize: 12,
          letterSpacing: '0.14em',
          fontWeight: 700,
          color: accentColor,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          border: `1px solid ${accentColor}55`,
          background: 'rgba(5, 8, 17, 0.85)',
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: accentColor,
            boxShadow: `0 0 10px ${accentColor}`,
          }}
        />
        <span>{activeGestureLabel}</span>
      </div>
    </div>
  );
};
