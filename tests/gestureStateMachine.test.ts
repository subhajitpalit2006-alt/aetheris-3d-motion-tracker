import { describe, it, expect } from 'vitest';
import { HandGestureStateMachine } from '../src/gestures/gestureStateMachine';
import { GESTURE_CONFIG } from '../src/config/gestureConfig';

describe('HandGestureStateMachine', () => {
  it('requires ENTER_FRAMES consecutive frames to transition to PINCH_ACTIVE', () => {
    const sm = new HandGestureStateMachine(0);
    let t = 1000;

    // Frame 1: Pinch candidate
    let state = sm.update({
      pose: 'PINCH',
      isHoveringInteractable: false,
      isEngagedWithModel: false,
      timestamp: t,
      isTrackingValid: true,
    });
    expect(state).toBe('IDLE'); // Not entered yet

    // Frame 2
    t += 33;
    state = sm.update({
      pose: 'PINCH',
      isHoveringInteractable: false,
      isEngagedWithModel: false,
      timestamp: t,
      isTrackingValid: true,
    });
    expect(state).toBe('IDLE'); // Still debouncing

    // Frame 3 (ENTER_FRAMES reached)
    t += 33;
    state = sm.update({
      pose: 'PINCH',
      isHoveringInteractable: false,
      isEngagedWithModel: false,
      timestamp: t,
      isTrackingValid: true,
    });
    expect(state).toBe('PINCH_ACTIVE');
  });

  it('only allows FIST_ROTATE when hand is engaged with the model', () => {
    const sm = new HandGestureStateMachine(0);
    let t = 1000;

    // Simulate 5 consecutive frames of FIST when NOT engaged with model
    let state = 'IDLE';
    for (let i = 0; i < 5; i++) {
      state = sm.update({
        pose: 'FIST',
        isHoveringInteractable: false,
        isEngagedWithModel: false, // NOT engaged!
        timestamp: t,
        isTrackingValid: true,
      });
      t += 33;
    }
    // Should remain IDLE because fist is not engaged with model
    expect(state).toBe('IDLE');

    // Now engage with model
    for (let i = 0; i < GESTURE_CONFIG.ENTER_FRAMES; i++) {
      state = sm.update({
        pose: 'FIST',
        isHoveringInteractable: false,
        isEngagedWithModel: true, // ENGAGED!
        timestamp: t,
        isTrackingValid: true,
      });
      t += 33;
    }
    // Should enter FIST_ROTATE
    expect(state).toBe('FIST_ROTATE');
  });

  it('holds state through tracking loss within TRACKING_LOSS_GRACE_MS', () => {
    const sm = new HandGestureStateMachine(0);
    let t = 1000;

    // Establish PINCH_ACTIVE
    for (let i = 0; i < GESTURE_CONFIG.ENTER_FRAMES; i++) {
      sm.update({
        pose: 'PINCH',
        isHoveringInteractable: false,
        isEngagedWithModel: false,
        timestamp: t,
        isTrackingValid: true,
      });
      t += 33;
    }
    expect(sm.state).toBe('PINCH_ACTIVE');

    // Simulate tracking lost for 100ms (< 350ms grace)
    t += 100;
    let state = sm.update({
      pose: 'IDLE',
      isHoveringInteractable: false,
      isEngagedWithModel: false,
      timestamp: t,
      isTrackingValid: false, // Drop!
    });
    expect(state).toBe('PINCH_ACTIVE'); // Held!

    // Tracking lost for 400ms (> 350ms grace)
    t += 300;
    state = sm.update({
      pose: 'IDLE',
      isHoveringInteractable: false,
      isEngagedWithModel: false,
      timestamp: t,
      isTrackingValid: false,
    });
    expect(state).toBe('IDLE'); // Safely released
  });
});
