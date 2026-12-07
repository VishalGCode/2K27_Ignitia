import { useState } from 'react';
import { REGISTER_CONTENT } from '../data/content.js';

export default function Register() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <section className="page-section page-top">
      <div className="container">
        <header className="page-header">
          <span className="eyebrow">{REGISTER_CONTENT.eyebrow}</span>
          <h1>{REGISTER_CONTENT.title}</h1>
          <p className="page-header__intro">{REGISTER_CONTENT.intro}</p>
        </header>

        <div className="paper-card">
          <p style={{ marginBottom: '20px' }}>{REGISTER_CONTENT.disclaimer}</p>
          {submitted ? (
            <p role="status" style={{ fontWeight: 700 }}>
              Registration preview submitted. Wire this form to your live registration service or [REGISTER_URL].
            </p>
          ) : (
            <form className="form-grid" onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="reg-name">Full Name</label>
                <input id="reg-name" name="name" type="text" required placeholder="[PARTICIPANT_NAME]" />
              </div>
              <div className="field">
                <label htmlFor="reg-email">Email Address</label>
                <input id="reg-email" name="email" type="email" required placeholder="[PARTICIPANT_EMAIL]" />
              </div>
              <div className="field">
                <label htmlFor="reg-track">Primary Track</label>
                <select id="reg-track" name="track" defaultValue={REGISTER_CONTENT.tracks[0]}>
                  {REGISTER_CONTENT.tracks.map((track) => (
                    <option key={track} value={track}>
                      {track}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="reg-org">Institution / Team</label>
                <input id="reg-org" name="org" type="text" placeholder="[INSTITUTION_OR_TEAM]" />
              </div>
              <div>
                <button type="submit" className="btn btn--ink">
                  Complete Registration
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
