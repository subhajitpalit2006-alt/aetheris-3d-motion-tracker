import { create } from 'zustand';
import { ELEMENTS } from '../data/elements';

export type CameraStatus = 'prompt' | 'granted' | 'denied' | 'error' | 'unsupported';

export interface SelectedPartInfo {
  id: string;
  type: 'nucleus' | 'electron';
  elementKey?: string;
  shellIndex?: number;
  electronIndex?: number;
  charge?: string;
  title: string;
  description: string;
}

export interface FpsData {
  renderFps: number;
  trackingFps: number;
  latencyMs: number;
}

interface AppState {
  // Model & Element Selection
  selectedModelId: string;
  selectedElementKey: string;
  selectedPartInfo: SelectedPartInfo | null;
  isModelPickerOpen: boolean;

  // Camera & Tracking UI
  cameraStatus: CameraStatus;
  cameraErrorMessage: string | null;
  isWebcamPreviewOpen: boolean;
  trackingWarning: string | null;

  // Tutorial State
  isTutorialOpen: boolean;
  completedTutorialGestures: Record<string, boolean>;

  // Performance & HUD
  isPerfMeterOpen: boolean;
  activeGestureLabel: string;
  fpsData: FpsData;

  // Developer Mouse Interaction Fallback (?dev=1)
  devMode: boolean;

  // Actions
  setSelectedModelId: (id: string) => void;
  setSelectedElementKey: (key: string) => void;
  setSelectedPartInfo: (info: SelectedPartInfo | null) => void;
  setModelPickerOpen: (open: boolean) => void;
  toggleModelPicker: () => void;
  setCameraStatus: (status: CameraStatus, errorMsg?: string | null) => void;
  setWebcamPreviewOpen: (open: boolean) => void;
  setTrackingWarning: (warning: string | null) => void;
  setTutorialOpen: (open: boolean) => void;
  markGestureComplete: (gestureKey: string) => void;
  setPerfMeterOpen: (open: boolean) => void;
  setActiveGestureLabel: (label: string) => void;
  setFpsData: (data: FpsData) => void;
}

// Check for tutorial dismissal in localStorage
const TUTORIAL_STORAGE_KEY = 'aetheris_tutorial_completed';
const isTutorialDismissed = typeof window !== 'undefined' && localStorage.getItem(TUTORIAL_STORAGE_KEY) === 'true';

// Check dev query parameter
const isDevParam = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('dev') === '1';

export const useAppStore = create<AppState>((set) => ({
  selectedModelId: 'bohr_atom',
  selectedElementKey: 'C', // Carbon as default educational model
  selectedPartInfo: {
    id: 'nucleus',
    type: 'nucleus',
    elementKey: 'C',
    title: `${ELEMENTS['C'].name} (${ELEMENTS['C'].symbol}) Nucleus`,
    description: ELEMENTS['C'].blurb,
  },
  isModelPickerOpen: false,

  cameraStatus: 'prompt',
  cameraErrorMessage: null,
  isWebcamPreviewOpen: true,
  trackingWarning: null,

  isTutorialOpen: !isTutorialDismissed,
  completedTutorialGestures: {},

  isPerfMeterOpen: true,
  activeGestureLabel: 'READY // AWAITING INPUT',
  fpsData: { renderFps: 60, trackingFps: 0, latencyMs: 0 },

  devMode: isDevParam,

  setSelectedModelId: (id) => set({ selectedModelId: id }),
  setSelectedElementKey: (key) => {
    const el = ELEMENTS[key];
    set({
      selectedElementKey: key,
      selectedPartInfo: el
        ? {
            id: 'nucleus',
            type: 'nucleus',
            elementKey: key,
            title: `${el.name} (${el.symbol}) Nucleus`,
            description: el.blurb,
          }
        : null,
    });
  },
  setSelectedPartInfo: (info) => set({ selectedPartInfo: info }),
  setModelPickerOpen: (open) => set({ isModelPickerOpen: open }),
  toggleModelPicker: () => set((state) => ({ isModelPickerOpen: !state.isModelPickerOpen })),
  setCameraStatus: (cameraStatus, cameraErrorMessage = null) =>
    set({ cameraStatus, cameraErrorMessage }),
  setWebcamPreviewOpen: (isWebcamPreviewOpen) => set({ isWebcamPreviewOpen }),
  setTrackingWarning: (trackingWarning) => set({ trackingWarning }),
  setTutorialOpen: (open) => {
    if (!open && typeof window !== 'undefined') {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
    }
    set({ isTutorialOpen: open });
  },
  markGestureComplete: (gestureKey) =>
    set((state) => ({
      completedTutorialGestures: { ...state.completedTutorialGestures, [gestureKey]: true },
    })),
  setPerfMeterOpen: (isPerfMeterOpen) => set({ isPerfMeterOpen }),
  setActiveGestureLabel: (activeGestureLabel) => set({ activeGestureLabel }),
  setFpsData: (fpsData) => set({ fpsData }),
}));
