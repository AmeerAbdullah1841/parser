import { Router } from 'express';
import { z } from 'zod';
import Profile from '../models/Profile.js';
import { validate } from '../lib/httpError.js';

const router = Router();

// ---- Validation schema (also used to shape every response) ----
const text = (max = 200) => z.string().trim().max(max).default('');

// A list of short strings: trims each entry and drops empty ones.
const list = (maxItems, maxLength = 300) =>
  z
    .array(z.string().max(maxLength))
    .max(maxItems)
    .default([])
    .transform((items) => items.map((s) => s.trim()).filter(Boolean));

const profileSchema = z.object({
  name: text(),
  headline: text(),
  contact: z
    .object({ email: text(), phone: text(), location: text(), links: list(10) })
    .default({ email: '', phone: '', location: '', links: [] }),
  skills: list(100, 60),
  education: z
    .array(
      z.object({
        institution: text(),
        degree: text(),
        startDate: text(40),
        endDate: text(40),
        details: text(2000),
      })
    )
    .max(20)
    .default([]),
  experience: z
    .array(
      z.object({
        company: text(),
        role: text(),
        startDate: text(40),
        endDate: text(40),
        bullets: list(20, 500),
      })
    )
    .max(30)
    .default([]),
  projects: z
    .array(z.object({ name: text(), description: text(2000), tech: list(30, 60), link: text() }))
    .max(30)
    .default([]),
});

// Every query below is scoped to req.userId (set by requireAuth),
// so users can only ever read or change their own profile.

// GET /api/profile
router.get('/', async (req, res) => {
  const doc = await Profile.findOne({ userId: req.userId }).lean();
  // Parsing strips internal fields (_id, userId…) and fills in defaults for a new user.
  res.json({ profile: profileSchema.parse(doc ?? {}) });
});

// PUT /api/profile: replace the whole profile
router.put('/', async (req, res) => {
  // Unknown keys (like a userId sent by the client) are stripped by zod.
  const data = validate(profileSchema, req.body);

  const doc = await Profile.findOneAndUpdate(
    { userId: req.userId },
    { ...data, userId: req.userId },
    { upsert: true, returnDocument: 'after', runValidators: true, lean: true }
  );
  res.json({ profile: profileSchema.parse(doc) });
});

export default router;
