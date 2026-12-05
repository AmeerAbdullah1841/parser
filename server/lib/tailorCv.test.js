// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTailoredCv } from './tailorCv.js';

const hamza = JSON.parse(
  readFileSync(new URL('../../samples/profiles/hamza-raza-average.json', import.meta.url), 'utf8')
);

// What a misbehaving AI might send back.
const sneakyAi = {
  headline: 'Frontend Developer | React',
  summary: 'Junior web developer with React and Docker experience.', // Docker is invented
  skills: ['React', 'TypeScript', 'javascript', 'React', 'Git'], // TypeScript is invented
  experience: [
    {
      index: 0,
      bullets: [
        { id: 'e0b2', text: 'Collaborated with designers to update React UI components' },
        { id: 'e0b0', text: 'Built client landing pages with React and Next.js' }, // Next.js invented
        { id: 'e9b9', text: 'Led a team of 10' }, // doesn't exist
      ],
    },
  ],
  projects: [{ index: 1, description: 'Weather dashboard using a public API' }, { index: 7, description: 'x' }],
};

test('only keeps skills the candidate listed, in the AI order, without duplicates', () => {
  const { content, warnings } = buildTailoredCv(hamza, sneakyAi);
  assert.deepEqual(content.skills, ['React', 'JavaScript', 'Git']);
  assert.ok(warnings.some((w) => w.where === 'skills' && w.inventedSkills.includes('TypeScript')));
});

test('reverts lines that invent skills, and ignores unknown ids', () => {
  const { content, warnings } = buildTailoredCv(hamza, sneakyAi);
  assert.deepEqual(content.experience[0].bullets, [
    'Collaborated with designers to update React UI components',
    'Built landing pages for client websites using React', // original kept: Next.js was invented
  ]);
  assert.equal(content.summary, ''); // Docker was invented
  assert.ok(warnings.some((w) => w.where === 'e0b0'));
  assert.ok(warnings.some((w) => w.where === 'summary'));
});

test('facts always come from the profile, never the AI', () => {
  const { content } = buildTailoredCv(hamza, sneakyAi);
  assert.equal(content.name, hamza.name);
  assert.deepEqual(content.contact, hamza.contact);
  assert.deepEqual(content.education, hamza.education);
  assert.equal(content.experience[0].company, 'Bright Pixel Studio');
  assert.equal(content.experience[0].startDate, 'Jul 2024');
});

test('projects are selected and ordered by the AI; unknown indexes are ignored', () => {
  const { content } = buildTailoredCv(hamza, sneakyAi);
  assert.equal(content.projects.length, 1);
  assert.equal(content.projects[0].name, 'Weather Dashboard');
});

test('falls back to the profile when the AI returns nothing useful', () => {
  const { content } = buildTailoredCv(hamza, { headline: '', summary: '', skills: [], experience: [], projects: [] });
  assert.deepEqual(content.skills, hamza.skills);
  assert.deepEqual(content.projects, hamza.projects);
  assert.equal(content.headline, hamza.headline);
});
