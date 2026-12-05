import React from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { renderHook, waitFor } from '@testing-library/react-native';

import { useAudiobookPlayer } from '../useAudiobookPlayer';
import { libraryApi } from '@/src/store/api/libraryApi';
import authSlice from '@/src/store/slices/authSlice';
import { disk, server } from '@/src/test-utils/fakeFileSystem';

jest.mock('expo-file-system/legacy', () => require('@/src/test-utils/fakeFileSystem').fakeFileSystem);
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

const MASTER = 'https://cdn.example.com/book-1.mp3?signature=abc';
const CACHED = 'file:///docs/audiobooks-v2/book-1.mp3';

const openPlayer = () => {
  const store = configureStore({
    reducer: { auth: authSlice, [libraryApi.reducerPath]: libraryApi.reducer },
    middleware: (getDefault) => getDefault().concat(libraryApi.middleware),
  });
  store.dispatch(
    libraryApi.util.upsertQueryData('getBookDetail', 'book-1', { data: { book: { id: 'book-1', master: MASTER } } } as never)
  );
  const wrapper = ({ children }: { children: React.ReactNode }) => <Provider store={store}>{children}</Provider>;
  return renderHook(() => useAudiobookPlayer('book-1'), { wrapper }).result;
};

describe('useAudiobookPlayer download', () => {
  beforeEach(() => disk.clear());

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
  });
});
