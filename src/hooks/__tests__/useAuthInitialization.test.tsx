import React from 'react';
import { Provider } from 'react-redux';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';

import { useAuthInitialization } from '../useAuthInitialization';
import { makeAuthStore, mockFetchNeverAnswers } from '@/src/test-utils/authStore';

const savedSession = { isLoggedIn: true, token: null, refreshToken: null, user: null };

const refreshAnswer = (body: string, status: number) => new Response(body, { status });
const newTokens = () =>
  refreshAnswer(JSON.stringify({ data: { session: { access: 'new-access', refresh: 'new-refresh' } } }), 200);

const startApp = () => {
  (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
    JSON.stringify({ refreshToken: 'stored-refresh', userId: 'user-1' })
  );
  const store = makeAuthStore(savedSession);
  const wrapper = ({ children }: { children: React.ReactNode }) => <Provider store={store}>{children}</Provider>;
  const { result } = renderHook(() => useAuthInitialization(), { wrapper });
  return { store, result };
};

describe('useAuthInitialization', () => {
  it.each([
    ['the refresh request never gets an answer', () => Promise.reject(new TypeError('Network request failed'))],
    ['the server fails with a 500', () => Promise.resolve(refreshAnswer('{}', 500))],
    ['a captive portal answers with a web page', () => Promise.resolve(refreshAnswer('<html>Sign in</html>', 200))],
  ])('keeps the session and shows offline when %s', async (_, answer) => {
    globalThis.fetch = jest.fn(answer) as unknown as typeof fetch;
    const { store, result } = startApp();

    await waitFor(() => expect(result.current.isOffline).toBe(true));
    expect(store.getState().auth.isLoggedIn).toBe(true);
    expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
  });

  it('logs out when the server rejects the refresh token', async () => {
    globalThis.fetch = jest.fn(async () => refreshAnswer('{}', 401)) as unknown as typeof fetch;
    const { store, result } = startApp();

    await waitFor(() => expect(result.current.isUnauthenticated).toBe(true));
    expect(store.getState().auth.isLoggedIn).toBe(false);
    expect(SecureStore.deleteItemAsync).toHaveBeenCalled();
  });

  it('signs in on retry once the connection is back', async () => {
    globalThis.fetch = jest
      .fn()
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(newTokens()) as unknown as typeof fetch;
    const { store, result } = startApp();
    await waitFor(() => expect(result.current.isOffline).toBe(true));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));
    expect(store.getState().auth.token).toBe('new-access');
  });
});

describe('useAuthInitialization on a dead connection', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows offline once the startup refresh has waited 15 seconds', async () => {
    mockFetchNeverAnswers();
    const { result } = startApp();

    await act(() => jest.advanceTimersByTimeAsync(14_999));
    expect(result.current.isOffline).toBe(false);

    await act(() => jest.advanceTimersByTimeAsync(1));
    expect(result.current.isOffline).toBe(true);
  });
});
