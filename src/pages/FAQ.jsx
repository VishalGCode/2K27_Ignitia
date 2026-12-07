import { FaqAccordion } from '../components/FaqAccordion.jsx';
import { FAQ_ITEMS } from '../data/content.js';

export default function FAQ() {
  return (
    <section className="page-section page-top">
      <div className="container">
        <header className="page-header">
          <span className="eyebrow">Index · FAQ</span>
          <h1>Frequently Asked</h1>
          <p className="page-header__intro">
            [FAQ_INTRO — Essential details on dates, participation, and logistics at [VENUE].]
          </p>
        </header>

        <FaqAccordion items={FAQ_ITEMS} />
      </div>
    </section>
  );
}
