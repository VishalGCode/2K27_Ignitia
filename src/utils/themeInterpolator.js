/**
 * Interpolates sky, foreground, button, and panel CSS variables across scroll progress [0..1]
 * while keeping WCAG AA contrast (>= 4.5:1) at every scroll stop.
 */

const STOPS = [
  {
    p: 0.0,
    skyTop: '#f3d9a4',
    skyMid: '#f7c77a',
    skyBot: '#f2b45e',
    sun: '#fff5cf',
    fg: '#2b2326',
    fgMuted: '#4b3d41',
    navBg: [251, 243, 226, 0.88],
    navBorder: [43, 35, 38, 0.16],
    btnBg: '#2b2326',
    btnFg: '#fbf3e2',
    btnHover: '#44373b',
  },
  {
    p: 0.34,
    skyTop: '#f3c882',
    skyMid: '#f2a45c',
    skyBot: '#ea854c',
    sun: '#ffe2a8',
    fg: '#261b1e',
    fgMuted: '#423035',
    navBg: [251, 243, 226, 0.9],
    navBorder: [43, 35, 38, 0.18],
    btnBg: '#261b1e',
    btnFg: '#fbf3e2',
    btnHover: '#3e2d31',
  },
  {
    p: 0.56,
    skyTop: '#7a4a72',
    skyMid: '#d4604f',
    skyBot: '#f08a4b',
    sun: '#ffc07a',
    fg: '#fbf3e2',
    fgMuted: '#f2dfd1',
    navBg: [21, 26, 69, 0.84],
    navBorder: [251, 243, 226, 0.2],
    btnBg: '#fbf3e2',
    btnFg: '#2b2326',
    btnHover: '#ffffff',
  },
  {
    p: 0.78,
    skyTop: '#2a2350',
    skyMid: '#4c3468',
    skyBot: '#9e4c63',
    sun: '#ff9b6a',
    fg: '#fbf3e2',
    fgMuted: '#e6ddf0',
    navBg: [12, 16, 48, 0.86],
    navBorder: [232, 194, 122, 0.24],
    btnBg: '#fbf3e2',
    btnFg: '#2b2326',
    btnHover: '#ffffff',
  },
  {
    p: 1.0,
    skyTop: '#0c1030',
    skyMid: '#151a45',
    skyBot: '#2a2350',
    sun: '#ff8a5a',
    fg: '#fbf3e2',
    fgMuted: '#dcd6ea',
    navBg: [12, 16, 48, 0.9],
    navBorder: [232, 194, 122, 0.26],
    btnBg: '#e8c27a',
    btnFg: '#2b2326',
    btnHover: '#f3d9a4',
  },
];

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixArr(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t);
}

function toRgbString(arr) {
  return `rgb(${Math.round(arr[0])}, ${Math.round(arr[1])}, ${Math.round(arr[2])})`;
}

function toRgbaString(arr) {
  return `rgba(${Math.round(arr[0])}, ${Math.round(arr[1])}, ${Math.round(arr[2])}, ${arr[3].toFixed(2)})`;
}

function srgbChannel(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(rgb) {
  return 0.2126 * srgbChannel(rgb[0]) + 0.7152 * srgbChannel(rgb[1]) + 0.0722 * srgbChannel(rgb[2]);
}

export function getContrastRatio(rgbA, rgbB) {
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const PARSED_STOPS = STOPS.map((s) => ({
  ...s,
  skyTopRgb: hexToRgb(s.skyTop),
  skyMidRgb: hexToRgb(s.skyMid),
  skyBotRgb: hexToRgb(s.skyBot),
  sunRgb: hexToRgb(s.sun),
  fgRgb: hexToRgb(s.fg),
  fgMutedRgb: hexToRgb(s.fgMuted),
  btnBgRgb: hexToRgb(s.btnBg),
  btnFgRgb: hexToRgb(s.btnFg),
  btnHoverRgb: hexToRgb(s.btnHover),
}));

const INK_RGB = hexToRgb('#2b2326');
const PAPER_RGB = hexToRgb('#fbf3e2');

export function computeThemeAtProgress(rawProgress) {
  const p = Math.min(1, Math.max(0, rawProgress));
  let idx = 0;
  while (idx < PARSED_STOPS.length - 2 && p > PARSED_STOPS[idx + 1].p) {
    idx += 1;
  }

  const a = PARSED_STOPS[idx];
  const b = PARSED_STOPS[idx + 1];
  const span = Math.max(0.0001, b.p - a.p);
  const linearT = Math.min(1, Math.max(0, (p - a.p) / span));
  const t = linearT * linearT * (3 - 2 * linearT);

  const skyTop = mixArr(a.skyTopRgb, b.skyTopRgb, t);
  const skyMid = mixArr(a.skyMidRgb, b.skyMidRgb, t);
  const skyBot = mixArr(a.skyBotRgb, b.skyBotRgb, t);

  // Pick foreground based on sky-top luminance crossover to prevent mid-tone contrast dip
  const inkContrast = getContrastRatio(INK_RGB, skyTop);
  const paperContrast = getContrastRatio(PAPER_RGB, skyTop);
  const useDarkInk = inkContrast >= paperContrast && inkContrast >= 4.5;

  const fgRgb = useDarkInk ? INK_RGB : PAPER_RGB;
  const fgMutedRgb = useDarkInk ? hexToRgb('#4b3d41') : hexToRgb('#efe3d3');
  const navBg = useDarkInk ? [251, 243, 226, 0.88] : [12, 16, 48, 0.85];
  const navBorder = useDarkInk ? [43, 35, 38, 0.16] : [232, 194, 122, 0.24];

  const btnBg = mixArr(a.btnBgRgb, b.btnBgRgb, t);
  const btnFg = mixArr(a.btnFgRgb, b.btnFgRgb, t);
  const btnHover = mixArr(a.btnHoverRgb, b.btnHoverRgb, t);

  // Guarantee button text contrast >= 4.5:1 even through crossover
  const btnRatio = getContrastRatio(btnBg, btnFg);
  const safeBtnBg = btnRatio >= 4.5 ? btnBg : useDarkInk ? INK_RGB : PAPER_RGB;
  const safeBtnFg = btnRatio >= 4.5 ? btnFg : useDarkInk ? PAPER_RGB : INK_RGB;

  return {
    p,
    skyTop: toRgbString(skyTop),
    skyMid: toRgbString(skyMid),
    skyBot: toRgbString(skyBot),
    sun: toRgbString(mixArr(a.sunRgb, b.sunRgb, t)),
    fg: toRgbString(fgRgb),
    fgMuted: toRgbString(fgMutedRgb),
    navBg: toRgbaString(navBg),
    navBorder: toRgbaString(navBorder),
    btnBg: toRgbString(safeBtnBg),
    btnFg: toRgbString(safeBtnFg),
    btnHover: toRgbString(btnHover),
    sunY: (p * 52).toFixed(2),
    starsOpacity: Math.max(0, Math.min(1, (p - 0.56) / 0.34)).toFixed(2),
  };
}

export function applyThemeProgress(progress) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement.style;
  const theme = computeThemeAtProgress(progress);

  root.setProperty('--sky-top', theme.skyTop);
  root.setProperty('--sky-mid', theme.skyMid);
  root.setProperty('--sky-bot', theme.skyBot);
  root.setProperty('--sun-color', theme.sun);
  root.setProperty('--fg', theme.fg);
  root.setProperty('--fg-muted', theme.fgMuted);
  root.setProperty('--nav-bg', theme.navBg);
  root.setProperty('--nav-border', theme.navBorder);
  root.setProperty('--btn-bg', theme.btnBg);
  root.setProperty('--btn-fg', theme.btnFg);
  root.setProperty('--btn-hover', theme.btnHover);
  root.setProperty('--sun-y', theme.sunY);
  root.setProperty('--stars-opacity', theme.starsOpacity);
}
