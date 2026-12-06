import mongoose from 'mongoose';
import { httpError } from './httpError.js';

// On Vercel the same function instance is reused between requests,
// so we connect once and reuse the connection instead of reconnecting every time.
let connection = null;

export function connectDB() {
  if (!process.env.MONGODB_URI) {
    throw httpError(503, 'The database is not configured (MONGODB_URI is missing).');
  }

  connection ??= mongoose
    // dbName: Atlas connection strings often don't name a database, which would mean "test".
    .connect(process.env.MONGODB_URI, { dbName: 'cvparser', serverSelectionTimeoutMS: 5000 })
    .catch((err) => {
      connection = null; // allow the next request to retry
      console.error('MongoDB connection failed:', err.message);
      throw httpError(503, 'Could not connect to the database. Please try again shortly.');
    });

  return connection;
}
