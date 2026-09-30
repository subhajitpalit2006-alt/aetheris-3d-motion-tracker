/**
 * Checks browser support for WebRTC MediaDevices, WebAssembly, and required APIs.
 */
export function checkBrowserSupport(): {
  hasMediaDevices: boolean;
  hasWebAssembly: boolean;
  isSecureContext: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const hasMediaDevices = typeof navigator !== 'undefined' && !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia;
  const hasWebAssembly = typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function';
  const isSecure = typeof window !== 'undefined' && (window.isSecureContext || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  if (!hasMediaDevices) issues.push('MediaDevices API not available.');
  if (!hasWebAssembly) issues.push('WebAssembly not supported.');
  if (!isSecure) issues.push('Camera requires HTTPS or localhost context.');

  return {
    hasMediaDevices,
    hasWebAssembly,
    isSecureContext: isSecure,
    issues,
  };
}
