import { askForJSON } from './groq.js';
import { profileSchema } from './profileSchema.js';
import { httpError } from './httpError.js';

const MAX_CV_CHARS = 15_000; // a long CV is ~6,000 characters; this keeps requests small

const SYSTEM_PROMPT = `You are a precise CV parser. Extract information from the CV text into JSON.

Rules:
- Copy facts exactly as written. Never invent, guess or improve anything.
- If a field is not in the CV, use an empty string "" or an empty array [].
- Dates: keep the CV's wording (e.g. "Sep 2022", "2024", "Present").
- skills: individual skills only (e.g. "React", "SQL"), no sentences.
- experience.bullets: one achievement or responsibility per item, as written.

Return exactly this JSON shape:
{
  "name": "", "headline": "",
  "contact": { "email": "", "phone": "", "location": "", "links": [] },
  "skills": [],
  "education": [{ "institution": "", "degree": "", "startDate": "", "endDate": "", "details": "" }],
  "experience": [{ "company": "", "role": "", "startDate": "", "endDate": "", "bullets": [] }],
  "projects": [{ "name": "", "description": "", "tech": [], "link": "" }]
}`;

// Text from a CV → a validated profile object (not saved; the user reviews it first).
export async function parseCv(cvText) {
  const raw = await askForJSON({
    task: 'parse',
    system: SYSTEM_PROMPT,
    user: `CV text:\n"""\n${cvText.slice(0, MAX_CV_CHARS)}\n"""`,
  });

  // Never trust AI output blindly: validate it against the same schema as manual edits.
  const result = profileSchema.safeParse(removeNulls(raw));
  if (!result.success) {
    console.error('AI output failed validation', result.error.issues.slice(0, 3));
    throw httpError(502, 'The AI returned data in an unexpected format. Please try again.');
  }
  return result.data;
}

// Models sometimes use null for "missing"; our schema expects the field to be left out instead.
function removeNulls(value) {
  if (Array.isArray(value)) return value.filter((v) => v !== null).map(removeNulls);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== null)
        .map(([k, v]) => [k, removeNulls(v)])
    );
  }
  return value;
}
