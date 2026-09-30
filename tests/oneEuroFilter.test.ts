import { describe, it, expect } from 'vitest';
import { OneEuroFilter, Landmark3DFilter } from '../src/gestures/oneEuroFilter';

describe('OneEuroFilter', () => {
  it('suppresses jitter on a noisy stationary signal', () => {
    const filter = new OneEuroFilter(1.0, 0.007, 1.0);
    const trueValue = 100.0;
    let t = 1000;

    // Simulate 30 frames of stationary jitter (+/- 2.0 units)
    const filteredValues: number[] = [];
    for (let i = 0; i < 30; i++) {
      const noise = (i % 2 === 0 ? 1 : -1) * 2.0;
      const raw = trueValue + noise;
      const val = filter.filter(raw, t);
      filteredValues.push(val);
      t += 33.3; // ~30 fps
    }

    // The variation of the filtered signal should be substantially smaller than raw jitter
    const last10 = filteredValues.slice(-10);
    const maxVal = Math.max(...last10);
    const minVal = Math.min(...last10);
    const filteredJitter = maxVal - minVal;

    expect(filteredJitter).toBeLessThan(1.2); // Jitter attenuated significantly
  });

  it('tracks sudden large steps without getting permanently stuck', () => {
    const filter = new OneEuroFilter(1.0, 0.007, 1.0);
    let t = 1000;

    // Initial steady state at 0
    for (let i = 0; i < 10; i++) {
      filter.filter(0, t);
      t += 33.3;
    }

    // Sudden step to 100
    let stepVal = 0;
    for (let i = 0; i < 15; i++) {
      stepVal = filter.filter(100, t);
      t += 33.3;
    }

    expect(stepVal).toBeGreaterThan(95); // High beta allows rapid convergence
  });

  it('filters 3D landmarks across X, Y, Z coordinates', () => {
    const filter3D = new Landmark3DFilter();
    const p1 = { x: 10, y: 20, z: 30 };
    const p2 = { x: 11, y: 19, z: 31 };

    const f1 = filter3D.filter(p1, 1000);
    const f2 = filter3D.filter(p2, 1033);

    expect(f1.x).toBeCloseTo(10);
    expect(f2.x).toBeGreaterThan(10);
    expect(f2.x).toBeLessThan(11);
  });
});
