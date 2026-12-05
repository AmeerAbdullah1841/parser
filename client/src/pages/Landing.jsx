import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Landing() {
  const { user } = useAuth();

  return (
    <main className="landing">
      <span className="eyebrow">AI CV Parser</span>
      <h1>
        One CV. <span className="accent">Many opportunities.</span>
      </h1>
      <p className="lead">
        Upload your CV, check its ATS readiness against a real job description,
        and create tailored versions for every role you apply to.
      </p>
      <ul className="steps">
        <li><strong>Upload</strong> a PDF or DOCX</li>
        <li><strong>Analyze</strong> it against a job</li>
        <li><strong>Tailor</strong> a CV for each role</li>
      </ul>
      <div className="actions">
        {user ? (
          <Link className="button" to="/app">Open your dashboard</Link>
        ) : (
          <>
            <Link className="button" to="/signup">Get started, it's free</Link>
            <Link className="button-ghost" to="/login">Log in</Link>
          </>
        )}
      </div>
    </main>
  );
}
