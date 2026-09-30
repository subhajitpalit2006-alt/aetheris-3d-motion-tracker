import { distance2D } from './geometry';
import { GESTURE_CONFIG } from '../config/gestureConfig';

export interface PinchPoint {
  x: number;
  y: number;
}

export interface TwoHandUpdateResult {
  isScaling: boolean;
  isCoolingDown: boolean;
  scale: number;
  centerScreenPos: { x: number; y: number } | null;
  ratio: number;
}

export class TwoHandGestureTracker {
  private isScaling = false;
  private startDistance = 0;
  private startScale = 1.0;
  private currentScale = 1.0;
  private cooldownMs = 0;

  public get active(): boolean {
    return this.isScaling;
  }

  public get coolingDown(): boolean {
    return this.cooldownMs > 0;
  }

  public reset(): void {
    this.isScaling = false;
    this.startDistance = 0;
    this.cooldownMs = 0;
  }

  public update(
    hand0Pinching: boolean,
    hand0Pos: PinchPoint | null,
    hand1Pinching: boolean,
    hand1Pos: PinchPoint | null,
    currentModelScale: number,
    deltaMs: number
  ): TwoHandUpdateResult {
    // Tick cooldown
    if (this.cooldownMs > 0) {
      this.cooldownMs = Math.max(0, this.cooldownMs - deltaMs);
    }

    const bothPinching = hand0Pinching && hand1Pinching && hand0Pos !== null && hand1Pos !== null;

    if (bothPinching && this.cooldownMs <= 0) {
      const curDist = distance2D(hand0Pos.x, hand0Pos.y, hand1Pos.x, hand1Pos.y);

      // Require a minimum separation so hands don't cause sudden jump if touching
      if (!this.isScaling && curDist > 20) {
        this.isScaling = true;
        this.startDistance = curDist;
        this.startScale = currentModelScale;
        this.currentScale = currentModelScale;
      }

      if (this.isScaling && this.startDistance > 0) {
        const ratio = curDist / this.startDistance;
        const unconstrainedScale = this.startScale * ratio;
        this.currentScale = Math.min(
          Math.max(unconstrainedScale, GESTURE_CONFIG.MIN_SCALE),
          GESTURE_CONFIG.MAX_SCALE
        );

        return {
          isScaling: true,
          isCoolingDown: false,
          scale: this.currentScale,
          centerScreenPos: {
            x: (hand0Pos.x + hand1Pos.x) * 0.5,
            y: (hand0Pos.y + hand1Pos.y) * 0.5,
          },
          ratio,
        };
      }
    } else {
      if (this.isScaling) {
        // Just released two-hand scale: trigger cooldown so single-hand gestures do not immediately fire
        this.isScaling = false;
        this.startDistance = 0;
        this.cooldownMs = GESTURE_CONFIG.TWO_HAND_PINCH_COOLDOWN_MS;
      }
    }

    return {
      isScaling: false,
      isCoolingDown: this.cooldownMs > 0,
      scale: currentModelScale,
      centerScreenPos: null,
      ratio: 1.0,
    };
  }
}
