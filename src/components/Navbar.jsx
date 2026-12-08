import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { NAV_LINKS, SITE_META } from '../data/content.js';

export function Navbar({ isLightweight, onToggleMotion }) {
  const { pathname } = useLocation();
  const [openForPath, setOpenForPath] = useState(null);
  const menuOpen = openForPath === pathname;

  return (
    <header className="site-header">
      <div className="site-header__bar">
        <Link className="brand-mark" to="/" aria-label={`${SITE_META.brand} — Home`}>
          <img
            src={`${import.meta.env.BASE_URL}ignitia-logo.png`}
            alt={SITE_META.brand}
            className="brand-mark__logo"
            width="136"
            height="54"
          />
        </Link>

        <nav className="site-nav" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="motion-toggle"
            aria-pressed={isLightweight}
            onClick={onToggleMotion}
          >
            {isLightweight ? 'Motion: Off' : 'Motion: On'}
          </button>

          <button
            type="button"
            className="icon-btn menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setOpenForPath((prev) => (prev === pathname ? null : pathname))}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          className="mobile-drawer"
          aria-label="Mobile navigation"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setOpenForPath(null)}
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink to="/register" onClick={() => setOpenForPath(null)}>
            Register Now
          </NavLink>
        </nav>
      )}
    </header>
  );
}
