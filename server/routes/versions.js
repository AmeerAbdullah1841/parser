import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import CvVersion from '../models/CvVersion.js';
import Profile from '../models/Profile.js';
import { tailorCv } from '../lib/tailorCv.js';
import { analyzeCv } from '../lib/analyzeCv.js';
import { contentSchema, profileSchema } from '../lib/profileSchema.js';
import { httpError, validate } from '../lib/httpError.js';

const router = Router();
const MAX_VERSIONS = 20;

const jobDescription = z.string().trim().min(50, 'please paste the full job description (at least 50 characters)').max(8000);
const title = z.string().trim().min(1, 'is required').max(100);
const targetRole = z.string().trim().max(100).default('');

const createSchema = z.object({ title, targetRole, jobDescription });
const updateSchema = z.object({ title, targetRole, content: contentSchema });

// Keep only what the client needs from an analysis (the rewrite suggestions live on the ATS page).
const storedAnalysis = ({ score, breakdown, summary, tips, aiError }) => ({ score, breakdown, summary, tips, aiError });

// Every query includes userId, so users can only ever see and change their own CVs.
async function findOwnVersion(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'CV not found');
  const version = await CvVersion.findOne({ _id: req.params.id, userId: req.userId });
  if (!version) throw httpError(404, 'CV not found');
  return version;
}

// GET /api/versions: list (without the big fields)
router.get('/', async (req, res) => {
  const versions = await CvVersion.find({ userId: req.userId })
    .select('title targetRole atsScore baseScore createdAt updatedAt')
    .sort({ createdAt: 1 })
    .lean();
  res.json({ versions });
});

// POST /api/versions: tailor the profile to a job, score it, save it
router.post('/', async (req, res) => {
  const input = validate(createSchema, req.body);

  if ((await CvVersion.countDocuments({ userId: req.userId })) >= MAX_VERSIONS) {
    throw httpError(400, `You can keep up to ${MAX_VERSIONS} CVs. Delete one to create another.`);
  }

  const doc = await Profile.findOne({ userId: req.userId }).lean();
  const profile = profileSchema.parse(doc ?? {});
  if (!profile.experience.length && !profile.projects.length) {
    throw httpError(400, 'Add some experience or projects to your profile first.');
  }

  const { content, addedSkills } = await tailorCv(profile, input.jobDescription);

  // Score the tailored CV and the original profile against the same job, at the same time.
  const [tailored, base] = await Promise.all([
    analyzeCv(content, input.jobDescription),
    analyzeCv(profile, input.jobDescription),
  ]);

  const version = await CvVersion.create({
    ...input,
    userId: req.userId,
    content,
    addedSkills,
    atsScore: tailored.score,
    baseScore: base.score,
    analysis: storedAnalysis(tailored),
  });
  res.status(201).json({ version });
});

// GET /api/versions/:id
router.get('/:id', async (req, res) => {
  res.json({ version: await findOwnVersion(req) });
});

// PUT /api/versions/:id: save the user's manual edits
router.put('/:id', async (req, res) => {
  const version = await findOwnVersion(req);
  Object.assign(version, validate(updateSchema, req.body));
  version.markModified('content');
  await version.save();
  res.json({ version });
});

// POST /api/versions/:id/rescore: score the current content again (e.g. after edits)
router.post('/:id/rescore', async (req, res) => {
  const version = await findOwnVersion(req);
  const result = await analyzeCv(contentSchema.parse(version.content), version.jobDescription);
  version.atsScore = result.score;
  version.analysis = storedAnalysis(result);
  await version.save();
  res.json({ version });
});

// DELETE /api/versions/:id
router.delete('/:id', async (req, res) => {
  const version = await findOwnVersion(req);
  await version.deleteOne();
  res.json({ ok: true });
});

export default router;
