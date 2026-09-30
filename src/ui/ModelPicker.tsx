import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ELEMENTS, POPULAR_ELEMENT_KEYS, ALL_ELEMENT_KEYS } from '../data/elements';
import { Layers, ChevronRight, ChevronLeft } from 'lucide-react';

export const ModelPicker: React.FC = () => {
  const selectedElementKey = useAppStore((state) => state.selectedElementKey);
  const setSelectedElementKey = useAppStore((state) => state.setSelectedElementKey);
  const [showAllElements, setShowAllElements] = useState(false);

  const selectedModelId = useAppStore((state) => state.selectedModelId);
  const setSelectedModelId = useAppStore((state) => state.setSelectedModelId);

  return (
    <aside
      className="glass-panel tech-bracket"
      style={{
        position: 'absolute',
        top: 72,
        left: 20,
        zIndex: 30,
        borderRadius: 8,
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        maxHeight: 'calc(100vh - 120px)',
        width: showAllElements ? 260 : 150,
        transition: 'width 0.25s ease',
      }}
    >
      {/* Model Mode Switcher */}
      <div style={{ display: 'flex', gap: 4, background: 'rgba(0,0,0,0.3)', padding: 2, borderRadius: 4 }}>
        <button
          onClick={() => setSelectedModelId('bohr_atom')}
          style={{
            flex: 1,
            padding: '4px',
            fontSize: 10,
            fontWeight: 700,
            border: 'none',
            borderRadius: 3,
            background: selectedModelId === 'bohr_atom' ? 'rgba(0, 240, 255, 0.25)' : 'transparent',
            color: selectedModelId === 'bohr_atom' ? '#ffffff' : '#94a3b8',
            cursor: 'pointer',
          }}
        >
          Atom
        </button>
        <button
          onClick={() => setSelectedModelId('water_molecule')}
          style={{
            flex: 1,
            padding: '4px',
            fontSize: 10,
            fontWeight: 700,
            border: 'none',
            borderRadius: 3,
            background: selectedModelId === 'water_molecule' ? 'rgba(0, 240, 255, 0.25)' : 'transparent',
            color: selectedModelId === 'water_molecule' ? '#ffffff' : '#94a3b8',
            cursor: 'pointer',
          }}
        >
          H₂O
        </button>
      </div>

      {selectedModelId === 'bohr_atom' ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Layers size={14} color="#00f0ff" />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#94a3b8' }}>
                ELEMENT
              </span>
            </div>
            <button
              onClick={() => setShowAllElements(!showAllElements)}
              style={{
                background: 'none',
                border: 'none',
                color: '#00f0ff',
                cursor: 'pointer',
                padding: 2,
                display: 'flex',
                alignItems: 'center',
                fontSize: 10,
              }}
              title={showAllElements ? 'Show Popular Elements Only' : 'Show All 20 Elements + Fe'}
            >
              {showAllElements ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            </button>
          </div>

      {/* Element List */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          overflowY: 'auto',
          maxHeight: 'calc(100vh - 200px)',
          paddingRight: 4,
        }}
      >
        {(showAllElements ? ALL_ELEMENT_KEYS : POPULAR_ELEMENT_KEYS).map((key) => {
          const el = ELEMENTS[key];
          if (!el) return null;
          const isSelected = selectedElementKey === key;

          return (
            <button
              key={key}
              onClick={() => setSelectedElementKey(key)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 8px',
                background: isSelected ? 'rgba(0, 240, 255, 0.22)' : 'rgba(255, 255, 255, 0.03)',
                border: isSelected ? '1px solid #00f0ff' : '1px solid transparent',
                borderRadius: 4,
                color: isSelected ? '#ffffff' : '#cbd5e1',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 13, color: isSelected ? '#00f0ff' : '#94a3b8', width: 22 }}>
                  {el.symbol}
                </span>
                <span style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {el.name}
                </span>
              </div>
              <span style={{ fontSize: 10, color: '#64748b' }}>{el.atomicNumber}</span>
            </button>
          );
        })}
      </div>
      </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11 }}>
          <div style={{ color: '#00f0ff', fontWeight: 700 }}>WATER (H₂O)</div>
          <div style={{ color: '#cbd5e1', fontSize: 11, lineHeight: 1.4 }}>
            Bent molecular geometry (104.5°) with polar covalent O-H bonds.
          </div>
          <div style={{ background: 'rgba(0, 240, 255, 0.05)', padding: 6, borderRadius: 4, color: '#94a3b8', fontSize: 10 }}>
            Interact with Oxygen core or pull Hydrogen atoms against the elastic covalent bond.
          </div>
        </div>
      )}
    </aside>
  );
};
