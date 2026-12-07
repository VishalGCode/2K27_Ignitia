import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { SITE_META } from '../data/content.js';
import { runRoutePageWipe } from '../webgl/transitions.js';

export function PageTransition({ reducedMotion, onWipeStateChange, scrollTo, children }) {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState(location);
  const wipeRef = useRef(null);
  const activePathRef = useRef(location.pathname);

  useEffect(() => {
    if (location.pathname === activePathRef.current) return;
    activePathRef.current = location.pathname;

    const controller = new AbortController();
    onWipeStateChange?.(true);

    runRoutePageWipe(wipeRef.current, {
      reducedMotion,
      signal: controller.signal,
      onSwap: () => {
        if (controller.signal.aborted) return;
        setDisplayLocation(location);
        if (scrollTo) {
          scrollTo(0, { immediate: true });
        } else {
          window.scrollTo(0, 0);
        }
      },
    }).then(() => {
      if (!controller.signal.aborted) {
        onWipeStateChange?.(false);
      }
    });

    return () => {
      controller.abort();
    };
  }, [location, reducedMotion, onWipeStateChange, scrollTo]);

  return (
    <>
      <div ref={wipeRef} className="route-wipe" aria-hidden="true">
        <div className="route-wipe__spine" />
        <div className="route-wipe__label">
          <span>{SITE_META.brand}</span>
          <small>Turning Page</small>
        </div>
      </div>
      {children(displayLocation)}
    </>
  );
}
