import React from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useEbookReader } from '../useEbookReader';
import { homeApi } from '@/src/store/api/homeApi';
import { libraryApi } from '@/src/store/api/libraryApi';
import authSlice from '@/src/store/slices/authSlice';
import { disk, server } from '@/src/test-utils/fakeFileSystem';
import { mockFetchJson } from '@/src/test-utils/homeStore';
import { goOffline } from '@/src/test-utils/fakeNetwork';
import { getDownloadedBook, saveDownloadedBook } from '@/src/storage/bookProgress';
import type { BookResponse } from '@/src/types/api/library.types';

jest.mock('expo-file-system/legacy', () => require('@/src/test-utils/fakeFileSystem').fakeFileSystem);
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

const PDF = 'file:///docs/books/book-1.pdf';

const openOffline = () => {
  globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed'))) as unknown as typeof fetch;
  const store = configureStore({
    reducer: { auth: authSlice, [libraryApi.reducerPath]: libraryApi.reducer, [homeApi.reducerPath]: homeApi.reducer },
    middleware: (getDefault) => getDefault().concat(libraryApi.middleware),
  });
  goOffline(store.dispatch);
  const wrapper = ({ children }: { children: React.ReactNode }) => <Provider store={store}>{children}</Provider>;
  return renderHook(() => useEbookReader({ bookId: 'book-1' }), { wrapper }).result;
};

describe('useEbookReader with no internet', () => {
  beforeEach(async () => {
    disk.clear();
    await AsyncStorage.clear();
    disk.set(PDF, '%PDF'.padEnd(2000, '.'));
  });

  afterEach(() => cleanup());

  it('opens a book this account downloaded, with its title', async () => {
    await saveDownloadedBook({ id: 'book-1', title: 'Dune', author: 'Frank Herbert', hasAccess: true } as BookResponse);
    const result = openOffline();

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.localPdfUri).toBe(PDF);
    expect(result.current.book?.title).toBe('Dune');
  });

  it('does not open a PDF this account never downloaded', async () => {
    const result = openOffline();

    await waitFor(() => expect(result.current.status).toBe('error'));
  });
});

describe('useEbookReader downloading a book', () => {
  let releaseDownload = () => {};

  const openOnline = () => {
    const book = { id: 'book-1', title: 'Dune', author: 'Frank Herbert', hasAccess: true, master: 'https://cdn.example.com/book-1.pdf?signature=abc' };
    mockFetchJson({ data: { book } }).release();
    const store = configureStore({
      reducer: { auth: authSlice, [libraryApi.reducerPath]: libraryApi.reducer, [homeApi.reducerPath]: homeApi.reducer },
      middleware: (getDefault) => getDefault().concat(libraryApi.middleware),
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => <Provider store={store}>{children}</Provider>;
    return renderHook(() => useEbookReader({ bookId: 'book-1' }), { wrapper });
  };

  beforeEach(async () => {
    disk.clear();
    await AsyncStorage.clear();
    server.answer = { status: 200, body: '%PDF'.padEnd(2000, '.'), wait: new Promise((resolve) => (releaseDownload = resolve)) };
  });

  // downloadFile shares a download in flight across calls, so a held one must end before the next test
  afterEach(async () => {
    releaseDownload();
    await new Promise((resolve) => setTimeout(resolve, 0));
    cleanup();
  });

  it('saves the book for offline when the download finishes', async () => {
    const { result } = openOnline();
    await waitFor(() => expect(result.current.status).toBe('downloading'));

    releaseDownload();

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(await getDownloadedBook('book-1')).toMatchObject({ id: 'book-1', title: 'Dune' });
  });

  it('saves nothing when the download finishes after the reader closed', async () => {
    const { result, unmount } = openOnline();
    await waitFor(() => expect(result.current.status).toBe('downloading'));

    unmount();
    releaseDownload();
    await waitFor(() => expect(disk.has(PDF)).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(await getDownloadedBook('book-1')).toBeNull();
  });
});
