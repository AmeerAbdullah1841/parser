import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Field from '../components/Field.jsx';
import ListSection from '../components/ListSection.jsx';

// What each list entry looks like, and which inputs it gets.
const EDUCATION = {
  empty: { institution: '', degree: '', startDate: '', endDate: '', details: '' },
  fields: [
    { key: 'institution', label: 'Institution' },
    { key: 'degree', label: 'Degree' },
    { key: 'startDate', label: 'Start', placeholder: 'Sep 2022' },
    { key: 'endDate', label: 'End', placeholder: 'Jun 2026' },
    { key: 'details', label: 'Details', type: 'textarea', placeholder: 'GPA, coursework, awards…' },
  ],
};

const EXPERIENCE = {
  empty: { company: '', role: '', startDate: '', endDate: '', bullets: [] },
  fields: [
    { key: 'role', label: 'Role' },
    { key: 'company', label: 'Company' },
    { key: 'startDate', label: 'Start' },
    { key: 'endDate', label: 'End', placeholder: 'Present' },
    { key: 'bullets', label: 'Achievements (one per line)', type: 'lines' },
  ],
};

const PROJECTS = {
  empty: { name: '', description: '', tech: [], link: '' },
  fields: [
    { key: 'name', label: 'Project name' },
    { key: 'link', label: 'Link' },
    { key: 'description', label: 'Description', type: 'textarea' },
    { key: 'tech', label: 'Tech used (comma-separated)', type: 'csv' },
  ],
};

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState(''); // '', 'saving', 'saved' or an error message

  useEffect(() => {
    api('/api/profile')
      .then((data) => setProfile(data.profile))
      .catch((err) => setStatus(err.message));
  }, []);

  if (!profile) return <p className="page-message">{status || 'Loading profile…'}</p>;

  function update(changes) {
    setProfile({ ...profile, ...changes });
    setStatus('');
  }

  function updateContact(key, value) {
    update({ contact: { ...profile.contact, [key]: value } });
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
          <p className="muted">Enter it once; every tailored CV is built from this.</p>
        </div>
      </div>

      <section className="card">
        <h2>Basics</h2>
        <div className="fields">
          <Field label="Full name" value={profile.name} onChange={(v) => update({ name: v })} />
          <Field label="Headline" value={profile.headline} onChange={(v) => update({ headline: v })}
            placeholder="Final-year CS student" />
          <Field label="Email" value={profile.contact.email} onChange={(v) => updateContact('email', v)} />
          <Field label="Phone" value={profile.contact.phone} onChange={(v) => updateContact('phone', v)} />
          <Field label="Location" value={profile.contact.location} onChange={(v) => updateContact('location', v)} />
          <Field label="Links (one per line)" type="lines" value={profile.contact.links}
            onChange={(v) => updateContact('links', v)} placeholder="github.com/you" />
        </div>
      </section>

      <section className="card">
        <h2>Skills</h2>
        <Field label="Skills (comma-separated)" type="csv" value={profile.skills}
          onChange={(v) => update({ skills: v })} placeholder="React, JavaScript, Git" />
      </section>

      <ListSection title="Education" items={profile.education} fields={EDUCATION.fields}
        emptyItem={EDUCATION.empty} onChange={(items) => update({ education: items })} />
      <ListSection title="Experience" items={profile.experience} fields={EXPERIENCE.fields}
        emptyItem={EXPERIENCE.empty} onChange={(items) => update({ experience: items })} />
      <ListSection title="Projects" items={profile.projects} fields={PROJECTS.fields}
        emptyItem={PROJECTS.empty} onChange={(items) => update({ projects: items })} />

      <div className="save-bar">
        <button className="button" disabled={status === 'saving'}>
          {status === 'saving' ? 'Saving…' : 'Save profile'}
        </button>
        {status === 'saved' && <span className="success">Saved ✓</span>}
        {status && status !== 'saving' && status !== 'saved' && <span className="error">{status}</span>}
      </div>
    </form>
  );
}
