import { z } from 'zod';
import { askForJSON } from './groq.js';
import { profileForPrompt } from './analyzeCv.js';
import { findSkills, findInventedSkills, profileToText } from './ats.js';
import { contentSchema } from './profileSchema.js';
import { httpError } from './httpError.js';

const SYSTEM_PROMPT = `You tailor a candidate's CV to one specific job.

You may ONLY reorder, select and rephrase what is already in the CV:
- Put the most job-relevant skills, bullets and projects first.
- Rephrase lines to use the job's wording where the CV already shows that skill or activity.
- You may leave out skills, bullets or projects that are irrelevant to this job.
- NEVER add skills, tools, employers, dates, numbers, tasks, features or achievements that are not in the CV.
  Do not describe what was built in more detail than the CV does. A skill the job wants but the CV
  doesn't show must NOT appear anywhere: our checker will reject the line.
- No placeholders, no brackets. If a line can't be improved honestly, keep it as it is.

Lines have ids: [e0b1] = experience 0, bullet 1; [p0] = project 0.

Return JSON:
{
  "headline": "short professional title for this application, true to the CV",
  "summary": "2-3 sentence professional summary using only facts from the CV",
  "skills": ["only skills listed in the CV, most relevant first"],
  "experience": [{ "index": 0, "bullets": [{ "id": "e0b1", "text": "rephrased bullet" }] }],
  "projects": [{ "index": 0, "description": "rephrased description" }]
}`;

const aiTailorSchema = z.object({
  headline: z.string().default(''),
  summary: z.string().default(''),
  skills: z.array(z.string()).default([]),
  experience: z
    .array(z.object({ index: z.coerce.number(), bullets: z.array(z.object({ id: z.string(), text: z.string() })) }))
    .default([]),
  projects: z.array(z.object({ index: z.coerce.number(), description: z.string().default('') })).default([]),
});

// Profile + job description → a tailored CV (same shape as a profile, plus a summary).
export async function tailorCv(profile, jobDescription) {
  const raw = await askForJSON({
    task: 'tailor',
    system: SYSTEM_PROMPT,
    user: `JOB DESCRIPTION:\n"""\n${jobDescription}\n"""\n\nCANDIDATE CV:\n"""\n${profileForPrompt(profile)}\n"""`,
    temperature: 0,
  });

  const parsed = aiTailorSchema.safeParse(raw);
  if (!parsed.success) throw httpError(502, 'The AI returned data in an unexpected format. Please try again.');

  return buildTailoredCv(profile, parsed.data);
}

// Build the tailored CV from the AI's answer, checking everything.
// Facts (name, contact, employers, dates, education) are copied from the profile, never from the AI.
// Any AI text that mentions a skill the candidate never listed is replaced by the original line.
// Returns { content, warnings }.
export function buildTailoredCv(profile, ai) {
  const knownSkills = findSkills(profileToText(profile));
  const warnings = [];

  function checked(text, original, where) {
    const invented = findInventedSkills(text, knownSkills);
    if (!invented.length) return text.trim();
    warnings.push({ where, text, inventedSkills: invented });
    return original;
  }

  // Skills: keep only ones the profile actually lists, in the AI's order.
  const listed = new Map(profile.skills.map((s) => [s.toLowerCase(), s]));
  const skills = unique(ai.skills.map((s) => listed.get(s.trim().toLowerCase())).filter(Boolean));
  const droppedSkills = ai.skills.filter((s) => !listed.has(s.trim().toLowerCase()));
  if (droppedSkills.length) warnings.push({ where: 'skills', text: droppedSkills.join(', '), inventedSkills: droppedSkills });

  // Experience: every job stays, in its original order; only bullet order and wording change.
  const experience = profile.experience.map((job, i) => {
    const aiJob = ai.experience.find((e) => e.index === i);
    if (!aiJob) return job;
    const bullets = [];
    const used = new Set();
    for (const b of aiJob.bullets) {
      const match = b.id.match(/^e(\d+)b(\d+)$/);
      if (!match || Number(match[1]) !== i || used.has(b.id)) continue;
      const original = job.bullets[Number(match[2])];
      if (original === undefined) continue;
      used.add(b.id);
      bullets.push(checked(b.text, original, b.id));
    }
    return { ...job, bullets: bullets.length ? bullets : job.bullets };
  });

  // Projects: the AI picks and orders them; descriptions are checked.
  const projectIndexes = unique(ai.projects.map((p) => p.index)).filter((i) => profile.projects[i]);
  const projects = projectIndexes.map((i) => {
    const original = profile.projects[i];
    const aiProject = ai.projects.find((p) => p.index === i);
    const description = aiProject.description
      ? checked(aiProject.description, original.description, `p${i}`)
      : original.description;
    return { ...original, description };
  });

  const content = contentSchema.parse({
    ...profile,
    headline: checked(ai.headline, profile.headline, 'headline') || profile.headline,
    summary: checked(ai.summary, '', 'summary'),
    skills: skills.length ? skills : profile.skills,
    experience,
    projects: projects.length ? projects : profile.projects,
  });

  return { content, warnings };
}

const unique = (items) => [...new Set(items)];
