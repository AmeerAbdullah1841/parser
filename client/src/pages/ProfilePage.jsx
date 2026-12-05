import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import ProfileForm from '../components/ProfileForm.jsx';

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState(''); // '', 'saving', 'saved' or an error message

  useEffect(() => {
    api('/api/profile')
      .then((data) => setProfile(data.profile))
      .catch((err) => setStatus(err.message));
  }, []);

  if (!profile) return <p className="page-message">{status || 'Loading profile…'}</p>;

  function handleChange(next) {
    setProfile(next);
    setStatus('');
  }

  async function handleSave(event) {
    event.preventDefault();
    setStatus('saving');
    try {
      const data = await api('/api/profile', { method: 'PUT', body: profile });
      setProfile(data.profile);
      setStatus('saved');
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <form className="profile" onSubmit={handleSave}>
      <div className="page-head">
        <div>
          <h1>Career profile</h1>
          <p className="muted">
            Enter it once; every tailored CV is built from this. Have a CV already?{' '}
            <Link to="/app/upload">Upload it</Link> to fill this in automatically.
          </p>
        </div>
      </div>

      <ProfileForm profile={profile} onChange={handleChange} />

      <SaveBar status={status} label="Save profile" />
    </form>
  );
}

export function SaveBar({ status, label }) {
  return (
    <div className="save-bar">
      <button className="button" disabled={status === 'saving'}>
        {status === 'saving' ? 'Saving…' : label}
      </button>
      {status === 'saved' && <span className="success">Saved ✓</span>}
      {status && status !== 'saving' && status !== 'saved' && <span className="error">{status}</span>}
    </div>
  );
}
