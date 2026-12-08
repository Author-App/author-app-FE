import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { waitFor } from '@testing-library/react-native';
import { persistStore, type Persistor } from 'redux-persist';
import { persistApiReducer } from '../apiCache';
import { resetCacheOnLogout } from '../resetCacheOnLogout';
import { homeApi } from '@/src/store/api/homeApi';
import authSlice, { logOut, updateTokens } from '@/src/store/slices/authSlice';
import { buildHomeFeed } from '@/src/test-utils/homeFeed.fixture';
import { mockFetchJson } from '@/src/test-utils/homeStore';
import { disk } from '@/src/test-utils/fakeFileSystem';

jest.mock('expo-file-system/legacy', () => require('@/src/test-utils/fakeFileSystem').fakeFileSystem);

const makeStore = () =>
  configureStore({
    reducer: { auth: authSlice, [homeApi.reducerPath]: homeApi.reducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().prepend(resetCacheOnLogout.middleware).concat(homeApi.middleware),
  });

const feedOf = (name: string) => buildHomeFeed({ banner: { title: `Welcome back, ${name}` } });

describe('switching accounts', () => {
  let store: ReturnType<typeof makeStore>;

  beforeEach(() => {
    store = makeStore();
    store.dispatch(homeApi.util.upsertQueryData('getHomeFeed', undefined, feedOf('Ali')));
  });

  afterEach(() => {
    store.dispatch(homeApi.util.resetApiState());
  });

  it('fetches the next account its own feed after a logout', async () => {
    const { fetchMock, release } = mockFetchJson(feedOf('Sara'));
    release();

    store.dispatch(logOut());
    const result = await store.dispatch(homeApi.endpoints.getHomeFeed.initiate());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.data?.data.banner?.title).toBe('Welcome back, Sara');
  });

  it('keeps the cache when only the token is refreshed', async () => {
    const { fetchMock } = mockFetchJson(feedOf('Sara'));

    store.dispatch(updateTokens({ access: 'new-token' }));
    const result = await store.dispatch(homeApi.endpoints.getHomeFeed.initiate());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.data?.data.banner?.title).toBe('Welcome back, Ali');
  });
});

describe('book storage on logout', () => {
  const PAGE_KEY = 'BOOK_PDF_PROGRESS_book-1';
  const LINK_KEY = 'BOOK_URL_CACHE_book-1';
  const DOWNLOAD_KEY = 'BOOK_DOWNLOADED_book-1';

  beforeEach(async () => {
    await AsyncStorage.clear();
    await AsyncStorage.multiSet([
      [PAGE_KEY, JSON.stringify({ page: 42, totalPages: 300 })],
      [LINK_KEY, JSON.stringify({ url: 'https://cdn.test/book-1.pdf', cachedAt: Date.now() })],
      [DOWNLOAD_KEY, JSON.stringify({ id: 'book-1', title: 'Dune' })],
      ['@app/lastUpdateId', 'update-1'],
      ['persist:author_app_v2', '{}'],
    ]);
    disk.set('file:///docs/books/book-1.pdf', '%PDF');
    disk.set('file:///docs/audiobooks-v2/book-2.mp3', 'ID3');
    disk.set('file:///docs/avatar.jpg', 'JPEG');
    makeStore().dispatch(logOut());
    // The cleanup is async, so wait until it has run before asserting
    await waitFor(async () => expect(await AsyncStorage.getItem(PAGE_KEY)).toBeNull());
  });

  it('deletes the last account’s downloaded e-books and audiobooks', () => {
    expect([...disk.keys()]).toEqual(['file:///docs/avatar.jpg']);
  });

  it('forgets the last account’s reading page', async () => {
    expect(await AsyncStorage.getItem(PAGE_KEY)).toBeNull();
  });

  it('forgets the last account’s book link, so the next one cannot skip the access check', async () => {
    expect(await AsyncStorage.getItem(LINK_KEY)).toBeNull();
  });

  it('forgets the last account’s downloads, so the next one cannot open them offline', async () => {
    expect(await AsyncStorage.getItem(DOWNLOAD_KEY)).toBeNull();
  });

  it('keeps everything that is not about books', async () => {
    expect(await AsyncStorage.getAllKeys()).toEqual(['@app/lastUpdateId', 'persist:author_app_v2']);
  });
});

describe('saved API cache on logout', () => {
  const HOME_KEY = `persist:${homeApi.reducerPath}`;

  const makePersistedStore = () =>
    configureStore({
      reducer: combineReducers({
        auth: authSlice,
        [homeApi.reducerPath]: persistApiReducer(homeApi.reducerPath, homeApi.reducer),
      }),
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({ serializableCheck: false })
          .prepend(resetCacheOnLogout.middleware)
          .concat(homeApi.middleware),
    });

  const savedQueries = async () =>
    JSON.parse(JSON.parse((await AsyncStorage.getItem(HOME_KEY)) ?? '{}').queries ?? '{}');

  let store: ReturnType<typeof makePersistedStore>;
  let persistor: Persistor;

  beforeEach(async () => {
    await AsyncStorage.clear();
    store = makePersistedStore();
    persistor = await new Promise<Persistor>((resolve) => {
      const p = persistStore(store, null, () => resolve(p));
    });
    store.dispatch(homeApi.util.upsertQueryData('getHomeFeed', undefined, feedOf('Ali')));
    await waitFor(async () => expect(Object.keys(await savedQueries())).toHaveLength(1));
  });

  afterEach(() => {
    persistor.pause();
    store.dispatch(homeApi.util.resetApiState());
  });

  it('deletes the last account’s saved queries, even if the app is killed before redux-persist writes', async () => {
    // Pausing stops every later write, as a kill would.
    persistor.pause();
    store.dispatch(logOut());

    await waitFor(async () => expect(await AsyncStorage.getItem(HOME_KEY)).toBeNull());
  });

  it('never writes the last account’s queries back after the removal', async () => {
    store.dispatch(logOut());
    await waitFor(async () => expect(await AsyncStorage.getItem(HOME_KEY)).toBeNull());
    await persistor.flush();

    expect(await savedQueries()).toEqual({});
  });
});
