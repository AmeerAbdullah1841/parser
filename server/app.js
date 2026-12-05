import express from 'express';
import healthRoutes from './routes/health.js';
import { notFound, errorHandler } from './middleware/errors.js';

const app = express();

app.use(express.json({ limit: '1mb' }));

// Route groups — one file per feature (auth, profile, cv will be added here).
app.use('/api/health', healthRoutes);

// Anything else under /api is a 404; errors get one consistent JSON shape.
app.use('/api', notFound);
app.use(errorHandler);

export default app;
