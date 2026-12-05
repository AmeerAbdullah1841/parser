// Vercel serverless entry point.
// vercel.json rewrites every /api/* request here; Express does the routing.
import app from '../server/app.js';

export default app;
