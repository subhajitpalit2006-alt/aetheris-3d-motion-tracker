import * as THREE from 'three';
import React from 'react';
import { SelectedPartInfo } from '../store/useAppStore';

export type ModelCategory = 'atoms' | 'molecules' | 'biology' | 'physics' | 'astronomy';

export interface ModelInteractable {
  id: string;
  worldPosition: THREE.Vector3;
  radius: number; // in world units
  screenRadiusPx?: number;
  info: SelectedPartInfo;
  onDrag?: (worldDelta: THREE.Vector3, targetWorldPos?: THREE.Vector3) => void;
  onRelease?: () => void;
}

export interface EducationalModel {
  id: string;
  name: string;
  category: ModelCategory;
  description: string;
  Component: React.ComponentType<{
    modelRef: React.RefObject<THREE.Group>;
    onInteractablesReady?: (interactables: ModelInteractable[]) => void;
  }>;
}
