import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ELEMENTS } from '../data/elements';
import { UI_CONFIG } from '../config/uiConfig';
import { Atom, Zap, X, ChevronDown, ChevronUp } from 'lucide-react';

export const InfoPanel: React.FC = () => {
  const selectedPartInfo = useAppStore((state) => state.selectedPartInfo);
  const selectedElementKey = useAppStore((state) => state.selectedElementKey);
  const setSelectedPartInfo = useAppStore((state) => state.setSelectedPartInfo);

  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < UI_CONFIG.MOBILE_BREAKPOINT : false
  );
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < UI_CONFIG.MOBILE_BREAKPOINT);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!selectedPartInfo) return null;

  const element = ELEMENTS[selectedPartInfo.elementKey || selectedElementKey] || ELEMENTS['C'];
  const isMoleculePart = selectedPartInfo.id.startsWith('water_');
  const isNucleus = selectedPartInfo.type === 'nucleus';

  // Desktop (right floating card) vs Mobile (bottom drawer sheet)
  const containerStyle: React.CSSProperties = isMobile
    ? {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        maxHeight: isCollapsed ? '48px' : '45vh',
        zIndex: 30,
        borderTop: '1px solid var(--glass-border)',
        borderBottom: 'none',
        borderRadius: '16px 16px 0 0',
        transition: 'max-height 0.3s ease',
      }
    : {
        position: 'absolute',
        top: 72,
        right: 24,
        width: 320,
        maxHeight: isCollapsed ? '48px' : 'calc(100vh - 120px)',
        zIndex: 30,
        borderRadius: 8,
        transition: 'all 0.3s ease',
      };

  return (
    <aside className="glass-panel tech-bracket hologram-scan" style={containerStyle}>
      {/* Header bar */}
      <div
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: isCollapsed ? 'none' : '1px solid rgba(0, 240, 255, 0.15)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isNucleus ? (
            <Atom size={16} color="#00f0ff" />
          ) : (
            <Zap size={16} color="#ffaa00" />
          )}
          <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.06em', color: '#f8fafc' }}>
            {selectedPartInfo.title}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
            title={isCollapsed ? 'Expand Panel' : 'Collapse Panel'}
          >
            {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
          <button
            onClick={() => setSelectedPartInfo(null)}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
            title="Close Panel"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Body content */}
      {!isCollapsed && (
        <div style={{ padding: '14px', overflowY: 'auto', maxHeight: isMobile ? '35vh' : 'calc(100vh - 200px)' }}>
          {isMoleculePart ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: 'rgba(0, 240, 255, 0.08)', padding: '8px 10px', borderRadius: 4, border: '1px solid rgba(0, 240, 255, 0.2)' }}>
                <div style={{ color: '#00f0ff', fontSize: 10 }}>MOLECULAR COMPONENT</div>
                <div style={{ color: '#ffffff', fontSize: 13, fontWeight: 700 }}>
                  H₂O • Polar Covalent Bond (104.5°)
                </div>
              </div>

              <p style={{ fontSize: 12, lineHeight: 1.5, color: '#cbd5e1', margin: 0 }}>
                {selectedPartInfo.description}
              </p>

              <div style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic', background: 'rgba(0,0,0,0.2)', padding: '6px 8px', borderRadius: 4 }}>
                💡 Tip: Pinch or click-drag Hydrogen atoms to stretch the bond; drag Oxygen to move the whole molecule!
              </div>
            </div>
          ) : isNucleus ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Element Key Metrics Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  fontSize: 11,
                }}
              >
                <div style={{ background: 'rgba(0, 240, 255, 0.05)', padding: '6px 10px', borderRadius: 4, border: '1px solid rgba(0, 240, 255, 0.1)' }}>
                  <div style={{ color: '#94a3b8', fontSize: 10 }}>ATOMIC NUMBER</div>
                  <div style={{ color: '#00f0ff', fontSize: 14, fontWeight: 700 }}>{element.atomicNumber}</div>
                </div>
                <div style={{ background: 'rgba(0, 240, 255, 0.05)', padding: '6px 10px', borderRadius: 4, border: '1px solid rgba(0, 240, 255, 0.1)' }}>
                  <div style={{ color: '#94a3b8', fontSize: 10 }}>ATOMIC MASS</div>
                  <div style={{ color: '#00f0ff', fontSize: 14, fontWeight: 700 }}>{element.atomicMass} u</div>
                </div>
                <div style={{ background: 'rgba(255, 51, 102, 0.08)', padding: '6px 10px', borderRadius: 4, border: '1px solid rgba(255, 51, 102, 0.2)' }}>
                  <div style={{ color: '#ff3366', fontSize: 10 }}>PROTONS</div>
                  <div style={{ color: '#ffffff', fontSize: 14, fontWeight: 700 }}>{element.protons}</div>
                </div>
                <div style={{ background: 'rgba(56, 189, 248, 0.08)', padding: '6px 10px', borderRadius: 4, border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                  <div style={{ color: '#38bdf8', fontSize: 10 }}>NEUTRONS</div>
                  <div style={{ color: '#ffffff', fontSize: 14, fontWeight: 700 }}>{element.neutrons}</div>
                </div>
              </div>

              {/* Electron Configuration */}
              <div style={{ background: 'rgba(0, 240, 255, 0.04)', padding: '8px 10px', borderRadius: 4, border: '1px solid rgba(0, 240, 255, 0.1)' }}>
                <div style={{ color: '#94a3b8', fontSize: 10, marginBottom: 4 }}>ELECTRON CONFIGURATION</div>
                <div style={{ color: '#f8fafc', fontSize: 12, fontFamily: 'monospace', letterSpacing: '0.05em' }}>
                  {element.electronConfiguration}
                </div>
                <div style={{ color: '#00f0ff', fontSize: 11, marginTop: 4 }}>
                  Shells: [{element.shells.join(', ')}]
                </div>
              </div>

              {/* Blurb */}
              <p style={{ fontSize: 12, lineHeight: 1.5, color: '#cbd5e1', margin: 0 }}>
                {element.blurb}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: 'rgba(255, 170, 0, 0.08)', padding: '8px 10px', borderRadius: 4, border: '1px solid rgba(255, 170, 0, 0.2)' }}>
                <div style={{ color: '#ffaa00', fontSize: 10 }}>CHARGE</div>
                <div style={{ color: '#ffffff', fontSize: 14, fontWeight: 700 }}>-1 elementary charge (-e)</div>
              </div>

              <p style={{ fontSize: 12, lineHeight: 1.5, color: '#cbd5e1', margin: 0 }}>
                {selectedPartInfo.description}
              </p>

              <div style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic', background: 'rgba(0,0,0,0.2)', padding: '6px 8px', borderRadius: 4 }}>
                💡 Tip: Pinch to drag the electron out of orbit; release to observe the quantum harmonic spring return!
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
