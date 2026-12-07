/**
 * Tracks real startup milestones (DOM ready, fonts ready, WebGL sky ready)
 * and reports normalized 0..100 progress to the Preloader.
 */

export function trackInitialAssets(onProgress, onComplete, { scenePromise } = {}) {
  let cancelled = false;
  const weights = {
    dom: 25,
    fonts: 35,
    scene: 40,
  };
  const completed = {
    dom: false,
    fonts: false,
    scene: false,
  };

  function emit() {
    if (cancelled) return;
    const total =
      (completed.dom ? weights.dom : 0) +
      (completed.fonts ? weights.fonts : 0) +
      (completed.scene ? weights.scene : 0);
    onProgress(total);
    if (total >= 100) {
      onComplete();
    }
  }

  // 1. DOM readiness
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    completed.dom = true;
    emit();
  } else {
    window.addEventListener(
      'DOMContentLoaded',
      () => {
        completed.dom = true;
        emit();
      },
      { once: true }
    );
  }

  // 2. Web fonts readiness (with safety timeout so offline font blocking never stalls)
  const fontReady = document.fonts?.ready || Promise.resolve();
  Promise.race([
    fontReady,
    new Promise((resolve) => setTimeout(resolve, 1400)),
  ])
    .catch(() => {})
    .then(() => {
      completed.fonts = true;
      emit();
    });

  // 3. Scene / WebGL chunk readiness
  Promise.race([
    scenePromise || Promise.resolve(),
    new Promise((resolve) => setTimeout(resolve, 1800)),
  ])
    .catch(() => {})
    .then(() => {
      completed.scene = true;
      emit();
    });

  return () => {
    cancelled = true;
  };
}
