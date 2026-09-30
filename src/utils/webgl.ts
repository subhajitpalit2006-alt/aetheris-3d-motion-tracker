/**
 * Probes browser for WebGL 1.0 and 2.0 capabilities.
 */
export function checkWebGLSupport(): { supported: boolean; version: number; error?: string } {
  if (typeof window === 'undefined') return { supported: false, version: 0, error: 'Server environment' };

  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    if (gl2) return { supported: true, version: 2 };

    const gl1 = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (gl1) return { supported: true, version: 1 };

    return { supported: false, version: 0, error: 'WebGL context not supported by hardware/browser.' };
  } catch (err: any) {
    return { supported: false, version: 0, error: err.message };
  }
}
