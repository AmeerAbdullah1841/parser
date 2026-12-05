import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import Field from '../components/Field.jsx';
import sampleJob from '../../../samples/job-frontend-intern.txt?raw';

// All job-specific CVs, plus the form to create a new one.
export default function VersionsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [versions, setVersions] = useState(null);
  // The ATS page can send a job description here ("Create a tailored CV for this job").
  const [form, setForm] = useState({ title: '', targetRole: '', jobDescription: location.state?.jobDescription ?? '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/versions').then((data) => setVersions(data.versions)).catch((err) => setError(err.message));
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('/api/versions', { method: 'POST', body: form });
      navigate(`/app/versions/${data.version._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const set = (key) => (value) => setForm({ ...form, [key]: value });

  return (
    <div className="profile">
      <div className="page-head">
        <h1>My CVs</h1>
        <p className="muted">One tailored CV for each job. Each is built from your career profile and saved separately.</p>
      </div>

      {versions && versions.length > 0 && (
        <section className="card">
          {versions.map((v, i) => (
            <Link key={v._id} to={`/app/versions/${v._id}`} className="version-row">
              <div>
                <strong>{v.title}</strong>
                <span className="muted small">{v.targetRole}</span>
              </div>
              <span className="version-score">{v.atsScore}<small>/100</small></span>
              <span className="muted small">CV {String(i + 1).padStart(2, '0')}</span>
            </Link>
          ))}
        </section>
      )}

      <form className="card" onSubmit={handleCreate}>
        <div className="card-head">
          <h2>New tailored CV</h2>
          <button type="button" className="button-link"
            onClick={() => setForm({ title: 'Frontend Developer', targetRole: 'Frontend Developer Intern', jobDescription: sampleJob })}>
            Use sample job
          </button>
        </div>
        <div className="fields">
          <Field label="Name this CV" value={form.title} onChange={set('title')} placeholder="Frontend Developer" />
          <Field label="Job title you're applying for" value={form.targetRole} onChange={set('targetRole')} />
          <label className="field field-wide">
            <span>Job description</span>
            <textarea rows={8} value={form.jobDescription} onChange={(e) => set('jobDescription')(e.target.value)}
              placeholder="Paste the full job description…" />
          </label>
        </div>
        <div className="save-bar">
          <button className="button" disabled={busy || !form.title.trim() || form.jobDescription.trim().length < 50}>
            {busy ? 'Tailoring and scoring…' : 'Create tailored CV'}
          </button>
          {error && <span className="error">{error}</span>}
        </div>
      </form>
    </div>
  );
}
