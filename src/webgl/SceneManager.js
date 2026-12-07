/**
 * Persistent WebGL SceneManager shared across all routes.
 * Lazy-loads Three.js, caps DPR at 1.5, pauses on hidden tab or off-screen host,
 * and disposes all geometries/materials on unmount.
 */
import { createSkySystem } from './sky.js';

export class SceneManager {
  constructor(hostEl, { reducedMotion = false } = {}) {
    this.hostEl = hostEl;
    this.reducedMotion = reducedMotion;
    this.THREE = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.sky = null;
    this.modules = new Set();

    this.progress = 0;
    this.rafId = 0;
    this.startTime = performance.now();
    this.isVisible = true;
    this.isDisposed = false;
    this.isReady = false;

    this._onResize = this._handleResize.bind(this);
    this._onVisibility = this._handleVisibility.bind(this);
    this._loop = this._renderFrame.bind(this);
  }

  async init() {
    if (this.isDisposed || this.renderer) return;

    const THREE = await import('three');
    if (this.isDisposed) return;
    this.THREE = THREE;

    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x0c1030, 1);

    this.hostEl.appendChild(renderer.domElement);
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    this.camera.position.set(0, 0, 5);

    this.sky = createSkySystem(THREE, {
      width,
      height,
      pixelRatio: dpr,
      reducedMotion: this.reducedMotion,
    });
    this.scene.add(this.sky.skyMesh);
    this.scene.add(this.sky.emberPoints);

    window.addEventListener('resize', this._onResize, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility);

    if ('IntersectionObserver' in window) {
      this._io = new IntersectionObserver(
        (entries) => {
          this.isVisible = entries[0]?.isIntersecting ?? true;
          if (this.isVisible) {
            this._start();
          } else {
            this._stop();
          }
        },
        { threshold: 0.01 }
      );
      this._io.observe(this.hostEl);
    }

    this.isReady = true;
    this._renderOnce();
    this._start();
  }

  registerModule(factory) {
    if (!this.THREE || !this.scene || this.isDisposed) return null;
    const mod = factory(this.THREE, this.scene, this.camera);
    this.modules.add(mod);
    return mod;
  }

  unregisterModule(mod) {
    if (!mod) return;
    this.modules.delete(mod);
    if (typeof mod.dispose === 'function') {
      mod.dispose();
    }
  }

  setProgress(progress) {
    this.progress = Math.min(1, Math.max(0, progress));
    if (this.reducedMotion) {
      this._renderOnce();
    }
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
    this._renderOnce();
  }

  _handleResize() {
    if (!this.renderer || !this.camera) return;
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    if (this.sky) {
      this.sky.resize(width, height, dpr);
    }
    this.modules.forEach((mod) => {
      if (typeof mod.resize === 'function') {
        mod.resize(width, height, dpr);
      }
    });
    this._renderOnce();
  }

  _handleVisibility() {
    if (document.hidden) {
      this._stop();
    } else if (this.isVisible) {
      this._start();
    }
  }

  _start() {
    if (this.rafId || this.isDisposed || document.hidden || !this.isVisible) return;
    this.rafId = window.requestAnimationFrame(this._loop);
  }

  _stop() {
    if (!this.rafId) return;
    window.cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  _renderOnce() {
    if (!this.renderer || !this.scene || !this.camera) return;
    const elapsed = (performance.now() - this.startTime) * 0.001;
    if (this.sky) {
      this.sky.update(this.progress, elapsed, this.reducedMotion);
    }
    this.modules.forEach((mod) => {
      if (typeof mod.update === 'function') {
        mod.update(this.progress, elapsed, this.reducedMotion);
      }
    });
    this.renderer.render(this.scene, this.camera);
  }

  _renderFrame() {
    this.rafId = 0;
    if (this.isDisposed || document.hidden || !this.isVisible) return;
    this._renderOnce();
    this.rafId = window.requestAnimationFrame(this._loop);
  }

  dispose() {
    this.isDisposed = true;
    this._stop();

    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    if (this._io) {
      this._io.disconnect();
      this._io = null;
    }

    this.modules.forEach((mod) => {
      if (typeof mod.dispose === 'function') mod.dispose();
    });
    this.modules.clear();

    if (this.sky) {
      this.sky.dispose();
      this.sky = null;
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement?.remove();
      this.renderer = null;
    }

    this.scene = null;
    this.camera = null;
  }
}
