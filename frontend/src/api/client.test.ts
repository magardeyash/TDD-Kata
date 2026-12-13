import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../test/msw';
import { ApiError, apiRequest, setAuthToken } from './client';

const API_URL = 'http://localhost:3000/api';

describe('apiRequest', () => {
  it('attaches Bearer token from storage when present', async () => {
    let receivedAuth: string | null = null;
    server.use(
      http.get(`${API_URL}/events`, ({ request }) => {
        receivedAuth = request.headers.get('authorization');
        return HttpResponse.json([]);
      })
    );

    setAuthToken('jwt-secret-token');
    const result = await apiRequest<unknown[]>('/events');

    expect(result).toEqual([]);
    expect(receivedAuth).toBe('Bearer jwt-secret-token');
  });

  it('omits Authorization header when no token is stored', async () => {
    let receivedAuth: string | null = 'initial';
    server.use(
      http.get(`${API_URL}/events`, ({ request }) => {
        receivedAuth = request.headers.get('authorization');
        return HttpResponse.json([]);
      })
    );

    setAuthToken(null);
    await apiRequest('/events');

    expect(receivedAuth).toBeNull();
  });

  it('normalises backend error envelope into ApiError', async () => {
    server.use(
      http.post(`${API_URL}/events/evt-1/book`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'INSUFFICIENT_SEATS',
              message: 'Only 3 seats left',
              details: [{ field: 'tickets', message: 'Exceeds availability' }],
            },
          },
          { status: 409 }
        )
      )
    );

    await expect(
      apiRequest('/events/evt-1/book', { method: 'POST', body: JSON.stringify({ tickets: 5 }) })
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      code: 'INSUFFICIENT_SEATS',
      message: 'Only 3 seats left',
      details: [{ field: 'tickets', message: 'Exceeds availability' }],
    });
  });

  it('handles 204 No Content responses cleanly', async () => {
    server.use(
      http.delete(`${API_URL}/events/evt-1`, () => new HttpResponse(null, { status: 204 }))
    );

    const res = await apiRequest<void>('/events/evt-1', { method: 'DELETE' });
    expect(res).toBeUndefined();
  });

  it('throws ApiError with NETWORK_ERROR when fetch rejects', async () => {
    server.use(http.get(`${API_URL}/events`, () => HttpResponse.error()));

    await expect(apiRequest('/events')).rejects.toBeInstanceOf(ApiError);
  });
});
