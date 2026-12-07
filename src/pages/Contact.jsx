import { useState } from 'react';
import { CONTACT_CONTENT } from '../data/content.js';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <section className="page-section page-top">
      <div className="container">
        <header className="page-header">
          <span className="eyebrow">{CONTACT_CONTENT.eyebrow}</span>
          <h1>{CONTACT_CONTENT.title}</h1>
          <p className="page-header__intro">{CONTACT_CONTENT.intro}</p>
        </header>

        <ol className="exhibits-list" style={{ marginBottom: '32px' }}>
          {CONTACT_CONTENT.channels.map((ch) => (
            <li key={ch.number} className="exhibit-row">
              <div className="exhibit-row__num" aria-hidden="true">
                {ch.number}
              </div>
              <div>
                <div className="exhibit-row__meta">{ch.note}</div>
                <h2 className="exhibit-row__title">{ch.label}</h2>
                <p className="exhibit-row__desc">{ch.value}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="paper-card">
          <h2 style={{ fontSize: '1.35rem', marginBottom: '16px' }}>Send a Note</h2>
          {submitted ? (
            <p role="status">
              Message recorded locally for preview. Connect your backend endpoint or email handler before launch.
            </p>
          ) : (
            <form className="form-grid" onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="contact-name">Name</label>
                <input id="contact-name" name="name" type="text" required placeholder="[YOUR_NAME]" />
              </div>
              <div className="field">
                <label htmlFor="contact-email">Email</label>
                <input id="contact-email" name="email" type="email" required placeholder="[YOUR_EMAIL]" />
              </div>
              <div className="field">
                <label htmlFor="contact-msg">Message</label>
                <textarea id="contact-msg" name="message" rows="4" required placeholder="[YOUR_MESSAGE]" />
              </div>
              <div>
                <button type="submit" className="btn btn--ink">
                  Send Message
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
