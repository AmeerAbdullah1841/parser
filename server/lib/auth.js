import jwt from 'jsonwebtoken';
import { httpError } from './httpError.js';

const COOKIE_NAME = 'token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true, // browser JavaScript can't read it, which protects against token theft via XSS
  sameSite: 'lax', // not sent on cross-site form posts, which protects against CSRF
  secure: process.env.NODE_ENV === 'production', // HTTPS only in production
};

function jwtSecret() {
  if (!process.env.JWT_SECRET) throw httpError(503, 'Login is not configured (JWT_SECRET is missing).');
  return process.env.JWT_SECRET;
}

export function setAuthCookie(res, userId) {
  const token = jwt.sign({ sub: userId.toString() }, jwtSecret(), { expiresIn: '7d' });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SEVEN_DAYS_MS });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

// Returns the logged-in user's id, or null if there is no valid token.
export function getUserId(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  const secret = jwtSecret();
  try {
    return jwt.verify(token, secret).sub;
  } catch {
    return null; // expired or tampered token
  }
}

// Middleware: only let logged-in users through, and put their id on req.userId.
export function requireAuth(req, res, next) {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Please log in' });
  req.userId = userId;
  next();
}
