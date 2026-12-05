// Create an error the central error handler will send to the client as-is.
// Example: throw httpError(401, 'Please log in');
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Check request data against a zod schema; respond 400 with a readable message if invalid.
export function validate(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join('.');
    throw httpError(400, field ? `${field}: ${issue.message}` : issue.message);
  }
  return result.data;
}
