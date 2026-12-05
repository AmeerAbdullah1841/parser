import Groq from 'groq-sdk';
import { httpError } from './httpError.js';

let client = null;

// Created on first use, so the app still starts when GROQ_API_KEY isn't set yet.
function groq() {
  if (!process.env.GROQ_API_KEY) throw httpError(503, 'AI is not configured (GROQ_API_KEY is missing)');
  if (!process.env.GROQ_MODEL) throw httpError(503, 'AI is not configured (GROQ_MODEL is missing)');
  client ??= new Groq({ apiKey: process.env.GROQ_API_KEY, timeout: 30_000 });
  return client;
}

// Automated tests use a fake AI (free, fast, same answer every time). Never in production.
const useMock = process.env.GROQ_MOCK === '1' && process.env.NODE_ENV !== 'production';

// Ask the model for a JSON object. Returns the parsed object.
// `task` ('parse' | 'review' | 'tailor') only matters to the fake AI used in tests.
// The API key stays on the server: the browser only ever talks to our API.
export async function askForJSON({ task, system, user, temperature = 0.2 }) {
  if (useMock) return (await import('./groqMock.js')).mockAnswer(task);

  const ai = groq(); // throws a clear error if not configured
  let completion;
  try {
    completion = await ai.chat.completions.create({
      model: process.env.GROQ_MODEL,
      temperature, // low = consistent, factual answers
      response_format: { type: 'json_object' }, // JSON mode: the reply is always valid JSON
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
  } catch (err) {
    if (err.status) console.error('Groq error', err.status, err.message);
    if (err.status === 429) throw httpError(429, 'The AI is busy right now. Please try again in a few seconds.');
    if (err.status) throw httpError(502, 'The AI service returned an error. Please try again.');
    throw err;
  }

  try {
    return JSON.parse(completion.choices[0].message.content);
  } catch {
    throw httpError(502, 'The AI returned an unreadable answer. Please try again.');
  }
}
