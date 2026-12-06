import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useLibraryData } from '../useLibraryData';
import { homeApi } from '@/src/store/api/homeApi';
import { libraryApi } from '@/src/store/api/libraryApi';
import authSlice from '@/src/store/slices/authSlice';
import { saveDownloadedBook } from '@/src/storage/bookProgress';
import { goOffline } from '@/src/test-utils/fakeNetwork';
import type { BookResponse } from '@/src/types/api/library.types';

// The route params as Expo Router holds them: setParams changes what the next render reads
let mockParams: { tab?: string } = {};
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({
    push: mockPush,
    setParams: (next: { tab?: string }) => {
      mockParams = { ...mockParams, ...next };
    },
  }),
}));

const makeStore = () =>
  configureStore({
    reducer: { auth: authSlice, [libraryApi.reducerPath]: libraryApi.reducer, [homeApi.reducerPath]: homeApi.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(libraryApi.middleware),
  });

let store: ReturnType<typeof makeStore>;

const renderLibrary = ({ online = true } = {}) => {
  store = makeStore();
  if (!online) goOffline(store.dispatch);
  return renderHook(() => useLibraryData(), {
    wrapper: ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>,
  });
};

describe('useLibraryData: See all opens its filter', () => {
  beforeEach(() => {
    mockParams = {};
    // Never answers: these tests are about the filter, not the books
    globalThis.fetch = jest.fn(() => new Promise<Response>(() => {})) as unknown as typeof fetch;
  });

  afterEach(() => {
    cleanup();
    store?.dispatch(libraryApi.util.resetApiState());
  });

  it('opens on the filter the link names', () => {
    mockParams = { tab: 'audiobook' };
    const { result } = renderLibrary();

    expect(result.current.activeTab).toBe('audiobook');
  });

  it('switches the filter when a link arrives while Library is already mounted', () => {
    const { result, rerender } = renderLibrary();
    expect(result.current.activeTab).toBe('all');

    mockParams = { tab: 'owned' };
    rerender({});

    expect(result.current.activeTab).toBe('owned');
  });

  it('opens the same filter again after the user picked another one by hand', () => {
    mockParams = { tab: 'audiobook' };
    const { result, rerender } = renderLibrary();

    act(() => result.current.handleTabChange('all'));
    expect(result.current.activeTab).toBe('all');

    // Home navigates with the same params as the first time
    mockParams = { ...mockParams, tab: 'audiobook' };
    rerender({});

    expect(result.current.activeTab).toBe('audiobook');
  });
});

describe('useLibraryData offline', () => {
  const dune = { id: 'dune', title: 'Dune', type: 'ebook' } as BookResponse;
  const hobbit = { id: 'hobbit', title: 'The Hobbit', type: 'audiobook' } as BookResponse;

  beforeEach(async () => {
    mockParams = {};
    await AsyncStorage.clear();
    globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed'))) as unknown as typeof fetch;
  });

  afterEach(() => {
    cleanup();
    store?.dispatch(libraryApi.util.resetApiState());
  });

  it('lists the books on this phone instead of an error', async () => {
    await saveDownloadedBook(dune);
    await saveDownloadedBook(hobbit);
    const { result } = renderLibrary({ online: false });

    await waitFor(() => expect(result.current.isShowingDownloads).toBe(true));
    expect(result.current.isError).toBe(false);
    expect(result.current.books.map((book) => book.id).sort()).toEqual(['dune', 'hobbit']);

    act(() => result.current.handleTabChange('audiobook'));
    expect(result.current.books.map((book) => book.id)).toEqual(['hobbit']);
  });

  it('no cached books and a failed request lists the downloaded books and opens the reader', async () => {
    await saveDownloadedBook(hobbit);
    const { result } = renderLibrary({ online: false });
    await waitFor(() => expect(result.current.isShowingDownloads).toBe(true));
    expect(result.current.books.map((book) => book.id)).toEqual(['hobbit']);

    act(() => result.current.navigateToBook(hobbit));

    expect(mockPush).toHaveBeenCalledWith('/(app)/audiobookPlayer?bookId=hobbit');
  });

  it('cached books and a failed request lists the cached books and opens the detail screen', async () => {
    await saveDownloadedBook(hobbit);
    const { result } = renderLibrary({ online: false });
    await act(() =>
      store.dispatch(
        libraryApi.util.upsertQueryData('getBooks', {}, {
          status: 'success',
          data: { books: [dune], pagination: { total: 1, currentPage: 1, pageSize: 20, hasMore: false } },
        })
      )
    );

    await act(async () => {
      await result.current.refetch();
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.isShowingDownloads).toBe(false);
    expect(result.current.books.map((book) => book.id)).toEqual(['dune']);

    act(() => result.current.navigateToBook(dune));

    expect(mockPush).toHaveBeenCalledWith('/(app)/book/dune');
  });

  it('still shows the error when nothing was downloaded', async () => {
    const { result } = renderLibrary({ online: false });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.isShowingDownloads).toBe(false);
  });
});
