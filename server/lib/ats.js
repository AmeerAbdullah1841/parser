// ATS readiness score: the deterministic part.
//
//   50 pts  Keyword coverage      — job-description skills found in the profile (code)
//   20 pts  Section completeness  — contact, skills, education, experience, projects (code)
//   30 pts  Quality               — AI rates the writing 0–10, we multiply by 3
//
// "AI gives judgement, code gives consistency."
import { SKILLS, SOFT_SKILLS } from './skills.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// One regex per skill. The lookarounds stop "java" matching inside "javascript",
// "git" inside "github" and "js" inside "node.js".
const MATCHERS = SKILLS.map((skill) => ({
  name: skill.name,
  regex: new RegExp(
    `(?<![a-z0-9.])(?:${skill.aliases.map(escapeRegex).join('|')})(?![a-z0-9+#])`,
    'gi'
  ),
}));

// Find every known skill in a text. Returns [{ name, start, end }] for each mention.
export function findSkillMentions(text) {
  const mentions = [];
  for (const { name, regex } of MATCHERS) {
    for (const match of text.matchAll(regex)) {
      mentions.push({ name, start: match.index, end: match.index + match[0].length });
    }
  }
  return mentions;
}

// Just the distinct skill names in a text.
export function findSkills(text) {
  return new Set(findSkillMentions(text).map((m) => m.name));
}

// HALLUCINATION GUARD helper: technical skills mentioned in `text` that the candidate never listed.
// Soft skills are ignored: they are ordinary words too ("participant communication").
export function findInventedSkills(text, knownSkills) {
  return [...findSkills(text)].filter((s) => !knownSkills.has(s) && !SOFT_SKILLS.has(s));
}

// Flatten a profile into one block of text, so we can search it.
export function profileToText(profile) {
  return [
    profile.headline,
    profile.summary ?? '', // tailored CVs have a summary; profiles don't
    profile.skills.join(', '),
    ...profile.education.map((e) => `${e.degree} ${e.institution} ${e.details}`),
    ...profile.experience.map((e) => `${e.role} ${e.company} ${e.bullets.join(' ')}`),
    ...profile.projects.map((p) => `${p.name} ${p.description} ${p.tech.join(', ')}`),
  ].join('\n');
}

// 50 pts: what share of the job's skills does the profile mention?
export function scoreKeywords(jobDescription, profile) {
  const jobMentions = findSkillMentions(jobDescription);
  const jobSkills = [...new Set(jobMentions.map((m) => m.name))];
  const profileSkills = findSkills(profileToText(profile));

  const matched = jobSkills.filter((s) => profileSkills.has(s));
  const missing = jobSkills.filter((s) => !profileSkills.has(s));

  // Where each skill appears in the job description, so the UI can highlight it.
  const highlights = removeOverlaps(jobMentions).map((m) => ({
    start: m.start,
    end: m.end,
    skill: m.name,
    found: profileSkills.has(m.name),
  }));

  return {
    points: jobSkills.length ? Math.round((matched.length / jobSkills.length) * 50) : null,
    max: 50,
    matched,
    missing,
    highlights,
  };
}

// 20 pts: does the profile have the sections recruiters (and ATS software) expect?
export function scoreSections(profile) {
  const checks = [
    { label: 'Contact details', ok: Boolean(profile.contact.email || profile.contact.phone) },
    { label: 'At least 3 skills', ok: profile.skills.length >= 3 },
    { label: 'Education', ok: profile.education.length > 0 },
    { label: 'Experience', ok: profile.experience.some((e) => e.bullets.length > 0) },
    { label: 'Projects', ok: profile.projects.length > 0 },
  ];
  const passed = checks.filter((c) => c.ok).length;
  return { points: passed * 4, max: 20, checks };
}

// Combine the three parts into a score out of 100.
// If a part is unavailable (no known skills in the job, or the AI is down),
// the score is scaled from the parts we do have, and the caller is told.
export function computeScore({ keywords, sections, quality }) {
  const parts = [keywords, sections, quality].filter((p) => p.points !== null);
  const earned = parts.reduce((sum, p) => sum + p.points, 0);
  const possible = parts.reduce((sum, p) => sum + p.max, 0);
  return Math.round((earned / possible) * 100);
}

// When two mentions overlap ("React" inside "React Testing Library"), keep the longer one.
function removeOverlaps(mentions) {
  const sorted = [...mentions].sort((a, b) => a.start - b.start || b.end - a.end);
  const kept = [];
  for (const m of sorted) {
    if (!kept.length || m.start >= kept[kept.length - 1].end) kept.push(m);
  }
  return kept;
}
