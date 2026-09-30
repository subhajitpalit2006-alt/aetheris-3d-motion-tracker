import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { X, Hand, Rotate3d, Maximize2, Sparkles } from 'lucide-react';

export const HowToInteract: React.FC = () => {
  const isTutorialOpen = useAppStore((state) => state.isTutorialOpen);
  const setTutorialOpen = useAppStore((state) => state.setTutorialOpen);

  if (!isTutorialOpen) return null;

  const gestures = [
    {
      title: 'POINT & HOVER',
      icon: <Hand size={20} color="#00f0ff" />,
      desc: 'Extend your index finger. Move your hand to guide the 3D cursor; bring it close to any atom, nucleus, or electron to target it.',
    },
    {
      title: 'PINCH & DRAG',
      icon: <Sparkles size={20} color="#ffaa00" />,
      desc: 'Pinch thumb and index finger together. Pinching a particle grabs and pulls it; pinching open space moves the entire model.',
    },
    {
      title: 'FIST ROTATION',
      icon: <Rotate3d size={20} color="#38bdf8" />,
      desc: 'Close your hand into a fist near the model. Move your hand to rotate along yaw and pitch with smooth inertial damping.',
    },
    {
      title: 'TWO-HAND SCALE',
      icon: <Maximize2 size={20} color="#c084fc" />,
      desc: 'Pinch with both hands simultaneously. Move your hands apart to expand/zoom in, or together to contract/zoom out.',
    },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: 'rgba(5, 8, 17, 0.8)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        className="glass-panel tech-bracket hologram-scan"
        style={{
          maxWidth: 620,
          width: '100%',
          borderRadius: 12,
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 11, color: '#00f0ff', letterSpacing: '0.15em', fontWeight: 700 }}>
              USER MANUAL // GESTURAL PROTOCOL
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: 20, color: '#ffffff', fontWeight: 600 }}>
              Natural Hand Interaction
            </h2>
          </div>
          <button
            onClick={() => setTutorialOpen(false)}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
            title="Dismiss Guide"
          >
            <X size={20} />
          </button>
        </div>

        {/* Gestures grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          {gestures.map((g, idx) => (
            <div
              key={idx}
              style={{
                background: 'rgba(0, 240, 255, 0.04)',
                border: '1px solid rgba(0, 240, 255, 0.15)',
                borderRadius: 8,
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {g.icon}
                <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.05em', color: '#f8fafc' }}>
                  {g.title}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: '#94a3b8' }}>
                {g.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
          <span style={{ fontSize: 11, color: '#64748b' }}>
            Note: All computer vision calculations execute 100% locally on your device.
          </span>
          <button
            className="tech-button"
            onClick={() => setTutorialOpen(false)}
            style={{ padding: '8px 20px', fontSize: 13 }}
          >
            Acknowledge &amp; Begin
          </button>
        </div>
      </div>
    </div>
  );
};
