import { useEffect, useRef } from 'react';

/**
 * SplitText-style line reveal using GSAP + ScrollTrigger.
 * Falls back to static immediate text when disabled (reduced motion / lightweight).
 */
export function SplitHeading({
  as: Tag = 'h2',
  lines,
  children,
  className = '',
  style,
  id,
  immediate = false,
  disabled = false,
}) {
  const rootRef = useRef(null);
  const lineItems = lines || (typeof children === 'string' ? [children] : null);

  useEffect(() => {
    if (disabled || !rootRef.current) return undefined;

    let cancelled = false;
    let ctx = null;

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled || !rootRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        const targets = rootRef.current.querySelectorAll('.split-line__inner');
        if (!targets.length) return;

        ctx = gsap.context(() => {
          gsap.fromTo(
            targets,
            { yPercent: 108, opacity: 0.01 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.72,
              stagger: 0.08,
              ease: 'power3.out',
              scrollTrigger: immediate
                ? undefined
                : {
                    trigger: rootRef.current,
                    start: 'top 88%',
                    once: true,
                  },
            }
          );
        }, rootRef);
      }
    );

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [disabled, immediate]);

  return (
    <Tag ref={rootRef} id={id} className={className} style={style}>
      {lineItems
        ? lineItems.map((line) => (
            <span key={line} className="split-line">
              <span className="split-line__inner">{line}</span>
            </span>
          ))
        : children}
    </Tag>
  );
}

/**
 * Subtle image parallax container with explicit aspect dimensions (zero CLS).
 */
export function ParallaxImage({ src, alt, width, height, className = '', disabled = false }) {
  const wrapRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    if (disabled || !wrapRef.current || !imgRef.current) return undefined;

    let cancelled = false;
    let ctx = null;

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled || !wrapRef.current || !imgRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          gsap.fromTo(
            imgRef.current,
            { yPercent: -5, scale: 1.08 },
            {
              yPercent: 5,
              scale: 1.08,
              ease: 'none',
              scrollTrigger: {
                trigger: wrapRef.current,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }, wrapRef);
      }
    );

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [disabled]);

  return (
    <div ref={wrapRef} className={`parallax-frame ${className}`}>
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
