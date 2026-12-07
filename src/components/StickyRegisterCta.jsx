import { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SITE_META } from '../data/content.js';
import { useMagneticHover } from '../utils/useMagneticHover.js';

export function StickyRegisterCta({ disabled = false }) {
  const { pathname } = useLocation();
  const ctaRef = useRef(null);

  useMagneticHover(ctaRef, !disabled && pathname !== '/register', 0.26);

  if (pathname === '/register') return null;

  return (
    <Link
      ref={ctaRef}
      to="/register"
      className="btn sticky-register"
      aria-label="Register Now for Ignitia"
    >
      {SITE_META.registerCtaLabel}
    </Link>
  );
}
