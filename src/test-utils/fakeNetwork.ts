import { setupListeners } from '@reduxjs/toolkit/query';
import type { Dispatch } from '@reduxjs/toolkit';

type NetworkState = { isInternetReachable: boolean | null };
type NetworkListener = (state: NetworkState) => void;

const listeners = new Set<NetworkListener>();
let current: NetworkState = { isInternetReachable: true };

// Stand-in for expo-network: a test changes the connection, every listener hears it
export const network = {
  change: (isInternetReachable: boolean | null) => {
    current = { isInternetReachable };
    listeners.forEach((listener) => listener(current));
  },
  // The connection changes but no event fires, as on the iOS simulator after reconnecting
  changeWithoutEvent: (isInternetReachable: boolean | null) => {
    current = { isInternetReachable };
  },
};

export const fakeExpoNetwork = {
  addNetworkStateListener: (listener: NetworkListener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  },
  getNetworkStateAsync: async () => current,
};

// Sets the RTK Query online flag the way listenToNetwork does, without the expo-network mock
export const goOffline = (dispatch: Dispatch) =>
  setupListeners(dispatch, (dispatchAction, { onOffline }) => {
    dispatchAction(onOffline());
    return () => {};
  });
