/**
 * Hook to initialize auth state on app startup
 * Restores tokens from SecureStore if user was previously logged in
 */

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getAuthTokens } from '@/src/storage/authStorage';
import { logOut } from '@/src/store/slices/authSlice';
import { refreshSession } from '@/src/store/api/refreshSession';
import { selectAuthToken, selectIsLoggedIn } from '@/src/store/selectors/authSelectors';
import type { RootState } from '@/src/store';

type InitStatus = 'idle' | 'initializing' | 'ready' | 'unauthenticated' | 'offline';

export const useAuthInitialization = () => {
  const dispatch = useDispatch();
  const token = useSelector(selectAuthToken);
  const isLoggedIn = useSelector(selectIsLoggedIn);
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  const [status, setStatus] = useState<InitStatus>('idle');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const initializeAuth = async () => {
      // If we have a token already, we're ready
      if (token) {
        setStatus('ready');
        return;
      }

      // If not logged in (from persisted state), nothing to restore
      if (!isLoggedIn) {
        setStatus('unauthenticated');
        return;
      }

      // User was logged in but token is missing - try to restore from SecureStore
      setStatus('initializing');

      try {
        const storedTokens = await getAuthTokens();

        if (!storedTokens?.refreshToken) {
          // No stored tokens - log out
          dispatch(logOut());
          setStatus('unauthenticated');
          return;
        }

        const outcome = await refreshSession(dispatch, storedTokens.refreshToken, userId || storedTokens.userId);
        setStatus(outcome === 'refreshed' ? 'ready' : outcome === 'rejected' ? 'unauthenticated' : 'offline');
      } catch (error) {
        console.error('[useAuthInitialization] Error:', error);
        setStatus('offline');
      }
    };

    initializeAuth();
  }, [token, isLoggedIn, userId, dispatch, attempt]);

  return {
    isInitializing: status === 'idle' || status === 'initializing',
    isAuthenticated: status === 'ready',
    isUnauthenticated: status === 'unauthenticated',
    isOffline: status === 'offline',
    retry: () => setAttempt((n) => n + 1),
  };
};
