// In-memory Bearer token holder (never persisted to localStorage or sessionStorage)
let inMemoryToken = null;

export function setApiAuthToken(token) {
  inMemoryToken = token;
}

export function getApiAuthToken() {
  return inMemoryToken;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = 'Request failed.';
    try {
      const errBody = await response.json();
      if (typeof errBody?.message === 'string') {
        message = errBody.message;
      }
    } catch {
      // Ignore JSON parse errors on error bodies
    }
    throw new ApiError(message, response.status);
  }

  return await response.json();
}

export async function apiDownloadBlob(path) {
  const headers = new Headers();
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  const response = await fetch(`/api${path}`, { headers });
  if (!response.ok) {
    throw new ApiError('Failed to download file.', response.status);
  }
  return await response.blob();
}
