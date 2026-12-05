import { Router } from 'express';
import Profile from '../models/Profile.js';
import { validate } from '../lib/httpError.js';
import { profileSchema } from '../lib/profileSchema.js';

const router = Router();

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
