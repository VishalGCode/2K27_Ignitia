/**
 * Route page-turn transition controller.
 * Keeps the WebGL sky's current uProgress intact while playing a tactile GSAP page-turn wipe.
 */

export async function runRoutePageWipe(overlayEl, { reducedMotion = false, onSwap, signal } = {}) {
  if (!overlayEl || reducedMotion) {
    if (!signal?.aborted) onSwap?.();
    return;
  }

  const { gsap } = await import('gsap');
  if (signal?.aborted) return;

  gsap.killTweensOf(overlayEl);

  return new Promise((resolve) => {
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(overlayEl, { clearProps: 'transform,opacity', display: 'none' });
        resolve();
      },
    });

    if (signal) {
      const onAbort = () => {
        tl.kill();
        gsap.set(overlayEl, { clearProps: 'transform,opacity', display: 'none' });
        resolve();
      };
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    tl.set(overlayEl, {
      display: 'flex',
      transformPerspective: 1600,
      transformOrigin: 'left center',
      rotateY: 16,
      scaleX: 0,
      opacity: 0,
    })
      .to(overlayEl, {
        scaleX: 1,
        rotateY: 0,
        opacity: 0.98,
        duration: 0.52,
        ease: 'power3.inOut',
      })
      .call(() => {
        if (!signal?.aborted) onSwap?.();
      })
      .to(overlayEl, {
        duration: 0.14,
      })
      .to(overlayEl, {
        rotateY: -102,
        opacity: 0,
        duration: 0.68,
        ease: 'power2.inOut',
      });
  });
}
