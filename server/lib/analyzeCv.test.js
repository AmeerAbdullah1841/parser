// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkSuggestions } from './analyzeCv.js';

const ayesha = JSON.parse(
  readFileSync(new URL('../../samples/profiles/ayesha-khan-weak.json', import.meta.url), 'utf8')
);

test('hallucination guard blocks rewrites that add skills the candidate never listed', () => {
  const { suggestions, blocked } = checkSuggestions(
    [
      // OK: same facts, better wording, uses a skill she has (JavaScript)
      { target: 'e0b1', improved: 'Updated the society website pages using HTML, CSS and JavaScript', reason: '' },
      // BLOCKED: she never mentioned React or Docker
      { target: 'e0b0', improved: 'Organised [X] events and built a React sign-up app deployed with Docker', reason: '' },
    ],
    ayesha
  );

  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].original, 'Worked on the society website');
  assert.equal(blocked.length, 1);
  assert.deepEqual(blocked[0].inventedSkills.sort(), ['Docker', 'React']);
});

test('ignores unknown targets and unchanged lines; flags placeholders', () => {
  const { suggestions } = checkSuggestions(
    [
      { target: 'e9b9', improved: 'Something', reason: '' }, // doesn't exist
      { target: 'p0', improved: 'Made a todo app.', reason: '' }, // no change
      { target: 'e0b0', improved: 'Coordinated [X] society events for [X] students', reason: '' },
    ],
    ayesha
  );

  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].target, 'e0b0');
  assert.equal(suggestions[0].needsInput, true);
});

test('soft-skill words do not trigger the guard', () => {
  const { suggestions, blocked } = checkSuggestions(
    [{ target: 'e0b0', improved: 'Coordinated event logistics and participant communication', reason: '' }],
    ayesha
  );
  assert.equal(suggestions.length, 1);
  assert.equal(blocked.length, 0);
});
