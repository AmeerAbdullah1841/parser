import { useState } from 'react';
import { api } from '../api.js';
import Field from '../components/Field.jsx';

export default function AccountPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      await api('/api/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } });
      setMessage({ type: 'success', text: 'Password changed ✓' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <div className="profile">
      <div className="page-head">
        <h1>Account</h1>
      </div>
      <form className="card" onSubmit={handleSubmit}>
        <h2>Change password</h2>
        <div className="fields">
          <PasswordField label="Current password" value={currentPassword} onChange={setCurrentPassword} />
          <PasswordField label="New password (8+ characters)" value={newPassword} onChange={setNewPassword} />
        </div>
        <div className="save-bar">
          <button className="button">Change password</button>
          {message && <span className={message.type}>{message.text}</span>}
        </div>
      </form>
    </div>
  );
}

function PasswordField({ label, value, onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type="password" required value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
