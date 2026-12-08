import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithRetry } from './baseQuery';
import { UPLOAD_TIMEOUT_MS } from './requestTimeouts';
import { PERSISTED_KEEP_SEC, REFETCH_AFTER_SEC, rehydrateApiCache } from '../apiCache';
import type { ApiResponse } from '@/src/types/api/common.types';
import type {
  GetMeResponse,
  DeleteAccountResponse,
  UpdateProfileRequest,
  ChangePasswordRequest,
} from '@/src/types/api/user.types';

export const userApi = createApi({
  reducerPath: 'userApi',
  baseQuery: baseQueryWithRetry,
  refetchOnReconnect: true,
  refetchOnMountOrArgChange: REFETCH_AFTER_SEC,
  extractRehydrationInfo: rehydrateApiCache,
  tagTypes: ['User'],

  endpoints: (builder) => ({
    /**
     * GET /auth/me
     * Fetches current authenticated user's profile
     */
    getMe: builder.query<ApiResponse<GetMeResponse>, void>({
      query: () => ({
        url: '/auth/me',
        method: 'GET',
      }),
      providesTags: ['User'],
      keepUnusedDataFor: PERSISTED_KEEP_SEC,
    }),

    /**
     * PATCH /profile
     * Updates user profile (name)
     */
    updateProfile: builder.mutation<ApiResponse<GetMeResponse>, UpdateProfileRequest>({
      query: (body) => ({
        url: '/profile',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['User'],
    }),

    /**
     * POST /profile/upload-image
     * Uploads user profile image
     */
    uploadProfileImage: builder.mutation<ApiResponse<GetMeResponse>, FormData>({
      query: (formData) => ({
        url: '/profile/upload-image',
        method: 'POST',
        body: formData,
        timeout: UPLOAD_TIMEOUT_MS,
      }),
      invalidatesTags: ['User'],
    }),

    /**
     * POST /password/change
     * Changes user password
     */
    changePassword: builder.mutation<ApiResponse<{ message: string }>, ChangePasswordRequest>({
      query: (body) => ({
        url: '/password/change',
        method: 'POST',
        body,
      }),
    }),

    /**
     * DELETE /account
     * Permanently deletes user account
     */
    deleteAccount: builder.mutation<ApiResponse<DeleteAccountResponse>, void>({
      query: () => ({
        url: '/account',
        method: 'DELETE',
      }),
    }),

    /**
     * POST /banner/welcome/dismiss
     * Dismisses the welcome banner for the user
     */
    dismissWelcomeBanner: builder.mutation<ApiResponse<{ message: string }>, void>({
      query: () => ({
        url: '/banner/welcome/dismiss',
        method: 'POST',
      }),
      invalidatesTags: ['User'],
    }),
  }),
});

export const {
  useGetMeQuery,
  useLazyGetMeQuery,
  useUpdateProfileMutation,
  useUploadProfileImageMutation,
  useChangePasswordMutation,
  useDeleteAccountMutation,
  useDismissWelcomeBannerMutation,
} = userApi;
