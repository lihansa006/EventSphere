import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../frontend/src/auth/auth.js', () => ({ currentUser: () => ({ token: 'unit-test-token' }) }));

let apiRequest;
let fetchMock;

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.invalid/');
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  ({ apiRequest } = await import('../../frontend/src/api/client.js'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('API client', () => {
  it('aborts a request after five seconds', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation((url, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    }));
    const pending = apiRequest('/v1/events', { method: 'POST' });
    const signal = fetchMock.mock.calls[0][1].signal;
    await vi.advanceTimersByTimeAsync(4999);
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(signal.aborted).toBe(true);
    expect(await pending).toMatchObject({ status: null, error: { message: 'The API request timed out.' } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries GET twice, with backoff and request headers', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(async () => Response.json({}, { status: 503 }));
    const pending = apiRequest('/v1/events');
    await vi.advanceTimersByTimeAsync(249);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(499);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    for (const [url, { headers }] of fetchMock.mock.calls) {
      expect(url).toBe('https://api.example.invalid/v1/events');
      expect(headers.get('Authorization')).toBe('Bearer unit-test-token');
      expect(headers.get('X-Correlation-Id')).toMatch(/^[a-f0-9-]{36}$/);
    }
  });

  it.each(['POST', 'PATCH', 'PUT', 'DELETE', 'HEAD'])('sends %s once even when an idempotency key is provided', async method => {
    fetchMock.mockImplementation(async () => Response.json({}, { status: 503 }));
    expect(await apiRequest('/v1/events', { method, headers: { 'Idempotency-Key': 'key' } })).toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].headers.get('Idempotency-Key')).toBe('key');
  });

  it.each(['header-id', null])('parses errors and honours correlation header %s', async header => {
    const correlationId = header ?? 'body-id';
    const details = { ticketId: 'synthetic-ticket' };
    fetchMock.mockResolvedValue(Response.json({ error: { code: 'SOLD_OUT', message: 'No places', correlationId: 'body-id', details } }, {
      status: 409, headers: header ? { 'X-Correlation-Id': header } : {},
    }));
    expect(await apiRequest('/v1/events')).toEqual({
      status: 409, data: null, correlationId, error: { code: 'SOLD_OUT', message: 'No places', correlationId, details },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['<html>not JSON</html>', '{', 'null', '42'])('safely rejects malformed success payload %s', async body => {
    fetchMock.mockResolvedValue(new Response(body, { status: 200, headers: { 'X-Correlation-Id': 'response-id' } }));
    expect(await apiRequest('/v1/events')).toMatchObject({ status: 200, data: null, correlationId: 'response-id', error: { message: expect.any(String) } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
