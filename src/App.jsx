import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer.jsx';
import { Navbar } from './components/Navbar.jsx';
import { PageTransition } from './components/PageTransition.jsx';
import { Preloader } from './components/Preloader.jsx';
import { StickyRegisterCta } from './components/StickyRegisterCta.jsx';
import { trackInitialAssets } from './utils/assetTracker.js';
import { getDeviceCapabilities } from './utils/deviceTier.js';
import { applyThemeProgress } from './utils/themeInterpolator.js';
import { useLenis } from './utils/useLenis.js';

const Home = lazy(() => import('./pages/Home.jsx'));
const Events = lazy(() => import('./pages/Events.jsx'));
const Competitions = lazy(() => import('./pages/Competitions.jsx'));
const Workshops = lazy(() => import('./pages/Workshops.jsx'));
const Hackathons = lazy(() => import('./pages/Hackathons.jsx'));
const Sponsors = lazy(() => import('./pages/Sponsors.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const FAQ = lazy(() => import('./pages/FAQ.jsx'));

function AppShell() {
  const [manualStatic, setManualStatic] = useState(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [caps, setCaps] = useState(() => getDeviceCapabilities(null));
  const [loadProgress, setLoadProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [sceneApi, setSceneApi] = useState(null);

  const canvasHostRef = useRef(null);
  const sceneRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const isWipingRef = useRef(false);

  // Desktop-only Lenis smooth scroll synced with GSAP ScrollTrigger
  const { scrollTo } = useLenis(!caps.lightweight && !caps.mobile);

  useEffect(() => {
    const updateCaps = () => setCaps(getDeviceCapabilities(manualStatic));
    updateCaps();

    const rmQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const mobQuery = window.matchMedia?.('(max-width: 899px)');
    rmQuery?.addEventListener?.('change', updateCaps);
    mobQuery?.addEventListener?.('change', updateCaps);
    window.addEventListener('resize', updateCaps, { passive: true });

    return () => {
      rmQuery?.removeEventListener?.('change', updateCaps);
      mobQuery?.removeEventListener?.('change', updateCaps);
      window.removeEventListener('resize', updateCaps);
    };
  }, [manualStatic]);

  useEffect(() => {
    let active = true;
    let sceneReadyPromise = Promise.resolve();

    const useWebGL = caps.useWebGL && !webglFailed;

    if (useWebGL && canvasHostRef.current) {
      sceneReadyPromise = import('./webgl/SceneManager.js')
        .then(({ SceneManager }) => {
          if (!active || !canvasHostRef.current) return;
          const manager = new SceneManager(canvasHostRef.current, {
            reducedMotion: caps.reducedMotion,
          });
          sceneRef.current = manager;
          return manager.init().then(() => {
            if (active) {
              manager.setProgress(scrollProgressRef.current);
              setSceneApi(manager);
            }
          });
        })
        .catch(() => {
          if (sceneRef.current) {
            sceneRef.current.dispose();
            sceneRef.current = null;
          }
          if (active) {
            setSceneApi(null);
            setWebglFailed(true);
          }
        });
    } else if (sceneRef.current) {
      sceneRef.current.dispose();
      sceneRef.current = null;
      window.setTimeout(() => {
        if (active) setSceneApi(null);
      }, 0);
    }

    const stopTracker = trackInitialAssets(
      (pct) => setLoadProgress(pct),
      () => setAssetsReady(true),
      { scenePromise: sceneReadyPromise }
    );

    return () => {
      active = false;
      stopTracker();
      if (sceneRef.current) {
        sceneRef.current.dispose();
        sceneRef.current = null;
      }
      setSceneApi(null);
    };
  }, [caps.useWebGL, caps.reducedMotion, webglFailed]);

  const syncScrollProgress = useCallback(() => {
    if (isWipingRef.current) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const p = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    scrollProgressRef.current = p;
    applyThemeProgress(p);
    if (sceneRef.current) {
      sceneRef.current.setProgress(p);
    }
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (!raf) {
        raf = window.requestAnimationFrame(() => {
          raf = 0;
          syncScrollProgress();
        });
      }
    };

    syncScrollProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [syncScrollProgress]);

  const handleWipeStateChange = useCallback(
    (wiping) => {
      isWipingRef.current = wiping;
      if (!wiping) {
        syncScrollProgress();
      }
    },
    [syncScrollProgress]
  );

  const handleToggleMotion = () => {
    setManualStatic((prev) => {
      const currentlyLightweight = prev !== null ? prev : caps.lightweight;
      return !currentlyLightweight;
    });
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <Preloader
        targetProgress={loadProgress}
        isReady={assetsReady}
        reducedMotion={caps.reducedMotion || caps.lightweight}
      />

      {caps.useWebGL && !webglFailed ? (
        <div ref={canvasHostRef} className="sky-canvas-host" aria-hidden="true" />
      ) : (
        <div className="sky-fallback" aria-hidden="true">
          <div className="sky-fallback__stars" />
          <div className="sky-fallback__sun" />
        </div>
      )}

      <div className="app-shell">
        <Navbar isLightweight={caps.lightweight} onToggleMotion={handleToggleMotion} />

        <main id="main-content" className="app-main" tabIndex={-1}>
          <PageTransition
            reducedMotion={caps.reducedMotion || caps.lightweight}
            onWipeStateChange={handleWipeStateChange}
            scrollTo={scrollTo}
          >
            {(displayLocation) => (
              <Suspense
                fallback={
                  <div className="container page-top">
                    <p className="paper-card">Turning page…</p>
                  </div>
                }
              >
                <Routes location={displayLocation}>
                  <Route
                    path="/"
                    element={
                      <Home
                        sceneApi={sceneApi}
                        isLightweight={caps.lightweight}
                        isMobile={caps.mobile}
                        scrollTo={scrollTo}
                      />
                    }
                  />
                  <Route path="/events" element={<Events isLightweight={caps.lightweight} />} />
                  <Route path="/competitions" element={<Competitions isLightweight={caps.lightweight} />} />
                  <Route path="/workshops" element={<Workshops isLightweight={caps.lightweight} />} />
                  <Route path="/hackathons" element={<Hackathons isLightweight={caps.lightweight} />} />
                  <Route path="/sponsors" element={<Sponsors isLightweight={caps.lightweight} />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/faq" element={<FAQ />} />
                  <Route
                    path="*"
                    element={
                      <Home
                        sceneApi={sceneApi}
                        isLightweight={caps.lightweight}
                        isMobile={caps.mobile}
                        scrollTo={scrollTo}
                      />
                    }
                  />
                </Routes>
              </Suspense>
            )}
          </PageTransition>
        </main>

        <Footer scrollTo={scrollTo} />
      </div>

      <StickyRegisterCta disabled={caps.lightweight} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppShell />
    </BrowserRouter>
  );
}
