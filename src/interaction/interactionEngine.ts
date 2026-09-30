import * as THREE from 'three';
import { landmarkStore } from '../tracking/landmarkStore';
import { classifyHandPose } from '../gestures/handPose';
import { HandGestureStateMachine } from '../gestures/gestureStateMachine';
import { TwoHandGestureTracker } from '../gestures/twoHandGesture';
import { projectNormalizedToScreen } from '../gestures/geometry';
import { screenToNDC, unprojectToWorldPlane, worldToScreen } from './coordinateMapping';
import { hitTestInteractables, isHandEngagedWithModel, ScreenInteractable } from './hitTesting';
import { GESTURE_CONFIG } from '../config/gestureConfig';
import { ModelInteractable } from '../models/types';
import { useAppStore } from '../store/useAppStore';

class InteractionEngine {
  // Reusable vector and quaternion pools (zero runtime allocations in useFrame)
  private readonly _cursorWorldPos = new THREE.Vector3(0, 0, 0);
  private readonly _cursorScreenPos = { x: 0, y: 0 };
  private readonly _modelScreenPos = { x: 0, y: 0 };
  private readonly _modelPosition = new THREE.Vector3(0, 0, 0);
  private readonly _modelEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly _modelQuaternion = new THREE.Quaternion();
  private _modelScale = 1.0;

  // Velocity & Inertia
  private _rotVelocityY = 0;
  private _rotVelocityX = 0;

  // State machines for 2 hands
  private readonly sm0 = new HandGestureStateMachine(0);
  private readonly sm1 = new HandGestureStateMachine(1);
  private readonly twoHandTracker = new TwoHandGestureTracker();

  // Registry of current model interactables
  private interactables: ModelInteractable[] = [];
  private hoveredInteractableId: string | null = null;
  private lockedInteractableId: string | null = null;
  private grabbedInteractableId: string | null = null;
  private readonly _grabOffset = new THREE.Vector3();
  private readonly _lastHandPos = new THREE.Vector3();
  private readonly _lastScreenPos = { x: 0, y: 0 };

  // Status throttling
  private lastStatusUpdateMs = 0;
  private currentStatusText = 'READY // AWAITING INPUT';

  public get cursorWorldPosition(): THREE.Vector3 {
    return this._cursorWorldPos;
  }

  public get cursorScreenPosition(): { x: number; y: number } {
    return this._cursorScreenPos;
  }

  public get modelPosition(): THREE.Vector3 {
    return this._modelPosition;
  }

  public get modelQuaternion(): THREE.Quaternion {
    return this._modelQuaternion;
  }

  public get modelScale(): number {
    return this._modelScale;
  }

  public get hoveredId(): string | null {
    return this.hoveredInteractableId;
  }

  public get lockedId(): string | null {
    return this.lockedInteractableId;
  }

  public setLockedId(id: string | null): void {
    this.lockedInteractableId = id;
  }

  public get grabbedId(): string | null {
    return this.grabbedInteractableId;
  }

  public get isScaling(): boolean {
    return this.twoHandTracker.active;
  }

  public setInteractables(list: ModelInteractable[]): void {
    this.interactables = list;
    this.hoveredInteractableId = null;
    this.grabbedInteractableId = null;
    if (this.lockedInteractableId && !list.some((item) => item.id === this.lockedInteractableId)) {
      this.lockedInteractableId = null;
    }
  }

  public getInteractableById(id: string): ModelInteractable | undefined {
    return this.interactables.find((i) => i.id === id);
  }

  public resetTransform(): void {
    this._modelPosition.set(0, 0, 0);
    this._modelEuler.set(0, 0, 0);
    this._modelQuaternion.identity();
    this._modelScale = 1.0;
    this._rotVelocityX = 0;
    this._rotVelocityY = 0;
  }

  /**
   * Main per-frame update loop called inside R3F useFrame.
   */
  public update(camera: THREE.Camera, screenWidth: number, screenHeight: number, delta: number): void {
    const timestamp = performance.now();

    // 1. Calculate model center on screen
    const modelScreen = worldToScreen(this._modelPosition, camera, screenWidth, screenHeight);
    this._modelScreenPos.x = modelScreen.x;
    this._modelScreenPos.y = modelScreen.y;

    // 2. Project all interactables to screen space for hit testing
    const screenInteractables: ScreenInteractable[] = this.interactables.map((item) => {
      const sp = worldToScreen(item.worldPosition, camera, screenWidth, screenHeight);
      return {
        id: item.id,
        screenX: sp.x,
        screenY: sp.y,
        radius: item.screenRadiusPx ?? GESTURE_CONFIG.ATOM_HOVER_RADIUS,
      };
    });

    // 3. Process hands from landmarkStore
    const hand0 = landmarkStore.hands[0];
    const hand1 = landmarkStore.hands[1];
    const isHand0Valid = timestamp - hand0.lastActiveTimestamp < GESTURE_CONFIG.TRACKING_LOSS_GRACE_MS && hand0.lastActiveTimestamp > 0;
    const isHand1Valid = timestamp - hand1.lastActiveTimestamp < GESTURE_CONFIG.TRACKING_LOSS_GRACE_MS && hand1.lastActiveTimestamp > 0;

    // Update screen cursor for Hand 0 (index fingertip landmark 8)
    if (isHand0Valid) {
      const tip8 = hand0.smoothedLandmarks[8];
      const sp = projectNormalizedToScreen(tip8.x, tip8.y, screenWidth, screenHeight, true);
      this._cursorScreenPos.x = sp.x;
      this._cursorScreenPos.y = sp.y;

      // Project onto Z=0 plane through model
      const ndc = screenToNDC(sp.x, sp.y, screenWidth, screenHeight);
      unprojectToWorldPlane(ndc.x, ndc.y, camera, this._modelPosition.z, this._cursorWorldPos);

      // Model engagement test for Hand 0
      const handCenterScreen = projectNormalizedToScreen(
        hand0.smoothedLandmarks[9].x,
        hand0.smoothedLandmarks[9].y,
        screenWidth,
        screenHeight,
        true
      );
      hand0.isEngagedWithModel = isHandEngagedWithModel(handCenterScreen, this._modelScreenPos);
    }

    if (isHand1Valid) {
      const handCenterScreen = projectNormalizedToScreen(
        hand1.smoothedLandmarks[9].x,
        hand1.smoothedLandmarks[9].y,
        screenWidth,
        screenHeight,
        true
      );
      hand1.isEngagedWithModel = isHandEngagedWithModel(handCenterScreen, this._modelScreenPos);
    }

    // 4. Hit-test hover target using Hand 0 cursor
    const hitTest = hitTestInteractables(
      this._cursorScreenPos,
      screenInteractables,
      this.hoveredInteractableId
    );
    this.hoveredInteractableId = hitTest.hoveredId;

    // 5. Classify poses and update state machines
    const pose0 = isHand0Valid ? classifyHandPose(hand0.smoothedLandmarks, this.sm0.isPinching) : null;
    const pose1 = isHand1Valid ? classifyHandPose(hand1.smoothedLandmarks, this.sm1.isPinching) : null;

    // Pointing Lock: Aiming directly at any particle locks it and displays educational info panel
    if (isHand0Valid && pose0?.pose === 'POINT') {
      if (this.hoveredInteractableId) {
        if (this.lockedInteractableId !== this.hoveredInteractableId) {
          this.lockedInteractableId = this.hoveredInteractableId;
          const target = this.getInteractableById(this.lockedInteractableId);
          if (target) {
            useAppStore.getState().setSelectedPartInfo(target.info);
          }
        }
      } else if (hitTest.distance > GESTURE_CONFIG.OBJECT_SELECTION_RADIUS * 2.5) {
        // Pointing into empty space releases the lock
        this.lockedInteractableId = null;
      }
    }

    const state0 = this.sm0.update({
      pose: pose0?.pose ?? 'IDLE',
      isHoveringInteractable: this.hoveredInteractableId !== null || this.lockedInteractableId !== null,
      isEngagedWithModel: hand0.isEngagedWithModel,
      timestamp,
      isTrackingValid: isHand0Valid,
    });

    const state1 = this.sm1.update({
      pose: pose1?.pose ?? 'IDLE',
      isHoveringInteractable: false,
      isEngagedWithModel: hand1.isEngagedWithModel,
      timestamp,
      isTrackingValid: isHand1Valid,
    });

    // 6. Two-hand scale evaluation (Deliberate two-hand mode)
    const pinchPoint0 = isHand0Valid && (state0 === 'PINCH_ACTIVE' || pose0?.pose === 'PINCH')
      ? projectNormalizedToScreen(hand0.smoothedLandmarks[8].x, hand0.smoothedLandmarks[8].y, screenWidth, screenHeight, true)
      : null;

    const pinchPoint1 = isHand1Valid && (state1 === 'PINCH_ACTIVE' || pose1?.pose === 'PINCH')
      ? projectNormalizedToScreen(hand1.smoothedLandmarks[8].x, hand1.smoothedLandmarks[8].y, screenWidth, screenHeight, true)
      : null;

    const twoHandResult = this.twoHandTracker.update(
      pinchPoint0 !== null,
      pinchPoint0,
      pinchPoint1 !== null,
      pinchPoint1,
      this._modelScale,
      delta * 1000
    );

    let statusString = 'READY // AWAITING INPUT';

    // 7. Interaction dispatch with strict mutual exclusion
    if (twoHandResult.isScaling) {
      // TWO-HAND SCALE: Single-hand moves and rotations are completely suspended!
      this._modelScale = twoHandResult.scale;
      this.grabbedInteractableId = null;
      this._rotVelocityX = 0;
      this._rotVelocityY = 0;
      statusString = `TWO-HAND SCALE: x${this._modelScale.toFixed(2)}`;
    } else if (twoHandResult.isCoolingDown) {
      statusString = 'COOLDOWN // STABILIZING';
    } else {
      // SINGLE-HAND INTERACTION (Primary Hand 0)
      if (state0 === 'PINCH_ACTIVE') {
        // Pinch Active: Grab targeted particle (electron or nucleus)
        this._rotVelocityX = 0;
        this._rotVelocityY = 0;

        const candidateTargetId = this.lockedInteractableId || this.hoveredInteractableId;

        if (!this.grabbedInteractableId) {
          if (candidateTargetId) {
            this.grabbedInteractableId = candidateTargetId;
            const target = this.getInteractableById(this.grabbedInteractableId);
            if (target) {
              this._grabOffset.subVectors(target.worldPosition, this._cursorWorldPos);
              useAppStore.getState().setSelectedPartInfo(target.info);
            }
            this._lastHandPos.copy(this._cursorWorldPos);
          }
        }

        if (this.grabbedInteractableId) {
          // Apply drag to the specifically grabbed particle
          const worldDelta = new THREE.Vector3().subVectors(this._cursorWorldPos, this._lastHandPos);
          this._lastHandPos.copy(this._cursorWorldPos);

          if (this.grabbedInteractableId === 'nucleus') {
            // Move whole model when nucleus is grabbed
            this._modelPosition.add(worldDelta);
            statusString = 'PINCH: MOVING ATOM NUCLEUS';
          } else {
            // Move specific subatomic part (electron)
            const target = this.getInteractableById(this.grabbedInteractableId);
            if (target && target.onDrag) {
              target.onDrag(worldDelta);
              statusString = `PINCH: DRAGGING ${target.info.title.toUpperCase()}`;
            }
          }
        } else {
          statusString = 'PINCH: POINT AT AN ELECTRON OR NUCLEUS FIRST TO GRAB';
        }
      } else {
        // Released pinch
        if (this.grabbedInteractableId) {
          const target = this.getInteractableById(this.grabbedInteractableId);
          if (target && target.onRelease) {
            target.onRelease();
          }
          this.grabbedInteractableId = null;
        }

        // Check for FIST rotation (CLOSED FIST ONLY ROTATES - ZERO TRANSLATION)
        if (state0 === 'FIST_ROTATE') {
          // Track fist movement using the solid knuckle center (middle MCP landmark 9)
          const fistScreen = projectNormalizedToScreen(
            hand0.smoothedLandmarks[9].x,
            hand0.smoothedLandmarks[9].y,
            screenWidth,
            screenHeight,
            true
          );
          const currentScreenX = fistScreen.x;
          const currentScreenY = fistScreen.y;

          if (this._lastScreenPos.x !== 0 || this._lastScreenPos.y !== 0) {
            const dx = (currentScreenX - this._lastScreenPos.x) / screenWidth;
            const dy = (currentScreenY - this._lastScreenPos.y) / screenHeight;

            // Direct rotation response: hand motion maps directly to 3D yaw and pitch
            const angleDeltaY = dx * GESTURE_CONFIG.ROTATION_SENSITIVITY * Math.PI * 2;
            const angleDeltaX = dy * GESTURE_CONFIG.ROTATION_SENSITIVITY * Math.PI * 2;

            this._modelEuler.y += angleDeltaY;
            this._modelEuler.x += angleDeltaX;

            // Store angular velocity for smooth inertia coasting upon release
            const safeDelta = Math.max(delta, 0.001);
            this._rotVelocityY = angleDeltaY / safeDelta;
            this._rotVelocityX = angleDeltaX / safeDelta;

            // Clamp pitch to prevent gimbal flip
            this._modelEuler.x = Math.max(
              GESTURE_CONFIG.PITCH_CLAMP_MIN,
              Math.min(GESTURE_CONFIG.PITCH_CLAMP_MAX, this._modelEuler.x)
            );

            this._modelQuaternion.setFromEuler(this._modelEuler);
          }

          this._lastScreenPos.x = currentScreenX;
          this._lastScreenPos.y = currentScreenY;
          statusString = 'FIST: ROTATING 3D MODEL';
        } else {
          this._lastScreenPos.x = 0;
          this._lastScreenPos.y = 0;

          // Apply rotational inertia decay
          if (Math.abs(this._rotVelocityX) > 0.05 || Math.abs(this._rotVelocityY) > 0.05) {
            this._rotVelocityX *= GESTURE_CONFIG.ROTATION_INERTIA_DAMPING;
            this._rotVelocityY *= GESTURE_CONFIG.ROTATION_INERTIA_DAMPING;

            this._modelEuler.x += this._rotVelocityX * delta;
            this._modelEuler.y += this._rotVelocityY * delta;

            this._modelEuler.x = Math.max(
              GESTURE_CONFIG.PITCH_CLAMP_MIN,
              Math.min(GESTURE_CONFIG.PITCH_CLAMP_MAX, this._modelEuler.x)
            );

            this._modelQuaternion.setFromEuler(this._modelEuler);
          } else {
            this._rotVelocityX = 0;
            this._rotVelocityY = 0;
          }

          if (this.lockedInteractableId) {
            const item = this.getInteractableById(this.lockedInteractableId);
            const title = item ? item.info.title.toUpperCase() : 'PART';
            if (this.lockedInteractableId === 'nucleus') {
              statusString = `LOCKED: ${title} // PINCH TO MOVE ATOM • FIST TO ROTATE`;
            } else {
              statusString = `LOCKED: ${title} // PINCH TO DRAG • FIST TO ROTATE`;
            }
          } else if (state0 === 'HOVER' && this.hoveredInteractableId) {
            const item = this.getInteractableById(this.hoveredInteractableId);
            statusString = `HOVERING: ${item ? item.info.title.toUpperCase() : 'PART'} // POINT TO LOCK`;
          } else if (pose0?.pose === 'POINT') {
            statusString = 'POINTING: MOVE CURSOR OVER AN ATOM OR ELECTRON TO LOCK';
          } else if (state0 === 'IDLE' && isHand0Valid) {
            statusString = 'HAND DETECTED // POINT TO LOCK • FIST TO ROTATE';
          } else if (!isHand0Valid && !isHand1Valid) {
            statusString = 'RAISE HAND IN FRONT OF WEBCAM TO INTERACT';
          }
        }
      }
    }

    // 8. Throttle HUD text updates to 10 Hz
    if (timestamp - this.lastStatusUpdateMs >= 100) {
      if (statusString !== this.currentStatusText) {
        this.currentStatusText = statusString;
        useAppStore.getState().setActiveGestureLabel(statusString);
      }
      this.lastStatusUpdateMs = timestamp;
    }
  }
}

export const interactionEngine = new InteractionEngine();
