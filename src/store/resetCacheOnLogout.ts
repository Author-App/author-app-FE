import AsyncStorage from '@react-native-async-storage/async-storage';
import { createListenerMiddleware } from '@reduxjs/toolkit';

import { authApi } from './api/authApi';
import { homeApi } from './api/homeApi';
import { exploreApi } from './api/exploreApi';
import { mediaApi } from './api/mediaApi';
import { userApi } from './api/userApi';
import { libraryApi } from './api/libraryApi';
import { ordersApi } from './api/ordersApi';
import { printApi } from './api/printApi';
import { pushTokenApi } from './api/pushTokenApi';
import { bugReportApi } from './api/bugReportApi';
import { persistedApiKeys } from './apiCache';
import { logOut } from './slices/authSlice';
import { clearPushToken } from './slices/pushTokenSlice';
import { clearAllBookStorage } from '@/src/storage/bookProgress';
import { deleteDownloadedBooks } from '@/src/storage/bookFiles';

const APIS = [authApi, homeApi, exploreApi, mediaApi, userApi, libraryApi, ordersApi, printApi, pushTokenApi, bugReportApi];

// Cache keys carry no user, so the next account would be served this one's responses.
// Listens to logOut itself, so every logout path (settings, delete, expired session) is covered.
export const resetCacheOnLogout = createListenerMiddleware();

resetCacheOnLogout.startListening({
  actionCreator: logOut,
  effect: async (_, { dispatch }) => {
    APIS.forEach((api) => dispatch(api.util.resetApiState()));
    // The saved token means "this account has it", so the next account must send it again
    dispatch(clearPushToken());
    // redux-persist writes later, so a kill before that write would leave this account's queries on disk.
    await Promise.all([
      AsyncStorage.multiRemove([...persistedApiKeys]),
      clearAllBookStorage(),
      deleteDownloadedBooks(),
    ]);
  },
});
