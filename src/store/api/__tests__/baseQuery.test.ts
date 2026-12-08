import { userApi } from '@/src/store/api/userApi';
import { makeAuthStore, mockFetchNeverAnswers } from '@/src/test-utils/authStore';

const signedIn = { isLoggedIn: true, token: 'expired-access', refreshToken: 'stored-refresh', user: null };

const answerRefreshWith = (refresh: () => Promise<Response>) => {
  globalThis.fetch = jest.fn(async (input: RequestInfo) =>
    String(typeof input === 'string' ? input : input.url).includes('/auth/refresh')
      ? refresh()
      : new Response('{}', { status: 401 })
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

describe('request timeouts', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const settledAfter = async <T,>(request: Promise<T>, ms: number) => {
    let settled = false;
    request.finally(() => (settled = true));
    await jest.advanceTimersByTimeAsync(ms);
    return settled;
  };

  it('gives up on a request with no answer after 15 seconds', async () => {
    mockFetchNeverAnswers();
    const store = makeAuthStore({ ...signedIn, token: 'valid-access' });

    const request = store.dispatch(userApi.endpoints.getMe.initiate());

    expect(await settledAfter(request, 14_999)).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    expect((await request).error).toMatchObject({ status: 'TIMEOUT_ERROR' });
  });

  it('gives an image upload a full minute', async () => {
    mockFetchNeverAnswers();
    const store = makeAuthStore({ ...signedIn, token: 'valid-access' });

    const upload = store.dispatch(userApi.endpoints.uploadProfileImage.initiate(new FormData()));

    expect(await settledAfter(upload, 59_999)).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    expect((await upload).error).toMatchObject({ status: 'TIMEOUT_ERROR' });
  });
});
