// Unknown API route.
export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
}

// Central error handler. Express 5 forwards errors from async routes here automatically.
// Throw an error with a `status` (e.g. 400, 401) to send its message to the client;
// anything else is logged and hidden behind a generic message.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // MongoDB unique-index violation (e.g. two signups with the same email at once).
  if (err.code === 11000) return res.status(409).json({ error: 'That record already exists' });

  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : err.message });
}
