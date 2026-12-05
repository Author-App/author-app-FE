import type { setupListeners } from '@reduxjs/toolkit/query';
import { addNetworkStateListener } from 'expo-network';

// React Native has no window online event, so RTK Query's default listener never fires
export const listenToNetwork: NonNullable<Parameters<typeof setupListeners>[1]> = (dispatch, { onOnline, onOffline }) => {
  let wasOffline = false;
  const subscription = addNetworkStateListener(({ isInternetReachable }) => {
    // null means not checked yet; a switch from Wi-Fi to cellular must not refetch every screen
    const isOffline = isInternetReachable === false;
    if (isOffline === wasOffline) return;
    wasOffline = isOffline;
    dispatch(isOffline ? onOffline() : onOnline());
  });
  return () => subscription.remove();
};
