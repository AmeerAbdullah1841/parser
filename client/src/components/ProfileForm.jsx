import Field from './Field.jsx';
import ListSection from './ListSection.jsx';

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

// The full profile editor. Used on the Profile page and on the upload review screen.
export default function ProfileForm({ profile, onChange }) {
  function update(changes) {
    onChange({ ...profile, ...changes });
  }

  function updateContact(key, value) {
    update({ contact: { ...profile.contact, [key]: value } });
  }

  return (
    <>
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
    </>
  );
}
