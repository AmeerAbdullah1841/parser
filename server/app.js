import express from 'express';
import cookieParser from 'cookie-parser';
import { connectDB } from './lib/db.js';
import { requireAuth } from './lib/auth.js';
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import cvRoutes from './routes/cv.js';
import versionRoutes from './routes/versions.js';
import { notFound, errorHandler } from './middleware/errors.js';

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.use('/api/health', healthRoutes);

// Everything below needs the database.
app.use('/api', async (req, res, next) => {
  await connectDB();
  next();
});

// Route groups: one file per feature.
app.use('/api/auth', authRoutes);
app.use('/api/profile', requireAuth, profileRoutes);
app.use('/api/cv', requireAuth, cvRoutes);
app.use('/api/versions', requireAuth, versionRoutes);

// Anything else under /api is a 404; errors get one consistent JSON shape.
app.use('/api', notFound);
app.use(errorHandler);

export default app;
