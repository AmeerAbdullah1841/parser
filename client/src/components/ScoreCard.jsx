// The big ATS score, how it changed since the last analysis, and what it's made of.
export default function ScoreCard({ result, previousScore, deltaLabel = '' }) {
  const { score, breakdown } = result;
  const delta = previousScore == null ? null : score - previousScore;
  const level = score >= 75 ? 'good' : score >= 50 ? 'ok' : 'low';

  return (
    <section className="card score-card">
      <div className="score-main">
        <span className="eyebrow-small">ATS readiness</span>
        <div className={`score score-${level}`}>
          {score}<span>/100</span>
        </div>
        {delta !== null && (
          <p className={delta >= 0 ? 'success' : 'error'}>
            {previousScore} → {score} ({delta >= 0 ? '+' : ''}{delta}) {deltaLabel}
          </p>
        )}
        <p className="muted small">A heuristic to help you improve, not a hiring prediction.</p>
      </div>

      <div className="score-parts">
        <Part
          label="Keyword match"
          part={breakdown.keywords}
          detail={`${breakdown.keywords.matched.length} of ${breakdown.keywords.matched.length + breakdown.keywords.missing.length} job skills found`}
          unavailable="No known skills found in this job description"
        />
        <Part
          label="Sections"
          part={breakdown.sections}
          detail={breakdown.sections.checks.filter((c) => !c.ok).map((c) => `Missing: ${c.label}`).join(' · ') || 'All key sections present'}
        />
        <Part
          label="Writing quality (AI)"
          part={breakdown.quality}
          detail={breakdown.quality.rating !== null ? `AI rating ${breakdown.quality.rating}/10` : ''}
          unavailable={result.aiError}
        />
      </div>
    </section>
  );
}

function Part({ label, part, detail, unavailable }) {
  const available = part.points !== null;
  return (
    <div className="part">
      <div className="part-head">
        <span>{label}</span>
        <strong>{available ? `${part.points} / ${part.max}` : 'n/a'}</strong>
      </div>
      <div className="bar">
        <div style={{ width: available ? `${(part.points / part.max) * 100}%` : 0 }} />
      </div>
      <span className="muted small">{available ? detail : unavailable}</span>
    </div>
  );
}
