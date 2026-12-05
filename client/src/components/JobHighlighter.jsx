// Shows the job description with every skill highlighted:
// green = already in your profile, red = missing.
// The server sends the exact character positions, so no matching happens here.
export default function JobHighlighter({ text, highlights }) {
  const pieces = [];
  let cursor = 0;

  highlights.forEach((h, i) => {
    if (h.start > cursor) pieces.push(text.slice(cursor, h.start));
    pieces.push(
      <mark key={i} className={h.found ? 'kw-found' : 'kw-missing'} title={h.skill}>
        {text.slice(h.start, h.end)}
      </mark>
    );
    cursor = h.end;
  });
  pieces.push(text.slice(cursor));

  return <div className="job-text">{pieces}</div>;
}
