// Local development only. On Vercel, api/index.js serves the app instead.
import app from './app.js';

// No database configured yet? Start a throwaway in-memory MongoDB so the app still runs.
if (!process.env.MONGODB_URI) {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('cvparser');
  console.log('No MONGODB_URI set: using an in-memory database (data is lost on restart).');
}

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`API ready on http://localhost:${PORT}`);
});
