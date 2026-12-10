import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { SCENE_CONFIG } from '../config/sceneConfig';
import { ModelRoot } from './ModelRoot';
import { Cursor3D } from './Cursor3D';
import { GlowRing } from './effects/GlowRing';
import { SubtleParticles } from './effects/SubtleParticles';
import { useAppStore } from '../store/useAppStore';
import { interactionEngine } from '../interaction/interactionEngine';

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

type OrbitControlsHandle = React.ComponentRef<typeof OrbitControls>;

const CameraResetController: React.FC<{
  orbitRef: React.RefObject<OrbitControlsHandle | null>;
}> = ({ orbitRef }) => {
  const orbitResetCount = useAppStore((state) => state.orbitResetCount);
  const { camera } = useThree();

  useEffect(() => {
    if (orbitResetCount === 0) return;
    camera.position.set(...SCENE_CONFIG.CAMERA_DEFAULT_POS);
    camera.lookAt(0, 0, 0);
    if (orbitRef.current) {
      orbitRef.current.target.set(0, 0, 0);
      orbitRef.current.update();
    }
  }, [orbitResetCount, camera, orbitRef]);

  return null;
};

export const SceneCanvas: React.FC = () => {
  const cameraStatus = useAppStore((state) => state.cameraStatus);
  const devMode = useAppStore((state) => state.devMode);
  const orbitRef = useRef<OrbitControlsHandle | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [cursorStyle, setCursorStyle] = useState<'default' | 'grab' | 'grabbing'>('default');

  // Enable mouse OrbitControls in explicit mouse exploration mode (never fighting hand/dev mode)
  const enableMouseControls = cameraStatus === 'mouse' && !devMode;

  useEffect(() => {
    if (!enableMouseControls) {
      interactionEngine.clearMouseCursor();
      setCursorStyle('default');
      return;
    }

    const handleGlobalPointerUp = () => {
      interactionEngine.endMouseDrag();
      if (orbitRef.current) {
        orbitRef.current.enabled = true;
      }
      setCursorStyle(interactionEngine.hoveredId ? 'grab' : 'default');
    };

    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('pointercancel', handleGlobalPointerUp);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('pointercancel', handleGlobalPointerUp);
    };
  }, [enableMouseControls]);

  const getLocalCoords = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: clientX, y: clientY };
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enableMouseControls) return;
    const { x, y } = getLocalCoords(e.clientX, e.clientY);
    interactionEngine.setMouseCursor(x, y);
    if (interactionEngine.grabbedId) {
      setCursorStyle('grabbing');
    } else if (interactionEngine.hoveredId) {
      setCursorStyle('grab');
    } else {
      setCursorStyle('default');
    }
  };

  const handlePointerDownCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enableMouseControls || e.button !== 0) return;
    const { x, y } = getLocalCoords(e.clientX, e.clientY);
    const grabbed = interactionEngine.beginMouseDrag(x, y);
    if (grabbed) {
      if (orbitRef.current) {
        orbitRef.current.enabled = false;
      }
      setCursorStyle('grabbing');
    }
  };

  const handlePointerLeave = () => {
    if (!enableMouseControls) return;
    if (!interactionEngine.grabbedId) {
      interactionEngine.clearMouseCursor();
      setCursorStyle('default');
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerDownCapture={handlePointerDownCapture}
      onPointerLeave={handlePointerLeave}
      style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        cursor: cursorStyle,
      }}
    >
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

        {/* FPS Counter & Camera Reset */}
        <RenderFpsMonitor />
        <CameraResetController orbitRef={orbitRef} />

        {/* Interactive Mouse Orbit / Pan / Zoom Controls */}
        {enableMouseControls && (
          <OrbitControls
            ref={orbitRef}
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
