/**
 * Scene, 3D camera, lighting, and procedural model dimensions.
 */

export const SCENE_CONFIG = {
  // Camera
  CAMERA_FOV: 50,
  CAMERA_NEAR: 0.1,
  CAMERA_FAR: 100,
  CAMERA_DEFAULT_POS: [0, 0, 8.5] as [number, number, number],

  // Background
  BACKGROUND_COLOR: '#050811',

  // Lighting
  AMBIENT_LIGHT_COLOR: '#0d1b2a',
  AMBIENT_LIGHT_INTENSITY: 0.8,
  MAIN_LIGHT_COLOR: '#e0f2fe',
  MAIN_LIGHT_INTENSITY: 1.5,
  MAIN_LIGHT_POS: [5, 8, 7] as [number, number, number],
  RIM_LIGHT_COLOR: '#00f0ff',
  RIM_LIGHT_INTENSITY: 2.0,
  RIM_LIGHT_POS: [-6, -4, -5] as [number, number, number],

  // Bohr Atom Model Dimensions
  ATOM: {
    NUCLEON_RADIUS: 0.18,
    NUCLEUS_MAX_RADIUS: 0.8,
    BASE_SHELL_RADIUS: 1.5,
    SHELL_SPACING: 0.85,
    ELECTRON_RADIUS: 0.12,
    ORBIT_SPEED_BASE: 0.8,
    ORBIT_LINE_WIDTH: 1.0,
    ORBIT_LINE_COLOR: '#00f0ff',
    ORBIT_LINE_OPACITY: 0.35,
    PROTON_COLOR: '#ff3366',
    NEUTRON_COLOR: '#38bdf8',
    ELECTRON_COLOR: '#00f0ff',
  },

  // Particles
  PARTICLES_COUNT: 250,
  PARTICLES_BOUNDS: 14,
  PARTICLES_COLOR: '#00f0ff',
  PARTICLES_OPACITY: 0.18,
} as const;
