import React from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as FileSystem from 'expo-file-system/legacy';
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

const NEW_LINK = 'https://cdn.example.com/book-1.mp3?signature=xyz';
const BOOK = { id: 'book-1', title: 'Dune', master: MASTER };

let releaseDownload = () => {};
const holdDownload = () => {
  server.answer = { status: 200, body: 'ID3'.padEnd(2000, '.'), wait: new Promise((resolve) => (releaseDownload = resolve)) };
  return releaseDownload;
};

const openPlayer = ({ online = true } = {}) => {
  const store = configureStore({
    reducer: { auth: authSlice, [libraryApi.reducerPath]: libraryApi.reducer, [homeApi.reducerPath]: homeApi.reducer },
    middleware: (getDefault) => getDefault().concat(libraryApi.middleware),
  });
  if (online) {
    store.dispatch(
      libraryApi.util.upsertQueryData('getBookDetail', 'book-1', { data: { book: BOOK } } as never)
    );
  } else {
    goOffline(store.dispatch);
    globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed'))) as unknown as typeof fetch;
  }
  const wrapper = ({ children }: { children: React.ReactNode }) => <Provider store={store}>{children}</Provider>;
  return { ...renderHook(() => useAudiobookPlayer('book-1'), { wrapper }), store };
};

describe('useAudiobookPlayer download', () => {
  beforeEach(async () => {
    disk.clear();
    await AsyncStorage.clear();
  });

  // downloadFile shares a download in flight across calls, so a held one must end before the next test
  afterEach(async () => {
    releaseDownload();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  it('starts playing from the link before the download finishes', async () => {
    holdDownload();
    const { result } = openPlayer();

    await waitFor(() => expect(result.current.audioUrl).toBe(MASTER));
    expect(result.current.isLoading).toBe(false);
    expect(disk.has(CACHED)).toBe(false);
  });

  it('saves the book for offline when the download finishes, and keeps playing the link', async () => {
    server.answer = { status: 200, body: 'ID3'.padEnd(2000, '.') };
    const { result } = openPlayer();

    await waitFor(async () => expect(await getDownloadedBook('book-1')).toEqual({ id: 'book-1', title: 'Dune' }));
    expect(result.current.audioUrl).toBe(MASTER);
  });

  it('plays the book from the phone without downloading it again', async () => {
    disk.set(CACHED, 'ID3'.padEnd(2000, '.'));
    const download = jest.spyOn(FileSystem, 'createDownloadResumable');
    const { result } = openPlayer();

    await waitFor(() => expect(result.current.audioUrl).toBe(CACHED));
    expect(download).not.toHaveBeenCalled();
  });

  it('keeps playing the same link when a newly signed link arrives', async () => {
    holdDownload();
    const { result, store } = openPlayer();
    await waitFor(() => expect(result.current.audioUrl).toBe(MASTER));

    // The effect reruns on the new link and checks the disk first, so let that finish before asserting
    await act(async () => {
      store.dispatch(libraryApi.util.upsertQueryData('getBookDetail', 'book-1', { data: { book: { ...BOOK, master: NEW_LINK } } } as never));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(result.current.audioUrl).toBe(MASTER);
  });

  it('streams and caches nothing when the server refuses the download', async () => {
    server.answer = { status: 403, body: '<Error>AccessDenied</Error>'.padEnd(2000, ' ') };
    // The hook logs the failed download; the log is the only sign the download has ended
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = openPlayer();

    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(result.current.audioUrl).toBe(MASTER);
    expect(disk.has(CACHED)).toBe(false);
    expect(await getDownloadedBook('book-1')).toBeNull();
  });

  it('saves nothing when the download finishes after the player closed', async () => {
    const release = holdDownload();
    const { result, unmount } = openPlayer();
    await waitFor(() => expect(result.current.audioUrl).toBe(MASTER));

    unmount();
    release();
    await waitFor(() => expect(disk.has(CACHED)).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(await getDownloadedBook('book-1')).toBeNull();
  });

  it('plays a downloaded book from the phone with no internet', async () => {
    disk.set(CACHED, 'ID3'.padEnd(2000, '.'));
    await saveDownloadedBook({ id: 'book-1', title: 'Dune' } as BookResponse);
    const { result } = openPlayer({ online: false });

    await waitFor(() => expect(result.current.audioUrl).toBe(CACHED));
    expect(result.current.book?.title).toBe('Dune');
    expect(result.current.isError).toBe(false);
  });

  it('shows the error with no internet when the book was never downloaded', async () => {
    const { result } = openPlayer({ online: false });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.audioUrl).toBeUndefined();
  });
});
