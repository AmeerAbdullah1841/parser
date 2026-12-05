import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import { httpError } from './httpError.js';

// Turn an uploaded PDF or DOCX (as a Buffer) into plain text.
// Both libraries run locally (no API call). Only the extracted text is later sent to the AI.
export async function extractText(buffer, kind) {
  let text = '';

  try {
    if (kind === 'pdf') {
      const parser = new PDFParse({ data: buffer });
      try {
        text = (await parser.getText()).text;
      } finally {
        await parser.destroy(); // free memory, which matters in serverless functions
      }
    } else if (kind === 'docx') {
      text = (await mammoth.extractRawText({ buffer })).value;
    }
  } catch {
    throw httpError(422, 'Could not read this file. It may be damaged or password-protected.');
  }

  // Tidy up whitespace: collapse spaces, drop page markers and extra blank lines.
  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/^-- \d+ of \d+ --$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
