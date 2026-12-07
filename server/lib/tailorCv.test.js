// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTailoredCv } from './tailorCv.js';

const hamza = JSON.parse(
  readFileSync(new URL('../../samples/profiles/hamza-raza-average.json', import.meta.url), 'utf8')
);

// What the AI might send back for a job that asks for TypeScript and Docker.
const aiAnswer = {
  headline: 'Frontend Developer | React',
  summary: 'Web developer building React apps with TypeScript.',
  skills: ['React', 'TypeScript', ' JavaScript', 'React', 'Docker'],
  experience: [
    {
      index: 0,
      role: 'Frontend Developer',
      bullets: [
        'Built client landing pages with React and TypeScript',
        'Containerised the Express API with Docker for consistent deployments',
        '  ',
      ],
    },
    { index: 9, bullets: ['A job that does not exist'] },
  ],
  projects: [{ index: 1, description: 'Weather dashboard in TypeScript using a public API' }, { index: 7, description: 'x' }],
};

test('uses the AI skills, headline, summary, job titles and bullets', () => {
  const { content } = buildTailoredCv(hamza, aiAnswer);
  assert.equal(content.experience[0].role, 'Frontend Developer');
  assert.deepEqual(content.skills, ['React', 'TypeScript', 'JavaScript', 'Docker']);
  assert.equal(content.headline, 'Frontend Developer | React');
  assert.equal(content.summary, 'Web developer building React apps with TypeScript.');
  assert.deepEqual(content.experience[0].bullets, [
    'Built client landing pages with React and TypeScript',
    'Containerised the Express API with Docker for consistent deployments',
  ]);
});

test('lists the skills the tailored CV adds, so the user can review them', () => {
  const { addedSkills } = buildTailoredCv(hamza, aiAnswer);
  assert.deepEqual(addedSkills.sort(), ['Docker', 'TypeScript']);
});

test('facts always come from the profile, never the AI', () => {
  const { content } = buildTailoredCv(hamza, aiAnswer);
  assert.equal(content.name, hamza.name);
  assert.deepEqual(content.contact, hamza.contact);
  assert.deepEqual(content.education, hamza.education);
  assert.equal(content.experience.length, hamza.experience.length);
  assert.equal(content.experience[0].company, 'Bright Pixel Studio');
  assert.equal(content.experience[0].startDate, 'Jul 2024');
});

test('projects are selected and ordered by the AI; unknown indexes are ignored', () => {
  const { content } = buildTailoredCv(hamza, aiAnswer);
  assert.equal(content.projects.length, 1);
  assert.equal(content.projects[0].name, 'Weather Dashboard');
});

test('falls back to the profile when the AI returns nothing useful', () => {
  const { content, addedSkills } = buildTailoredCv(hamza, { headline: '', summary: '', skills: [], experience: [], projects: [] });
  assert.deepEqual(content.skills, hamza.skills);
  assert.deepEqual(content.experience, hamza.experience); // job titles and bullets unchanged
  assert.deepEqual(content.projects, hamza.projects);
  assert.equal(content.headline, hamza.headline);
  assert.deepEqual(addedSkills, []);
});

test('over-long AI output is trimmed instead of failing', () => {
  const long = 'x'.repeat(900);
  const { content } = buildTailoredCv(hamza, { ...aiAnswer, summary: long + long, experience: [{ index: 0, bullets: [long] }] });
  assert.equal(content.summary.length, 1000);
  assert.equal(content.experience[0].bullets[0].length, 500);
});
