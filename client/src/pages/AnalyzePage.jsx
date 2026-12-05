import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import ScoreCard from '../components/ScoreCard.jsx';
import JobHighlighter from '../components/JobHighlighter.jsx';
import SuggestionCard from '../components/SuggestionCard.jsx';
import sampleJob from '../../../samples/job-frontend-intern.txt?raw';

// Put an accepted rewrite back into the profile.
// Targets: "e0b1" = experience 0, bullet 1; "p0" = project 0's description.
function applySuggestion(profile, target, text) {
  const next = structuredClone(profile);
  const bullet = target.match(/^e(\d+)b(\d+)$/);
  const project = target.match(/^p(\d+)$/);
  if (bullet) next.experience[bullet[1]].bullets[bullet[2]] = text;
  if (project) next.projects[project[1]].description = text;
  return next;
}

export default function AnalyzePage() {
  const [jobDescription, setJobDescription] = useState('');
  const [profile, setProfile] = useState(null);
  const [result, setResult] = useState(null);
  const [previousScore, setPreviousScore] = useState(null);
  const [changed, setChanged] = useState(false); // profile edited since the last analysis?
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api('/api/profile').then((data) => setProfile(data.profile)).catch((err) => setError(err.message));
  }, []);

  async function analyze() {
    setBusy(true);
    setError('');
    try {
      const data = await api('/api/cv/analyze', { method: 'POST', body: { jobDescription } });
      setPreviousScore(result ? result.score : null);
      setResult(data);
      setChanged(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile(next) {
    const data = await api('/api/profile', { method: 'PUT', body: next });
    setProfile(data.profile);
    setChanged(true);
  }

  async function acceptSuggestion(suggestion, text) {
    try {
      await saveProfile(applySuggestion(profile, suggestion.target, text));
      removeSuggestion(suggestion);
    } catch (err) {
      setError(err.message);
    }
  }

  function removeSuggestion(suggestion) {
    setResult({ ...result, suggestions: result.suggestions.filter((s) => s !== suggestion) });
  }

  // Only the user can say they have a skill: we never add one automatically.
  async function addSkill(skill) {
    try {
      await saveProfile({ ...profile, skills: [...profile.skills, skill] });
    } catch (err) {
      setError(err.message);
    }
  }

  const missing = result?.breakdown.keywords.missing ?? [];

  return (
    <div className="profile">
      <div className="page-head">
        <h1>ATS analysis</h1>
        <p className="muted">
          Paste a job description to see how well your <Link to="/app/profile">career profile</Link> matches it.
        </p>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Job description</h2>
          <button type="button" className="button-link" onClick={() => setJobDescription(sampleJob)}>
            Use sample job
          </button>
        </div>
        {result && !changed && result.jobDescription === jobDescription.trim() ? (
          <JobHighlighter text={result.jobDescription} highlights={result.breakdown.keywords.highlights} />
        ) : (
          <textarea className="job-input" rows={10} value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here…" />
        )}
        <div className="save-bar">
          <button className="button" disabled={busy || !profile || jobDescription.trim().length < 50} onClick={analyze}>
            {busy ? 'Analyzing…' : result ? 'Re-analyze' : 'Analyze my CV'}
          </button>
          {result && !changed && (
            <button className="button-ghost" onClick={() => setResult(null)}>Edit job description</button>
          )}
          {changed && <span className="success">Profile updated. Re-analyze to see your new score.</span>}
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      {result && (
        <>
          <ScoreCard result={result} previousScore={previousScore} />

          {result.summary && <p className="summary">{result.summary}</p>}

          <div className="save-bar">
            <button className="button-ghost"
              onClick={() => navigate('/app/versions', { state: { jobDescription: result.jobDescription } })}>
              Create a tailored CV for this job →
            </button>
          </div>

          {missing.length > 0 && (
            <section className="card">
              <h2>Missing keywords</h2>
              <p className="muted small">
                The job asks for these, but your profile doesn't mention them. Only add a skill if you really have it.
              </p>
              <div className="chips">
                {missing.map((skill) => {
                  const added = profile.skills.includes(skill);
                  return (
                    <button key={skill} className={`chip ${added ? 'chip-added' : ''}`} disabled={added}
                      onClick={() => addSkill(skill)}>
                      {added ? `✓ ${skill}` : `+ I have ${skill}`}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {result.suggestions.length > 0 && (
            <section className="card">
              <h2>Suggested rewrites</h2>
              {result.suggestions.map((s) => (
                <SuggestionCard key={s.target} suggestion={s}
                  onAccept={(text) => acceptSuggestion(s, text)} onDismiss={() => removeSuggestion(s)} />
              ))}
            </section>
          )}

          {result.blocked.length > 0 && (
            <section className="card guard">
              <h2>🛡 Blocked by the hallucination guard</h2>
              <p className="muted small">The AI suggested these, but they mention skills that aren't in your profile, so we hid them.</p>
              {result.blocked.map((b) => (
                <p key={b.target} className="small">
                  “{b.improved}” <span className="error">added: {b.inventedSkills.join(', ')}</span>
                </p>
              ))}
            </section>
          )}

          {result.tips.length > 0 && (
            <section className="card">
              <h2>Tips</h2>
              <ul className="tips">{result.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
