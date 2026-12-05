import type { setupListeners } from '@reduxjs/toolkit/query';
import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';

export const OFFLINE_RECHECK_MS = 5_000;

// React Native has no window online event, so RTK Query's default listener never fires
export const listenToNetwork: NonNullable<Parameters<typeof setupListeners>[1]> = (dispatch, { onOnline, onOffline }) => {
  let wasOffline = false;
  let recheck: ReturnType<typeof setInterval> | undefined;

  const update = ({ isInternetReachable }: { isInternetReachable?: boolean | null }) => {
    // null means not checked yet; a switch from Wi-Fi to cellular must not refetch every screen
    const isOffline = isInternetReachable === false;
    if (isOffline === wasOffline) return;
    wasOffline = isOffline;
    dispatch(isOffline ? onOffline() : onOnline());
    clearInterval(recheck);
    // The listener can miss the connection coming back (it did on the iOS simulator), so ask while offline
    if (isOffline) recheck = setInterval(() => getNetworkStateAsync().then(update, () => {}), OFFLINE_RECHECK_MS);
  };

  const subscription = addNetworkStateListener(update);
  return () => {
    subscription.remove();
    clearInterval(recheck);
  };
};
