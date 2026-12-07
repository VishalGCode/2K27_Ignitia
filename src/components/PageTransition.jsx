import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { SITE_META } from '../data/content.js';
import { runRoutePageWipe } from '../webgl/transitions.js';

export function PageTransition({ reducedMotion, onWipeStateChange, children }) {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState(location);
  const wipeRef = useRef(null);
  const activePathRef = useRef(location.pathname);

  useEffect(() => {
    if (location.pathname === activePathRef.current) return;
    activePathRef.current = location.pathname;

    let cancelled = false;
    onWipeStateChange?.(true);

    runRoutePageWipe(wipeRef.current, {
      reducedMotion,
      onSwap: () => {
        if (cancelled) return;
        setDisplayLocation(location);
        window.scrollTo(0, 0);
      },
    }).then(() => {
      if (!cancelled) {
        onWipeStateChange?.(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [location, reducedMotion, onWipeStateChange]);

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
