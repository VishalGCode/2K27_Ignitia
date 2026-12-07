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
      transformOrigin: 'left center',
      rotateY: 0,
      scaleX: 0,
      opacity: 0.96,
    })
      .to(overlayEl, {
        scaleX: 1,
        duration: 0.28,
        ease: 'power2.inOut',
      })
      .call(() => {
        if (!signal?.aborted) onSwap?.();
      })
      .to(overlayEl, {
        rotateY: -92,
        opacity: 0,
        duration: 0.36,
        ease: 'power3.out',
      });
  });
}
