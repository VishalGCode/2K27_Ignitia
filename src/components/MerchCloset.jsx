import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MERCH_CONTENT, SITE_META } from '../data/content.js';
import { apiRequest } from '../utils/api.js';
import { loadRazorpayCheckout } from '../utils/razorpay.js';
import { SplitHeading } from './SplitHeading.jsx';

const PIECES = MERCH_CONTENT.items;
const SIZES = MERCH_CONTENT.sizes;
const K = 0.72;
const GAP = 40;
const STAGE_W = 1200;
const STAGE_H = 500;
const HOVER_DELAY = 90;
const EASE = 'cubic-bezier(0.22, 0.9, 0.24, 1)';
const BASE = import.meta.env.BASE_URL;
const LOGO_URL = `${BASE}ignitia-logo.png`;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, t) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const pad = (n) => String(n).padStart(2, '0');

function HookSvg({ width = 40, height = 50, gradId }) {
  const d =
    'M20 50V31C20 24 29.5 21.5 29.5 12.5C29.5 5 24.8 1.2 19.8 1.2C14.3 1.2 10.6 5 10.6 10.4';
  return (
    <svg className="wr-hook" viewBox="0 0 40 50" width={width} height={height} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x2="1">
          <stop offset="0" stopColor="#5d5e61" />
          <stop offset="0.35" stopColor="#d9dadd" />
          <stop offset="0.55" stopColor="#8c8d91" />
          <stop offset="1" stopColor="#4c4d50" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinecap="round">
        <path d={d} stroke="rgba(0,0,0,0.18)" strokeWidth="3.6" transform="translate(0.8 1.2)" />
        <path d={d} stroke="#56575a" strokeWidth="3.4" />
        <path d={d} stroke={`url(#${gradId})`} strokeWidth="2.4" />
        <path d={d} stroke="#f4f5f7" strokeOpacity="0.75" strokeWidth="0.7" transform="translate(-0.5 -0.3)" />
      </g>
    </svg>
  );
}

export function MerchCloset({ isLightweight = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [captionSwap, setCaptionSwap] = useState(false);
  const [displayedIndex, setDisplayedIndex] = useState(0);
  const [openIndex, setOpenIndex] = useState(-1);
  const [detailVisible, setDetailVisible] = useState(false);
  const [isOpenClass, setIsOpenClass] = useState(false);
  const [isFlying, setIsFlying] = useState(false);
  const [viewSide, setViewSide] = useState('front');
  const [instantFlip, setInstantFlip] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [showReserveForm, setShowReserveForm] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [pendingOrderCode, setPendingOrderCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [cancelledNotice, setCancelledNotice] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [detailSizeMetrics, setDetailSizeMetrics] = useState({
    H: 460,
    frontW: 360,
    backW: 360,
    r: 1.2,
  });

  const stageWrapRef = useRef(null);
  const stageRef = useRef(null);
  const itemElsRef = useRef([]);
  const swingElsRef = useRef([]);
  const hookElsRef = useRef([]);
  const sideElsRef = useRef([]);
  const frontWrapElsRef = useRef([]);
  const frontImgElsRef = useRef([]);
  const tagElsRef = useRef([]);
  const strElsRef = useRef([]);
  const sizesWrapRef = useRef(null);

  const detailRef = useRef(null);
  const dHangRef = useRef(null);
  const dWireRef = useRef(null);
  const dFrontRef = useRef(null);
  const dBackRef = useRef(null);
  const dCardRef = useRef(null);
  const closeBtnRef = useRef(null);

  const simRef = useRef({
    items: PIECES.map((p) => ({
      sideW: p.side[2] * K,
      frontW: p.front[2] * K,
      slot: p.side[2] * K + GAP,
      p: 0,
      pv: 0,
      x: 0,
      xv: 0,
      tx: 0,
      a: 0,
      av: 0,
      ta: -4,
      tav: 0,
      last: '',
    })),
    active: 0,
    open: -1,
    shown: false,
    switching: false,
    running: true,
    scale: 1,
    prev: 0,
    rafId: 0,
    captionTimer: 0,
    pending: -1,
    pendingTimer: 0,
    lastX: null,
  });

  const computeDetailSize = useCallback((idx) => {
    const piece = PIECES[idx];
    if (!piece) return;
    const [fw, fh] = piece.front;
    const H = Math.round(Math.min(window.innerHeight * (window.innerWidth <= 860 ? 0.46 : 0.58), 580));
    const r = H / (fh * K);
    const frontW = (fw / fh) * H;
    const backImg = dBackRef.current;
    const backW =
      backImg && backImg.naturalWidth && backImg.naturalHeight
        ? (backImg.naturalWidth / backImg.naturalHeight) * H
        : frontW;
    setDetailSizeMetrics({ H, frontW, backW, r });
  }, []);

  const layoutTargets = useCallback(() => {
    const sim = simRef.current;
    const widths = sim.items.map((it) => lerp(it.sideW, it.frontW, clamp(it.p, 0, 1)) + GAP);
    let x = (STAGE_W - widths.reduce((s, w) => s + w, 0)) / 2;
    sim.items.forEach((it, i) => {
      it.slot = widths[i];
      it.tx = x + widths[i] / 2;
      x += widths[i];
    });
  }, []);

  const renderItem = useCallback(
    (it, i) => {
      const el = itemElsRef.current[i];
      const swing = swingElsRef.current[i];
      const hookWrap = hookElsRef.current[i];
      const side = sideElsRef.current[i];
      const frontWrap = frontWrapElsRef.current[i];
      const tag = tagElsRef.current[i];
      const str = strElsRef.current[i];
      if (!el || !swing || !hookWrap || !side || !frontWrap || !tag || !str) return;

      const e = clamp(it.p, 0, 1.05);
      const t = clamp(e, 0, 1);
      const ang = isLightweight ? 0 : it.a;

      const key = `${it.x.toFixed(2)}|${e.toFixed(4)}|${ang.toFixed(3)}|${it.ta.toFixed(3)}`;
      if (key === it.last) return;
      it.last = key;

      const w = lerp(it.sideW, it.frontW, t);
      el.style.width = `${w}px`;
      el.style.transform = `translate3d(${it.x - w / 2}px,0,0)`;
      swing.style.transform = `rotate(${ang}deg)`;

      const fade = smooth(0.18, 0.72, e);
      side.style.transform = `rotateY(${e * 75}deg)`;
      side.style.opacity = String(1 - fade);
      frontWrap.style.transform = `rotateY(${(1 - e) * -75}deg)`;
      frontWrap.style.opacity = String(fade);

      const hookSvg = hookWrap.firstElementChild;
      if (hookSvg) {
        hookSvg.style.transform = `rotateY(${(1 - t) * 78}deg)`;
      }

      const ex = lerp(it.sideW / 2 + 14, it.frontW * 0.3 + 18, t);
      const ey = lerp(58, 50, t);
      tag.style.transform = `translate3d(${ex}px,${ey}px,0) rotate(${isLightweight ? -4 : it.ta}deg)`;
      str.setAttribute('d', `M0 36Q${ex / 2} ${Math.max(36, ey) + 12} ${ex} ${ey}`);
    },
    [isLightweight]
  );

  const activatePiece = useCallback((i) => {
    const sim = simRef.current;
    if (i === sim.active || i < 0 || i >= PIECES.length) return;
    sim.active = i;
    setActiveIndex(i);
    setCaptionSwap(true);
    window.clearTimeout(sim.captionTimer);
    sim.captionTimer = window.setTimeout(() => {
      setDisplayedIndex(i);
      setCaptionSwap(false);
    }, 180);
  }, []);

  const flightAnimate = useCallback((railRect, viewRect, toRail, duration) => {
    const dHang = dHangRef.current;
    if (!dHang || !railRect.width || !viewRect.width) return null;
    const s = railRect.width / viewRect.width;
    const dx = railRect.left + railRect.width / 2 - (viewRect.left + viewRect.width / 2);
    const dy = railRect.top - viewRect.top;
    const onRail = { transform: `translate(${dx}px,${dy}px) scale(${s})` };
    const inView = { transform: 'none' };
    return dHang.animate(toRail ? [inView, onRail] : [onRail, inView], {
      duration,
      easing: EASE,
      fill: toRail ? 'forwards' : 'none',
    });
  }, []);

  const resetDetailForm = useCallback(() => {
    setSelectedSize('');
    setShowReserveForm(false);
    setPendingOrderCode('');
    setOrderError('');
    setCancelledNotice('');
    setOrderSuccess(null);
  }, []);

  const handleOpenDetail = useCallback(
    (i) => {
      const sim = simRef.current;
      if (sim.open !== -1) return;
      sim.open = i;
      activatePiece(i);
      const it = sim.items[i];

      window.setTimeout(() => {
        if (sim.open !== i) return;
        sim.shown = true;
        resetDetailForm();
        setViewSide('front');
        setInstantFlip(true);
        setOpenIndex(i);
        setDetailVisible(true);
        setIsOpenClass(true);
        computeDetailSize(i);

        const railImg = frontImgElsRef.current[i];
        const railRect = railImg ? railImg.getBoundingClientRect() : null;

        itemElsRef.current[i]?.classList.add('is-taken');
        if (detailRef.current) detailRef.current.scrollTop = 0;

        window.requestAnimationFrame(() => {
          setInstantFlip(false);
          if (!isLightweight && railRect && dFrontRef.current) {
            flightAnimate(railRect, dFrontRef.current.getBoundingClientRect(), false, 950);
            dWireRef.current?.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], {
              duration: 700,
              delay: 150,
              easing: EASE,
              fill: 'backwards',
            });
            dHangRef.current?.animate(
              [{ rotate: '0deg' }, { rotate: '1.2deg' }, { rotate: '-0.5deg' }, { rotate: '0deg' }],
              { duration: 1100, delay: 850, easing: 'ease-out', composite: 'add' }
            );
          }
          sim.running = false;
          closeBtnRef.current?.focus({ preventScroll: true });
        });
      }, it.p > 0.85 ? 0 : 320);
    },
    [activatePiece, computeDetailSize, flightAnimate, isLightweight, resetDetailForm]
  );

  const handleCloseDetail = useCallback(() => {
    const sim = simRef.current;
    if (sim.open === -1) return;
    if (!sim.shown) {
      sim.open = -1;
      return;
    }
    const closingIdx = sim.open;
    sim.shown = false;
    setInstantFlip(true);
    setViewSide('front');
    sim.running = true;
    sim.prev = performance.now();

    const viewRect = dFrontRef.current?.getBoundingClientRect();
    setIsOpenClass(false);

    window.requestAnimationFrame(() => {
      setIsFlying(true);
      const railImg = frontImgElsRef.current[closingIdx];
      const railRect = railImg?.getBoundingClientRect();
      const anim =
        isLightweight || !railRect || !viewRect
          ? null
          : flightAnimate(railRect, viewRect, true, 750);
      const wireAnim = isLightweight
        ? null
        : dWireRef.current?.animate(
            [
              { transform: 'scaleY(1)', opacity: 1 },
              { transform: 'scaleY(0)', opacity: 0 },
            ],
            { duration: 380, easing: 'ease-in', fill: 'forwards' }
          );

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        itemElsRef.current[closingIdx]?.classList.remove('is-taken');
        setDetailVisible(false);
        setIsFlying(false);
        setOpenIndex(-1);
        setInstantFlip(false);
        anim?.cancel();
        wireAnim?.cancel();
        sim.open = -1;
      };
      if (anim) {
        anim.onfinish = done;
        window.setTimeout(done, 900);
      } else {
        done();
      }
    });
  }, [flightAnimate, isLightweight]);

  const handleSwitchTo = useCallback(
    (j) => {
      const sim = simRef.current;
      if (!sim.shown || sim.switching) return;
      const nextIdx = (j + PIECES.length) % PIECES.length;
      if (nextIdx === sim.open) return;
      sim.switching = true;
      const dir = nextIdx > sim.open ? 1 : -1;

      itemElsRef.current[sim.open]?.classList.remove('is-taken');
      itemElsRef.current[nextIdx]?.classList.add('is-taken');
      activatePiece(nextIdx);
      sim.items.forEach((it, k) => {
        it.p = k === nextIdx ? 1 : 0;
        it.pv = 0;
      });
      layoutTargets();
      sim.items.forEach((it, k) => {
        it.x = it.tx;
        it.xv = 0;
        it.last = '';
        renderItem(it, k);
      });
      sim.open = nextIdx;

      const dHang = dHangRef.current;
      const dCard = dCardRef.current;
      const outAnim = dHang?.animate(
        [
          { opacity: 1, translate: '0 0' },
          { opacity: 0, translate: `${-60 * dir}px 0` },
        ],
        { duration: 260, easing: 'ease-in', fill: 'forwards' }
      );
      const dimAnim = dCard?.animate([{ opacity: 1 }, { opacity: 0.35 }], {
        duration: 200,
        fill: 'forwards',
      });

      const preload = new Image();
      preload.src = `${BASE}merch-images/front-${PIECES[nextIdx].index}.webp`;
      Promise.all([outAnim?.finished || Promise.resolve(), preload.decode().catch(() => {})]).then(() => {
        resetDetailForm();
        setViewSide('front');
        setInstantFlip(true);
        setOpenIndex(nextIdx);
        computeDetailSize(nextIdx);
        outAnim?.cancel();
        dimAnim?.cancel();
        window.requestAnimationFrame(() => {
          setInstantFlip(false);
          dHang?.animate(
            [
              { opacity: 0, translate: `${70 * dir}px 0` },
              { opacity: 1, translate: '0 0' },
            ],
            { duration: 520, easing: EASE }
          );
          dCard?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 350 });
          sim.switching = false;
        });
      });
    },
    [activatePiece, computeDetailSize, layoutTargets, renderItem, resetDetailForm]
  );

  // Sync body class for open detail state
  useEffect(() => {
    document.body.classList.toggle('wardrobe-is-open', isOpenClass);
    return () => {
      document.body.classList.remove('wardrobe-is-open');
    };
  }, [isOpenClass]);

  // Fit rail scale & run physics loop
  useEffect(() => {
    const sim = simRef.current;

    const fit = () => {
      const wrap = stageWrapRef.current;
      const stage = stageRef.current;
      if (!wrap || !stage) return;
      const avail = Math.max(280, (wrap.parentElement?.clientWidth || window.innerWidth) - 24);
      sim.scale = Math.min(1, avail / STAGE_W);
      stage.style.transform = `scale(${sim.scale})`;
      wrap.style.height = `${STAGE_H * sim.scale}px`;
      if (sim.shown && sim.open !== -1) {
        computeDetailSize(sim.open);
      }
    };

    const tick = (now) => {
      if (sim.running) {
        const steps = Math.min(4, Math.round((now - sim.prev) / 16.67) || 1);
        sim.prev = now;

        for (let s = 0; s < steps; s += 1) {
          sim.items.forEach((it, i) => {
            it.pv = (it.pv + ((i === sim.active ? 1 : 0) - it.p) * 0.08) * 0.72;
            it.p += it.pv;
          });
          layoutTargets();
          sim.items.forEach((it) => {
            const before = it.xv;
            it.xv = (it.xv + (it.tx - it.x) * 0.07) * 0.76;
            it.x += it.xv;
            it.av = (it.av - (it.xv - before) * 0.03 - it.a * 0.03) * 0.9;
            it.a = clamp(it.a + it.av, -5, 5);
            it.tav = (it.tav + (-it.a * 0.5 - 4 - it.ta) * 0.06) * 0.84;
            it.ta = clamp(it.ta + it.tav, -20, 20);
          });
        }
        sim.items.forEach((it, i) => renderItem(it, i));
      } else {
        sim.prev = now;
      }
      sim.rafId = window.requestAnimationFrame(tick);
    };

    fit();
    window.addEventListener('resize', fit);

    // Initialize starting positions
    sim.active = 0;
    sim.items.forEach((it, i) => {
      it.p = isLightweight && i === 0 ? 1 : 0;
    });
    layoutTargets();
    sim.items.forEach((it, i) => {
      it.x = it.tx + (isLightweight ? 0 : 420 + i * 45);
      renderItem(it, i);
    });

    sim.prev = performance.now();
    sim.rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', fit);
      window.cancelAnimationFrame(sim.rafId);
      window.clearTimeout(sim.captionTimer);
      window.clearTimeout(sim.pendingTimer);
    };
  }, [computeDetailSize, isLightweight, layoutTargets, renderItem]);

  // Pointer hover + keyboard shortcuts
  useEffect(() => {
    const sim = simRef.current;

    const onPointerMove = (e) => {
      if (sim.open !== -1 || (!e.movementX && !e.movementY)) return;
      const el = e.target.closest?.('.wr-item');
      const idx = el ? itemElsRef.current.indexOf(el) : -1;
      if (idx === -1 || idx === sim.active) {
        sim.pending = -1;
        window.clearTimeout(sim.pendingTimer);
      } else if (idx !== sim.pending) {
        sim.pending = idx;
        window.clearTimeout(sim.pendingTimer);
        sim.pendingTimer = window.setTimeout(() => {
          activatePiece(sim.pending);
          sim.pending = -1;
        }, HOVER_DELAY);
      }
    };

    const onKeyDown = (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (sim.open !== -1) {
        if (e.key === 'Escape') handleCloseDetail();
        if (step) handleSwitchTo(sim.open + step);
      }
    };

    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [activatePiece, handleCloseDetail, handleSwitchTo]);

  const handleStagePointerMove = (e) => {
    const sim = simRef.current;
    const stage = stageRef.current;
    if (!stage) return;
    const mx = (e.clientX - stage.getBoundingClientRect().left) / (sim.scale || 1);
    const dx = sim.lastX === null ? 0 : clamp(mx - sim.lastX, -30, 30);
    sim.lastX = mx;
    sim.items.forEach((it) => {
      const near = 1 - Math.abs(mx - it.x) / Math.max(50, it.slot / 2);
      if (near > 0) it.av += dx * 0.006 * near;
    });
  };

  const handleStagePointerLeave = () => {
    simRef.current.lastX = null;
  };

  const handleAddClick = () => {
    if (!selectedSize) {
      setOrderError('Pick a size first');
      sizesWrapRef.current?.animate(
        [
          { transform: 'none' },
          { transform: 'translateX(-6px)' },
          { transform: 'translateX(6px)' },
          { transform: 'none' },
        ],
        { duration: 300, easing: 'ease-in-out' }
      );
      return;
    }
    setOrderError('');
    setShowReserveForm(true);
  };

  const handleReserveSubmit = async (e) => {
    e.preventDefault();
    const piece = PIECES[openIndex];
    if (!piece || !selectedSize) return;
    setSubmitting(true);
    setOrderError('');
    setCancelledNotice('');

    try {
      const orderData = await apiRequest('/api/create-order', {
        method: 'POST',
        body: JSON.stringify(
          pendingOrderCode
            ? { orderCode: pendingOrderCode, currency: 'INR' }
            : {
                itemId: piece.id,
                size: selectedSize,
                quantity: 1,
                name: buyerName,
                email: buyerEmail,
                phone: buyerPhone,
                currency: 'INR',
              }
        ),
      });

      if (orderData.internal_order_id) {
        setPendingOrderCode(orderData.internal_order_id);
      }

      const RazorpayCheckout = await loadRazorpayCheckout();

      const rzp = new RazorpayCheckout({
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency,
        order_id: orderData.order_id,
        name: `${SITE_META.brand} · ${SITE_META.venue}`,
        description: `${piece.name} (${selectedSize}) · ${SITE_META.dates}`,
        prefill: {
          name: buyerName.trim(),
          email: buyerEmail.trim(),
          contact: buyerPhone.trim(),
        },
        notes: {
          order_id: orderData.internal_order_id || '',
        },
        theme: {
          color: '#2b2326',
        },
        handler: async (paymentResponse) => {
          try {
            const verified = await apiRequest('/api/verify-payment', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              }),
            });
            setOrderSuccess(verified.order);
            setShowReserveForm(false);
            setPendingOrderCode('');
          } catch (verifyErr) {
            setOrderError(verifyErr.message);
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            setCancelledNotice('Payment cancelled. You can retry whenever ready.');
          },
        },
      });

      rzp.on('payment.failed', (failureResponse) => {
        setSubmitting(false);
        setOrderError(
          failureResponse?.error?.description || 'Payment failed. Please check your details and try again.'
        );
      });

      rzp.open();
    } catch (err) {
      setOrderError(err.message || 'Unable to start Razorpay checkout.');
      setSubmitting(false);
    }
  };

  const activePiece = PIECES[displayedIndex] || PIECES[0];
  const openPiece = openIndex >= 0 ? PIECES[openIndex] : PIECES[0];
  const { H, frontW, backW, r } = detailSizeMetrics;

  const detailModal = (
    <section
      ref={detailRef}
      className={`wr-detail${isFlying ? ' is-flying' : ''}`}
      style={{ visibility: detailVisible ? 'visible' : 'hidden' }}
      aria-hidden={!detailVisible}
      aria-label={openPiece ? `${openPiece.name} detail` : 'Merchandise detail'}
    >
      <button
        ref={closeBtnRef}
        className="wr-close"
        type="button"
        aria-label="Back to the rail"
        onClick={handleCloseDetail}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>

      <div className="wr-d-info">
        <div ref={dCardRef} className="wr-card-label">
          <div className="wr-cl-head">
            <span>
              No. <b>{pad(openPiece.index)}</b> / <span>{pad(PIECES.length)}</span>
            </span>
            <span className="wr-cl-price">₹{openPiece.price}</span>
          </div>

          <h2 className="wr-cl-title">{openPiece.name}</h2>
          <p className="wr-cl-desc">{openPiece.desc}</p>

          <div className="wr-cl-row">
            <div className="wr-seg" data-v={viewSide} role="tablist">
              <button
                type="button"
                className={`wr-seg-btn${viewSide === 'front' ? ' on' : ''}`}
                role="tab"
                aria-selected={viewSide === 'front'}
                onClick={() => setViewSide('front')}
              >
                Front
              </button>
              <button
                type="button"
                className={`wr-seg-btn${viewSide === 'back' ? ' on' : ''}`}
                role="tab"
                aria-selected={viewSide === 'back'}
                onClick={() => setViewSide('back')}
              >
                Back
              </button>
            </div>
            <div className="wr-swatch">
              <i style={{ background: openPiece.swatch }} />
              <span>{openPiece.color}</span>
            </div>
          </div>

          <p className="wr-cl-label">Choose a size</p>
          <div ref={sizesWrapRef} className="wr-sizes">
            {SIZES.map((s) => {
              const isSoldOut = openPiece.soldOut.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  className={`wr-size${selectedSize === s ? ' on' : ''}`}
                  disabled={isSoldOut}
                  aria-label={isSoldOut ? `${s}, sold out` : s}
                  onClick={() => {
                    setSelectedSize(s);
                    setPendingOrderCode('');
                    setOrderError('');
                    setCancelledNotice('');
                  }}
                >
                  {s}
                </button>
              );
            })}
          </div>

          <dl className="wr-specs">
            <div>
              <dt>Fabric</dt>
              <dd>{openPiece.fabric}</dd>
            </div>
            <div>
              <dt>Fit</dt>
              <dd>{openPiece.fit}</dd>
            </div>
            <div>
              <dt>Pickup</dt>
              <dd>
                {SITE_META.venue} · {SITE_META.dates}
              </dd>
            </div>
          </dl>

          {orderError && (
            <div className="form-alert" role="alert" style={{ marginBottom: '14px' }}>
              {orderError}
            </div>
          )}

          {cancelledNotice && !orderError && (
            <div className="confirmation-box" role="status" style={{ marginBottom: '14px' }}>
              {cancelledNotice}
            </div>
          )}

          {orderSuccess ? (
            <div className="confirmation-box" role="status">
              <span className="eyebrow">Paid · {orderSuccess.orderCode}</span>
              <p style={{ marginTop: '8px', fontSize: '0.92rem' }}>
                <strong>{orderSuccess.itemName}</strong> (Size {orderSuccess.size}) paid &amp; confirmed for{' '}
                {orderSuccess.buyerName}. Collect at {SITE_META.venue} on {SITE_META.dates}.
              </p>
              {orderSuccess.razorpayPaymentId && (
                <p style={{ marginTop: '6px', fontSize: '0.8rem', color: 'var(--wr-muted)' }}>
                  Payment ID: {orderSuccess.razorpayPaymentId}
                </p>
              )}
            </div>
          ) : showReserveForm ? (
            <form className="wr-reserve-form" onSubmit={handleReserveSubmit}>
              <input
                type="text"
                required
                value={buyerName}
                onChange={(e) => {
                  setBuyerName(e.target.value);
                  setPendingOrderCode('');
                }}
                placeholder="Your full name"
                aria-label="Full Name"
              />
              <input
                type="email"
                required
                value={buyerEmail}
                onChange={(e) => {
                  setBuyerEmail(e.target.value);
                  setPendingOrderCode('');
                }}
                placeholder="you@example.com"
                aria-label="Email Address"
              />
              <input
                type="tel"
                value={buyerPhone}
                onChange={(e) => {
                  setBuyerPhone(e.target.value);
                  setPendingOrderCode('');
                }}
                placeholder="Phone (optional, e.g. +91 98765 43210)"
                aria-label="Phone Number"
              />
              <button className="wr-add" type="submit" disabled={submitting}>
                <span>
                  {submitting
                    ? 'Processing Payment…'
                    : pendingOrderCode
                      ? `Retry Payment · Size ${selectedSize}`
                      : `Pay & Reserve Size ${selectedSize}`}
                </span>
                <span className="wr-add-end">
                  <span>₹{openPiece.price}</span>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path
                      d="M5 12h13M13 6l6 6-6 6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>
            </form>
          ) : (
            <button className="wr-add" type="button" onClick={handleAddClick}>
              <span>{selectedSize ? `Reserve size ${selectedSize}` : 'Add to bag'}</span>
              <span className="wr-add-end">
                <span>₹{openPiece.price}</span>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path
                    d="M5 12h13M13 6l6 6-6 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </button>
          )}
        </div>

        <div className="wr-pager">
          <button type="button" aria-label="Previous piece" onClick={() => handleSwitchTo(openIndex - 1)}>
            ←
          </button>
          <span>
            {pad(openPiece.index)} / {pad(PIECES.length)}
          </span>
          <button type="button" aria-label="Next piece" onClick={() => handleSwitchTo(openIndex + 1)}>
            →
          </button>
        </div>
      </div>

      <div className="wr-d-stage">
        <span className="wr-d-num" aria-hidden="true">
          {pad(openPiece.index)}
        </span>
        <div ref={dHangRef} className="wr-d-hang">
          <div ref={dWireRef} className="wr-wire" style={{ top: `calc(${-46 * r}px - 100vh)` }} />
          <div className="wr-d-hook" style={{ left: `${-20 * r}px`, top: `${-47 * r}px` }}>
            <HookSvg width={40 * r} height={50 * r} gradId="wr-detail-hook" />
          </div>
          <div
            className={`wr-d-imgs${viewSide === 'back' ? ' show-back' : ''}`}
            style={instantFlip ? { transition: 'none' } : undefined}
          >
            <div
              className="wr-d-face wr-d-front-face"
              style={{ height: `${H}px`, width: `${frontW}px`, left: `${-frontW / 2}px` }}
            >
              <img
                ref={dFrontRef}
                className="wr-d-front"
                src={`${BASE}merch-images/front-${openPiece.index}.webp`}
                alt={`${openPiece.name} front`}
              />
              <span className={`wr-cloth-mark wr-cloth-mark--detail${openPiece.darkLogoBg ? ' is-dark-pill' : ''}`}>
                <img src={LOGO_URL} alt="" aria-hidden="true" />
              </span>
            </div>

            <div
              className="wr-d-face wr-d-back-face"
              style={{ height: `${H}px`, width: `${backW}px`, left: `${-backW / 2}px` }}
            >
              <img
                ref={dBackRef}
                className="wr-d-back"
                src={`${BASE}merch-images/back-${openPiece.index}.webp`}
                alt={`${openPiece.name} back`}
                onLoad={() => {
                  if (openIndex >= 0) computeDetailSize(openIndex);
                }}
              />
              <span className={`wr-cloth-mark wr-cloth-mark--detail-back${openPiece.darkLogoBg ? ' is-dark-pill' : ''}`}>
                <img src={LOGO_URL} alt="" aria-hidden="true" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  return (
    <section className="page-section wr-section" aria-labelledby="merch-closet-heading">
      <div className="container">
        <div className="closet-header">
          <span className="eyebrow">{MERCH_CONTENT.eyebrow}</span>
          <SplitHeading as="h2" id="merch-closet-heading" className="closet-heading" disabled={isLightweight}>
            {MERCH_CONTENT.title}
          </SplitHeading>
        </div>

        <div className="wr-rail-box">
          <div ref={stageWrapRef} className="wr-stage-wrap">
            <div
              ref={stageRef}
              className="wr-stage"
              onPointerMove={handleStagePointerMove}
              onPointerLeave={handleStagePointerLeave}
            >
              <div className="wr-rail" aria-hidden="true">
                <span className="wr-bracket left" />
                <span className="wr-bracket right" />
              </div>

              <div className="wr-items">
                {PIECES.map((p, i) => {
                  const [fw, fh] = p.front;
                  const [sw, sh] = p.side;
                  return (
                    <button
                      key={p.id}
                      ref={(el) => {
                        itemElsRef.current[i] = el;
                      }}
                      type="button"
                      className="wr-item"
                      style={{ zIndex: 20 - i }}
                      aria-pressed={activeIndex === i}
                      aria-label={`${p.name}, ₹${p.price}. Click to inspect and reserve.`}
                      onClick={() => handleOpenDetail(i)}
                      onFocus={() => activatePiece(i)}
                    >
                      <div
                        ref={(el) => {
                          swingElsRef.current[i] = el;
                        }}
                        className="wr-swing"
                      >
                        <div
                          ref={(el) => {
                            hookElsRef.current[i] = el;
                          }}
                          className="wr-hook-wrap"
                        >
                          <HookSvg gradId={`wr-hook-${p.index}`} />
                        </div>

                        <div className="wr-views">
                          <img
                            ref={(el) => {
                              sideElsRef.current[i] = el;
                            }}
                            className="wr-side"
                            src={`${BASE}merch-images/side-${p.index}.webp`}
                            alt=""
                            width={sw * K}
                            height={sh * K}
                            style={{ left: `${(-sw * K) / 2}px` }}
                          />

                          <div
                            ref={(el) => {
                              frontWrapElsRef.current[i] = el;
                            }}
                            className="wr-front-wrap"
                            style={{
                              width: `${fw * K}px`,
                              height: `${fh * K}px`,
                              left: `${(-fw * K) / 2}px`,
                            }}
                          >
                            <img
                              ref={(el) => {
                                frontImgElsRef.current[i] = el;
                              }}
                              className="wr-front"
                              src={`${BASE}merch-images/front-${p.index}.webp`}
                              alt=""
                              width={fw * K}
                              height={fh * K}
                            />
                            <span className={`wr-cloth-mark${p.darkLogoBg ? ' is-dark-pill' : ''}`}>
                              <img src={LOGO_URL} alt="" aria-hidden="true" />
                            </span>
                          </div>
                        </div>

                        <svg className="wr-string" aria-hidden="true">
                          <path
                            ref={(el) => {
                              strElsRef.current[i] = el;
                            }}
                            d=""
                          />
                        </svg>

                        <div
                          ref={(el) => {
                            tagElsRef.current[i] = el;
                          }}
                          className="wr-tag"
                        >
                          <div className="wr-card">
                            <i className="wr-eyelet" />
                            <span className="wr-no">No. {pad(p.index)}</span>
                            <span className="wr-price">
                              <sup>₹</sup>
                              {p.price}
                            </span>
                            <span className="wr-meta">{p.color}</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className={`wr-caption${captionSwap ? ' swap' : ''}`}>
            <span>{activePiece.name}</span>
            <span className="wr-cap-price">₹{activePiece.price}</span>
          </div>
          <p className="wr-hint">{MERCH_CONTENT.subtitle}</p>
        </div>
      </div>

      {typeof document !== 'undefined' ? createPortal(detailModal, document.body) : null}
    </section>
  );
}
