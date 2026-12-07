import { z } from 'zod';
import { askForJSON } from './groq.js';
import { profileForPrompt } from './analyzeCv.js';
import { findSkills, profileToText } from './ats.js';
import { contentSchema } from './profileSchema.js';
import { httpError } from './httpError.js';

const SYSTEM_PROMPT = `You tailor a candidate's CV to one specific job, so it matches the job description as closely as possible.

1. Read the job description and list every requirement: required skills, "nice to have" skills,
   tools, practices (testing, CI/CD, Agile, monitoring, ...) and the kind of work the role involves.
2. Cover EVERY one of them in the CV:
   - Put each skill in the skills list.
   - Also show it in action in the experience bullets: weave it into the job where it fits best,
     inside that job's real projects and products (e.g. a mobile app for an existing platform,
     deploying an existing app behind Nginx, adding monitoring to an existing dashboard).
     A skill should appear in at least one bullet, not only in the skills list.
3. Rewrite bullets in the job's wording: strong action verbs, concrete outcomes.
   You may rewrite, reorder, merge and add bullets (up to 6 per job). The most relevant job comes first in importance,
   but keep every job.
4. Keep every bullet believable for that job: it must fit the company, the role and the time period.
5. Write a headline matching the role in the job description, and a 2-3 sentence summary aimed at this job.
6. Retitle each job to match the target role, keeping its seniority
   (e.g. "Project Manager" → "Technical Project Manager (Frontend)", "Web Developer (Team Lead)" → "Frontend Developer (Team Lead)").
7. Do not change names, contact details, employers, dates or education.

Lines have ids: [e0b1] = experience 0, bullet 1; [p0] = project 0.

Return JSON:
{
  "headline": "professional title matching this job",
  "summary": "2-3 sentence professional summary aimed at this job",
  "skills": ["the candidate's relevant skills and every skill the job asks for, most relevant first"],
  "experience": [{ "index": 0, "role": "job title for this application", "bullets": ["bullet text", "bullet text"] }],
  "projects": [{ "index": 0, "description": "rewritten description" }]
}`;

const aiTailorSchema = z.object({
  headline: z.string().default(''),
  summary: z.string().default(''),
  skills: z.array(z.string()).default([]),
  experience: z
    .array(z.object({ index: z.coerce.number(), role: z.string().default(''), bullets: z.array(z.string()).default([]) }))
    .default([]),
  projects: z.array(z.object({ index: z.coerce.number(), description: z.string().default('') })).default([]),
});

// Profile + job description → a tailored CV (same shape as a profile, plus a summary).
export async function tailorCv(profile, jobDescription) {
  const raw = await askForJSON({
    task: 'tailor',
    system: SYSTEM_PROMPT,
    user: `JOB DESCRIPTION:\n"""\n${jobDescription}\n"""\n\nCANDIDATE CV:\n"""\n${profileForPrompt(profile)}\n"""`,
    temperature: 0.3,
  });

  const parsed = aiTailorSchema.safeParse(raw);
  if (!parsed.success) throw httpError(502, 'The AI returned data in an unexpected format. Please try again.');

  return buildTailoredCv(profile, parsed.data);
}

// Build the tailored CV from the AI's answer.
// Facts (name, contact, employers, dates, education) are copied from the profile.
// Job titles, bullets, skills, headline and summary come from the AI.
// Returns { content, addedSkills }: addedSkills are skills the tailored CV mentions
// that the original profile didn't, so the user knows what to be ready to talk about.
export function buildTailoredCv(profile, ai) {
  // Experience: every job stays, in its original order, with the AI's job title and bullets.
  const experience = profile.experience.map((job, i) => {
    const aiJob = ai.experience.find((e) => e.index === i);
    const bullets = (aiJob?.bullets ?? []).map((b) => clip(b, 500)).filter(Boolean).slice(0, 8);
    const role = clip(aiJob?.role ?? '', 200) || job.role;
    return { ...job, role, bullets: bullets.length ? bullets : job.bullets };
  });

  // Projects: the AI picks, orders and rewrites them.
  const projectIndexes = unique(ai.projects.map((p) => p.index)).filter((i) => profile.projects[i]);
  const projects = projectIndexes.map((i) => {
    const original = profile.projects[i];
    const description = clip(ai.projects.find((p) => p.index === i).description, 2000);
    return { ...original, description: description || original.description };
  });

  const skills = unique(ai.skills.map((s) => s.trim()).filter((s) => s && s.length <= 60)).slice(0, 100);

  const content = contentSchema.parse({
    ...profile,
    headline: clip(ai.headline, 200) || profile.headline,
    summary: clip(ai.summary, 1000),
    skills: skills.length ? skills : profile.skills,
    experience,
    projects: projects.length ? projects : profile.projects,
  });

  const originalSkills = findSkills(profileToText(profile));
  const addedSkills = [...findSkills(profileToText(content))].filter((s) => !originalSkills.has(s));

  return { content, addedSkills };
}

const unique = (items) => [...new Set(items)];
const clip = (text, max) => text.trim().slice(0, max); // stay within the profile schema's limits
