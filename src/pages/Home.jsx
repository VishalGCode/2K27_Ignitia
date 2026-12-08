import { Link } from 'react-router-dom';
import { EventsBook } from '../components/EventsBook.jsx';
import { FaqAccordion } from '../components/FaqAccordion.jsx';
import { MerchCloset } from '../components/MerchCloset.jsx';
import { SilkHero } from '../components/SilkHero.jsx';
import { SplitHeading } from '../components/SplitHeading.jsx';
import { FAQ_ITEMS, HOME_CHAPTERS, SITE_META } from '../data/content.js';

export default function Home({ sceneApi, isLightweight, isMobile, scrollTo }) {
  return (
    <>
      <SilkHero sceneApi={sceneApi} isLightweight={isLightweight} />

      <section className="page-section" aria-labelledby="chapters-heading">
        <div className="container">
          <span className="eyebrow">Chapters · {SITE_META.dates}</span>
          <SplitHeading
            as="h2"
            id="chapters-heading"
            style={{ marginTop: '14px', fontSize: 'clamp(1.7rem, 4.5vw, 3rem)' }}
            disabled={isLightweight}
          >
            Across One Sunset
          </SplitHeading>

          <div className="chapters-grid">
            {HOME_CHAPTERS.map((chapter) => (
              <article key={chapter.number} className="paper-card chapter-card">
                <div className="chapter-card__num">{chapter.number}</div>
                <h3>{chapter.title}</h3>
                <p>{chapter.description}</p>
                <Link className="chapter-card__link" to={chapter.to}>
                  {chapter.linkLabel} →
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <EventsBook sceneApi={sceneApi} isLightweight={isLightweight} isMobile={isMobile} scrollTo={scrollTo} />

      <MerchCloset isLightweight={isLightweight} />

      <section className="page-section" aria-labelledby="home-faq-heading">
        <div className="container">
          <span className="eyebrow">Questions</span>
          <SplitHeading
            as="h2"
            id="home-faq-heading"
            style={{ marginTop: '14px', marginBottom: '24px', fontSize: 'clamp(1.7rem, 4.5vw, 3rem)' }}
            disabled={isLightweight}
          >
            Frequently Asked
          </SplitHeading>
          <FaqAccordion items={FAQ_ITEMS.slice(0, 3)} />
          <div style={{ marginTop: '20px' }}>
            <Link className="btn btn--paper" to="/faq">
              Read All FAQs →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
