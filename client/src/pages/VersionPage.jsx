import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Field from '../components/Field.jsx';
import ProfileForm from '../components/ProfileForm.jsx';
import ScoreCard from '../components/ScoreCard.jsx';
import CvPreview from '../components/CvPreview.jsx';

// One job-specific CV: preview it, download it, or edit it independently of the others.
export default function VersionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [version, setVersion] = useState(null);
  const [tab, setTab] = useState('preview'); // 'preview' | 'edit'
  const [edited, setEdited] = useState(false); // unsaved or unscored changes?
  const [status, setStatus] = useState('');

  useEffect(() => {
    api(`/api/versions/${id}`).then((data) => setVersion(data.version)).catch((err) => setStatus(err.message));
  }, [id]);

  if (!version) return <p className="page-message">{status || 'Loading CV…'}</p>;

  function change(changes) {
    setVersion({ ...version, ...changes });
    setEdited(true);
    setStatus('');
  }

  async function run(label, action) {
    setStatus(label);
    try {
      await action();
      setStatus('');
    } catch (err) {
      setStatus(err.message);
    }
  }

  const save = () =>
    run('Saving…', async () => {
      const { title, targetRole, content } = version;
      const data = await api(`/api/versions/${id}`, { method: 'PUT', body: { title, targetRole, content } });
      setVersion(data.version);
    });

  const saveAndRescore = () =>
    run('Scoring…', async () => {
      const { title, targetRole, content } = version;
      await api(`/api/versions/${id}`, { method: 'PUT', body: { title, targetRole, content } });
      const data = await api(`/api/versions/${id}/rescore`, { method: 'POST' });
      setVersion(data.version);
      setEdited(false);
    });

  const remove = () => {
    if (!window.confirm(`Delete "${version.title}"? This can't be undone.`)) return;
    run('Deleting…', async () => {
      await api(`/api/versions/${id}`, { method: 'DELETE' });
      navigate('/app/versions');
    });
  };

  return (
    <div className="profile">
      <div className="page-head no-print">
        <Link to="/app/versions" className="small">← All CVs</Link>
        <h1>{version.title}</h1>
        <p className="muted">{version.targetRole}</p>
      </div>

      <div className="no-print">
        <ScoreCard result={version.analysis} previousScore={version.baseScore} deltaLabel="vs. your untailored profile" />
      </div>

      {version.warnings.length > 0 && (
        <section className="card guard no-print">
          <h2>🛡 Hallucination guard</h2>
          <p className="muted small">
            The AI tried to add skills you haven't listed, so we kept your original wording instead.
            Only add a skill to your profile if you really have it.
          </p>
          <div className="chips">
            {[...new Set(version.warnings.flatMap((w) => w.inventedSkills))].map((skill) => (
              <span key={skill} className="chip">{skill}</span>
            ))}
          </div>
        </section>
      )}

      <div className="tabs no-print">
        <button className={tab === 'preview' ? 'active' : ''} onClick={() => setTab('preview')}>Preview</button>
        <button className={tab === 'edit' ? 'active' : ''} onClick={() => setTab('edit')}>Edit</button>
        <span className="spacer" />
        {tab === 'preview' && <button className="button" onClick={() => window.print()}>Download PDF</button>}
      </div>

      {tab === 'preview' ? (
        <CvPreview cv={version.content} />
      ) : (
        <>
          <section className="card">
            <h2>This CV</h2>
            <div className="fields">
              <Field label="Name" value={version.title} onChange={(v) => change({ title: v })} />
              <Field label="Job title" value={version.targetRole} onChange={(v) => change({ targetRole: v })} />
              <Field label="Summary" type="textarea" value={version.content.summary}
                onChange={(v) => change({ content: { ...version.content, summary: v } })} />
            </div>
          </section>
          <ProfileForm profile={version.content} onChange={(content) => change({ content })} />
        </>
      )}

      <div className="save-bar no-print">
        {tab === 'edit' && <button className="button" disabled={!edited} onClick={save}>Save</button>}
        <button className="button-ghost" onClick={saveAndRescore}>{edited ? 'Save and re-score' : 'Re-score'}</button>
        <button className="button-link danger" onClick={remove}>Delete</button>
        {status && <span className={status.endsWith('…') ? 'muted' : 'error'}>{status}</span>}
      </div>
    </div>
  );
}
