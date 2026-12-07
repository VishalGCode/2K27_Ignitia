import { useEffect } from 'react';

/**
 * Subtle magnetic hover pull on primary CTAs (desktop pointer only).
 */
export function useMagneticHover(ref, enabled = true, strength = 0.24) {
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return undefined;
    if (window.matchMedia?.('(pointer: coarse)').matches) return undefined;

    let cancelled = false;
    let xTo = null;
    let yTo = null;

    import('gsap').then(({ gsap }) => {
      if (cancelled || !el) return;
      xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
      yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });
    });

    const onMove = (e) => {
      if (!xTo || !yTo) return;
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width * 0.5)) * strength;
      const dy = (e.clientY - (rect.top + rect.height * 0.5)) * strength;
      xTo(Math.max(-10, Math.min(10, dx)));
      yTo(Math.max(-8, Math.min(8, dy)));
    };

    const onLeave = () => {
      xTo?.(0);
      yTo?.(0);
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);

    return () => {
      cancelled = true;
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [ref, enabled, strength]);
}
