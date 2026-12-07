import { useEffect, useRef, useState } from 'react';
import { SITE_META } from '../data/content.js';

export function Preloader({ targetProgress, isReady, reducedMotion, onDone }) {
  const [displayCount, setDisplayCount] = useState(0);
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [unmounted, setUnmounted] = useState(false);
  const rafRef = useRef(0);
  const doneTimeoutRef = useRef(0);
  const currentRef = useRef(0);
  const startTimeRef = useRef(0);

  useEffect(() => {
    document.body.classList.add('is-preloading');
    startTimeRef.current = performance.now();
    return () => {
      document.body.classList.remove('is-preloading');
      if (doneTimeoutRef.current) {
        window.clearTimeout(doneTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (unmounted) return undefined;

    if (reducedMotion && isReady) {
      const startTimer = window.setTimeout(() => {
        setDisplayCount(100);
        setCurtainOpen(true);
      }, 20);
      const doneTimer = window.setTimeout(() => {
        document.body.classList.remove('is-preloading');
        setUnmounted(true);
        onDone?.();
      }, 240);
      return () => {
        window.clearTimeout(startTimer);
        window.clearTimeout(doneTimer);
      };
    }

    const tick = (now) => {
      const elapsed = now - startTimeRef.current;
      // Ensure the 000 -> 100 counter is smoothly readable before parting the curtains
      const minRevealPace = Math.min(100, (elapsed / 900) * 100);
      const realCap = isReady ? Math.min(100, minRevealPace) : Math.min(94, targetProgress);

      const next = currentRef.current + (realCap - currentRef.current) * 0.22;
      currentRef.current = Math.abs(realCap - next) < 0.5 ? realCap : next;
      const rounded = Math.round(currentRef.current);
      setDisplayCount(rounded);

      if (rounded >= 100 && isReady) {
        setCurtainOpen(true);
        document.body.classList.remove('is-preloading');
        doneTimeoutRef.current = window.setTimeout(() => {
          setUnmounted(true);
          onDone?.();
        }, 950);
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [targetProgress, isReady, reducedMotion, unmounted, onDone]);

  if (unmounted) return null;

  const formatted = String(displayCount).padStart(3, '0');

  return (
    <div
      className={`preloader${curtainOpen ? ' is-open' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={`Loading ${SITE_META.brand}: ${displayCount} percent`}
    >
      <div className="preloader__curtain preloader__curtain--left" aria-hidden="true">
        <div className="preloader__pleats" />
      </div>
      <div className="preloader__curtain preloader__curtain--right" aria-hidden="true">
        <div className="preloader__pleats" />
      </div>

      <div className="preloader__content">
        <div className="preloader__top">
          <span>{SITE_META.brand}</span>
          <span>{SITE_META.edition}</span>
        </div>

        <div className="preloader__center">
          <div className="preloader__count" aria-hidden="true">
            {formatted}
          </div>
          <div className="preloader__label">Opening Curtain · {SITE_META.dates}</div>
        </div>

        <div className="preloader__bar" aria-hidden="true">
          <div className="preloader__bar-fill" style={{ width: `${displayCount}%` }} />
        </div>
      </div>
    </div>
  );
}
