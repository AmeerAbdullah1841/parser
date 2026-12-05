// Small wrapper around fetch: sends/receives JSON and turns API errors into thrown Errors.
// The auth cookie is sent automatically because the API is on the same origin.
// Pass a FormData body to upload files (the browser sets the right headers itself).
export async function api(path, { method = 'GET', body } = {}) {
  const isForm = body instanceof FormData;

  const res = await fetch(path, {
    method,
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body && !isForm ? JSON.stringify(body) : body,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}
