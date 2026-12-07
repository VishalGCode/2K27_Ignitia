import { useCallback, useEffect, useRef } from 'react';

/**
 * Integrates Lenis smooth scroll synced with GSAP ScrollTrigger on desktop
 * when motion is enabled. Disabled on mobile (<900px), reduced-motion, and low-end mode.
 */
export function useLenis(enabled) {
  const lenisRef = useRef(null);

  useEffect(() => {
    if (!enabled) {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      return undefined;
    }

    let cancelled = false;
    let lenisInstance = null;
    let gsapInstance = null;
    let tickerFn = null;

    Promise.all([
      import('lenis'),
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]).then(([{ default: Lenis }, { gsap }, { ScrollTrigger }]) => {
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      lenisInstance = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.0,
      });

      lenisInstance.on('scroll', ScrollTrigger.update);

      tickerFn = (time) => {
        lenisInstance.raf(time * 1000);
      };

      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);

      gsapInstance = gsap;
      lenisRef.current = lenisInstance;
    });

    return () => {
      cancelled = true;
      if (gsapInstance && tickerFn) {
        gsapInstance.ticker.remove(tickerFn);
      }
      if (lenisInstance) {
        lenisInstance.destroy();
      }
      lenisRef.current = null;
    };
  }, [enabled]);

  const scrollTo = useCallback((target, { immediate = false } = {}) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { immediate });
    } else {
      window.scrollTo({
        top: target,
        behavior: immediate ? 'auto' : 'smooth',
      });
    }
  }, []);

  return { lenisRef, scrollTo };
}
