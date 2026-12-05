import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import ProfileForm from '../components/ProfileForm.jsx';
import { SaveBar } from './ProfilePage.jsx';

const MAX_SIZE = 2 * 1024 * 1024; // must match the server limit
const ACCEPTED = ['.pdf', '.docx'];

// Upload → Extract → Parse → Review. Steps 2–3 happen on the server.
export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [step, setStep] = useState('choose'); // 'choose' | 'parsing' | 'review'
  const [parsed, setParsed] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const navigate = useNavigate();

  function chooseFile(selected) {
    setError('');
    if (!selected) return;
    // Quick checks in the browser for fast feedback; the server checks again.
    if (!ACCEPTED.some((ext) => selected.name.toLowerCase().endsWith(ext))) {
      return setError('Please choose a PDF or DOCX file.');
    }
    if (selected.size > MAX_SIZE) return setError('File is too large (max 2 MB).');
    setFile(selected);
  }

  async function handleParse() {
    setStep('parsing');
    setError('');
    try {
      const form = new FormData();
      form.append('cv', file);
      const data = await api('/api/cv/parse', { method: 'POST', body: form });
      setParsed(data.profile);
      setStep('review');
    } catch (err) {
      setError(err.message);
      setStep('choose');
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    setStatus('saving');
    try {
      await api('/api/profile', { method: 'PUT', body: parsed });
      navigate('/app/profile');
    } catch (err) {
      setStatus(err.message);
    }
  }

  if (step === 'review') {
    return (
      <form className="profile" onSubmit={handleSave}>
        <div className="page-head">
          <h1>Review your details</h1>
          <p className="muted">
            AI extracted this from <strong>{file.name}</strong>. AI can make mistakes: check every
            section and fix anything that's wrong before saving.
          </p>
        </div>
        <p className="notice">Saving replaces your current career profile.</p>

        <ProfileForm profile={parsed} onChange={setParsed} />

        <div className="save-bar">
          <SaveBar status={status} label="Save to my profile" />
          <button type="button" className="button-ghost" onClick={() => { setStep('choose'); setParsed(null); }}>
            Start over
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="profile">
      <div className="page-head">
        <h1>Upload your CV</h1>
        <p className="muted">We'll read it and fill in your career profile. You review everything before it's saved.</p>
      </div>

      <label
        className={`dropzone ${file ? 'has-file' : ''}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); chooseFile(e.dataTransfer.files[0]); }}
      >
        <input type="file" accept=".pdf,.docx" hidden onChange={(e) => chooseFile(e.target.files[0])} />
        <strong>{file ? file.name : 'Drop your CV here or click to choose'}</strong>
        <span className="muted">
          {file ? `${(file.size / 1024).toFixed(0)} KB` : 'Text-based PDF or DOCX, up to 2 MB'}
        </span>
      </label>

      {error && <p className="error">{error}</p>}

      {step === 'parsing' ? (
        <ParsingProgress />
      ) : (
        <div>
          <button className="button" disabled={!file} onClick={handleParse}>Parse my CV</button>
        </div>
      )}
    </div>
  );
}

// Shows which stage of the pipeline we're probably in, so the wait feels shorter.
function ParsingProgress() {
  const stages = ['Uploading file', 'Extracting text', 'AI is reading your CV'];
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setCurrent((c) => Math.min(c + 1, stages.length - 1)), 900);
    return () => clearInterval(timer);
  }, [stages.length]);

  return (
    <ol className="progress">
      {stages.map((label, i) => (
        <li key={label} className={i < current ? 'done' : i === current ? 'active' : ''}>
          {i < current ? '✓' : i === current ? '…' : '○'} {label}
        </li>
      ))}
    </ol>
  );
}
