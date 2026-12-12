import { configureStore } from '@reduxjs/toolkit';
import { cleanup } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderWithProviders, screen, waitFor } from '@/src/test-utils/render';

import LibraryScreen from '../LibraryScreen';
import { homeApi } from '@/src/store/api/homeApi';
import { libraryApi } from '@/src/store/api/libraryApi';
import authSlice from '@/src/store/slices/authSlice';
import { mockFetchJson } from '@/src/test-utils/homeStore';
import type { BookResponse } from '@/src/types/api/library.types';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ push: jest.fn(), setParams: jest.fn() }),
}));

// A 500 is retried twice with backoff, up to 2.5 s, before the screen sees the error
const AFTER_RETRIES = { timeout: 4000 };

const makeStore = () =>
  configureStore({
    reducer: {
      auth: authSlice,
      [libraryApi.reducerPath]: libraryApi.reducer,
      [homeApi.reducerPath]: homeApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(libraryApi.middleware),
  });

const dune = { id: 'dune', title: 'Dune', type: 'ebook', price: 9.99, currency: 'USD' } as BookResponse;

describe('LibraryScreen', () => {
  let store: ReturnType<typeof makeStore>;

  beforeEach(async () => {
    // Nothing downloaded, so a failure cannot fall back to the books on this phone
    await AsyncStorage.clear();
    store = makeStore();
  });

  afterEach(() => {
    cleanup();
    store.dispatch(libraryApi.util.resetApiState());
  });

  it('keeps the saved books on screen when a refresh fails', async () => {
    await store.dispatch(
      libraryApi.util.upsertQueryData('getBooks', {}, {
        status: 'success',
        data: { books: [dune], pagination: { total: 1, currentPage: 1, pageSize: 20, hasMore: false } },
      })
    );
    renderWithProviders(<LibraryScreen />, { store });
    expect(screen.getByText('Dune')).toBeOnTheScreen();

    mockFetchJson({ message: 'Server down' }, 500).release();
    store.dispatch(libraryApi.util.invalidateTags([{ type: 'Books', id: 'LIST' }]));

    await waitFor(
      () => expect(store.getState().libraryApi.queries['getBooks({})']?.status).toBe('rejected'),
      AFTER_RETRIES
    );
    expect(screen.getByText('Dune')).toBeOnTheScreen();
    expect(
      screen.queryByText("We couldn't load your library. Please check your connection and try again.")
    ).not.toBeOnTheScreen();
  });
});
