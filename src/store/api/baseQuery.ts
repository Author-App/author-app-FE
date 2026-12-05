import { fetchBaseQuery, retry, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { Toast } from '@/src/components/core/toast/toast';
import { ENV } from '@/src/config/env';
import type { RootState } from '@/src/store';
import { logOut } from '@/src/store/slices/authSlice';
import { getAuthTokens } from '@/src/storage/authStorage';
import { refreshSession } from '@/src/store/api/refreshSession';
import { REQUEST_TIMEOUT_MS } from '@/src/store/api/requestTimeouts';

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

const baseQuery = fetchBaseQuery({
  baseUrl: ENV.API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    headers.set('Accept', 'application/json');
    return headers;
  },
});


async function performTokenRefresh(api: Parameters<typeof baseQuery>[1]): Promise<boolean> {
  const authState = (api.getState() as RootState).auth;

  // Try Redux first, fallback to SecureStore
  let refreshToken = authState.refreshToken;
  let userId = authState.user?.id;

  if (!refreshToken) {
    try {
      const storedTokens = await getAuthTokens();
      if (storedTokens) {
        refreshToken = storedTokens.refreshToken;
        userId = storedTokens.userId;
      }
    } catch (error) {
      console.error('[baseQuery] Failed to read from SecureStore:', error);
    }
  }


  if (!refreshToken) {
    api.dispatch(logOut());
    Toast.show({
      type: 'error',
      text1: 'Session expired',
      text2: 'Please login again',
    });
    return false;
  }

  const outcome = await refreshSession(api.dispatch, refreshToken, userId);
  if (outcome === 'rejected') {
    Toast.show({
      type: 'error',
      text1: 'Session expired',
      text2: 'Please login again',
    });
  }
  return outcome === 'refreshed';
}

const baseQueryWithReauth = async (
  args: Parameters<typeof baseQuery>[0],
  api: Parameters<typeof baseQuery>[1],
  extraOptions: Parameters<typeof baseQuery>[2]
) => {
  let result = await baseQuery(args, api, extraOptions);

  if (typeof args === 'object' && args.url === '/auth/login') {
    return result;
  }

  if (result?.error?.status === 401) {
    // Already refreshing - wait for that
    if (isRefreshing && refreshPromise) {
      const success = await refreshPromise;
      if (success) {
        return baseQuery(args, api, extraOptions);
      }
      return result;
    }

    isRefreshing = true;
    refreshPromise = performTokenRefresh(api);

    try {
      const success = await refreshPromise;
      if (success) {
        result = await baseQuery(args, api, extraOptions);
      }
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  }

  return result;
};

const MAX_RETRIES = 2;

const isGet = (args: string | FetchArgs) =>
  typeof args === 'string' || (args.method ?? 'GET').toUpperCase() === 'GET';

export const baseQueryWithRetry = retry(baseQueryWithReauth, {
  retryCondition: (error, args, { attempt, baseQueryApi, extraOptions }) => {
    // A custom retryCondition turns off RTK's own maxRetries check, so it is read here
    if (attempt > (extraOptions?.maxRetries ?? MAX_RETRIES) || !isGet(args)) return false;
    if ((baseQueryApi.getState() as RootState).homeApi?.config.online === false) return false;
    const { status } = error as FetchBaseQueryError;
    // No TIMEOUT_ERROR: each try already waited 15 s, so two more would hold a skeleton for 45 s
    return status === 'FETCH_ERROR' || (typeof status === 'number' && status >= 500);
  },
});

export default baseQueryWithRetry;
