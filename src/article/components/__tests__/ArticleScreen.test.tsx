import { configureStore } from '@reduxjs/toolkit';
import { cleanup } from '@testing-library/react-native';
import { renderWithProviders, screen, waitFor } from '@/src/test-utils/render';

import { ArticleScreen } from '../ArticleScreen';
import { exploreApi } from '@/src/store/api/exploreApi';
import { homeApi } from '@/src/store/api/homeApi';
import authSlice from '@/src/store/slices/authSlice';
import { mockFetchJson } from '@/src/test-utils/homeStore';
import type { ArticleDetailResponse } from '@/src/types/api/explore.types';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'a1' }),
  useRouter: () => ({ back: jest.fn() }),
}));

// A 500 is retried twice with backoff, up to 2.5 s, before the screen sees the error
const AFTER_RETRIES = { timeout: 4000 };

const makeStore = () =>
  configureStore({
    reducer: {
      auth: authSlice,
      [exploreApi.reducerPath]: exploreApi.reducer,
      [homeApi.reducerPath]: homeApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(exploreApi.middleware),
  });

const article: ArticleDetailResponse = {
  id: 'a1',
  title: 'On Writing',
  author: { name: 'Stanley Paden' },
  publishedAt: '2026-01-10T00:00:00.000Z',
  createdAt: '2026-01-10T00:00:00.000Z',
  updatedAt: '2026-01-10T00:00:00.000Z',
  content: 'The first line.',
};

describe('ArticleScreen', () => {
  let store: ReturnType<typeof makeStore>;

  beforeEach(() => {
    store = makeStore();
  });

  afterEach(() => {
    cleanup();
    store.dispatch(exploreApi.util.resetApiState());
  });

  it('keeps the saved article on screen when a refresh fails', async () => {
    await store.dispatch(
      exploreApi.util.upsertQueryData('getArticleDetail', 'a1', { success: true, data: article })
    );
    renderWithProviders(<ArticleScreen />, { store });
    expect(screen.getAllByText('On Writing').length).toBeGreaterThan(0);

    mockFetchJson({ message: 'Server down' }, 500).release();
    store.dispatch(exploreApi.util.invalidateTags([{ type: 'Articles', id: 'a1' }]));

    await waitFor(
      () => expect(store.getState().exploreApi.queries['getArticleDetail("a1")']?.status).toBe('rejected'),
      AFTER_RETRIES
    );
    expect(screen.getAllByText('On Writing').length).toBeGreaterThan(0);
    expect(screen.queryByText("We couldn't load this article. Please try again.")).not.toBeOnTheScreen();
  });

  it('shows the error with Retry when there is no saved article and the request fails', async () => {
    mockFetchJson({ message: 'Server down' }, 500).release();
    renderWithProviders(<ArticleScreen />, { store });

    expect(
      await screen.findByText("We couldn't load this article. Please try again.", {}, AFTER_RETRIES)
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen();
  });
});
