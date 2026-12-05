import { useEffect, useState } from 'react';

export default function App() {
  const [apiStatus, setApiStatus] = useState('checking');

  // Proves the frontend → API wiring works, locally and on Vercel.
  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? 'online' : 'offline'))
      .catch(() => 'offline')
      .then(setApiStatus);
  }, []);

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
      <p className={`status status-${apiStatus}`}>API: {apiStatus}</p>
    </main>
  );
}
