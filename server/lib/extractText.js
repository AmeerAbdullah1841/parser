import mammoth from 'mammoth';
import { httpError } from './httpError.js';

const MAX_PAGES = 10; // a CV is 1–3 pages; refuse huge PDFs instead of processing them

// Turn an uploaded PDF or DOCX (as a Buffer) into plain text.
// Both libraries run locally (no API call). Only the extracted text is later sent to the AI.
export async function extractText(buffer, kind) {
  let text = '';

  try {
    text = kind === 'pdf' ? await pdfToText(buffer) : (await mammoth.extractRawText({ buffer })).value;
  } catch (err) {
    if (err.status) throw err;
    throw httpError(422, 'Could not read this file. It may be damaged or password-protected.');
  }

  // Tidy up whitespace: collapse spaces and extra blank lines.
  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function pdfToText(buffer) {
  // unpdf is a serverless build of pdf.js: no native packages, so it runs on Vercel.
  // Loaded only when a PDF arrives, so a problem here can never take down the rest of the API.
  const { getDocumentProxy, extractText: extractPdfText } = await import('unpdf');

  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  if (pdf.numPages > MAX_PAGES) {
    throw httpError(422, `This PDF has ${pdf.numPages} pages. A CV should be at most ${MAX_PAGES}.`);
  }

  const { text } = await extractPdfText(pdf, { mergePages: true });
  return text;
}
