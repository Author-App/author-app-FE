import { useSelector } from 'react-redux';
import { Redirect } from 'expo-router';
import { useGetMeQuery } from '@/src/store/api/userApi';
import { selectAuthToken, selectIsLoggedIn } from '@/src/store/selectors/authSelectors';
import { useAuthInitialization } from '@/src/hooks/useAuthInitialization';
import AppLoader from '@/src/components/core/loaders/AppLoader';
import UScreenError from '@/src/components/core/feedback/UScreenError';
import { UScreenLayout } from '@/src/components/core/layout/UScreenLayout';

export default function Index() {
  const token = useSelector(selectAuthToken);
  const isLoggedIn = useSelector(selectIsLoggedIn);
  
  // Initialize auth on startup - restores tokens from SecureStore if needed
  const { isInitializing, isAuthenticated, isUnauthenticated, isOffline, retry } = useAuthInitialization();

  // Only call getMe if we have a token
  const { isSuccess, isLoading, isFetching, isError, refetch } = useGetMeQuery(undefined, {
    skip: !token,
  });

  // Still initializing auth from SecureStore
  if (isInitializing) {
    return <AppLoader />;
  }

  if (isOffline) {
    return <ConnectionError onRetry={retry} />;
  }

  // No valid session - go to onboarding
  if (isUnauthenticated) {
    return <Redirect href="/(public)/onboarding" />;
  }

  // Still checking auth - show loader while fetching
  if (token && (isLoading || isFetching)) {
    return <AppLoader />;
  }

  // A rejected session clears the token, so an error with a token left is an outage, not a logout
  if (token && isError) {
    return <ConnectionError onRetry={refetch} />;
  }

  // Authenticated - go to home
  if (isAuthenticated && token && isLoggedIn && isSuccess) {
    return <Redirect href="/(app)/(tabs)/(home)" />;
  }

  // Not authenticated - go to onboarding
  return <Redirect href="/(public)/onboarding" />;
}

const ConnectionError = ({ onRetry }: { onRetry: () => void }) => (
  <UScreenLayout>
    <UScreenError title="You're offline" message="Check your connection and try again." onRetry={onRetry} />
  </UScreenLayout>
);
