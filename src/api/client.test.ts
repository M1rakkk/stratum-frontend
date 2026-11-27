import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './errors';
import { StratumApiClient } from './client';

describe('StratumApiClient', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('отправляет login без Bearer и возвращает типизированную сессию', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ workspace: 'ural', login: 'editor', role: 'editor', access_token: 'token', expires: 42 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const client = new StratumApiClient('http://api.test');

    const session = await client.login('ural', 'editor', 'password');

    expect(session.role).toBe('editor');
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(request.headers).has('Authorization')).toBe(false);
  });

  it('очищает сессию через callback при 401', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: 'expired' }), { status: 401 })));
    const unauthorized = vi.fn();
    const client = new StratumApiClient('http://api.test');
    client.setToken('token');
    client.setUnauthorizedHandler(unauthorized);

    await expect(client.overview()).rejects.toBeInstanceOf(ApiError);
    expect(unauthorized).toHaveBeenCalledOnce();
  });
});
