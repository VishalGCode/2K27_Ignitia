import { useState } from 'react';
import { CONTACT_CONTENT } from '../data/content.js';
import { apiRequest } from '../utils/api.js';

export default function Contact() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: 'General Inquiry',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [inquiry, setInquiry] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const data = await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setInquiry(data.inquiry);
      setForm({ name: '', email: '', subject: 'General Inquiry', message: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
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
          {inquiry ? (
            <div className="confirmation-box" role="status">
              <span className="eyebrow">Ticket {inquiry.ticketId}</span>
              <p style={{ marginTop: '12px' }}>
                Thank you, <strong>{inquiry.name}</strong>. Your message has been logged with the PSIT organizing desk.
              </p>
              <div style={{ marginTop: '16px' }}>
                <button type="button" className="btn btn--ink" onClick={() => setInquiry(null)}>
                  Send Another Note
                </button>
              </div>
            </div>
          ) : (
            <form className="form-grid" onSubmit={handleSubmit}>
              {error && (
                <div className="form-alert" role="alert">
                  {error}
                </div>
              )}

              <div className="field">
                <label htmlFor="contact-name">Name</label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                />
              </div>

              <div className="field">
                <label htmlFor="contact-email">Email</label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                />
              </div>

              <div className="field">
                <label htmlFor="contact-subject">Subject</label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  value={form.subject}
                  onChange={handleChange}
                  placeholder="Sponsorship, Workshop, or General Query"
                />
              </div>

              <div className="field">
                <label htmlFor="contact-msg">Message</label>
                <textarea
                  id="contact-msg"
                  name="message"
                  rows="4"
                  required
                  minLength={10}
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Write your message for the Ignitia PSIT team"
                />
              </div>

              <div>
                <button type="submit" className="btn btn--ink" disabled={submitting}>
                  {submitting ? 'Sending…' : 'Send Message'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
