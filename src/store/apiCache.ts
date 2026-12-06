import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Action, Reducer, UnknownAction } from '@reduxjs/toolkit';
import { QueryStatus } from '@reduxjs/toolkit/query';
import { createTransform, KEY_PREFIX, persistReducer, REHYDRATE } from 'redux-persist';

// Bump when the response shape of a persisted endpoint changes. A mismatch drops the saved cache.
export const API_CACHE_VERSION = 1;
export const CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
export const PERSISTED_KEEP_SEC = 7 * 24 * 60 * 60;
export const REFETCH_AFTER_SEC = 300;

export const PERSISTED_ENDPOINTS = new Set([
  'getMe',
  'getHomeFeed',
  'getBooks',
  'getBookDetail',
  'getArticles',
  'getArticleDetail',
  'getEvents',
  'getEventDetail',
  'getCommunities',
  'getMedia',
  'getMediaDetail',
]);

// The backend signs these for 1 hour, so a saved one is dead by the next launch.
const SIGNED_LINK_KEYS = new Set(['master', 'fileUrl']);

type Entry = { status?: string; endpointName?: string; fulfilledTimeStamp?: number; data?: unknown };
type Queries = Record<string, Entry | undefined>;

const pickQueries = (queries: Queries, keep: (entry: Entry) => boolean, change: (entry: Entry) => Entry) =>
  Object.fromEntries(
    Object.entries(queries)
      .filter((pair): pair is [string, Entry] => !!pair[1] && keep(pair[1]))
      .map(([key, entry]) => [key, change(entry)])
  );

const toSaved = (queries: Queries) =>
  pickQueries(
    queries,
    (entry) => entry.status === QueryStatus.fulfilled && PERSISTED_ENDPOINTS.has(entry.endpointName ?? ''),
    (entry) => ({
      ...entry,
      data: JSON.parse(JSON.stringify(entry.data, (key, value) => (SIGNED_LINK_KEYS.has(key) ? undefined : value))),
    })
  );

const fromSaved = (queries: Queries) => {
  const now = Date.now();
  return pickQueries(
    queries,
    (entry) => now - (entry.fulfilledTimeStamp ?? 0) <= CACHE_MAX_AGE_MS,
    // Saved entries miss their signed links, so the first mount must refetch even if the app was closed for a minute.
    (entry) => ({ ...entry, fulfilledTimeStamp: Math.min(entry.fulfilledTimeStamp ?? 0, now - REFETCH_AFTER_SEC * 1000) })
  );
};

const queriesTransform = createTransform<Queries, Queries>(toSaved, fromSaved, { whitelist: ['queries'] });

export const persistedApiKeys = new Set<string>();

export const persistApiReducer = <S, A extends Action>(reducerPath: string, reducer: Reducer<S, A>) => {
  persistedApiKeys.add(`${KEY_PREFIX}${reducerPath}`);
  return persistReducer(
    {
      key: reducerPath,
      storage: AsyncStorage,
      version: API_CACHE_VERSION,
      whitelist: ['queries'],
      transforms: [queriesTransform],
      migrate: async (state) => (state?._persist.version === API_CACHE_VERSION ? state : undefined),
      // RTK Query merges the saved queries itself, through extractRehydrationInfo.
      stateReconciler: false,
    },
    reducer
  );
};

export const rehydrateApiCache = <S>(action: UnknownAction, { reducerPath }: { reducerPath: string }) =>
  action.type === REHYDRATE && action.key === reducerPath && action.payload
    ? ({ mutations: {}, provided: { tags: {}, keys: {} }, ...action.payload } as S)
    : undefined;
