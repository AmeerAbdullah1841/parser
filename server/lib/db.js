import mongoose from 'mongoose';

// On Vercel the same function instance is reused between requests,
// so we connect once and reuse the connection instead of reconnecting every time.
let connection = null;

export function connectDB() {
  if (!connection) {
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');

    connection = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
      .catch((err) => {
        connection = null; // allow the next request to retry
        throw err;
      });
  }
  return connection;
}
