/**
 * Central content configuration for Ignitia.
 * Replace placeholder tokens ([TAGLINE], [DATES], [VENUE], etc.) with final copy.
 */

export const SITE_META = {
  brand: 'Ignitia',
  edition: 'The Book of Ignitia, at Sunset',
  tagline: '[TAGLINE]',
  dates: '[DATES]',
  venue: '[VENUE]',
  city: '[CITY]',
  email: '[CONTACT_EMAIL]',
  sponsorsEmail: '[SPONSORS_EMAIL]',
  registerCtaLabel: 'Register Now',
  footerNote: '© Ignitia · [DATES] · [VENUE]',
};

export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Events', to: '/events' },
  { label: 'Competitions', to: '/competitions' },
  { label: 'Workshops', to: '/workshops' },
  { label: 'Hackathons', to: '/hackathons' },
  { label: 'Sponsors', to: '/sponsors' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Contact', to: '/contact' },
];

export const HERO_CONTENT = {
  eyebrow: 'Ignitia · [DATES] · [VENUE]',
  headlineLines: ['The Book of', 'Ignitia', 'At Sunset'],
  subtitle: '[TAGLINE] — A festival read from golden hour to starlight.',
  primaryCta: { label: 'Register Now', to: '/register' },
  secondaryCta: { label: 'Explore Events', to: '/events' },
};

export const HOME_CHAPTERS = [
  {
    number: '01',
    title: 'Golden Hour',
    description: '[CHAPTER_01_SUMMARY — Opening assemblies, keynote talks, and sunlit showcases at [VENUE].]',
    to: '/events',
    linkLabel: 'View Events',
  },
  {
    number: '02',
    title: 'Twilight Craft',
    description: '[CHAPTER_02_SUMMARY — Hands-on workshops and design/engineering sprints as dusk settles.]',
    to: '/workshops',
    linkLabel: 'View Workshops',
  },
  {
    number: '03',
    title: 'Starlit Arenas',
    description: '[CHAPTER_03_SUMMARY — Flagship competitions and overnight hackathons under the night sky.]',
    to: '/hackathons',
    linkLabel: 'View Hackathons',
  },
];

export const EVENTS_BOOK_PAGES = [
  {
    id: 'cover',
    isCover: true,
    chapter: 'Volume I · [DATES]',
    title: 'EVENTS',
    subtitle: '[BOOK_COVER_SUBTITLE — Scroll or use arrow keys to turn each page from dusk to night.]',
    backText: '[BOOK_INSIDE_COVER_NOTE — Four chapters across [DATES] at [VENUE].]',
  },
  {
    id: 'event-01',
    number: '01',
    chapter: 'Chapter I · Day',
    meta: '[DAY_01_TIME] · [STAGE_01]',
    title: '[EVENT_01_TITLE]',
    description: '[EVENT_01_DESCRIPTION — Opening ceremony and inaugural showcase as golden light fills [VENUE].]',
    accent: 'linear-gradient(135deg, #f3d9a4 0%, #f2b45e 100%)',
    link: '/events',
    linkLabel: 'Read Exhibit 01',
  },
  {
    id: 'event-02',
    number: '02',
    chapter: 'Chapter II · Sunset',
    meta: '[DAY_01_EVENING] · [STAGE_02]',
    title: '[EVENT_02_TITLE]',
    description: '[EVENT_02_DESCRIPTION — Collaborative design & prototyping round timed to the horizon.]',
    accent: 'linear-gradient(135deg, #f08a4b 0%, #d4604f 100%)',
    link: '/competitions',
    linkLabel: 'Read Exhibit 02',
  },
  {
    id: 'event-03',
    number: '03',
    chapter: 'Chapter III · Dusk',
    meta: '[DAY_02_DUSK] · [STAGE_03]',
    title: '[EVENT_03_TITLE]',
    description: '[EVENT_03_DESCRIPTION — Deep-dive studio sessions and live technical demonstrations.]',
    accent: 'linear-gradient(135deg, #d4604f 0%, #7a4a72 100%)',
    link: '/workshops',
    linkLabel: 'Read Exhibit 03',
  },
  {
    id: 'event-04',
    number: '04',
    chapter: 'Chapter IV · Twilight',
    meta: '[DAY_02_NIGHT] · [STAGE_04]',
    title: '[EVENT_04_TITLE]',
    description: '[EVENT_04_DESCRIPTION — Overnight build sprint and open-air showcase under the stars.]',
    accent: 'linear-gradient(135deg, #7a4a72 0%, #2a2350 100%)',
    link: '/hackathons',
    linkLabel: 'Read Exhibit 04',
  },
  {
    id: 'event-05',
    number: '05',
    chapter: 'Chapter V · Midnight',
    meta: '[DAY_02_FINALE] · [STAGE_05]',
    title: '[EVENT_05_TITLE]',
    description: '[EVENT_05_DESCRIPTION — Closing gathering, awards, and midnight sonic finale beneath the night sky.]',
    accent: 'linear-gradient(135deg, #2a2350 0%, #0c1030 100%)',
    link: '/register',
    linkLabel: 'Read Exhibit 05',
    backCoverTitle: 'End of Volume I',
    backCoverNote: '[BOOK_BACK_COVER_NOTE — All five chapters complete. Reserve your passage for [DATES] at [VENUE].]',
  },
];

export const EXHIBITS_BY_PAGE = {
  events: {
    eyebrow: 'Index · Events',
    title: 'Events',
    intro: '[EVENTS_INTRO — Main-stage gatherings, showcases, and talks across [DATES].]',
    items: [
      {
        number: '01',
        title: '[EVENT_01_TITLE]',
        description: '[EVENT_01_ONE_LINE — Opening address and festival curtain-raiser at [VENUE].]',
        meta: '[DAY_01_TIME] · [STAGE_01]',
        to: '/register',
        linkLabel: 'Reserve Seat',
      },
      {
        number: '02',
        title: '[EVENT_02_TITLE]',
        description: '[EVENT_02_ONE_LINE — Sunset panel featuring builders, artists, and researchers.]',
        meta: '[DAY_01_EVENING] · [STAGE_02]',
        to: '/register',
        linkLabel: 'Reserve Seat',
      },
      {
        number: '03',
        title: '[EVENT_03_TITLE]',
        description: '[EVENT_03_ONE_LINE — Interactive exhibition floor showcasing live student prototypes.]',
        meta: '[DAY_02_DUSK] · [STAGE_03]',
        to: '/register',
        linkLabel: 'Reserve Seat',
      },
      {
        number: '04',
        title: '[EVENT_04_TITLE]',
        description: '[EVENT_04_ONE_LINE — Closing night assembly and awards under open skies.]',
        meta: '[DAY_02_NIGHT] · [STAGE_04]',
        to: '/register',
        linkLabel: 'Reserve Seat',
      },
    ],
  },
  competitions: {
    eyebrow: 'Index · Competitions',
    title: 'Competitions',
    intro: '[COMPETITIONS_INTRO — Flagship challenges testing craft, speed, and precision.]',
    items: [
      {
        number: '01',
        title: '[COMPETITION_01_TITLE]',
        description: '[COMPETITION_01_ONE_LINE — Autonomous systems and hardware precision arena.]',
        meta: '[FORMAT_01] · [DATES]',
        to: '/register',
        linkLabel: 'Register Team',
      },
      {
        number: '02',
        title: '[COMPETITION_02_TITLE]',
        description: '[COMPETITION_02_ONE_LINE — Algorithmic problem-solving sprint across timed rounds.]',
        meta: '[FORMAT_02] · [DATES]',
        to: '/register',
        linkLabel: 'Register Team',
      },
      {
        number: '03',
        title: '[COMPETITION_03_TITLE]',
        description: '[COMPETITION_03_ONE_LINE — Product and interactive interface design critique.]',
        meta: '[FORMAT_03] · [DATES]',
        to: '/register',
        linkLabel: 'Register Team',
      },
    ],
  },
  workshops: {
    eyebrow: 'Index · Workshops',
    title: 'Workshops',
    intro: '[WORKSHOPS_INTRO — Guided studio sessions led by practitioners.]',
    items: [
      {
        number: '01',
        title: '[WORKSHOP_01_TITLE]',
        description: '[WORKSHOP_01_ONE_LINE — Creative shaders, WebGL motion, and interactive graphics.]',
        meta: '[DURATION_01] · [VENUE]',
        to: '/register',
        linkLabel: 'Enroll',
      },
      {
        number: '02',
        title: '[WORKSHOP_02_TITLE]',
        description: '[WORKSHOP_02_ONE_LINE — Embedded hardware prototyping from schematic to bench.]',
        meta: '[DURATION_02] · [VENUE]',
        to: '/register',
        linkLabel: 'Enroll',
      },
      {
        number: '03',
        title: '[WORKSHOP_03_TITLE]',
        description: '[WORKSHOP_03_ONE_LINE — Applied systems architecture and resilient tooling.]',
        meta: '[DURATION_03] · [VENUE]',
        to: '/register',
        linkLabel: 'Enroll',
      },
    ],
  },
  hackathons: {
    eyebrow: 'Index · Hackathons',
    title: 'Hackathons',
    intro: '[HACKATHONS_INTRO — Dusk-to-dawn build marathons with mentor check-ins.]',
    items: [
      {
        number: '01',
        title: '[HACKATHON_01_TITLE]',
        description: '[HACKATHON_01_ONE_LINE — Overnight software & AI build track from sunset to dawn.]',
        meta: '[HOURS_01] · [VENUE]',
        to: '/register',
        linkLabel: 'Apply Now',
      },
      {
        number: '02',
        title: '[HACKATHON_02_TITLE]',
        description: '[HACKATHON_02_ONE_LINE — Open hardware and civic infrastructure prototyping track.]',
        meta: '[HOURS_02] · [VENUE]',
        to: '/register',
        linkLabel: 'Apply Now',
      },
      {
        number: '03',
        title: '[HACKATHON_03_TITLE]',
        description: '[HACKATHON_03_ONE_LINE — Design-engineering sprint for creative media and web.]',
        meta: '[HOURS_03] · [VENUE]',
        to: '/register',
        linkLabel: 'Apply Now',
      },
    ],
  },
  sponsors: {
    eyebrow: 'Index · Partners',
    title: 'Sponsors',
    intro: '[SPONSORS_INTRO — Organizations supporting Ignitia. Replace placeholders with confirmed partners.]',
    items: [
      {
        number: '01',
        title: '[SPONSOR_01_NAME]',
        description: '[SPONSOR_01_TIER — Placeholder partner slot for Title Partner.]',
        meta: '[TIER_01]',
        to: '/contact',
        linkLabel: 'Partner Inquiry',
      },
      {
        number: '02',
        title: '[SPONSOR_02_NAME]',
        description: '[SPONSOR_02_TIER — Placeholder partner slot for Track Partner.]',
        meta: '[TIER_02]',
        to: '/contact',
        linkLabel: 'Partner Inquiry',
      },
      {
        number: '03',
        title: '[SPONSOR_03_NAME]',
        description: '[SPONSOR_03_TIER — Placeholder partner slot for Community Partner.]',
        meta: '[TIER_03]',
        to: '/contact',
        linkLabel: 'Partner Inquiry',
      },
    ],
  },
};

export const FAQ_ITEMS = [
  {
    id: 'faq-01',
    question: 'When and where does Ignitia take place?',
    answer: 'Ignitia is scheduled for [DATES] at [VENUE], [CITY]. Updated venue maps and check-in timings will be published ahead of opening day.',
  },
  {
    id: 'faq-02',
    question: 'Who can register for events, workshops, and hackathons?',
    answer: '[ELIGIBILITY_NOTE — Add student, team size, and ID requirements here.]',
  },
  {
    id: 'faq-03',
    question: 'How do team registrations and pass details work?',
    answer: '[PASS_AND_FEE_NOTE — Add confirmed pass tiers or free-entry guidelines here without placeholder guesses.]',
  },
  {
    id: 'faq-04',
    question: 'What should participants bring on site?',
    answer: '[CHECKLIST_NOTE — Valid ID, confirmation receipt, laptop/charger for hackathons or workshops, and any track-specific gear.]',
  },
  {
    id: 'faq-05',
    question: 'How can sponsors or speakers reach the organizing team?',
    answer: 'Write to [CONTACT_EMAIL] or [SPONSORS_EMAIL], or submit a message through the Contact page.',
  },
];

export const CONTACT_CONTENT = {
  eyebrow: 'Directory · Contact',
  title: 'Contact',
  intro: '[CONTACT_INTRO — Reach the Ignitia organizing committee for general queries, partnerships, or press.]',
  channels: [
    { number: '01', label: 'General Inquiries', value: '[CONTACT_EMAIL]', note: '[RESPONSE_WINDOW]' },
    { number: '02', label: 'Partnerships & Sponsors', value: '[SPONSORS_EMAIL]', note: '[DECK_AVAILABILITY]' },
    { number: '03', label: 'Venue Desk', value: '[VENUE], [CITY]', note: '[DATES]' },
  ],
};

export const REGISTER_CONTENT = {
  eyebrow: 'Passage · Registration',
  title: 'Register',
  intro: '[REGISTER_INTRO — Complete the form below to reserve your place at Ignitia ([DATES], [VENUE]).]',
  tracks: ['Events Pass', 'Competitions', 'Workshops', 'Hackathons'],
  disclaimer: '[PASS_NOTE — Replace this note with confirmed registration terms or external portal link [REGISTER_URL].]',
};
