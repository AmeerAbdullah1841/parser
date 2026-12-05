import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '../models/User.js';
import { setAuthCookie, clearAuthCookie, getUserId, requireAuth } from '../lib/auth.js';
import { httpError, validate } from '../lib/httpError.js';

const router = Router();

// bcrypt only uses the first 72 bytes of a password, so cap it there.
const password = z.string().min(8, 'must be at least 8 characters').max(72, 'is too long');

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email('enter a valid email address'),
  password,
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'is required'),
  newPassword: password,
});

const publicUser = (user) => ({ id: user._id, email: user.email });

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  const { email, password } = validate(credentialsSchema, req.body);

  if (await User.exists({ email })) throw httpError(409, 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, passwordHash });

  setAuthCookie(res, user._id);
  res.status(201).json({ user: publicUser(user) });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = validate(credentialsSchema, req.body);

  const user = await User.findOne({ email });
  const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));
  // Same message either way, so attackers can't discover which emails are registered.
  if (!passwordOk) throw httpError(401, 'Email or password is incorrect');

  setAuthCookie(res, user._id);
  res.json({ user: publicUser(user) });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

// GET /api/auth/me: who is logged in? Returns { user: null } for visitors.
router.get('/me', async (req, res) => {
  const userId = getUserId(req);
  const user = userId ? await User.findById(userId) : null;
  res.json({ user: user ? publicUser(user) : null });
});

// POST /api/auth/change-password
router.post('/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = validate(changePasswordSchema, req.body);

  const user = await User.findById(req.userId);
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw httpError(400, 'Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ ok: true });
});

export default router;
