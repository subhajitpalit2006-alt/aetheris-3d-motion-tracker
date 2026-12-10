import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { ELEMENTS } from '../data/elements';
import { interactionEngine } from '../interaction/interactionEngine';
import { cameraService } from '../tracking/cameraService';
import { handTracker } from '../tracking/handTracker';
import { HelpCircle, Activity, RotateCcw, Eye, Layers, LogOut, Video } from 'lucide-react';

export const Hud: React.FC = () => {
  const selectedModelId = useAppStore((state) => state.selectedModelId);
  const selectedElementKey = useAppStore((state) => state.selectedElementKey);
  const element = ELEMENTS[selectedElementKey] || ELEMENTS['C'];

  const cameraStatus = useAppStore((state) => state.cameraStatus);
  const isPerfMeterOpen = useAppStore((state) => state.isPerfMeterOpen);
  const setPerfMeterOpen = useAppStore((state) => state.setPerfMeterOpen);
  const setTutorialOpen = useAppStore((state) => state.setTutorialOpen);
  const isWebcamPreviewOpen = useAppStore((state) => state.isWebcamPreviewOpen);
  const setWebcamPreviewOpen = useAppStore((state) => state.setWebcamPreviewOpen);
  const toggleModelPicker = useAppStore((state) => state.toggleModelPicker);
  const isModelPickerOpen = useAppStore((state) => state.isModelPickerOpen);
  const setModelPickerOpen = useAppStore((state) => state.setModelPickerOpen);
  const setCameraStatus = useAppStore((state) => state.setCameraStatus);
  const setActiveGestureLabel = useAppStore((state) => state.setActiveGestureLabel);
  const triggerOrbitReset = useAppStore((state) => state.triggerOrbitReset);

  const handleResetOrientation = () => {
    interactionEngine.resetTransform();
    triggerOrbitReset();
  };

  const handleExitSession = () => {
    handTracker.stop();
    cameraService.stopCamera();
    interactionEngine.resetTransform();
    triggerOrbitReset();
    setModelPickerOpen(false);
    setTutorialOpen(false);
    setActiveGestureLabel('RAISE HAND IN FRONT OF WEBCAM TO INTERACT');
    setCameraStatus('prompt');
  };

  const handleCameraButton = () => {
    if (cameraStatus === 'granted') {
      setWebcamPreviewOpen(!isWebcamPreviewOpen);
    } else {
      setCameraStatus('prompt');
    }
  };

  const isWater = selectedModelId === 'water_molecule';

  return (
    <header
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        padding: '12px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        pointerEvents: 'none',
        zIndex: 20,
      }}
    >
      {/* Left: Branding & Model Indicator (Clickable to toggle picker) */}
      <div
        className="glass-panel tech-bracket"
        onClick={toggleModelPicker}
        style={{
          padding: '8px 16px',
          borderRadius: 6,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          pointerEvents: 'auto',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
        }}
        title="Click to toggle Model & Element selector"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: '#00f0ff', fontSize: 13, fontWeight: 700, letterSpacing: '0.15em' }}>
            AETHERIS
          </span>
          <span style={{ color: '#64748b', fontSize: 11 }}>//</span>
          <span style={{ color: '#94a3b8', fontSize: 11, letterSpacing: '0.08em' }}>
            SPATIAL LAB
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
          <span style={{ fontSize: 11, color: '#00f0ff', opacity: 0.8 }}>MODEL:</span>
          {isWater ? (
            <>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#f8fafc' }}>
                Water Molecule (H₂O)
              </span>
              <span style={{ fontSize: 10, color: '#00f0ff', background: 'rgba(0, 240, 255, 0.15)', padding: '1px 6px', borderRadius: 3 }}>
                Polar Covalent
              </span>
            </>
          ) : (
            <>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#f8fafc' }}>
                {element.name} ({element.symbol})
              </span>
              <span style={{ fontSize: 10, color: '#94a3b8', background: 'rgba(0, 240, 255, 0.12)', padding: '1px 6px', borderRadius: 3 }}>
                Z = {element.atomicNumber}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right: Technical Controls & Toggles */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          flexWrap: 'wrap',
          gap: 8,
          pointerEvents: 'auto',
        }}
      >
        {/* Toggle Model Selector */}
        <button
          className={`tech-button ${isModelPickerOpen ? 'active' : ''}`}
          onClick={toggleModelPicker}
          title="Toggle Model Selector"
        >
          <Layers size={13} />
          <span>Models</span>
        </button>

        {/* Reset Transform */}
        <button
          className="tech-button"
          onClick={handleResetOrientation}
          title="Reset Model Position, Orientation, Scale, and Camera"
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>

        {/* Webcam Preview Toggle or Enable Camera */}
        <button
          className={`tech-button ${cameraStatus === 'granted' && isWebcamPreviewOpen ? 'active' : ''}`}
          onClick={handleCameraButton}
          title={cameraStatus === 'granted' ? 'Toggle Webcam Preview' : 'Enable Webcam Hand Tracking'}
        >
          {cameraStatus === 'granted' ? <Eye size={13} /> : <Video size={13} />}
          <span>{cameraStatus === 'granted' ? 'Cam View' : 'Enable Cam'}</span>
        </button>

        {/* Perf Meter Toggle */}
        <button
          className={`tech-button ${isPerfMeterOpen ? 'active' : ''}`}
          onClick={() => setPerfMeterOpen(!isPerfMeterOpen)}
          title="Toggle Performance Diagnostics"
        >
          <Activity size={13} />
          <span>Perf</span>
        </button>

        {/* Tutorial / Help */}
        <button
          className="tech-button"
          onClick={() => setTutorialOpen(true)}
          title="How to Interact (Gesture Guide)"
        >
          <HelpCircle size={13} />
          <span>Guide</span>
        </button>

        {/* Exit Session / Stop Camera */}
        <button
          className="tech-button danger"
          onClick={handleExitSession}
          title="Stop Camera & Exit to Menu"
        >
          <LogOut size={13} />
          <span>Exit</span>
        </button>
      </div>
    </header>
  );
};
