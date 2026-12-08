import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { haptics } from '@/src/utils/haptics';
import { readerHref } from '@/src/utils/bookHelpers';
import {
  useGetBookDetailQuery,
  useRateBookMutation,
} from '@/src/store/api/libraryApi';
import { useAppSelector } from '@/src/store/hooks';
import {
  selectBook,
  selectMoreBooks,
  selectRatingStats,
  selectHasAccess,
} from '@/src/store/selectors/bookSelectors';
import { useBookPurchase } from '@/src/hooks/useBookPurchase';
import type { RateBookRequest } from '@/src/types/api/library.types';

export function useBookDetail(bookId: string | undefined) {
  const router = useRouter();

  // API queries - trigger the fetch
  const { isLoading, isFetching, isError, refetch } = useGetBookDetailQuery(
    bookId!,
    { skip: !bookId }
  );

  // Select data from cache using memoized selectors
  const book = useAppSelector(selectBook(bookId ?? ''));
  const moreBooks = useAppSelector(selectMoreBooks(bookId ?? ''));
  const ratingStats = useAppSelector(selectRatingStats(bookId ?? ''));
  const hasAccess = useAppSelector(selectHasAccess(bookId ?? ''));

  const [rateBookMutation, { isLoading: isSubmittingReview }] =
    useRateBookMutation();

  // Review modal state
  const [isReviewModalVisible, setReviewModalVisible] = useState(false);

  // Purchase hook
  const { isPurchasing, purchase } = useBookPurchase({
    onSuccess: (isConfirmed) => {
      refetch();
      if (!isConfirmed) {
        Alert.alert('Payment received', "We're confirming your purchase. Come back to this book in a few minutes and it will be unlocked.");
      }
    },
    onError: (message) => alert(message),
  });

  // Navigate to reader/player
  const startReading = useCallback(() => {
    if (!book) return;
    haptics.medium();

    router.push(readerHref(book) as Href);
  }, [book, router]);

  // Purchase book
  const purchaseBook = useCallback(() => {
    if (!bookId) return;
    haptics.medium();
    purchase(bookId);
  }, [bookId, purchase]);

  // Submit review
  const submitReview = useCallback(
    async (rating?: number, comment?: string) => {
      if (!bookId) return;

      try {
        const payload: RateBookRequest = {
          rating: rating ?? 0,
        };

        if (comment && comment.trim().length > 0) {
          payload.comment = comment.trim();
        }

        await rateBookMutation({
          id: bookId,
          body: payload,
        }).unwrap();

        haptics.success();
        alert('Review submitted successfully');
        setReviewModalVisible(false);
        refetch();
      } catch (error) {
        const errorData = error as { data?: { message?: string } };
        alert(errorData?.data?.message || 'Failed to submit review');
      }
    },
    [bookId, rateBookMutation, refetch]
  );

  // Navigate to related book
  const openRelatedBook = useCallback(
    (relatedBookId: string) => {
      haptics.light();
      router.push(`/(app)/book/${relatedBookId}` as Href);
    },
    [router]
  );

  return {
    // Data
    book,
    moreBooks,
    ratingStats,
    hasAccess,

    // Loading states
    isLoading,
    isFetching,
    isError,
    isSubmittingReview,
    isPurchasing,

    // Review modal
    isReviewModalVisible,
    setReviewModalVisible,

    // Actions
    refetch,
    startReading,
    purchaseBook,
    submitReview,
    openRelatedBook,
  };
}
