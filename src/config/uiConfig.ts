/**
 * UI theme, HUD dimensions, and throttle intervals.
 */

export const UI_CONFIG = {
  // Throttle Rates
  UI_UPDATE_INTERVAL_MS: 100, // 10 Hz maximum for HUD state changes
  FPS_SAMPLE_WINDOW_MS: 500,

  // Theme Colors
  THEME: {
    BG_BASE: '#050811',
    GLASS_BG: 'rgba(7, 14, 28, 0.75)',
    GLASS_BORDER: 'rgba(0, 240, 255, 0.25)',
    GLASS_BORDER_HOVER: 'rgba(0, 240, 255, 0.6)',
    CYAN_ACCENT: '#00f0ff',
    AMBER_ACCENT: '#ffaa00',
    GREEN_ACCENT: '#10b981',
    RED_ACCENT: '#ef4444',
    TEXT_PRIMARY: '#f8fafc',
    TEXT_MUTED: '#94a3b8',
    TEXT_DIM: '#64748b',
  },

  // Breakpoints
  MOBILE_BREAKPOINT: 860, // Screen width at which InfoPanel shifts to bottom sheet

  // Repository link for Exit / Return to GitHub
  GITHUB_REPO_URL: 'https://github.com/subhajitpalit2006-alt/aetheris-3d-motion-tracker',

  // Z-Indices
  Z_INDEX: {
    SCENE: 0,
    OVERLAYS: 10,
    HUD: 20,
    SIDE_PANELS: 30,
    MODALS: 40,
    CURSOR: 50,
  },
} as const;
