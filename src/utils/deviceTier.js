/**
 * Detects device capability tier, WebGL2 availability, and reduced-motion preference.
 */

let cachedWebGL2Support = null;

export function hasWebGL2Support() {
  if (typeof window === 'undefined') return false;
  if (cachedWebGL2Support !== null) return cachedWebGL2Support;
  try {
    const canvas = document.createElement('canvas');
    const gl = window.WebGL2RenderingContext ? canvas.getContext('webgl2') : null;
    cachedWebGL2Support = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return cachedWebGL2Support;
  } catch {
    cachedWebGL2Support = false;
    return false;
  }
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isMobileViewport() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(max-width: 899px)').matches;
}

export function isLowEndDevice() {
  if (typeof navigator === 'undefined') return false;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
  const lowMemory = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2;
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2;
  const saveData = Boolean(conn.saveData);
  const noWebGL2 = !hasWebGL2Support();
  return lowMemory || lowCores || saveData || noWebGL2;
}

export function getDeviceCapabilities(manualStatic = null) {
  const reducedMotion = prefersReducedMotion();
  const lowEnd = isLowEndDevice();
  const mobile = isMobileViewport();
  const lightweight = manualStatic !== null ? manualStatic : reducedMotion || lowEnd;
  return {
    reducedMotion,
    lowEnd,
    mobile,
    lightweight,
    useWebGL: !lightweight && hasWebGL2Support(),
  };
}
