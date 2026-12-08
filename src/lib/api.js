// In-memory Bearer token holders (never persisted to localStorage or sessionStorage)
let inMemoryToken = null;
let inMemoryAdminToken = null;

export function setApiAuthToken(token) {
  inMemoryToken = token;
}

export function getApiAuthToken() {
  return inMemoryToken;
}

export function setAdminAuthToken(token) {
  inMemoryAdminToken = token;
}

export function getAdminAuthToken() {
  return inMemoryAdminToken;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function performRequest(path, options = {}, token = null) {
  const headers = new Headers(options.headers);
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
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

export async function apiRequest(path, options = {}) {
  return await performRequest(path, options, inMemoryToken);
}

export async function adminRequest(path, options = {}) {
  return await performRequest(path, options, inMemoryAdminToken);
}

export async function adminDownloadBlob(path) {
  const headers = new Headers();
  if (inMemoryAdminToken) {
    headers.set('Authorization', `Bearer ${inMemoryAdminToken}`);
  }
  const response = await fetch(`/api${path}`, { headers });
  if (!response.ok) {
    let message = 'Failed to download file.';
    try {
      const errBody = await response.json();
      if (typeof errBody?.message === 'string') message = errBody.message;
    } catch {
      // Ignore JSON parse errors
    }
    throw new ApiError(message, response.status);
  }
  return await response.blob();
}
