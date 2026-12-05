// Local development only. On Vercel, api/index.js serves the app instead.
import { mkdirSync } from 'node:fs';
import app from './app.js';

// No MONGODB_URI (e.g. no Atlas yet)? Start a local MongoDB automatically.
//  - default:          data is saved in .data/mongo, so it survives restarts
//  - LOCAL_DB=memory:  throwaway database (used by the browser tests)
if (!process.env.MONGODB_URI) {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const persistent = process.env.LOCAL_DB !== 'memory';
  const dbPath = '.data/mongo';
  if (persistent) mkdirSync(dbPath, { recursive: true });

  const mongo = await MongoMemoryServer.create(
    persistent ? { instance: { dbPath, storageEngine: 'wiredTiger' } } : {}
  );
  process.env.MONGODB_URI = mongo.getUri('cvparser');
  console.log(
    persistent
      ? `No MONGODB_URI set: using a local MongoDB (data saved in ${dbPath}).`
      : 'Using a throwaway in-memory database.'
  );

  // Shut MongoDB down cleanly (e.g. when `node --watch` restarts), keeping the data files.
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => {
      await mongo.stop({ doCleanup: false });
      process.exit(0);
    });
  }
}

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`API ready on http://localhost:${PORT}`);
});
