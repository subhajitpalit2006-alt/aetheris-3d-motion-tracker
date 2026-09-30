import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ELEMENTS, POPULAR_ELEMENT_KEYS, ALL_ELEMENT_KEYS } from '../data/elements';
import { Layers, ChevronRight, ChevronLeft, X, ChevronDown, Check } from 'lucide-react';

export const ModelPicker: React.FC = () => {
  const selectedElementKey = useAppStore((state) => state.selectedElementKey);
  const setSelectedElementKey = useAppStore((state) => state.setSelectedElementKey);
  const [showAllElements, setShowAllElements] = useState(false);

  const selectedModelId = useAppStore((state) => state.selectedModelId);
  const setSelectedModelId = useAppStore((state) => state.setSelectedModelId);

  const isModelPickerOpen = useAppStore((state) => state.isModelPickerOpen);
  const setModelPickerOpen = useAppStore((state) => state.setModelPickerOpen);

  const currentElement = ELEMENTS[selectedElementKey] || ELEMENTS['C'];

  // Minimized Trigger Pill when panel is closed
  if (!isModelPickerOpen) {
    return (
      <button
        onClick={() => setModelPickerOpen(true)}
        className="glass-panel tech-bracket"
        style={{
          position: 'absolute',
          top: 72,
          left: 20,
          zIndex: 30,
          borderRadius: 6,
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'rgba(5, 8, 17, 0.85)',
          border: '1px solid rgba(0, 240, 255, 0.3)',
          color: '#ffffff',
          cursor: 'pointer',
          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.4)',
          transition: 'all 0.2s ease',
        }}
        title="Open Model and Element Selector"
      >
        <Layers size={13} color="#00f0ff" />
        <span style={{ fontSize: 11, fontWeight: 600, color: '#f8fafc' }}>
          {selectedModelId === 'water_molecule' ? 'H₂O Molecule' : `${currentElement.name} (${currentElement.symbol})`}
        </span>
        <span style={{ fontSize: 10, color: '#00f0ff', background: 'rgba(0, 240, 255, 0.15)', padding: '1px 5px', borderRadius: 3 }}>
          Change
        </span>
        <ChevronDown size={12} color="#94a3b8" />
      </button>
    );
  }

  const handleSelectElement = (key: string) => {
    setSelectedElementKey(key);
    // Automatically close panel to clear screen
    setModelPickerOpen(false);
  };

  const handleSelectModel = (modelId: string) => {
    setSelectedModelId(modelId);
    if (modelId === 'water_molecule') {
      setModelPickerOpen(false);
    }
  };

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
        width: showAllElements ? 260 : 180,
        maxHeight: 380, // Prevent overlapping with webcam preview at bottom
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.65)',
        transition: 'width 0.2s ease',
      }}
    >
      {/* Header bar with Close Button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Layers size={13} color="#00f0ff" />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#94a3b8' }}>
            SELECT MODEL
          </span>
        </div>
        <button
          onClick={() => setModelPickerOpen(false)}
          style={{
            background: 'none',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '2px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 4,
          }}
          title="Close Selector"
        >
          <X size={15} />
        </button>
      </div>

      {/* Model Mode Switcher */}
      <div style={{ display: 'flex', gap: 4, background: 'rgba(0,0,0,0.3)', padding: 2, borderRadius: 4 }}>
        <button
          onClick={() => handleSelectModel('bohr_atom')}
          style={{
            flex: 1,
            padding: '5px',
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
          onClick={() => handleSelectModel('water_molecule')}
          style={{
            flex: 1,
            padding: '5px',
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8' }}>
              PERIODIC ELEMENT
            </span>
            <button
              onClick={() => setShowAllElements(!showAllElements)}
              style={{
                background: 'none',
                border: 'none',
                color: '#00f0ff',
                cursor: 'pointer',
                padding: '2px 4px',
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                fontSize: 10,
              }}
              title={showAllElements ? 'Show Popular Only' : 'Show All 20 Elements + Fe'}
            >
              <span>{showAllElements ? 'Compact' : 'All (21)'}</span>
              {showAllElements ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
            </button>
          </div>

          {/* Element List (Scroller) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              overflowY: 'auto',
              maxHeight: 220,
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
                  onClick={() => handleSelectElement(key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 8px',
                    background: isSelected ? 'rgba(0, 240, 255, 0.25)' : 'rgba(255, 255, 255, 0.03)',
                    border: isSelected ? '1px solid #00f0ff' : '1px solid transparent',
                    borderRadius: 4,
                    color: isSelected ? '#ffffff' : '#cbd5e1',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: 12, color: isSelected ? '#00f0ff' : '#94a3b8', width: 20 }}>
                      {el.symbol}
                    </span>
                    <span style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {el.name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontSize: 9, color: '#64748b' }}>#{el.atomicNumber}</span>
                    {isSelected && <Check size={12} color="#00f0ff" />}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11 }}>
          <div style={{ color: '#00f0ff', fontWeight: 700 }}>WATER MOLECULE (H₂O)</div>
          <div style={{ color: '#cbd5e1', fontSize: 11, lineHeight: 1.4 }}>
            Bent molecular geometry (104.5°) with two polar covalent O-H bonds.
          </div>
          <div style={{ background: 'rgba(0, 240, 255, 0.05)', padding: 6, borderRadius: 4, color: '#94a3b8', fontSize: 10 }}>
            Interact with Oxygen core or pull Hydrogen atoms against the elastic covalent bond.
          </div>
          <button
            onClick={() => setModelPickerOpen(false)}
            className="tech-button"
            style={{ justifyContent: 'center', padding: '6px', fontSize: 11, marginTop: 4 }}
          >
            Done
          </button>
        </div>
      )}
    </aside>
  );
};
