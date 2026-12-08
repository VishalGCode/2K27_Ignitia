import { Link } from 'react-router-dom';
import { NAV_LINKS, SITE_META } from '../data/content.js';

export function Footer({ scrollTo }) {
  const scrollToTop = () => {
    if (scrollTo) {
      scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__card">
          <div className="site-footer__top">
            <div>
              <span className="site-footer__kicker">{SITE_META.edition}</span>
              <h2 className="site-footer__wordmark">{SITE_META.brand}</h2>
            </div>

            <div className="site-footer__cta">
              <p className="site-footer__meta">
                {SITE_META.dates} · {SITE_META.venue}
              </p>
              <Link to="/register" className="btn btn--gold">
                {SITE_META.registerCtaLabel} →
              </Link>
            </div>
          </div>

          <div className="site-footer__grid">
            <div>
              <h3 className="site-footer__col-title">Colophon</h3>
              <p className="site-footer__col-copy">
                {SITE_META.edition} — Opening assemblies, keynote talks, and sunlit showcases at{' '}
                {SITE_META.venue} on {SITE_META.dates}.
              </p>
              <p className="site-footer__col-copy" style={{ marginTop: '10px' }}>
                {SITE_META.email}
              </p>
            </div>

            <div>
              <h3 className="site-footer__col-title">Chapters</h3>
              <ul className="site-footer__nav-list">
                {NAV_LINKS.slice(0, 4).map((item) => (
                  <li key={item.to}>
                    <Link to={item.to}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="site-footer__col-title">Index</h3>
              <ul className="site-footer__nav-list">
                {NAV_LINKS.slice(4).map((item) => (
                  <li key={item.to}>
                    <Link to={item.to}>{item.label}</Link>
                  </li>
                ))}
                <li>
                  <Link to="/register">{SITE_META.registerCtaLabel}</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="site-footer__bottom">
            <span>{SITE_META.footerNote}</span>
            <button type="button" className="site-footer__top-btn" onClick={scrollToTop}>
              Back to Daybreak ↑
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
