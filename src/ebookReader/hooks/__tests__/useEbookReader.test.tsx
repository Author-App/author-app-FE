import React from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useEbookReader } from '../useEbookReader';
import { homeApi } from '@/src/store/api/homeApi';
import { libraryApi } from '@/src/store/api/libraryApi';
import authSlice from '@/src/store/slices/authSlice';
import { disk } from '@/src/test-utils/fakeFileSystem';
import { goOffline } from '@/src/test-utils/fakeNetwork';
import { saveDownloadedBook } from '@/src/storage/bookProgress';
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
