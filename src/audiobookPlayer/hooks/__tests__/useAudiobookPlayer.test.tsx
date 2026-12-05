import React from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAudiobookPlayer } from '../useAudiobookPlayer';
import { homeApi } from '@/src/store/api/homeApi';
import { libraryApi } from '@/src/store/api/libraryApi';
import authSlice from '@/src/store/slices/authSlice';
import { disk, server } from '@/src/test-utils/fakeFileSystem';
import { goOffline } from '@/src/test-utils/fakeNetwork';
import { getDownloadedBook, saveDownloadedBook } from '@/src/storage/bookProgress';
import type { BookResponse } from '@/src/types/api/library.types';

jest.mock('expo-file-system/legacy', () => require('@/src/test-utils/fakeFileSystem').fakeFileSystem);
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

const MASTER = 'https://cdn.example.com/book-1.mp3?signature=abc';
const CACHED = 'file:///docs/audiobooks-v2/book-1.mp3';

const openPlayer = ({ online = true } = {}) => {
  const store = configureStore({
    reducer: { auth: authSlice, [libraryApi.reducerPath]: libraryApi.reducer, [homeApi.reducerPath]: homeApi.reducer },
    middleware: (getDefault) => getDefault().concat(libraryApi.middleware),
  });
  if (online) {
    store.dispatch(
      libraryApi.util.upsertQueryData('getBookDetail', 'book-1', { data: { book: { id: 'book-1', title: 'Dune', master: MASTER } } } as never)
    );
  } else {
    goOffline(store.dispatch);
    globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed'))) as unknown as typeof fetch;
  }
  const wrapper = ({ children }: { children: React.ReactNode }) => <Provider store={store}>{children}</Provider>;
  return renderHook(() => useAudiobookPlayer('book-1'), { wrapper }).result;
};

describe('useAudiobookPlayer download', () => {
  beforeEach(async () => {
    disk.clear();
    await AsyncStorage.clear();
  });

  it('streams from the link and caches nothing when the server refuses the download', async () => {
    server.answer = { status: 403, body: '<Error>AccessDenied</Error>'.padEnd(2000, ' ') };
    const result = openPlayer();

    await waitFor(() => expect(result.current.audioUrl).toBe(MASTER));
    expect(disk.has(CACHED)).toBe(false);
  });

  it('plays the downloaded file once the whole book has arrived', async () => {
    server.answer = { status: 200, body: 'ID3'.padEnd(2000, '.') };
    const result = openPlayer();

    await waitFor(() => expect(result.current.audioUrl).toBe(CACHED));
    await waitFor(async () => expect(await getDownloadedBook('book-1')).toEqual({ id: 'book-1', title: 'Dune' }));
  });

  it('plays a downloaded book from the phone with no internet', async () => {
    disk.set(CACHED, 'ID3'.padEnd(2000, '.'));
    await saveDownloadedBook({ id: 'book-1', title: 'Dune' } as BookResponse);
    const result = openPlayer({ online: false });

    await waitFor(() => expect(result.current.audioUrl).toBe(CACHED));
    expect(result.current.book?.title).toBe('Dune');
    expect(result.current.isError).toBe(false);
  });

  it('shows the error with no internet when the book was never downloaded', async () => {
    const result = openPlayer({ online: false });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.audioUrl).toBeUndefined();
  });
});
