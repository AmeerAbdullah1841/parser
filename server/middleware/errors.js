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

  // Errors we created on purpose (httpError) have a status and a safe, friendly message.
  // Anything else is unexpected: log it, and don't leak internal details to the client.
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' });
}
