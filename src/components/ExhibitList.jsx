import { Link } from 'react-router-dom';
import { SplitHeading } from './SplitHeading.jsx';

export function ExhibitList({ eyebrow, title, intro, items, isLightweight = false }) {
  return (
    <section className="page-section page-top">
      <div className="container">
        <header className="page-header">
          <span className="eyebrow">{eyebrow}</span>
          <SplitHeading as="h1" immediate disabled={isLightweight}>
            {title}
          </SplitHeading>
          {intro && <p className="page-header__intro">{intro}</p>}
        </header>

        <ol className="exhibits-list">
          {items.map((item) => (
            <li key={item.number} className="exhibit-row">
              <div className="exhibit-row__num" aria-hidden="true">
                {item.number}
              </div>
              <div>
                {item.meta && <div className="exhibit-row__meta">{item.meta}</div>}
                <h2 className="exhibit-row__title">{item.title}</h2>
                <p className="exhibit-row__desc">{item.description}</p>
              </div>
              <Link className="btn btn--ink" to={item.to}>
                {item.linkLabel || 'Explore'}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
