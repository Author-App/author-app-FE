import { useState, useEffect, useCallback, useRef } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import { downloadFile } from '@/src/utils/downloadFile';
import { audiobookPath } from '@/src/storage/bookFiles';
import { getDownloadedBook, saveDownloadedBook } from '@/src/storage/bookProgress';
import type { BookResponse } from '@/src/types/api/library.types';

import { useGetBookDetailQuery, useUpdateAudiobookProgressMutation } from '@/src/store/api/libraryApi';

interface ProgressData {
  position: number;
  duration: number;
  progress: number;
}

export function useAudiobookPlayer(bookId: string | undefined) {
  const router = useRouter();
  const [updateAudiobookProgress] = useUpdateAudiobookProgressMutation();
  
  // Audio state
  const [audioUrl, setAudioUrl] = useState<string | undefined>();
  const [initialPosition, setInitialPosition] = useState(0);
  const [isCheckingDisk, setIsCheckingDisk] = useState(false);
  const [hasFinishedDownload, setHasFinishedDownload] = useState(false);

  // Progress tracking
  const hasSavedRef = useRef(false);
  const lastPositionRef = useRef(0);

  // API query
  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useGetBookDetailQuery(bookId!, {
    skip: !bookId,
  });

  const apiBook = data?.data?.book;
  const masterUrl = apiBook?.master;
  const [downloadedBook, setDownloadedBook] = useState<BookResponse | null>(null);
  const [hasNoLocalCopy, setHasNoLocalCopy] = useState(false);
  const book = apiBook ?? downloadedBook ?? undefined;

  // Track progress from AudioPlayer callback
  const handleProgressUpdate = useCallback((progressData: ProgressData) => {
    lastPositionRef.current = progressData.position;
  }, []);

  // Save audiobook progress to server
  const saveProgress = useCallback(async () => {
    if (!bookId || hasSavedRef.current) return;

    const currentPositionMs = lastPositionRef.current;
    const currentPositionSec = Math.floor(currentPositionMs / 1000);

    // Only save if user listened past 5 seconds
    if (currentPositionSec < 5) return;

    hasSavedRef.current = true;

    try {
      await updateAudiobookProgress({
        bookId,
        currentPositionSec,
      }).unwrap();
    } catch (error) {
      console.warn('[useAudiobookPlayer] Failed to save progress:', error);
      hasSavedRef.current = false;
    }
  }, [bookId, updateAudiobookProgress]);

  // Handle back navigation with progress save
  const handleBack = useCallback(async () => {
    await saveProgress();
    router.back();
  }, [saveProgress, router]);

  // Reset refs when bookId changes
  useEffect(() => {
    hasSavedRef.current = false;
    lastPositionRef.current = 0;
  }, [bookId]);

  // Save on unmount
  useEffect(() => {
    return () => {
      if (!hasSavedRef.current) {
        saveProgress();
      }
    };
  }, [saveProgress]);

  // Calculate initial position from saved progress (backend returns seconds)
  useEffect(() => {
    if (book?.progress?.currentPositionSec) {
      setInitialPosition(book.progress.currentPositionSec * 1000);
    }
  }, [book?.progress?.currentPositionSec]);

  // Online: play the file if it is on disk, else stream and download it for next time. Offline: play only a book this account downloaded.
  useEffect(() => {
    if (!bookId || (!masterUrl && !isError)) return;

    let mounted = true;
    const fileUri = audiobookPath(bookId);
    // Never swap the source mid-play: a newly signed link or a finished download waits for the next open
    const play = (uri: string) => setAudioUrl((current) => current ?? uri);

    const setupAudio = async () => {
      setIsCheckingDisk(true);

      try {
        const info = await FileSystem.getInfoAsync(fileUri);
        const isOnDisk = info.exists && (info.size ?? 0) >= 1000;

        if (!masterUrl) {
          const downloaded = isOnDisk ? await getDownloadedBook(bookId) : null;
          if (!mounted) return;
          if (downloaded) {
            setDownloadedBook(downloaded);
            play(fileUri);
          } else {
            setHasNoLocalCopy(true);
          }
          return;
        }

        if (isOnDisk) return play(fileUri);

        play(masterUrl);
        downloadFile(masterUrl, fileUri).then(
          () => setHasFinishedDownload(true),
          (err) => console.warn('[useAudiobookPlayer] Download failed, still streaming:', err)
        );
      } catch (err) {
        console.error('Audio setup error:', err);
        if (!mounted) return;
        if (masterUrl) play(masterUrl);
        else setHasNoLocalCopy(true);
      } finally {
        if (mounted) setIsCheckingDisk(false);
      }
    };

    setupAudio();

    return () => {
      mounted = false;
    };
  }, [bookId, masterUrl, isError]);

  // Saved from an effect, so a download that ends after the player closed (or after logout) saves nothing
  useEffect(() => {
    if (apiBook && bookId && (hasFinishedDownload || audioUrl === audiobookPath(bookId))) saveDownloadedBook(apiBook);
  }, [apiBook, bookId, audioUrl, hasFinishedDownload]);

  // Format duration for display
  const formattedDuration = (() => {
    if (!book?.durationSec) return '';
    const hours = Math.floor(book.durationSec / 3600);
    const minutes = Math.floor((book.durationSec % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes} min`;
  })();

  return {
    // Data
    book,
    audioUrl,
    initialPosition,
    formattedDuration,
    // Loading states
    isLoading: isLoading || isCheckingDisk,
    isAudioReady: !!audioUrl,
    // Error states
    isError: isError && hasNoLocalCopy,
    // Callbacks
    handleProgressUpdate,
    handleBack,
    refetch,
  };
}
