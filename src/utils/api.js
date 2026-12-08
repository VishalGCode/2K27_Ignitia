const API_BASE = import.meta.env.VITE_API_URL || '';

/**
 * Sends a JSON request to the Ignitia backend API and throws a readable Error on failure.
 */
export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error('Unable to reach the Ignitia backend server. Run `npm run dev` or `npm run server`.');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }

  return data;
}
