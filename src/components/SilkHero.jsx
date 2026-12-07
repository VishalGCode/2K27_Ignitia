import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { HERO_CONTENT } from '../data/content.js';
import { SplitHeading } from './SplitHeading.jsx';
import { useMagneticHover } from '../utils/useMagneticHover.js';

export function SilkHero({ sceneApi, isLightweight }) {
  const heroRef = useRef(null);
  const clothRef = useRef(null);
  const primaryCtaRef = useRef(null);
  const lastPointRef = useRef({ x: -1, y: -1, t: 0 });

  useMagneticHover(primaryCtaRef, !isLightweight, 0.24);

  useEffect(() => {
    if (!sceneApi || isLightweight) return undefined;

    let active = true;
    let registeredMod = null;

    import('../webgl/cloth.js').then(({ createClothModule }) => {
      if (!active || !sceneApi) return;
      registeredMod = sceneApi.registerModule((THREE, scene, camera) =>
        createClothModule(THREE, scene, camera)
      );
      clothRef.current = registeredMod;
      if (registeredMod && heroRef.current) {
        registeredMod.setHeroRect(heroRef.current.getBoundingClientRect());
      }
    });

    const syncBounds = () => {
      if (clothRef.current && heroRef.current) {
        clothRef.current.setHeroRect(heroRef.current.getBoundingClientRect());
      }
    };

    window.addEventListener('scroll', syncBounds, { passive: true });
    window.addEventListener('resize', syncBounds, { passive: true });

    return () => {
      active = false;
      window.removeEventListener('scroll', syncBounds);
      window.removeEventListener('resize', syncBounds);
      if (registeredMod) {
        sceneApi.unregisterModule(registeredMod);
      }
      clothRef.current = null;
    };
  }, [sceneApi, isLightweight]);

  const handlePointerMove = (e) => {
    if (isLightweight || !clothRef.current || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const uvX = (e.clientX - rect.left) / rect.width;
    const uvY = 1 - (e.clientY - rect.top) / rect.height;
    const now = performance.now();
    const prev = lastPointRef.current;

    if (prev.x >= 0 && now - prev.t < 240) {
      const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
      if (dist > 6) {
        const isTouch = e.pointerType === 'touch';
        const strength = Math.min(1.0, dist * (isTouch ? 0.015 : 0.025));
        clothRef.current.addRipple(uvX, uvY, strength);
      }
    }

    lastPointRef.current = { x: e.clientX, y: e.clientY, t: now };
  };

  const handlePointerLeave = () => {
    lastPointRef.current.x = -1;
  };

  return (
    <section
      ref={heroRef}
      className="hero"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
    >
      <div className="container hero__inner">
        <span className="eyebrow">{HERO_CONTENT.eyebrow}</span>
        <SplitHeading
          as="h1"
          className="hero__title"
          lines={HERO_CONTENT.headlineLines}
          immediate
          disabled={isLightweight}
        />

        <div className="hero__meta-row">
          <p className="hero__subtitle">{HERO_CONTENT.subtitle}</p>
        </div>

        <div className="hero__actions">
          <Link ref={primaryCtaRef} className="btn" to={HERO_CONTENT.primaryCta.to}>
            {HERO_CONTENT.primaryCta.label}
          </Link>
          <Link className="btn btn--paper" to={HERO_CONTENT.secondaryCta.to}>
            {HERO_CONTENT.secondaryCta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
