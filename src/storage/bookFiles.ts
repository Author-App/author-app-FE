import * as FileSystem from 'expo-file-system/legacy';

const EBOOKS_DIR = `${FileSystem.documentDirectory}books/`;
// A new folder, because the old one may hold error pages saved as MP3s (BUG_LOG 3.5)
const AUDIOBOOKS_DIR = `${FileSystem.documentDirectory}audiobooks-v2/`;

export const ebookPath = (bookId: string) => `${EBOOKS_DIR}${bookId}.pdf`;
export const audiobookPath = (bookId: string) => `${AUDIOBOOKS_DIR}${bookId}.mp3`;

export const deleteDownloadedBooks = () =>
  Promise.all([EBOOKS_DIR, AUDIOBOOKS_DIR].map((dir) => FileSystem.deleteAsync(dir, { idempotent: true })));

// Remove once every supported app version includes BUG_LOG 3.5
export const dropUnverifiedAudiobooks = () =>
  FileSystem.deleteAsync(`${FileSystem.documentDirectory}audiobooks/`, { idempotent: true }).catch(() => {});
