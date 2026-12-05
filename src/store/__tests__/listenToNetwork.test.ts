import { setupListeners } from '@reduxjs/toolkit/query';
import { act, waitFor } from '@testing-library/react-native';
import { listenToNetwork, OFFLINE_RECHECK_MS } from '../listenToNetwork';
import { homeApi } from '@/src/store/api/homeApi';
import { buildHomeFeed } from '@/src/test-utils/homeFeed.fixture';
import { makeHomeStore, mockFetchJson, type HomeStore } from '@/src/test-utils/homeStore';
import { network } from '@/src/test-utils/fakeNetwork';

jest.mock('expo-network', () => require('@/src/test-utils/fakeNetwork').fakeExpoNetwork);

describe('refetch when the network comes back', () => {
  let store: HomeStore;
  let stopListening: () => void;

  beforeEach(() => {
    store = makeHomeStore();
    stopListening = setupListeners(store.dispatch, listenToNetwork);
  });

  afterEach(() => {
    stopListening();
    store.dispatch(homeApi.util.resetApiState());
  });

  it('loads a screen that failed offline as soon as the connection returns', async () => {
    const { fetchMock, release } = mockFetchJson(buildHomeFeed());
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    release();
    const feed = store.dispatch(homeApi.endpoints.getHomeFeed.initiate());
    expect((await feed).isError).toBe(true);

    network.change(false);
    network.change(true);

    await waitFor(() => expect(homeApi.endpoints.getHomeFeed.select()(store.getState()).isSuccess).toBe(true));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    feed.unsubscribe();
  });

  it('does not refetch when the phone only moves from Wi-Fi to cellular', async () => {
    const { fetchMock, release } = mockFetchJson(buildHomeFeed());
    release();
    const feed = store.dispatch(homeApi.endpoints.getHomeFeed.initiate());
    await feed;

    network.change(true);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    feed.unsubscribe();
  });

  it('stays online while the phone has not checked the connection yet', () => {
    network.change(null);

    expect(store.getState().homeApi.config.online).toBe(true);
  });
});

describe('a reconnect the phone never reports', () => {
  let store: HomeStore;
  let stopListening: () => void;

  beforeEach(() => {
    jest.useFakeTimers();
    store = makeHomeStore();
    stopListening = setupListeners(store.dispatch, listenToNetwork);
    network.change(false);
    network.changeWithoutEvent(true);
  });

  afterEach(() => {
    stopListening();
    network.change(true);
    jest.useRealTimers();
  });

  it('notices the connection is back at the next check', async () => {
    await act(() => jest.advanceTimersByTimeAsync(OFFLINE_RECHECK_MS));

    expect(store.getState().homeApi.config.online).toBe(true);
  });

  it('does not notice before the check', async () => {
    await act(() => jest.advanceTimersByTimeAsync(OFFLINE_RECHECK_MS - 1));

    expect(store.getState().homeApi.config.online).toBe(false);
  });
});
