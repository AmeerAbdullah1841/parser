import { Router } from 'express';
import { z } from 'zod';
import Profile from '../models/Profile.js';
import { uploadCv } from '../middleware/upload.js';
import { extractText } from '../lib/extractText.js';
import { parseCv } from '../lib/parseCv.js';
import { analyzeCv } from '../lib/analyzeCv.js';
import { profileSchema } from '../lib/profileSchema.js';
import { httpError, validate } from '../lib/httpError.js';

const router = Router();

// POST /api/cv/parse
// Upload → extract text → AI parse → validate → send back for the user to REVIEW.
// Nothing is saved here: the user confirms (and corrects) the result first.
router.post('/parse', uploadCv, async (req, res) => {
  const text = await extractText(req.file.buffer, req.file.kind);

  // Scanned PDFs are images with no text layer; reading them would need OCR.
  if (text.length < 50) {
    throw httpError(422, 'Could not read any text. Please upload a text-based PDF or DOCX (scanned PDFs are not supported).');
  }

  const profile = await parseCv(text);
  res.json({ profile, characters: text.length });
});

const analyzeSchema = z.object({
  jobDescription: z
    .string()
    .trim()
    .min(50, 'please paste the full job description (at least 50 characters)')
    .max(8000, 'is too long (max 8,000 characters)'),
});

// POST /api/cv/analyze
// Compare the user's saved career profile to a job description.
router.post('/analyze', async (req, res) => {
  const { jobDescription } = validate(analyzeSchema, req.body);

  const doc = await Profile.findOne({ userId: req.userId }).lean();
  const profile = profileSchema.parse(doc ?? {});
  if (!profile.skills.length && !profile.experience.length && !profile.projects.length) {
    throw httpError(400, 'Your profile is empty. Upload a CV or fill in your profile first.');
  }

  res.json({ jobDescription, ...(await analyzeCv(profile, jobDescription)) });
});

export default router;
