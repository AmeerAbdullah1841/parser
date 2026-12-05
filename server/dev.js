// Local development only. On Vercel, api/index.js serves the app instead.
import app from './app.js';

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`API ready on http://localhost:${PORT}`);
});
