import { useEffect, useState } from 'react';
import { REGISTER_CONTENT, SITE_META } from '../data/content.js';
import { apiRequest } from '../utils/api.js';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    track: REGISTER_CONTENT.tracks[0],
    organization: '',
    teamSize: 1,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [stats, setStats] = useState(null);

  const [lookup, setLookup] = useState({ passCode: '', email: '' });
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest('/api/registrations/stats')
      .then((data) => {
        if (active) setStats(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [confirmation]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === 'teamSize' ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const data = await apiRequest('/api/registrations', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setConfirmation(data.registration);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const params = new URLSearchParams({
        passCode: lookup.passCode.trim(),
        email: lookup.email.trim(),
      });
      const data = await apiRequest(`/api/registrations/lookup?${params.toString()}`);
      setLookupResult(data.registration);
    } catch (err) {
      setLookupError(err.message);
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <section className="page-section page-top">
      <div className="container">
        <header className="page-header">
          <span className="eyebrow">{REGISTER_CONTENT.eyebrow}</span>
          <h1>{REGISTER_CONTENT.title}</h1>
          <p className="page-header__intro">{REGISTER_CONTENT.intro}</p>
        </header>

        {stats && (
          <div className="status-strip" aria-live="polite">
            <span className="eyebrow">
              {SITE_META.dates} · {SITE_META.venue}
            </span>
            <span>
              <strong>{stats.total}</strong> {stats.total === 1 ? 'pass' : 'passes'} issued across{' '}
              {Object.keys(stats.byTrack || {}).length || 0} active tracks
            </span>
          </div>
        )}

        <div className="paper-card">
          <p style={{ marginBottom: '20px' }}>{REGISTER_CONTENT.disclaimer}</p>

          {confirmation ? (
            <div className="confirmation-box" role="status">
              <span className="eyebrow">Pass Confirmed</span>
              <h2 style={{ marginTop: '12px', fontSize: '1.4rem' }}>{confirmation.passCode}</h2>
              <p style={{ marginTop: '8px' }}>
                <strong>{confirmation.name}</strong> ({confirmation.email}) — {confirmation.track}
                {confirmation.teamSize > 1 ? ` · Team of ${confirmation.teamSize}` : ''}
              </p>
              <p style={{ marginTop: '6px', color: 'var(--ink-muted)' }}>
                {confirmation.edition || SITE_META.edition} · {confirmation.dates || SITE_META.dates} ·{' '}
                {confirmation.venue || SITE_META.venue}
              </p>
              <div style={{ marginTop: '18px' }}>
                <button
                  type="button"
                  className="btn btn--ink"
                  onClick={() => {
                    setConfirmation(null);
                    setError('');
                  }}
                >
                  Register Another Track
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
                <label htmlFor="reg-name">Full Name</label>
                <input
                  id="reg-name"
                  name="name"
                  type="text"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                />
              </div>

              <div className="field">
                <label htmlFor="reg-email">Email Address</label>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                />
              </div>

              <div className="field">
                <label htmlFor="reg-phone">Phone Number (Optional)</label>
                <input
                  id="reg-phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                />
              </div>

              <div className="field">
                <label htmlFor="reg-track">Primary Track</label>
                <select id="reg-track" name="track" value={form.track} onChange={handleChange}>
                  {REGISTER_CONTENT.tracks.map((track) => (
                    <option key={track} value={track}>
                      {track}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="reg-org">Institution / Team</label>
                <input
                  id="reg-org"
                  name="organization"
                  type="text"
                  value={form.organization}
                  onChange={handleChange}
                  placeholder="PSIT or team name"
                />
              </div>

              <div className="field">
                <label htmlFor="reg-team-size">Team Size</label>
                <select id="reg-team-size" name="teamSize" value={form.teamSize} onChange={handleChange}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n === 1 ? '1 (Individual)' : `${n} Members`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <button type="submit" className="btn btn--ink" disabled={submitting}>
                  {submitting ? 'Confirming Pass…' : 'Complete Registration'}
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="paper-card" style={{ marginTop: '24px' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '12px' }}>Verify Existing Pass</h2>
          <form className="form-grid" onSubmit={handleLookup}>
            {lookupError && (
              <div className="form-alert" role="alert">
                {lookupError}
              </div>
            )}
            <div className="field">
              <label htmlFor="lookup-code">Pass Code</label>
              <input
                id="lookup-code"
                type="text"
                required
                value={lookup.passCode}
                onChange={(e) => setLookup((prev) => ({ ...prev, passCode: e.target.value }))}
                placeholder="IGN-27F-XXXXXX"
              />
            </div>
            <div className="field">
              <label htmlFor="lookup-email">Registered Email</label>
              <input
                id="lookup-email"
                type="email"
                required
                value={lookup.email}
                onChange={(e) => setLookup((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <button type="submit" className="btn btn--paper" disabled={lookupLoading}>
                {lookupLoading ? 'Checking…' : 'Lookup Pass'}
              </button>
            </div>
          </form>

          {lookupResult && (
            <div className="confirmation-box" style={{ marginTop: '16px' }} role="status">
              <strong>{lookupResult.passCode}</strong> · {lookupResult.name} · {lookupResult.track} ·{' '}
              {lookupResult.dates} at {lookupResult.venue}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
