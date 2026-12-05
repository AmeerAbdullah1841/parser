import { z } from 'zod';
import { askForJSON } from './groq.js';
import { scoreKeywords, scoreSections, computeScore, findSkills, findInventedSkills, profileToText } from './ats.js';

const SYSTEM_PROMPT = `You are an experienced tech recruiter reviewing a candidate's CV for a specific job.

1. Rate the QUALITY of the CV writing from 0 to 10:
   strong action verbs, measurable results, clear and concise wording, relevance to the job.
   0-3 = vague duties, 4-6 = decent but generic, 7-8 = strong, 9-10 = exceptional.

2. Suggest up to 5 rewrites of the weakest lines. Each line has an id like [e0b1] or [p0].
   STRICT RULES for rewrites:
   - Keep every fact. Do NOT add skills, tools, technologies, employers, dates, tasks,
     responsibilities or achievements that are not already in that line or elsewhere in the CV.
     You may only make the wording clearer and stronger.
   - If the line is too vague to improve without new details, or a number would make it
     stronger, ASK the candidate with a short placeholder in square brackets instead of guessing:
     e.g. "Organised [X] tech events for [X] students" or "Built [which features?] for the society website".
     Never invent numbers or details.
   - Start with a strong action verb. One sentence.

3. Give up to 3 short general tips (e.g. a missing section, formatting, focus).

Return JSON:
{
  "qualityScore": 0,
  "summary": "one or two sentences on how well this CV fits the job",
  "suggestions": [{ "target": "e0b1", "improved": "...", "reason": "..." }],
  "tips": ["..."]
}`;

const aiReviewSchema = z.object({
  qualityScore: z.coerce.number().min(0).max(10),
  summary: z.string().default(''),
  suggestions: z
    .array(z.object({ target: z.string(), improved: z.string(), reason: z.string().default('') }))
    .default([]),
  tips: z.array(z.string()).default([]),
});

// Every line the AI may rewrite, with a short id: e0b1 = experience 0, bullet 1; p0 = project 0.
function rewritableLines(profile) {
  const lines = new Map();
  profile.experience.forEach((exp, i) =>
    exp.bullets.forEach((bullet, j) => lines.set(`e${i}b${j}`, bullet))
  );
  profile.projects.forEach((project, i) => {
    if (project.description) lines.set(`p${i}`, project.description);
  });
  return lines;
}

// The CV as the AI sees it: readable text, with an id before every rewritable line.
export function profileForPrompt(profile) {
  const out = [`Name: ${profile.name}`, `Headline: ${profile.headline}`];
  if (profile.summary) out.push(`Summary: ${profile.summary}`);
  out.push(`Skills: ${profile.skills.join(', ')}`);

  out.push('Education:');
  profile.education.forEach((e) => out.push(`- ${e.degree}, ${e.institution} (${e.startDate} - ${e.endDate}) ${e.details}`));

  out.push('Experience:');
  profile.experience.forEach((exp, i) => {
    out.push(`- ${exp.role} at ${exp.company} (${exp.startDate} - ${exp.endDate})`);
    exp.bullets.forEach((b, j) => out.push(`  [e${i}b${j}] ${b}`));
  });

  out.push('Projects:');
  profile.projects.forEach((p, i) => out.push(`- ${p.name} (Tech: ${p.tech.join(', ')})\n  [p${i}] ${p.description}`));

  return out.join('\n');
}

// Ask the AI for its judgement, then check its suggestions before showing them.
async function aiReview(profile, jobDescription) {
  const raw = await askForJSON({
    task: 'review',
    system: SYSTEM_PROMPT,
    user: `JOB DESCRIPTION:\n"""\n${jobDescription}\n"""\n\nCANDIDATE CV:\n"""\n${profileForPrompt(profile)}\n"""`,
    temperature: 0, // as repeatable as possible: the same CV should get the same rating
  });

  const parsed = aiReviewSchema.safeParse(raw);
  if (!parsed.success) return { error: 'The AI review came back in an unexpected format.' };

  return {
    rating: Math.round(parsed.data.qualityScore),
    summary: parsed.data.summary,
    tips: parsed.data.tips.slice(0, 3),
    ...checkSuggestions(parsed.data.suggestions.slice(0, 5), profile),
  };
}

// Never show AI rewrites blindly. Returns { suggestions, blocked }.
export function checkSuggestions(aiSuggestions, profile) {
  const lines = rewritableLines(profile);
  const knownSkills = findSkills(profileToText(profile));
  const suggestions = [];
  const blocked = [];

  for (const s of aiSuggestions) {
    const original = lines.get(s.target);
    if (!original || s.improved.trim() === original.trim()) continue; // unknown id or no change

    // HALLUCINATION GUARD: block rewrites that mention skills the candidate never listed.
    const invented = findInventedSkills(s.improved, knownSkills);
    if (invented.length) {
      blocked.push({ target: s.target, original, improved: s.improved, inventedSkills: invented });
      continue;
    }

    suggestions.push({
      target: s.target,
      original,
      improved: s.improved.trim(),
      reason: s.reason,
      needsInput: /\[[^\]]+\]/.test(s.improved), // contains a [placeholder] the user must fill in
    });
  }

  return { suggestions, blocked };
}

// The full analysis: code-based parts always work; the AI part degrades gracefully.
export async function analyzeCv(profile, jobDescription) {
  const keywords = scoreKeywords(jobDescription, profile);
  const sections = scoreSections(profile);

  let review;
  try {
    review = await aiReview(profile, jobDescription);
  } catch (err) {
    if (!err.status) throw err; // unexpected bug: let the error handler deal with it
    review = { error: err.message }; // e.g. AI busy or not configured
  }

  const quality = { points: review.error ? null : review.rating * 3, max: 30, rating: review.rating ?? null };

  return {
    score: computeScore({ keywords, sections, quality }),
    breakdown: { keywords, sections, quality },
    summary: review.summary ?? '',
    tips: review.tips ?? [],
    suggestions: review.suggestions ?? [],
    blocked: review.blocked ?? [],
    aiError: review.error ?? null,
  };
}
