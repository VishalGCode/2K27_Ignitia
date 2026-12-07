import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { EVENTS_BOOK_PAGES, SITE_META } from '../data/content.js';

export function EventsBook({ sceneApi, isLightweight, isMobile, scrollTo }) {
  const totalLeaves = EVENTS_BOOK_PAGES.length; // Cover + 5 Events = 6 leaves
  const maxTurn = totalLeaves; // 0 = Front Cover, 1..5 = Events 01..05, 6 = Closed Back Cover
  const flatMode = isLightweight || isMobile;

  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const spreadRef = useRef(null);
  const stRef = useRef(null);
  const bookModRef = useRef(null);

  const [activeStep, setActiveStep] = useState(0);
  const [turnProgress, setTurnProgress] = useState(0);

  // Register 3D WebGL curved page-curl module synced 1:1 with spreadRef
  useEffect(() => {
    if (!sceneApi || flatMode) return undefined;

    let active = true;
    let registered = null;

    import('../webgl/book.js').then(({ createBookModule }) => {
      if (!active || !sceneApi) return;
      registered = sceneApi.registerModule((THREE, scene, camera) =>
        createBookModule(THREE, scene, camera, totalLeaves)
      );
      bookModRef.current = registered;
    });

    return () => {
      active = false;
      if (registered) {
        sceneApi.unregisterModule(registered);
      }
      bookModRef.current = null;
    };
  }, [sceneApi, flatMode, totalLeaves]);

  // GSAP ScrollTrigger pinning + deterministic open -> 5 events -> close sync
  useEffect(() => {
    if (flatMode || !sectionRef.current || !stageRef.current) return undefined;

    let cancelled = false;
    let ctx = null;

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled || !sectionRef.current || !stageRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          stRef.current = ScrollTrigger.create({
            trigger: sectionRef.current,
            start: 'top top',
            end: () => `+=${maxTurn * window.innerHeight * 0.78}`,
            pin: stageRef.current,
            scrub: 0.35,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onEnter: () => {
              bookModRef.current?.setState({
                progress: 0,
                visible: true,
                rect: spreadRef.current?.getBoundingClientRect(),
              });
            },
            onEnterBack: () => {
              bookModRef.current?.setState({
                progress: maxTurn,
                visible: true,
                rect: spreadRef.current?.getBoundingClientRect(),
              });
            },
            onLeave: () => {
              bookModRef.current?.setState({ progress: maxTurn, visible: false });
            },
            onLeaveBack: () => {
              bookModRef.current?.setState({ progress: 0, visible: false });
            },
            onUpdate: (self) => {
              const t = self.progress * maxTurn;
              setTurnProgress(t);
              setActiveStep(Math.round(t));
              bookModRef.current?.setState({
                progress: t,
                visible: self.isActive,
                rect: spreadRef.current?.getBoundingClientRect(),
              });
            },
          });
          ScrollTrigger.refresh();
        }, sectionRef);
      }
    );

    return () => {
      cancelled = true;
      stRef.current = null;
      ctx?.revert();
    };
  }, [flatMode, maxTurn]);

  const scrollToStep = (targetStep) => {
    const clamped = Math.max(0, Math.min(maxTurn, targetStep));
    const st = stRef.current;
    if (st) {
      const targetY = st.start + ((st.end - st.start) * clamped) / maxTurn;
      if (scrollTo) {
        scrollTo(targetY);
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    } else {
      setActiveStep(clamped);
      setTurnProgress(clamped);
    }
  };

  const handleKeyDown = (e) => {
    if (flatMode) return;
    if (e.key === 'ArrowRight' && activeStep < maxTurn) {
      e.preventDefault();
      scrollToStep(activeStep + 1);
    } else if (e.key === 'ArrowLeft' && activeStep > 0) {
      e.preventDefault();
      scrollToStep(activeStep - 1);
    }
  };

  if (flatMode) {
    return (
      <section className="page-section" aria-labelledby="events-book-heading">
        <div className="container">
          <div className="page-header">
            <span className="eyebrow">The Book · Events</span>
            <h2 id="events-book-heading" className="hero__title" style={{ fontSize: 'clamp(1.8rem, 5vw, 3.2rem)' }}>
              EVENTS
            </h2>
          </div>

          <div className="events-flat-stack">
            {EVENTS_BOOK_PAGES.filter((p) => !p.isCover).map((page) => (
              <article key={page.id} className="paper-card">
                <div className="exhibit-row__meta">
                  {page.number} · {page.chapter} · {page.meta}
                </div>
                <h3 style={{ marginTop: '8px', fontSize: '1.35rem' }}>{page.title}</h3>
                <p style={{ marginTop: '8px' }}>{page.description}</p>
                <Link className="chapter-card__link" to={page.link}>
                  {page.linkLabel} →
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const openRatio = Math.min(1, Math.max(0, turnProgress));
  const easedOpen = openRatio * openRatio * (3 - 2 * openRatio);

  const closeRatio = Math.min(1, Math.max(0, turnProgress - (totalLeaves - 1)));
  const easedClose = closeRatio * closeRatio * (3 - 2 * closeRatio);

  const spineOpacity = Math.max(0, Math.min(1, easedOpen * (1 - easedClose)));

  const stepLabel =
    activeStep === 0
      ? 'Front Cover'
      : activeStep === maxTurn
        ? 'Book Closed'
        : `Event ${activeStep} / ${totalLeaves - 1}`;

  return (
    <section ref={sectionRef} className="events-book-section" aria-labelledby="events-book-heading">
      <div
        ref={stageRef}
        className="events-book-stage"
        tabIndex={0}
        role="group"
        aria-roledescription="book"
        aria-label="Events book. Scroll, click Previous or Next, or use left and right arrow keys to turn pages and close the book."
        onKeyDown={handleKeyDown}
      >
        <div className="events-book-header">
          <h2 id="events-book-heading" className="events-book-heading">
            EVENTS
          </h2>
        </div>

        <div
          ref={spreadRef}
          className="book-spread"
          style={{
            '--open': easedOpen.toFixed(3),
            '--close': easedClose.toFixed(3),
            '--spine': spineOpacity.toFixed(3),
          }}
        >
          <div className="book-spine" aria-hidden="true" />
          {EVENTS_BOOK_PAGES.map((page, index) => {
            const raw = Math.max(0, Math.min(1, turnProgress - index));
            const eased = raw * raw * (3 - 2 * raw);
            const deg = (-180 * eased).toFixed(2);
            const zIndex = raw > 0.5 ? 20 + index : totalLeaves - index;
            const isLastLeaf = index === totalLeaves - 1;
            const isFrontActive = index === activeStep;
            const isBackCoverActive = isLastLeaf && activeStep === maxTurn;

            return (
              <article
                key={page.id}
                className="book-leaf"
                style={{
                  transform: `rotateY(${deg}deg)`,
                  zIndex,
                }}
              >
                <div
                  ref={(el) => {
                    if (el) el.inert = !isFrontActive;
                  }}
                  className={`book-face book-face--front${page.isCover ? ' book-face--cover' : ''}`}
                >
                  <span
                    className="book-face__shade"
                    style={{ opacity: (Math.sin(Math.PI * raw) * 0.42).toFixed(2) }}
                    aria-hidden="true"
                  />
                  {page.isCover ? (
                    <div className="book-cover-inner">
                      <span className="book-cover-tag">{page.chapter}</span>
                      <h3>{page.title}</h3>
                      <p>{page.subtitle}</p>
                    </div>
                  ) : (
                    <>
                      <div className="book-band" style={{ background: page.accent }} aria-hidden="true" />
                      <div className="book-body">
                        <div className="exhibit-row__meta">
                          {page.number} · {page.chapter} · {page.meta}
                        </div>
                        <h3>{page.title}</h3>
                        <p>{page.description}</p>
                      </div>
                      <div className="book-footer">
                        <Link className="btn btn--ink" to={page.link}>
                          {page.linkLabel} →
                        </Link>
                      </div>
                    </>
                  )}
                </div>

                <div
                  ref={(el) => {
                    if (el) el.inert = !isBackCoverActive;
                  }}
                  aria-hidden={!isBackCoverActive}
                  className={`book-face book-face--back${isLastLeaf ? ' book-face--back-cover' : ''}`}
                >
                  {isLastLeaf ? (
                    <div className="book-cover-inner">
                      <span className="book-cover-tag">{SITE_META.brand} · {SITE_META.dates}</span>
                      <h3>{page.backCoverTitle || 'End of Volume I'}</h3>
                      <p>{page.backCoverNote}</p>
                      <div style={{ marginTop: '10px' }}>
                        <Link className="btn btn--gold" to="/register">
                          {SITE_META.registerCtaLabel} →
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="book-back-inner">
                      <span className="exhibit-row__meta">{page.chapter}</span>
                      <h4>{page.isCover ? 'Inside Cover' : page.title}</h4>
                      <p>{page.backText || `${page.number} · ${page.description}`}</p>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="events-book-controls">
          <button
            type="button"
            className="btn"
            onClick={() => scrollToStep(activeStep - 1)}
            disabled={activeStep === 0}
          >
            ← Prev
          </button>
          <span className="eyebrow" aria-live="polite">
            {stepLabel}
          </span>
          <button
            type="button"
            className="btn"
            onClick={() => scrollToStep(activeStep + 1)}
            disabled={activeStep === maxTurn}
          >
            Next →
          </button>
        </div>
      </div>
    </section>
  );
}
