import * as THREE from 'three';
import { landmarkStore } from '../tracking/landmarkStore';
import { HandGestureStateMachine } from '../gestures/gestureStateMachine';
import { classifyHandPose } from '../gestures/handPose';
import { TwoHandGestureTracker } from '../gestures/twoHandGesture';
import { projectNormalizedToScreen } from '../gestures/geometry';
import { hitTestInteractables, isHandEngagedWithModel, ScreenInteractable } from './hitTesting';
import { screenToNDC, unprojectToCameraPlane, unprojectToWorldPlane, worldToScreen } from './coordinateMapping';
import { GESTURE_CONFIG } from '../config/gestureConfig';
import { ModelInteractable } from '../models/types';
import { HandTrackingData, SingleHandPoseResult } from '../gestures/types';
import { useAppStore } from '../store/useAppStore';

class InteractionEngine {
  // Cursor tracking
  private readonly _cursorWorldPos = new THREE.Vector3();
  private readonly _targetCursorWorldPos = new THREE.Vector3();
  private readonly _cursorScreenPos = { x: 0, y: 0 };
  private readonly _targetCursorScreenPos = { x: 0, y: 0 };
  private _hasInitialCursor = false;

  // Model transforms
  private readonly _modelPosition = new THREE.Vector3();
  private readonly _modelScreenPos = { x: 0, y: 0 };
  private readonly _modelEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly _targetEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly _modelQuaternion = new THREE.Quaternion();
  private _modelScale = 1.0;

  // Velocity & Inertia
  private _rotVelocityY = 0;
  private _rotVelocityX = 0;

  // Fist Rotation relative tracking
  private _fistTrackingActive = false;
  private readonly _fistStartScreenPos = { x: 0, y: 0 };
  private readonly _fistStartEuler = new THREE.Euler(0, 0, 0, 'YXZ');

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
  private readonly _targetDragWorldPos = new THREE.Vector3();
  private readonly _lastHandPos = new THREE.Vector3();
  private readonly _tempWorldDelta = new THREE.Vector3();
  private readonly _lastScreenPos = { x: 0, y: 0 };
  private _lastActiveHandIdx: 0 | 1 = 0;

  // Mouse fallback interaction state
  private _mouseActive = false;
  private _mouseDragging = false;
  private readonly _mouseScreenPos = { x: 0, y: 0 };
  private readonly _mousePlaneAnchor = new THREE.Vector3();
  private _lastScreenInteractables: ScreenInteractable[] = [];
  private _lastCamera: THREE.Camera | null = null;
  private _lastScreenSize = { width: 1, height: 1 };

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
    if (this.grabbedInteractableId) {
      const prev = this.getInteractableById(this.grabbedInteractableId);
      prev?.onRelease?.();
    }
    this.interactables = list;
    this.hoveredInteractableId = null;
    this.grabbedInteractableId = null;
    this._mouseDragging = false;
    this.sm0.reset();
    this.sm1.reset();
    if (this.lockedInteractableId && !list.some((item) => item.id === this.lockedInteractableId)) {
      this.lockedInteractableId = null;
    }
  }

  public getInteractableById(id: string): ModelInteractable | undefined {
    return this.interactables.find((i) => i.id === id);
  }

  public resetTransform(): void {
    if (this.grabbedInteractableId) {
      this.getInteractableById(this.grabbedInteractableId)?.onRelease?.();
    }
    this._modelPosition.set(0, 0, 0);
    this._modelEuler.set(0, 0, 0);
    this._targetEuler.set(0, 0, 0);
    this._modelQuaternion.identity();
    this._modelScale = 1.0;
    this._rotVelocityX = 0;
    this._rotVelocityY = 0;
    this._fistTrackingActive = false;
    this.hoveredInteractableId = null;
    this.lockedInteractableId = null;
    this.grabbedInteractableId = null;
    this._mouseDragging = false;
    this.twoHandTracker.reset();
  }

  public setMouseCursor(screenX: number, screenY: number): void {
    this._mouseScreenPos.x = screenX;
    this._mouseScreenPos.y = screenY;
    this._mouseActive = true;
  }

  public clearMouseCursor(): void {
    this.endMouseDrag();
    this._mouseActive = false;
    this.hoveredInteractableId = null;
    this.lockedInteractableId = null;
  }

  public beginMouseDrag(screenX: number, screenY: number): boolean {
    this.setMouseCursor(screenX, screenY);

    const hit = hitTestInteractables(
      this._mouseScreenPos,
      this._lastScreenInteractables,
      this.hoveredInteractableId,
      46,
      1.2
    );

    if (!hit.hoveredId) {
      return false;
    }

    const target = this.getInteractableById(hit.hoveredId);
    if (!target) return false;

    this.hoveredInteractableId = hit.hoveredId;
    this.lockedInteractableId = hit.hoveredId;
    this.grabbedInteractableId = hit.hoveredId;
    this._mouseDragging = true;
    this._mousePlaneAnchor.copy(target.worldPosition);

    if (this._lastCamera && this._lastScreenSize.width > 0 && this._lastScreenSize.height > 0) {
      const ndc = screenToNDC(screenX, screenY, this._lastScreenSize.width, this._lastScreenSize.height);
      unprojectToCameraPlane(ndc.x, ndc.y, this._lastCamera, this._mousePlaneAnchor, this._cursorWorldPos);
    }

    this._grabOffset.subVectors(target.worldPosition, this._cursorWorldPos);
    this._lastHandPos.copy(this._cursorWorldPos);
    useAppStore.getState().setSelectedPartInfo(target.info);
    return true;
  }

  public endMouseDrag(): void {
    if (this._mouseDragging && this.grabbedInteractableId) {
      const target = this.getInteractableById(this.grabbedInteractableId);
      target?.onRelease?.();
    }
    this._mouseDragging = false;
    this.grabbedInteractableId = null;
  }

  private pushStatus(timestamp: number, statusString: string): void {
    if (timestamp - this.lastStatusUpdateMs >= 100) {
      if (statusString !== this.currentStatusText) {
        this.currentStatusText = statusString;
        useAppStore.getState().setActiveGestureLabel(statusString);
      }
      this.lastStatusUpdateMs = timestamp;
    }
  }

  /**
   * Main per-frame update loop called inside R3F useFrame.
   */
  public update(camera: THREE.Camera, screenWidth: number, screenHeight: number, delta: number): void {
    const timestamp = performance.now();
    this._lastCamera = camera;
    this._lastScreenSize.width = screenWidth;
    this._lastScreenSize.height = screenHeight;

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
    this._lastScreenInteractables = screenInteractables;

    const { cameraStatus, devMode } = useAppStore.getState();

    // Mouse exploration mode (?dev=1 overrides to simulated hand tracking)
    if (cameraStatus !== 'granted' && !devMode) {
      if (cameraStatus === 'mouse') {
        let mouseStatus = 'MOUSE MODE // DRAG BG TO ORBIT • SCROLL TO ZOOM • CLICK/DRAG PARTICLES';

        if (this._mouseDragging && this.grabbedInteractableId) {
          const ndc = screenToNDC(this._mouseScreenPos.x, this._mouseScreenPos.y, screenWidth, screenHeight);
          unprojectToCameraPlane(ndc.x, ndc.y, camera, this._mousePlaneAnchor, this._cursorWorldPos);
          this._tempWorldDelta.subVectors(this._cursorWorldPos, this._lastHandPos);
          this._lastHandPos.copy(this._cursorWorldPos);
          this._targetDragWorldPos.addVectors(this._cursorWorldPos, this._grabOffset);

          if (this.grabbedInteractableId === 'nucleus' || this.grabbedInteractableId === 'water_oxygen') {
            this._modelPosition.add(this._tempWorldDelta);
            mouseStatus = 'MOUSE: MOVING MODEL CORE';
          } else {
            const target = this.getInteractableById(this.grabbedInteractableId);
            if (target?.onDrag) {
              target.onDrag(this._tempWorldDelta, this._targetDragWorldPos);
              mouseStatus = `MOUSE: DRAGGING ${target.info.title.toUpperCase()}`;
            }
          }
        } else if (this._mouseActive) {
          const hitTest = hitTestInteractables(
            this._mouseScreenPos,
            screenInteractables,
            this.hoveredInteractableId,
            46,
            1.2
          );
          this.hoveredInteractableId = hitTest.hoveredId;
          this.lockedInteractableId = hitTest.hoveredId;
          if (this.hoveredInteractableId) {
            const item = this.getInteractableById(this.hoveredInteractableId);
            if (item) {
              mouseStatus = `MOUSE: ${item.info.title.toUpperCase()} // CLICK TO INSPECT • DRAG TO PULL`;
            }
          }
        } else {
          this.hoveredInteractableId = null;
          this.lockedInteractableId = null;
        }

        this.pushStatus(timestamp, mouseStatus);
      } else {
        this.hoveredInteractableId = null;
        this.lockedInteractableId = null;
        this.grabbedInteractableId = null;
      }

      const rotSmooth = 1.0 - Math.exp(-22 * delta);
      this._modelEuler.x += (this._targetEuler.x - this._modelEuler.x) * rotSmooth;
      this._modelEuler.y += (this._targetEuler.y - this._modelEuler.y) * rotSmooth;
      this._modelQuaternion.setFromEuler(this._modelEuler);
      return;
    }

    // 3. Process hands from landmarkStore
    const hand0 = landmarkStore.hands[0];
    const hand1 = landmarkStore.hands[1];
    const isHand0Valid = timestamp - hand0.lastActiveTimestamp < GESTURE_CONFIG.TRACKING_LOSS_GRACE_MS && hand0.lastActiveTimestamp > 0;
    const isHand1Valid = timestamp - hand1.lastActiveTimestamp < GESTURE_CONFIG.TRACKING_LOSS_GRACE_MS && hand1.lastActiveTimestamp > 0;

    // Check model engagement for both hands
    if (isHand0Valid) {
      const handCenterScreen = projectNormalizedToScreen(
        hand0.smoothedLandmarks[9].x,
        hand0.smoothedLandmarks[9].y,
        screenWidth,
        screenHeight,
        false
      );
      hand0.isEngagedWithModel = isHandEngagedWithModel(handCenterScreen, this._modelScreenPos);
    }
    if (isHand1Valid) {
      const handCenterScreen = projectNormalizedToScreen(
        hand1.smoothedLandmarks[9].x,
        hand1.smoothedLandmarks[9].y,
        screenWidth,
        screenHeight,
        false
      );
      hand1.isEngagedWithModel = isHandEngagedWithModel(handCenterScreen, this._modelScreenPos);
    }

    // 4. Classify poses
    const pose0 = isHand0Valid ? classifyHandPose(hand0.smoothedLandmarks, this.sm0.isPinching) : null;
    const pose1 = isHand1Valid ? classifyHandPose(hand1.smoothedLandmarks, this.sm1.isPinching) : null;

    if (hand0) hand0.poseResult = pose0 ?? { pose: 'IDLE', referenceScale: 0.2, pinchRatio: 999, fistCurlRatio: 999, isIndexExtended: false, confidence: 0 };
    if (hand1) hand1.poseResult = pose1 ?? { pose: 'IDLE', referenceScale: 0.2, pinchRatio: 999, fistCurlRatio: 999, isIndexExtended: false, confidence: 0 };

    // 5. Select active single-hand interaction driver:
    // If only one hand is present, use that hand!
    // If both are present, prioritize whichever hand is actively gesturing (POINT, PINCH, FIST)
    let activeHand: HandTrackingData | null = null;
    let activeHandIdx: 0 | 1 = 0;
    let activePose: SingleHandPoseResult | null = null;

    if (isHand0Valid && isHand1Valid) {
      const isGesturing0 = pose0?.pose === 'POINT' || pose0?.pose === 'PINCH' || pose0?.pose === 'FIST';
      const isGesturing1 = pose1?.pose === 'POINT' || pose1?.pose === 'PINCH' || pose1?.pose === 'FIST';

      if (isGesturing1 && !isGesturing0) {
        activeHand = hand1;
        activeHandIdx = 1;
        activePose = pose1;
      } else if (isGesturing0 && !isGesturing1) {
        activeHand = hand0;
        activeHandIdx = 0;
        activePose = pose0;
      } else {
        // Retain the actively used hand to prevent jumping back and forth
        if (this._lastActiveHandIdx === 1) {
          activeHand = hand1;
          activeHandIdx = 1;
          activePose = pose1;
        } else {
          activeHand = hand0;
          activeHandIdx = 0;
          activePose = pose0;
        }
      }
    } else if (isHand0Valid) {
      activeHand = hand0;
      activeHandIdx = 0;
      activePose = pose0;
    } else if (isHand1Valid) {
      activeHand = hand1;
      activeHandIdx = 1;
      activePose = pose1;
    }

    if (activeHand) {
      this._lastActiveHandIdx = activeHandIdx;
    }

    // 6. Update screen cursor and 3D world position from active hand
    if (activeHand) {
      const tip8 = activeHand.smoothedLandmarks[8];
      const sp = projectNormalizedToScreen(tip8.x, tip8.y, screenWidth, screenHeight, false);
      this._targetCursorScreenPos.x = sp.x;
      this._targetCursorScreenPos.y = sp.y;

      const ndc = screenToNDC(sp.x, sp.y, screenWidth, screenHeight);
      unprojectToWorldPlane(ndc.x, ndc.y, camera, this._modelPosition.z, this._targetCursorWorldPos);

      if (!this._hasInitialCursor) {
        this._cursorScreenPos.x = this._targetCursorScreenPos.x;
        this._cursorScreenPos.y = this._targetCursorScreenPos.y;
        this._cursorWorldPos.copy(this._targetCursorWorldPos);
        this._hasInitialCursor = true;
      } else {
        const cursorLerp = 1.0 - Math.exp(-32 * delta);
        this._cursorWorldPos.lerp(this._targetCursorWorldPos, cursorLerp);
        this._cursorScreenPos.x += (this._targetCursorScreenPos.x - this._cursorScreenPos.x) * cursorLerp;
        this._cursorScreenPos.y += (this._targetCursorScreenPos.y - this._cursorScreenPos.y) * cursorLerp;
      }
    } else {
      this._hasInitialCursor = false;
    }

    // 7. Hit-test hover target using current cursor position
    const hitTest = hitTestInteractables(
      this._cursorScreenPos,
      screenInteractables,
      this.hoveredInteractableId
    );
    this.hoveredInteractableId = hitTest.hoveredId;

    // Direct Catch & Clean Deselection:
    // Moving the reticle over any particle catches it immediately and opens its educational info panel.
    // Moving the reticle away into empty space cleanly deselects it and closes the panel.
    // An OPEN_PALM gesture immediately deselects without dragging.
    if (activeHand) {
      if (this.grabbedInteractableId) {
        // While dragging: keep lock pinned to the grabbed particle
        this.lockedInteractableId = this.grabbedInteractableId;
      } else if (this.hoveredInteractableId) {
        if (this.lockedInteractableId !== this.hoveredInteractableId) {
          this.lockedInteractableId = this.hoveredInteractableId;
          const target = this.getInteractableById(this.lockedInteractableId);
          if (target) {
            useAppStore.getState().setSelectedPartInfo(target.info);
          }
        }
      } else {
        // Reticle is in empty space and not dragging: cleanly deselect
        if (this.lockedInteractableId !== null) {
          this.lockedInteractableId = null;
          useAppStore.getState().setSelectedPartInfo(null);
        }
      }

      // Explicit OPEN_PALM gesture: immediate clear of any hover or lock
      if (activePose?.pose === 'OPEN_PALM' && !this.grabbedInteractableId) {
        this.hoveredInteractableId = null;
        if (this.lockedInteractableId !== null) {
          this.lockedInteractableId = null;
          useAppStore.getState().setSelectedPartInfo(null);
        }
      }
    } else {
      // Active hand lost: cleanly deselect if not dragging
      if (!this.grabbedInteractableId && this.lockedInteractableId !== null) {
        this.lockedInteractableId = null;
        useAppStore.getState().setSelectedPartInfo(null);
      }
    }

    // 8. Advance State Machines for both hands
    const isHovering = this.hoveredInteractableId !== null || this.lockedInteractableId !== null;

    const state0 = this.sm0.update({
      pose: pose0?.pose ?? 'IDLE',
      isHoveringInteractable: activeHandIdx === 0 ? isHovering : false,
      isEngagedWithModel: hand0.isEngagedWithModel,
      timestamp,
      isTrackingValid: isHand0Valid,
    });

    const state1 = this.sm1.update({
      pose: pose1?.pose ?? 'IDLE',
      isHoveringInteractable: activeHandIdx === 1 ? isHovering : false,
      isEngagedWithModel: hand1.isEngagedWithModel,
      timestamp,
      isTrackingValid: isHand1Valid,
    });

    const activeState = activeHandIdx === 0 ? state0 : state1;

    // 9. Two-hand scale evaluation (Deliberate two-hand mode)
    const pinchPoint0 = isHand0Valid && (state0 === 'PINCH_ACTIVE' || pose0?.pose === 'PINCH')
      ? projectNormalizedToScreen(hand0.smoothedLandmarks[8].x, hand0.smoothedLandmarks[8].y, screenWidth, screenHeight, false)
      : null;

    const pinchPoint1 = isHand1Valid && (state1 === 'PINCH_ACTIVE' || pose1?.pose === 'PINCH')
      ? projectNormalizedToScreen(hand1.smoothedLandmarks[8].x, hand1.smoothedLandmarks[8].y, screenWidth, screenHeight, false)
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

    // 10. Interaction dispatch with strict mutual exclusion
    if (twoHandResult.isScaling) {
      // TWO-HAND SCALE: Single-hand moves and rotations are completely suspended!
      this._modelScale = twoHandResult.scale;
      this.grabbedInteractableId = null;
      this._rotVelocityX = 0;
      this._rotVelocityY = 0;
      this._fistTrackingActive = false;
      statusString = `TWO-HAND SCALE: x${this._modelScale.toFixed(2)}`;
    } else if (twoHandResult.isCoolingDown) {
      statusString = 'COOLDOWN // STABILIZING';
    } else {
      // SINGLE-HAND INTERACTION
      if (activeState === 'PINCH_ACTIVE') {
        // Pinch Active: Grab targeted particle (electron or nucleus)
        this._rotVelocityX = 0;
        this._rotVelocityY = 0;
        this._fistTrackingActive = false;

        let candidateTargetId = this.lockedInteractableId || this.hoveredInteractableId;

        // Magnetic Proximity Catch: If not directly locked/hovered, grab the nearest particle within 120px
        if (!candidateTargetId) {
          let bestDist = 120;
          for (const item of screenInteractables) {
            const d = Math.hypot(this._cursorScreenPos.x - item.screenX, this._cursorScreenPos.y - item.screenY);
            if (d < bestDist) {
              bestDist = d;
              candidateTargetId = item.id;
            }
          }
        }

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
          // Direct 3D tracking: calculate absolute target world position and frame delta
          this._tempWorldDelta.subVectors(this._cursorWorldPos, this._lastHandPos);
          this._lastHandPos.copy(this._cursorWorldPos);
          this._targetDragWorldPos.addVectors(this._cursorWorldPos, this._grabOffset);

          if (this.grabbedInteractableId === 'nucleus' || this.grabbedInteractableId === 'water_oxygen') {
            // Move whole model when nucleus is grabbed
            this._modelPosition.add(this._tempWorldDelta);
            statusString = 'PINCH: MOVING ATOM NUCLEUS';
          } else {
            // Move specific subatomic part (electron)
            const target = this.getInteractableById(this.grabbedInteractableId);
            if (target && target.onDrag) {
              target.onDrag(this._tempWorldDelta, this._targetDragWorldPos);
              statusString = `PINCH: DRAGGING ${target.info.title.toUpperCase()}`;
            }
          }
        } else {
          statusString = 'MOVE RETICLE CLOSER TO AN ELECTRON TO PINCH';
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
        const isFist0 = isHand0Valid && state0 === 'FIST_ROTATE';
        const isFist1 = isHand1Valid && state1 === 'FIST_ROTATE';

        if (isFist0 || isFist1) {
          // Track fist movement using the active hand's fist
          const fistHand = (activeHandIdx === 1 && isFist1) ? hand1 : (isFist0 ? hand0 : hand1);
          const fistScreen = projectNormalizedToScreen(
            fistHand.smoothedLandmarks[9].x,
            fistHand.smoothedLandmarks[9].y,
            screenWidth,
            screenHeight,
            false
          );
          const currentScreenX = fistScreen.x;
          const currentScreenY = fistScreen.y;

          if (!this._fistTrackingActive) {
            this._fistTrackingActive = true;
            this._fistStartScreenPos.x = currentScreenX;
            this._fistStartScreenPos.y = currentScreenY;
            this._fistStartEuler.copy(this._modelEuler);
            this._targetEuler.copy(this._modelEuler);
            this._lastScreenPos.x = currentScreenX;
            this._lastScreenPos.y = currentScreenY;
            this._rotVelocityX = 0;
            this._rotVelocityY = 0;
          } else {
            // Total relative displacement from fist start - 100% relative and drift-free!
            const totalDx = (currentScreenX - this._fistStartScreenPos.x) / screenWidth;
            const totalDy = (currentScreenY - this._fistStartScreenPos.y) / screenHeight;

            this._targetEuler.y = this._fistStartEuler.y + totalDx * GESTURE_CONFIG.ROTATION_SENSITIVITY * Math.PI * 2;
            this._targetEuler.x = this._fistStartEuler.x + totalDy * GESTURE_CONFIG.ROTATION_SENSITIVITY * Math.PI * 2;

            // Clamp pitch to prevent gimbal flip
            this._targetEuler.x = Math.max(
              GESTURE_CONFIG.PITCH_CLAMP_MIN,
              Math.min(GESTURE_CONFIG.PITCH_CLAMP_MAX, this._targetEuler.x)
            );

            // Compute angular velocity for smooth inertia coasting upon release
            const frameDx = (currentScreenX - this._lastScreenPos.x) / screenWidth;
            const frameDy = (currentScreenY - this._lastScreenPos.y) / screenHeight;
            const safeDelta = Math.max(delta, 0.001);
            const instantVelY = (frameDx * GESTURE_CONFIG.ROTATION_SENSITIVITY * Math.PI * 2) / safeDelta;
            const instantVelX = (frameDy * GESTURE_CONFIG.ROTATION_SENSITIVITY * Math.PI * 2) / safeDelta;

            this._rotVelocityY = this._rotVelocityY * 0.6 + instantVelY * 0.4;
            this._rotVelocityX = this._rotVelocityX * 0.6 + instantVelX * 0.4;

            this._lastScreenPos.x = currentScreenX;
            this._lastScreenPos.y = currentScreenY;
          }
          statusString = 'FIST: ROTATING 3D MODEL';
        } else {
          this._fistTrackingActive = false;
          this._lastScreenPos.x = 0;
          this._lastScreenPos.y = 0;

          // Apply rotational inertia decay
          if (Math.abs(this._rotVelocityX) > 0.05 || Math.abs(this._rotVelocityY) > 0.05) {
            this._targetEuler.x += this._rotVelocityX * delta;
            this._targetEuler.y += this._rotVelocityY * delta;

            this._targetEuler.x = Math.max(
              GESTURE_CONFIG.PITCH_CLAMP_MIN,
              Math.min(GESTURE_CONFIG.PITCH_CLAMP_MAX, this._targetEuler.x)
            );

            this._rotVelocityX *= GESTURE_CONFIG.ROTATION_INERTIA_DAMPING;
            this._rotVelocityY *= GESTURE_CONFIG.ROTATION_INERTIA_DAMPING;
          } else {
            this._rotVelocityX = 0;
            this._rotVelocityY = 0;
          }

          if (this.lockedInteractableId) {
            const item = this.getInteractableById(this.lockedInteractableId);
            const title = item ? item.info.title.toUpperCase() : 'PART';
            if (this.lockedInteractableId === 'nucleus' || this.lockedInteractableId === 'water_oxygen') {
              statusString = `CAUGHT: ${title} // PINCH TO MOVE ATOM • FIST TO ROTATE`;
            } else {
              statusString = `CAUGHT: ${title} // PINCH TO DRAG • FIST TO ROTATE`;
            }
          } else if (isHand0Valid && isHand1Valid) {
            statusString = 'DUAL HANDS DETECTED // PINCH BOTH TO SCALE';
          } else if (this.hoveredInteractableId) {
            const item = this.getInteractableById(this.hoveredInteractableId);
            statusString = `HOVERING: ${item ? item.info.title.toUpperCase() : 'PART'} // PINCH TO DRAG`;
          } else if (activePose?.pose === 'POINT') {
            statusString = 'POINTING: MOVE RETICLE OVER AN ELECTRON TO CATCH';
          } else if (activeHand) {
            statusString = 'HAND DETECTED // MOVE OVER AN ELECTRON TO CATCH • FIST TO ROTATE';
          } else {
            statusString = 'RAISE HAND IN FRONT OF WEBCAM TO INTERACT';
          }
        }
      }
    }

    // Smooth exponential convergence to target Euler angles (silky 120 FPS feel)
    const rotSmooth = 1.0 - Math.exp(-22 * delta);
    this._modelEuler.x += (this._targetEuler.x - this._modelEuler.x) * rotSmooth;
    this._modelEuler.y += (this._targetEuler.y - this._modelEuler.y) * rotSmooth;
    this._modelQuaternion.setFromEuler(this._modelEuler);

    // 11. Throttle HUD text updates to 10 Hz
    this.pushStatus(timestamp, statusString);
  }
}

export const interactionEngine = new InteractionEngine();
