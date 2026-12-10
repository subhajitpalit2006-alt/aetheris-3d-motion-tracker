import { GestureState, HandPoseType } from './types';
import { GESTURE_CONFIG } from '../config/gestureConfig';

export interface StateMachineInput {
  pose: HandPoseType;
  isHoveringInteractable: boolean;
  isEngagedWithModel: boolean;
  timestamp: number;
  isTrackingValid: boolean;
}

export class HandGestureStateMachine {
  private currentState: GestureState = 'IDLE';
  private candidateState: GestureState = 'IDLE';
  private candidateFrames = 0;
  private lastValidTimestamp = 0;
  private wasPinching = false;

  constructor(public readonly handId: number) {}

  public get state(): GestureState {
    return this.currentState;
  }

  public get isPinching(): boolean {
    return this.wasPinching;
  }

  /**
   * Resets the state machine immediately (e.g. on manual tracking reset or two-hand override).
   */
  public reset(): void {
    this.currentState = 'IDLE';
    this.candidateState = 'IDLE';
    this.candidateFrames = 0;
    this.wasPinching = false;
  }

  /**
   * Advances the state machine by one frame.
   */
  public update(input: StateMachineInput): GestureState {
    const { pose, isHoveringInteractable, isEngagedWithModel, timestamp, isTrackingValid } = input;

    // Handle tracking loss with grace period
    if (!isTrackingValid) {
      if (this.lastValidTimestamp > 0 && timestamp - this.lastValidTimestamp < GESTURE_CONFIG.TRACKING_LOSS_GRACE_MS) {
        // Within grace period: hold state to bridge flicker
        return this.currentState;
      }
      // Grace period expired: safely release everything
      this.reset();
      return 'IDLE';
    }

    this.lastValidTimestamp = timestamp;

    // Update internal pinch memory: maintain hysteresis while actively dragging
    if (this.currentState === 'PINCH_ACTIVE' || pose === 'PINCH') {
      this.wasPinching = true;
    } else if (pose === 'OPEN_PALM' || pose === 'IDLE') {
      this.wasPinching = false;
    }

    // Determine target candidate state from current inputs
    let desiredState: GestureState = 'IDLE';

    if (pose === 'PINCH') {
      // Pinch takes precedence if already pinching or starting pinch
      desiredState = 'PINCH_ACTIVE';
    } else if (pose === 'FIST') {
      // User requirement: Fist only rotates if hand is intentionally engaged with the model!
      // If the hand is in the background or far from the model, ignore fist rotation.
      if (isEngagedWithModel || this.currentState === 'FIST_ROTATE') {
        desiredState = 'FIST_ROTATE';
      } else {
        desiredState = 'IDLE';
      }
    } else if (pose === 'POINT') {
      desiredState = isHoveringInteractable ? 'HOVER' : 'IDLE';
    } else {
      desiredState = 'IDLE';
    }

    // Mutual exclusivity locks:
    // If currently rotating, do not allow sudden jump to pinch unless fist is broken
    if (this.currentState === 'FIST_ROTATE' && pose === 'FIST') {
      desiredState = 'FIST_ROTATE';
    }

    // If currently pinching, do not allow sudden jump to fist
    if (this.currentState === 'PINCH_ACTIVE' && pose === 'PINCH') {
      desiredState = 'PINCH_ACTIVE';
    }

    // Debounce state transitions
    if (desiredState === this.currentState) {
      this.candidateState = desiredState;
      this.candidateFrames = 0;
    } else {
      if (desiredState === this.candidateState) {
        this.candidateFrames++;
        const requiredFrames = desiredState === 'IDLE'
          ? GESTURE_CONFIG.EXIT_FRAMES
          : (isHoveringInteractable && desiredState === 'PINCH_ACTIVE'
              ? Math.min(2, GESTURE_CONFIG.ENTER_FRAMES)
              : GESTURE_CONFIG.ENTER_FRAMES);

        if (this.candidateFrames >= requiredFrames) {
          this.currentState = desiredState;
          this.candidateFrames = 0;
        }
      } else {
        this.candidateState = desiredState;
        this.candidateFrames = 1;
      }
    }

    return this.currentState;
  }
}
