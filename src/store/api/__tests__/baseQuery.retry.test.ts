import { configureStore } from '@reduxjs/toolkit';
import { homeApi } from '@/src/store/api/homeApi';
import { ordersApi } from '@/src/store/api/ordersApi';
import { userApi } from '@/src/store/api/userApi';
import authSlice from '@/src/store/slices/authSlice';
import { makeAuthStore, mockFetchNeverAnswers } from '@/src/test-utils/authStore';
import { buildHomeFeed } from '@/src/test-utils/homeFeed.fixture';
import { makeHomeStore, mockFetchJson } from '@/src/test-utils/homeStore';
import { goOffline } from '@/src/test-utils/fakeNetwork';

// Longer than both backoff waits together (at most 0.84 s + 1.68 s)
const PAST_ALL_RETRIES_MS = 5_000;

const fetchNeverConnects = () => {
  const fetchMock = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
};

const settle = async <T>(request: Promise<T>, ms = PAST_ALL_RETRIES_MS) => {
  await jest.advanceTimersByTimeAsync(ms);
  return request;
};

describe('retrying failed requests', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('loads the feed when a dropped request works on the next try', async () => {
    const { fetchMock, release } = mockFetchJson(buildHomeFeed());
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    release();
    const store = makeHomeStore();

    const result = await settle(store.dispatch(homeApi.endpoints.getHomeFeed.initiate()));

    expect(result.isSuccess).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('asks again twice when the server fails with a 500, then shows the error', async () => {
    const { fetchMock, release } = mockFetchJson({ message: 'Feed is down' }, 500);
    release();
    const store = makeHomeStore();

    const result = await settle(store.dispatch(homeApi.endpoints.getHomeFeed.initiate()));

    expect(result.error).toMatchObject({ status: 500 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('does not ask again for a page that does not exist', async () => {
    const { fetchMock, release } = mockFetchJson({ message: 'Not found' }, 404);
    release();
    const store = makeHomeStore();

    await settle(store.dispatch(homeApi.endpoints.getHomeFeed.initiate()));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not ask again after a request timed out', async () => {
    mockFetchNeverAnswers();
    const store = makeHomeStore();

    const result = await settle(store.dispatch(homeApi.endpoints.getHomeFeed.initiate()), 15_000 + PAST_ALL_RETRIES_MS);

    expect(result.error).toMatchObject({ status: 'TIMEOUT_ERROR' });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('never sends a POST twice, even when it got no answer', async () => {
    const fetchMock = fetchNeverConnects();
    const store = makeAuthStore({ isLoggedIn: true, token: 'valid-access', refreshToken: null, user: null });

    await settle(store.dispatch(userApi.endpoints.dismissWelcomeBanner.initiate()));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not ask again while the phone is offline', async () => {
    const fetchMock = fetchNeverConnects();
    const store = makeHomeStore();
    goOffline(store.dispatch);

    await settle(store.dispatch(homeApi.endpoints.getHomeFeed.initiate()));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('leaves the payment check to its own polling', async () => {
    const { fetchMock, release } = mockFetchJson({ message: 'Server error' }, 500);
    release();
    const store = configureStore({
      reducer: { auth: authSlice, [ordersApi.reducerPath]: ordersApi.reducer },
      middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(ordersApi.middleware),
    });

    await settle(store.dispatch(ordersApi.endpoints.verifyPayment.initiate('order-1')));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
