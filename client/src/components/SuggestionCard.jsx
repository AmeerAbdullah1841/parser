import { useState } from 'react';

// One AI rewrite: the original line, the suggested line (editable), and the reason.
// The user decides: nothing changes in the profile until they click Accept.
export default function SuggestionCard({ suggestion, onAccept, onDismiss }) {
  const [text, setText] = useState(suggestion.improved);
  const hasPlaceholder = /\[[^\]]+\]/.test(text); // e.g. [X] or [which features?]

  return (
    <div className="suggestion">
      <p className="before">{suggestion.original}</p>
      <textarea className="after" rows={2} value={text} onChange={(e) => setText(e.target.value)} />
      {suggestion.reason && <p className="muted small">Why: {suggestion.reason}</p>}
      {hasPlaceholder && (
        <p className="notice small">Replace each [bracketed] part with your real details before accepting, or remove it.</p>
      )}
      <div className="row">
        <button className="button" disabled={hasPlaceholder} onClick={() => onAccept(text)}>Accept</button>
        <button className="button-ghost" onClick={onDismiss}>Dismiss</button>
      </div>
    </div>
  );
}
