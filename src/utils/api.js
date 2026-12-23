/**
 * Centralized API client for the LifeAdmin Django REST Framework backend.
 * Automatically attaches `Authorization: Token <token>` when signed in.
 */

export const TOKEN_KEY = 'lifeadmin_auth_token';
export const API_BASE = process.env.REACT_APP_API_URL || '';

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || '';
  } catch (err) {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch (err) {
    // ignore storage error
  }
}

export function clearAuthToken() {
  setAuthToken('');
}

export function authHeaders(extra = {}) {
  const token = getAuthToken();
  return token ? { Authorization: `Token ${token}`, ...extra } : { ...extra };
}

export async function apiRequest(path, { method = 'GET', body, headers = {}, timeoutMs = 12000 } = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const isFormData = body instanceof FormData;
  const finalHeaders = authHeaders({
    ...(isFormData || body === undefined ? {} : { 'Content-Type': 'application/json' }),
    ...headers,
  });

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: finalHeaders,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : null;
    return {
      ok: res.ok && data !== null,
      status: res.status,
      data,
      networkError: false,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      ok: false,
      status: 0,
      data: null,
      networkError: true,
    };
  }
}
