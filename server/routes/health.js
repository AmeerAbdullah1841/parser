import { Router } from 'express';

const router = Router();

// GET /api/health — quick check that the API is up.
router.get('/', (req, res) => {
  res.json({ ok: true, service: 'cv-parser-api', time: new Date().toISOString() });
});

export default router;
