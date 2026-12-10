// Tiny WebGL check with no 3D imports, so Hero.jsx can decide
// whether to lazy-load the 3D hero without pulling three.js
// into the main bundle when WebGL is unavailable.
export function isWebGLAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}
