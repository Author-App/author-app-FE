import { userApi } from '@/src/store/api/userApi';
import { makeAuthStore } from '@/src/test-utils/authStore';

const signedIn = { isLoggedIn: true, token: 'expired-access', refreshToken: 'stored-refresh', user: null };

const answerRefreshWith = (refresh: () => Promise<Response>) => {
  globalThis.fetch = jest.fn(async (input: Request) =>
    input.url.includes('/auth/refresh') ? refresh() : new Response('{}', { status: 401 })
  ) as unknown as typeof fetch;
};

describe('baseQueryWithReauth', () => {
  it('keeps the session when the token refresh never gets an answer', async () => {
    answerRefreshWith(() => Promise.reject(new TypeError('Network request failed')));
    const store = makeAuthStore(signedIn);

    await store.dispatch(userApi.endpoints.getMe.initiate());

    expect(store.getState().auth.isLoggedIn).toBe(true);
  });

  it('logs out when the server rejects the refresh token', async () => {
    answerRefreshWith(async () => new Response('{}', { status: 401 }));
    const store = makeAuthStore(signedIn);

    await store.dispatch(userApi.endpoints.getMe.initiate());

    expect(store.getState().auth.isLoggedIn).toBe(false);
  });
});
