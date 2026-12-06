import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithRetry } from './baseQuery';
import { PERSISTED_KEEP_SEC, REFETCH_AFTER_SEC, rehydrateApiCache } from '../apiCache';
import type { ApiResponse } from '@/src/types/api/common.types';
import type { HomeFeedResponse } from '@/src/types/api/home.types';

export const homeApi = createApi({
  reducerPath: 'homeApi',
  baseQuery: baseQueryWithRetry,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: REFETCH_AFTER_SEC,
  extractRehydrationInfo: rehydrateApiCache,
  tagTypes: ['HomeFeed'],

  endpoints: (builder) => ({
    /**
     * GET /home
     * Fetches main home feed with banner, trending books, articles, audiobooks
     */
    getHomeFeed: builder.query<ApiResponse<HomeFeedResponse>, void>({
      query: () => ({
        url: '/home',
        method: 'GET',
      }),
      providesTags: ['HomeFeed'],
      keepUnusedDataFor: PERSISTED_KEEP_SEC,
    }),
  }),
});

export const { useGetHomeFeedQuery } = homeApi;
