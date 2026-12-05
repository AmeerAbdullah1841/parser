// Fake AI answers for automated tests (enabled with GROQ_MOCK=1, never in production).
// Shaped like real Groq replies for the sample CV "Ayesha Khan", so the real validation,
// scoring and hallucination-guard code all still run against them.
import { readFileSync } from 'node:fs';

const ayesha = JSON.parse(
  readFileSync(new URL('../../samples/profiles/ayesha-khan-weak.json', import.meta.url), 'utf8')
);

const answers = {
  // CV text → profile
  parse: () => structuredClone(ayesha),

  // Quality rating and rewrites
  review: () => ({
    qualityScore: 3,
    summary: 'Test review: the CV is short and lacks measurable results.',
    suggestions: [
      { target: 'e0b0', improved: 'Organised [X] tech events for the society', reason: 'Shows scale' },
      { target: 'e0b1', improved: 'Updated the society website using HTML, CSS and JavaScript', reason: 'Names the tools' },
      // Mentions React and Docker, which Ayesha never listed: the guard must block this one.
      { target: 'p0', improved: 'Built a todo app with React, deployed with Docker', reason: 'More technical' },
    ],
    tips: ['Add a short professional summary.'],
  }),

  // Tailoring
  tailor: () => ({
    headline: 'Aspiring Frontend Developer',
    summary: 'Computer Science student who built a society website with HTML, CSS and JavaScript.',
    skills: ['JavaScript', 'HTML', 'CSS', 'Figma'], // Figma is invented: must be dropped
    experience: [
      {
        index: 0,
        bullets: [
          { id: 'e0b1', text: 'Built the society website with HTML, CSS and JavaScript' },
          { id: 'e0b0', text: 'Helped run society events' },
        ],
      },
    ],
    projects: [{ index: 0, description: 'Built a todo app.' }],
  }),
};

export function mockAnswer(task) {
  if (!answers[task]) throw new Error(`No mock answer for task "${task}"`);
  return answers[task]();
}
