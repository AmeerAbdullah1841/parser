// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findSkills, scoreKeywords, scoreSections, computeScore } from './ats.js';

const load = (name) =>
  JSON.parse(readFileSync(new URL(`../../samples/${name}`, import.meta.url), 'utf8'));
const job = readFileSync(new URL('../../samples/job-frontend-intern.txt', import.meta.url), 'utf8');
const weak = load('profiles/ayesha-khan-weak.json');
const average = load('profiles/hamza-raza-average.json');
const strong = load('profiles/sara-ahmed-strong.json');

test('matches whole skills only', () => {
  assert.deepEqual([...findSkills('JavaScript and GitHub')].sort(), ['GitHub', 'JavaScript']);
  assert.ok(!findSkills('javascript').has('Java'), 'java inside javascript');
  assert.ok(!findSkills('github').has('Git'), 'git inside github');
  assert.ok(!findSkills('Node.js').has('JavaScript'), 'js inside node.js');
  assert.ok(findSkills('C++ and C#').has('C++'));
  assert.ok(findSkills('C++ and C#').has('C#'));
});

test('finds skills in the sample job description', () => {
  const skills = findSkills(job);
  for (const s of ['React', 'TypeScript', 'Figma', 'REST APIs', 'Jest', 'Git', 'GitHub', 'Accessibility']) {
    assert.ok(skills.has(s), `expected ${s}`);
  }
});

test('stronger CVs cover more keywords', () => {
  const [w, a, s] = [weak, average, strong].map((p) => scoreKeywords(job, p).points);
  assert.ok(w < a && a < s, `expected ${w} < ${a} < ${s}`);
});

test('highlights never overlap and point at the right text', () => {
  const { highlights } = scoreKeywords(job, strong);
  for (let i = 1; i < highlights.length; i++) assert.ok(highlights[i].start >= highlights[i - 1].end);
  const rtl = scoreKeywords('Experience with React Testing Library', strong).highlights;
  assert.equal(rtl.length, 1);
  assert.equal(rtl[0].skill, 'React Testing Library');
});

test('section completeness', () => {
  assert.equal(scoreSections(strong).points, 20);
  const empty = { ...weak, projects: [], experience: [] };
  assert.equal(scoreSections(empty).points, 12);
});

test('score scales when a part is unavailable', () => {
  const sections = { points: 20, max: 20 };
  assert.equal(computeScore({ keywords: { points: 25, max: 50 }, sections, quality: { points: 15, max: 30 } }), 60);
  // AI unavailable: 45 of the 70 possible points
  assert.equal(computeScore({ keywords: { points: 25, max: 50 }, sections, quality: { points: null, max: 30 } }), 64);
});

test('same input always gives the same keyword score', () => {
  assert.deepEqual(scoreKeywords(job, average), scoreKeywords(job, average));
});
