// A clean, single-column CV layout. Single column with plain headings is the
// easiest format for ATS software to read. This is also what gets printed to PDF.
export default function CvPreview({ cv }) {
  const contact = [cv.contact.email, cv.contact.phone, cv.contact.location, ...cv.contact.links].filter(Boolean);

  return (
    <article className="cv-paper">
      <header>
        <h1>{cv.name || 'Your name'}</h1>
        {cv.headline && <p className="cv-headline">{cv.headline}</p>}
        {contact.length > 0 && <p className="cv-contact">{contact.join('  |  ')}</p>}
      </header>

      {cv.summary && (
        <section>
          <h2>Summary</h2>
          <p>{cv.summary}</p>
        </section>
      )}

      {cv.skills.length > 0 && (
        <section>
          <h2>Skills</h2>
          <p>{cv.skills.join(', ')}</p>
        </section>
      )}

      {cv.experience.length > 0 && (
        <section>
          <h2>Experience</h2>
          {cv.experience.map((job, i) => (
            <div key={i} className="cv-entry">
              <div className="cv-entry-head">
                <strong>{job.role}{job.company && `, ${job.company}`}</strong>
                <span>{[job.startDate, job.endDate].filter(Boolean).join(' – ')}</span>
              </div>
              <ul>{job.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
            </div>
          ))}
        </section>
      )}

      {cv.projects.length > 0 && (
        <section>
          <h2>Projects</h2>
          {cv.projects.map((p, i) => (
            <div key={i} className="cv-entry">
              <div className="cv-entry-head">
                <strong>{p.name}</strong>
                {p.link && <span>{p.link}</span>}
              </div>
              {p.description && <p>{p.description}</p>}
              {p.tech.length > 0 && <p className="cv-tech">Tech: {p.tech.join(', ')}</p>}
            </div>
          ))}
        </section>
      )}

      {cv.education.length > 0 && (
        <section>
          <h2>Education</h2>
          {cv.education.map((e, i) => (
            <div key={i} className="cv-entry">
              <div className="cv-entry-head">
                <strong>{e.degree}{e.institution && `, ${e.institution}`}</strong>
                <span>{[e.startDate, e.endDate].filter(Boolean).join(' – ')}</span>
              </div>
              {e.details && <p>{e.details}</p>}
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
