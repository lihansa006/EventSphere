import { currentUser } from '../auth/auth.js';

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
let lastResponse;
const responseListeners = new Set();

export function subscribeToApiResponses(listener) {
  responseListeners.add(listener);
  listener(lastResponse);
  return () => responseListeners.delete(listener);
}

export function resetApiStatus() {
  lastResponse = undefined;
  for (const listener of responseListeners) listener(lastResponse);
}

function reportResponse(response) {
  lastResponse = response;
  for (const listener of responseListeners) listener(response);
}

async function readResponse(response) {
  let payload;
  try {
    payload = await response.json();
  } catch (cause) {
    if (cause.name === 'AbortError') throw cause;
  }

  const apiError = payload?.error;
  const correlationId = response.headers.get('X-Correlation-Id') ||
    (typeof apiError?.correlationId === 'string' ? apiError.correlationId : null);
  const hasJsonDocument = payload !== null && typeof payload === 'object';
  const message = response.ok ? payload?.message : apiError?.message;
  const shortMessage = typeof message === 'string' ? message : response.statusText;

  let error = null;
  if (!response.ok || (!hasJsonDocument && response.status !== 204)) {
    error = {
      code: typeof apiError?.code === 'string' ? apiError.code : null,
      message: shortMessage || 'The API returned an unexpected response.',
      correlationId,
    };
    if (apiError?.details && typeof apiError.details === 'object') error.details = apiError.details;
  }

  return {
    result: { status: response.status, data: error ? null : payload ?? null, error, correlationId },
    shortMessage,
  };
}

export async function apiRequest(path, { method = 'GET', body, headers } = {}) {
  method = method.toUpperCase();
  const token = currentUser()?.token;
  if (!baseUrl || !token) {
    return {
      status: null, data: null, correlationId: null,
      error: { message: !baseUrl ? 'Set VITE_API_BASE_URL to connect to the API.' : 'Sign in to continue.' },
    };
  }

  // Writes are sent once, even when the caller supplies an idempotency key.
  const retries = method === 'GET' ? 2 : 0;
  for (let attempt = 0; ; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    let result;

    try {
      const requestHeaders = new Headers(headers);
      requestHeaders.set('Authorization', `Bearer ${token}`);
      requestHeaders.set('X-Correlation-Id', crypto.randomUUID());
      requestHeaders.set('Accept', 'application/json');
      if (body !== undefined) requestHeaders.set('Content-Type', 'application/json');

      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: requestHeaders,
        signal: controller.signal,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const { result: received, shortMessage } = await readResponse(response);
      result = received;
      if (currentUser()?.token === token) {
        reportResponse({
          method, path, status: result.status, statusText: response.statusText, correlationId: result.correlationId,
          message: shortMessage, code: result.error?.code, contentType: response.headers.get('Content-Type'),
        });
      }
    } catch {
      result = {
        status: null, data: null, correlationId: null,
        error: { message: controller.signal.aborted ? 'The API request timed out.' : 'Could not reach the API.' },
      };
    } finally {
      clearTimeout(timeout);
    }

    const retryable = result.status === null || result.status === 429 || result.status >= 500;
    if (!retryable || attempt >= retries || currentUser()?.token !== token) return result;
    await new Promise(resolve => setTimeout(resolve, 250 * 2 ** attempt));
    if (currentUser()?.token !== token) return result;
  }
}
