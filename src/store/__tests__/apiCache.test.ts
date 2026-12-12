import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { waitFor } from '@testing-library/react-native';
import { persistStore, type Persistor } from 'redux-persist';
import { API_CACHE_VERSION, CACHE_MAX_AGE_MS, persistApiReducer } from '../apiCache';
import { exploreApi } from '@/src/store/api/exploreApi';
import { homeApi } from '@/src/store/api/homeApi';
import { libraryApi } from '@/src/store/api/libraryApi';
import { mediaApi } from '@/src/store/api/mediaApi';
import authSlice from '@/src/store/slices/authSlice';
import { mockFetchNeverAnswers, mockFetchRoutes } from '@/src/test-utils/authStore';
import { buildHomeFeed } from '@/src/test-utils/homeFeed.fixture';
import { mockFetchJson } from '@/src/test-utils/homeStore';
import type { GetBookDetailApiResponse, ReviewAggregateResponse } from '@/src/types/api/library.types';
import type { MediaResponse } from '@/src/types/api/explore.types';

const APIS = [homeApi, libraryApi, mediaApi, exploreApi];

const makeStore = () =>
  configureStore({
    reducer: combineReducers({
      auth: authSlice,
      [homeApi.reducerPath]: persistApiReducer(homeApi.reducerPath, homeApi.reducer),
      [libraryApi.reducerPath]: persistApiReducer(libraryApi.reducerPath, libraryApi.reducer),
      [mediaApi.reducerPath]: persistApiReducer(mediaApi.reducerPath, mediaApi.reducer),
      [exploreApi.reducerPath]: persistApiReducer(exploreApi.reducerPath, exploreApi.reducer),
    }),
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ serializableCheck: false }).concat(
        homeApi.middleware,
        libraryApi.middleware,
        mediaApi.middleware,
        exploreApi.middleware
      ),
  });

type Store = ReturnType<typeof makeStore>;

let opened: { store: Store; persistor: Persistor }[] = [];

// A cold start: a new store that loads whatever is on disk.
const startApp = async () => {
  const store = makeStore();
  const persistor = await new Promise<Persistor>((resolve) => {
    const p = persistStore(store, null, () => resolve(p));
  });
  opened.push({ store, persistor });
  return { store, persistor };
};

const readSaved = async (reducerPath: string) => {
  const raw = JSON.parse((await AsyncStorage.getItem(`persist:${reducerPath}`)) ?? '{}');
  return { raw, queries: JSON.parse(raw.queries ?? '{}') };
};

const reviews: ReviewAggregateResponse = {
  averageRating: 4,
  totalRating: 1,
  recommendedCount: 1,
  recommendedPercentage: 100,
  ratingsBreakdown: { '1': 0, '2': 0, '3': 0, '4': 1, '5': 0 },
  userReviews: [],
};

const bookDetail = (id: string): GetBookDetailApiResponse => ({
  status: 'success',
  data: {
    book: {
      id,
      title: `Book ${id}`,
      author: 'Stanley Paden',
      description: '',
      type: 'ebook',
      isFree: false,
      price: 9.99,
      currency: 'USD',
      categories: [],
      tags: [],
      thumbnail: `https://cdn.test/${id}.jpg`,
      master: `https://cdn.test/${id}.pdf?sig=1h`,
      publishedAt: null,
      hasAccess: true,
      bookmark: false,
      createdAt: null,
      updatedAt: null,
    },
    moreBooks: [],
    reviews,
  },
});

const video = (id: string): MediaResponse => ({
  id,
  name: `Video ${id}`,
  durationSec: 60,
  fileUrl: `https://cdn.test/${id}.mp4?sig=1h`,
  mediaType: 'video',
  thumbnail: `https://cdn.test/${id}.jpg`,
  createdAt: null,
  updatedAt: null,
});

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(async () => {
  for (const { store, persistor } of opened) {
    APIS.forEach((api) => store.dispatch(api.util.resetApiState()));
    await persistor.flush();
  }
  opened = [];
});

describe('what is saved', () => {
  it('saves only the allowlisted, fulfilled entries', async () => {
    const { store, persistor } = await startApp();
    await store.dispatch(homeApi.util.upsertQueryData('getHomeFeed', undefined, buildHomeFeed()));
    await store.dispatch(libraryApi.util.upsertQueryData('getBookReviews', 'b1', { status: 'success', data: reviews }));

    const { release } = mockFetchRoutes([{ match: '/events', body: {}, status: 404 }]);
    release();
    await store.dispatch(exploreApi.endpoints.getEvents.initiate());

    mockFetchNeverAnswers();
    store.dispatch(libraryApi.endpoints.getBooks.initiate());

    await persistor.flush();

    expect(Object.keys((await readSaved('homeApi')).queries)).toEqual(['getHomeFeed(undefined)']);
    expect((await readSaved('libraryApi')).queries).toEqual({});
    expect((await readSaved('exploreApi')).queries).toEqual({});
    expect(Object.keys((await readSaved('homeApi')).raw).sort()).toEqual(['_persist', 'queries']);
  });

  it('never saves a book master or a media fileUrl', async () => {
    const { store, persistor } = await startApp();
    await store.dispatch(libraryApi.util.upsertQueryData('getBookDetail', 'b1', bookDetail('b1')));
    await store.dispatch(
      mediaApi.util.upsertQueryData('getMedia', { mediaType: 'video' }, {
        success: true,
        data: { media: [video('m1')], pagination: { currentPage: 1, totalPages: 1, totalCount: 1 } },
      })
    );
    await store.dispatch(
      mediaApi.util.upsertQueryData('getMediaDetail', 'm1', {
        success: true,
        data: { ...video('m1'), moreMedia: [video('m2')] },
      })
    );

    await persistor.flush();

    const book = JSON.stringify((await readSaved('libraryApi')).queries);
    const media = JSON.stringify((await readSaved('mediaApi')).queries);
    expect(book).not.toContain('master');
    expect(book).toContain('https://cdn.test/b1.jpg');
    expect(media).not.toContain('fileUrl');
    expect(media).toContain('https://cdn.test/m2.jpg');
  });
});

describe('loading the saved cache', () => {
  const saveHomeFeed = async (title: string) => {
    const { store, persistor } = await startApp();
    await store.dispatch(homeApi.util.upsertQueryData('getHomeFeed', undefined, buildHomeFeed({ banner: { title } })));
    await store.dispatch(libraryApi.util.upsertQueryData('getBookDetail', 'b1', bookDetail('b1')));
    await persistor.flush();
  };

  const savedTitle = (store: Store) => homeApi.endpoints.getHomeFeed.select()(store.getState()).data?.data.banner?.title;

  it('a cold start shows saved data and still asks the server', async () => {
    await saveHomeFeed('Saved feed');

    const { store } = await startApp();
    expect(savedTitle(store)).toBe('Saved feed');
    expect(libraryApi.endpoints.getBookDetail.select('b1')(store.getState()).data?.data.book.title).toBe('Book b1');

    // Saved a moment ago, so only the load step makes this mount refetch.
    const { fetchMock } = mockFetchJson(buildHomeFeed());
    const mount = store.dispatch(homeApi.endpoints.getHomeFeed.initiate());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(savedTitle(store)).toBe('Saved feed');
    mount.unsubscribe();
  });

  it('drops the saved cache when the version changed', async () => {
    await saveHomeFeed('Old shape');
    const { raw } = await readSaved('homeApi');
    raw._persist = JSON.stringify({ version: API_CACHE_VERSION - 1, rehydrated: true });
    await AsyncStorage.setItem('persist:homeApi', JSON.stringify(raw));

    const { store } = await startApp();

    expect(savedTitle(store)).toBeUndefined();
  });

  it('drops a saved entry older than 30 days and keeps one exactly 30 days old', async () => {
    const NOW = Date.UTC(2026, 11, 6);
    const clock = jest.spyOn(Date, 'now');
    const { store, persistor } = await startApp();

    clock.mockReturnValue(NOW - CACHE_MAX_AGE_MS - 1);
    await store.dispatch(libraryApi.util.upsertQueryData('getBookDetail', 'too-old', bookDetail('too-old')));
    clock.mockReturnValue(NOW - CACHE_MAX_AGE_MS);
    await store.dispatch(libraryApi.util.upsertQueryData('getBookDetail', 'at-limit', bookDetail('at-limit')));
    await persistor.flush();

    clock.mockReturnValue(NOW);
    const { store: next } = await startApp();
    const select = (id: string) => libraryApi.endpoints.getBookDetail.select(id)(next.getState()).data;

    expect(select('too-old')).toBeUndefined();
    expect(select('at-limit')?.data.book.id).toBe('at-limit');
  });
});
