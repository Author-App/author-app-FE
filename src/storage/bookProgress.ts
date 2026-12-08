import AsyncStorage from "@react-native-async-storage/async-storage";
import type { BookResponse } from "@/src/types/api/library.types";

const PROGRESS_PREFIX = "BOOK_PDF_PROGRESS_";
const URL_CACHE_PREFIX = "BOOK_URL_CACHE_";
const DOWNLOADED_PREFIX = "BOOK_DOWNLOADED_";
const URL_EXPIRY_MS = 55 * 60 * 1000; // 55 minutes (5 min buffer before 1 hour expiry)


export const getPdfProgress = async (bookId: string) => {
  const data = await AsyncStorage.getItem(`${PROGRESS_PREFIX}${bookId}`);
  return data ? JSON.parse(data) : null;
};

export const savePdfProgress = async (
  bookId: string,
  page: number,
  totalPages: number
) => {
  const percentage = Math.round((page / totalPages) * 100);

  await AsyncStorage.setItem(
    `${PROGRESS_PREFIX}${bookId}`,
    JSON.stringify({
      page,
      totalPages,
      percentage,
      updatedAt: Date.now(),
    })
  );
};

interface CachedUrl {
  url: string;
  cachedAt: number;
}


export const getCachedSignedUrl = async (bookId: string): Promise<string | null> => {
  try {
    const data = await AsyncStorage.getItem(`${URL_CACHE_PREFIX}${bookId}`);
    if (!data) return null;

    const cached: CachedUrl = JSON.parse(data);
    const now = Date.now();

    // Check if URL is still valid (within expiry window)
    if (now - cached.cachedAt < URL_EXPIRY_MS) {
      return cached.url;
    }

    // Expired - clear cache
    await AsyncStorage.removeItem(`${URL_CACHE_PREFIX}${bookId}`);
    return null;
  } catch {
    return null;
  }
};

export const cacheSignedUrl = async (bookId: string, url: string): Promise<void> => {
  await AsyncStorage.setItem(
    `${URL_CACHE_PREFIX}${bookId}`,
    JSON.stringify({
      url,
      cachedAt: Date.now(),
    })
  );
};


export const clearCachedSignedUrl = async (bookId: string): Promise<void> => {
  await AsyncStorage.removeItem(`${URL_CACHE_PREFIX}${bookId}`);
};

// Keys carry no user: the next account would open at this one's page, and skip the access check.
export const clearAllBookStorage = async (): Promise<void> => {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(
    keys.filter((key) => [PROGRESS_PREFIX, URL_CACHE_PREFIX, DOWNLOADED_PREFIX].some((prefix) => key.startsWith(prefix)))
  );
};

// The signed link expires within the hour, so it is not kept
export const saveDownloadedBook = async ({ master: _master, ...book }: BookResponse): Promise<void> => {
  await AsyncStorage.setItem(`${DOWNLOADED_PREFIX}${book.id}`, JSON.stringify(book));
};

export const getDownloadedBook = async (bookId: string): Promise<BookResponse | null> => {
  const data = await AsyncStorage.getItem(`${DOWNLOADED_PREFIX}${bookId}`);
  return data ? JSON.parse(data) : null;
};

export const getDownloadedBooks = async (): Promise<BookResponse[]> => {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(DOWNLOADED_PREFIX));
  const entries = await AsyncStorage.multiGet(keys);
  return entries.flatMap(([, value]) => (value ? [JSON.parse(value)] : []));
};
