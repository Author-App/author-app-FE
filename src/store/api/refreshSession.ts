import type { Dispatch } from '@reduxjs/toolkit';
import { ENV } from '@/src/config/env';
import { logOut, updateTokens } from '@/src/store/slices/authSlice';
import { saveAuthTokens } from '@/src/storage/authStorage';
import { REQUEST_TIMEOUT_MS } from '@/src/store/api/requestTimeouts';
import type { RefreshResponse } from '@/src/types/api/auth.types';

export type RefreshOutcome = 'refreshed' | 'rejected' | 'unreachable';

export const refreshSession = async (
  dispatch: Dispatch,
  refreshToken: string,
  userId: string | undefined
): Promise<RefreshOutcome> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${ENV.API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'x-refresh': refreshToken },
      body: JSON.stringify({}),
      signal: controller.signal,
    });

    // Only a rejected refresh token ends the session; no answer, a 5xx or a captive portal keeps it
    if (response.status === 401) {
      dispatch(logOut());
      return 'rejected';
    }

    const data = response.ok ? await response.json() : null;
    const session = data?.data?.session as RefreshResponse | undefined;
    if (!session?.access || !session?.refresh) return 'unreachable';

    dispatch(updateTokens({ access: session.access, refresh: session.refresh }));
    if (userId) await saveAuthTokens(session.refresh, userId);
    return 'refreshed';
  } catch (error) {
    console.warn('[refreshSession] No usable answer:', error);
    return 'unreachable';
  } finally {
    clearTimeout(timer);
  }
};
