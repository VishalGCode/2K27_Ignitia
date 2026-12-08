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
            Essential details on schedules, participation, passes, and logistics at PSIT for 27 Feb 2K27.
          </p>
        </header>

        <FaqAccordion items={FAQ_ITEMS} />
      </div>
    </section>
  );
}
