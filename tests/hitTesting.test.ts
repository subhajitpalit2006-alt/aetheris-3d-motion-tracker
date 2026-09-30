import { describe, it, expect } from 'vitest';
import { hitTestInteractables, isHandEngagedWithModel } from '../src/interaction/hitTesting';

describe('hitTestInteractables', () => {
  it('selects the nearest interactable within hover radius', () => {
    const interactables = [
      { id: 'nucleus', screenX: 500, screenY: 500 },
      { id: 'electron_1', screenX: 540, screenY: 500 },
      { id: 'electron_2', screenX: 700, screenY: 500 },
    ];

    // Cursor at (530, 500) -> 10px from electron_1, 30px from nucleus
    const result = hitTestInteractables({ x: 530, y: 500 }, interactables, null, 60);
    expect(result.hoveredId).toBe('electron_1');
    expect(result.distance).toBeCloseTo(10);
  });

  it('preserves current hover via hysteresis when moving within hysteresis boundary', () => {
    const interactables = [
      { id: 'nucleus', screenX: 500, screenY: 500 },
      { id: 'electron_1', screenX: 560, screenY: 500 },
    ];

    // Currently hovering 'nucleus', cursor moves slightly away to 550 (50px away from nucleus, 10px from electron_1)
    // hoverRadius = 40, maxDrop = 40 * 1.5 = 60
    // Electron_1 is 10px away, nucleus is 50px away. Since electron_1 is > 20px closer, it should switch
    const switchResult = hitTestInteractables({ x: 550, y: 500 }, interactables, 'nucleus', 40, 1.5);
    expect(switchResult.hoveredId).toBe('electron_1');

    // But if cursor is at (525, 500): 25px from nucleus, 35px from electron_1
    // Nucleus was previously hovered; even if hover radius is 20 (so 25 > 20),
    // because 25 <= 20 * 1.5 = 30, it should KEEP 'nucleus'
    const keepResult = hitTestInteractables({ x: 525, y: 500 }, interactables, 'nucleus', 20, 1.5);
    expect(keepResult.hoveredId).toBe('nucleus');
  });

  it('returns null when cursor is beyond all interactables', () => {
    const interactables = [
      { id: 'nucleus', screenX: 100, screenY: 100 },
    ];

    const result = hitTestInteractables({ x: 500, y: 500 }, interactables, null, 60);
    expect(result.hoveredId).toBeNull();
  });

  it('correctly tests intentional hand engagement with the model', () => {
    const modelCenter = { x: 500, y: 500 };
    // Inside engagement radius (260)
    expect(isHandEngagedWithModel({ x: 600, y: 550 }, modelCenter, 260)).toBe(true);

    // Outside engagement radius
    expect(isHandEngagedWithModel({ x: 100, y: 100 }, modelCenter, 260)).toBe(false);
  });
});
