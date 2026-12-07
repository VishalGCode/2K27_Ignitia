# Ignitia — The Book of Ignitia, at Sunset

A scroll-driven festival website built with **Vite + React + React Router**, **Three.js** (plain, persistent WebGL canvas), **GSAP + ScrollTrigger**, and **Lenis** smooth scroll.

Scrolling moves the site from golden day to sunset to starry night while preserving WCAG AA contrast across every scroll stop.

---

## Running & Building

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Lint
npm run lint

# Production build
npm run build

# Preview production build
npm run preview
```

---

## Project Structure

```text
src/
├── data/
│   └── content.js            # All editable festival copy & placeholders
├── styles/
│   ├── tokens.css            # Palette, typography, spacing, and z-index variables
│   └── global.css            # Layout, paper cards, responsive book & reduced-motion styles
├── utils/
│   ├── deviceTier.js         # Low-end device, WebGL2, mobile (<900px), and reduced-motion detection
│   ├── themeInterpolator.js  # Scroll-interpolated CSS variables & WCAG AA contrast selector
│   ├── assetTracker.js       # Real loading progress tracker (000–100) for the preloader
│   ├── useLenis.js           # Desktop-only Lenis smooth scroll synced with GSAP ScrollTrigger
│   └── useMagneticHover.js   # Subtle pointer magnetic hover hook for primary CTAs
├── webgl/
│   ├── SceneManager.js       # Persistent Three.js canvas (DPR <= 1.5, off-screen/hidden pause, disposal)
│   ├── sky.js                # Sunset sky shader, sun path, twinkling stars, <300 ember particles
│   ├── cloth.js              # Subdivided silk hero shader with damped pointer ripples
│   ├── book.js               # 3D curved page-turn geometry synced with EventsBook DOM
│   └── transitions.js        # GSAP page-turn route transition preserving sky uProgress
├── components/
│   ├── Preloader.jsx         # 000–100 counter + page-turn curtain lift
│   ├── Navbar.jsx            # Minimal fixed nav, mobile drawer, and Motion On/Off toggle
│   ├── Footer.jsx            # Shared footer
│   ├── StickyRegisterCta.jsx # Sticky magnetic "Register Now" button
│   ├── SilkHero.jsx          # Hero HTML layer paired with cloth.js
│   ├── EventsBook.jsx        # ScrollTrigger-pinned 3D book (desktop) / vertical stack (mobile)
│   ├── ExhibitList.jsx       # Numbered exhibits (01, 02, 03...) shared across list pages
│   ├── FaqAccordion.jsx      # Accessible accordion with aria-expanded
│   ├── PageTransition.jsx    # Route transition wrapper
│   └── SplitHeading.jsx      # SplitText-style line reveals, parallax image, and magnetic hover hook
└── pages/                    # Lazy-loaded routes
    ├── Home.jsx
    ├── Events.jsx
    ├── Competitions.jsx
    ├── Workshops.jsx
    ├── Hackathons.jsx
    ├── Sponsors.jsx
    ├── Contact.jsx
    ├── Register.jsx
    └── FAQ.jsx
```

---

## How to Edit Festival Copy (`src/data/content.js`)

All headlines, dates, venue strings, events, exhibits, sponsors, FAQs, and form options live in `src/data/content.js`.

Search for bracketed placeholders (`[TAGLINE]`, `[DATES]`, `[VENUE]`, `[CITY]`, `[CONTACT_EMAIL]`, `[SPONSORS_EMAIL]`, `[EVENT_01_TITLE]`, etc.) and replace them with confirmed festival information:

- `SITE_META`: brand name, dates, venue, contact emails, footer text.
- `NAV_LINKS`: top-level navigation labels and paths.
- `HERO_CONTENT`: hero eyebrow, three-line display headline, subtitle, and CTAs.
- `EVENTS_BOOK_PAGES`: cover + event pages shown inside the Home 3D Events book.
- `EXHIBITS_BY_PAGE`: numbered exhibit items (`01`, `02`, `03`…) for `Events`, `Competitions`, `Workshops`, `Hackathons`, and `Sponsors`.
- `FAQ_ITEMS`, `CONTACT_CONTENT`, `REGISTER_CONTENT`: FAQ accordion entries, contact channels, and registration tracks.

---

## How to Swap Colours

Palette colours are coordinated across four places so both CSS surfaces and WebGL shaders stay in sync:

1. **CSS Tokens (`src/styles/tokens.css`)**: Update `--day-*`, `--sunset-*`, `--night-*`, `--paper`, `--ink`, and `--gold`.
2. **Scroll Contrast Interpolator (`src/utils/themeInterpolator.js`)**: Update hex stops in `STOPS` (`skyTop`, `skyMid`, `skyBot`, `sun`, `btnBg`, `btnFg`). Foreground text (`--fg`) automatically switches between ink and paper based on WCAG AA luminance contrast.
3. **WebGL Sky Shader (`src/webgl/sky.js`)**: Update `dayTop/Mid/Bot`, `sunTop/Mid/Bot`, `nitTop/Mid/Bot`, and ember `uColor`.
4. **WebGL Cloth & Book (`src/webgl/cloth.js`, `src/webgl/book.js`)**: Update `dayHighlight/Shadow`, `sunHighlight/Shadow`, `nitHighlight/Shadow` in `cloth.js`, and `paperFront`, `paperBack`, `coverColor`, `goldColor` in `book.js`.

---

## Performance & Accessibility Modes

- **Low-end & reduced-motion fallback**: `deviceTier.js` automatically enables lightweight mode (static CSS gradient sky, no WebGL, no cloth/particles, no Lenis, flat vertical events list) when `prefers-reduced-motion: reduce`, `deviceMemory <= 2`, `hardwareConcurrency <= 2`, `saveData`, or no WebGL2 is detected. Users can also toggle motion manually from the top bar (`Motion: On / Off`).
- **Mobile (`< 900px`)**: Smooth-scroll hijacking and book scroll-pinning are disabled; events stack vertically and touch dragging on the hero never blocks vertical scrolling (`touch-action: pan-y`).
