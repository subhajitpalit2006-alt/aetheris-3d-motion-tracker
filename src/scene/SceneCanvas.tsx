import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { SCENE_CONFIG } from '../config/sceneConfig';
import { ModelRoot } from './ModelRoot';
import { Cursor3D } from './Cursor3D';
import { GlowRing } from './effects/GlowRing';
import { SubtleParticles } from './effects/SubtleParticles';
import { useAppStore } from '../store/useAppStore';

const RenderFpsMonitor: React.FC = () => {
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());

  useFrame(() => {
    frameCount.current++;
    const now = performance.now();
    const elapsed = now - lastTime.current;

    if (elapsed >= 500) {
      const fps = Math.round((frameCount.current * 1000) / elapsed);
      frameCount.current = 0;
      lastTime.current = now;

      const store = useAppStore.getState();
      store.setFpsData({
        ...store.fpsData,
        renderFps: fps,
      });
    }
  });

  return null;
};

export const SceneCanvas: React.FC = () => {
  const cameraStatus = useAppStore((state) => state.cameraStatus);
  const devMode = useAppStore((state) => state.devMode);

  // Enable mouse OrbitControls if camera is not active or in dev mode
  const enableMouseControls = cameraStatus !== 'granted' || devMode;

  return (
    <div style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, zIndex: 0 }}>
      <Canvas
        camera={{
          position: SCENE_CONFIG.CAMERA_DEFAULT_POS,
          fov: SCENE_CONFIG.CAMERA_FOV,
          near: SCENE_CONFIG.CAMERA_NEAR,
          far: SCENE_CONFIG.CAMERA_FAR,
        }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }}
        dpr={typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 2) : 1}
      >
        <color attach="background" args={[SCENE_CONFIG.BACKGROUND_COLOR]} />

        {/* Lighting Rig */}
        <ambientLight
          color={SCENE_CONFIG.AMBIENT_LIGHT_COLOR}
          intensity={SCENE_CONFIG.AMBIENT_LIGHT_INTENSITY}
        />
        <directionalLight
          color={SCENE_CONFIG.MAIN_LIGHT_COLOR}
          intensity={SCENE_CONFIG.MAIN_LIGHT_INTENSITY}
          position={SCENE_CONFIG.MAIN_LIGHT_POS}
        />
        <pointLight
          color={SCENE_CONFIG.RIM_LIGHT_COLOR}
          intensity={SCENE_CONFIG.RIM_LIGHT_INTENSITY}
          position={SCENE_CONFIG.RIM_LIGHT_POS}
        />

        {/* Ambient Sci-Fi Depth Particles */}
        <SubtleParticles />

        {/* 3D Model Root Container */}
        <ModelRoot />

        {/* 3D Visual Feedback Cursor and Glow Reticle */}
        <GlowRing />
        <Cursor3D />

        {/* FPS Counter */}
        <RenderFpsMonitor />

        {/* Fallback Mouse Orbit Controls */}
        {enableMouseControls && (
          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.05}
            minDistance={3}
            maxDistance={20}
          />
        )}
      </Canvas>
    </div>
  );
};
