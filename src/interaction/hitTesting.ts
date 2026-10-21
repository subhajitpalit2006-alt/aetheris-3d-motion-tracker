import { distance2D } from '../gestures/geometry';
import { GESTURE_CONFIG } from '../config/gestureConfig';

export interface ScreenInteractable {
  id: string;
  screenX: number;
  screenY: number;
  radius?: number; // optional custom radius in px
}

export interface HitTestResult {
  hoveredId: string | null;
  distance: number;
}

/**
 * Finds the nearest interactable to the cursor in screen space, applying hysteresis
 * to prevent jittering when the cursor is between two close targets.
 */
export function hitTestInteractables(
  cursorScreenPos: { x: number; y: number },
  interactables: ScreenInteractable[],
  currentHoverId: string | null = null,
  hoverRadius: number = GESTURE_CONFIG.ATOM_HOVER_RADIUS,
  hysteresisFactor: number = GESTURE_CONFIG.ATOM_HOVER_HYSTERESIS
): HitTestResult {
  if (interactables.length === 0) {
    return { hoveredId: null, distance: Infinity };
  }

  let nearestId: string | null = null;
  let nearestDist = Infinity;
  let currentTargetDist = Infinity;
  let currentTargetRadius = hoverRadius;

  for (const item of interactables) {
    const d = distance2D(cursorScreenPos.x, cursorScreenPos.y, item.screenX, item.screenY);
    const effectiveRadius = item.radius ?? hoverRadius;

    if (item.id === currentHoverId) {
      currentTargetDist = d;
      currentTargetRadius = effectiveRadius;
    }

    if (d < effectiveRadius && d < nearestDist) {
      nearestDist = d;
      nearestId = item.id;
    }
  }

  // If we already have a hovered item, give it hysteresis priority
  if (currentHoverId !== null) {
    const maxDropDistance = currentTargetRadius * hysteresisFactor;
    // If the currently hovered item is still within the extended hysteresis boundary
    // and no other target is substantially closer (at least 20px closer), keep it!
    if (currentTargetDist <= maxDropDistance) {
      if (nearestId === null || currentTargetDist < nearestDist + 20) {
        return { hoveredId: currentHoverId, distance: currentTargetDist };
      }
    }
  }

  return { hoveredId: nearestId, distance: nearestDist };
}

/**
 * Tests whether the hand cursor or center is within intentional engagement distance of the model.
 */
export function isHandEngagedWithModel(
  handScreenPos: { x: number; y: number },
  modelScreenPos: { x: number; y: number },
  engagementRadius: number = GESTURE_CONFIG.MODEL_ENGAGEMENT_RADIUS
): boolean {
  const d = distance2D(handScreenPos.x, handScreenPos.y, modelScreenPos.x, modelScreenPos.y);
  return d <= engagementRadius;
}
