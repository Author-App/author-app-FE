type NetworkListener = (state: { isInternetReachable: boolean | null }) => void;

const listeners = new Set<NetworkListener>();

// Stand-in for expo-network: a test changes the connection, every listener hears it
export const network = {
  change: (isInternetReachable: boolean | null) => listeners.forEach((listener) => listener({ isInternetReachable })),
};

export const fakeExpoNetwork = {
  addNetworkStateListener: (listener: NetworkListener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  },
};
