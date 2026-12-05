import * as FileSystem from 'expo-file-system/legacy';

// A new folder, because the old one may hold error pages saved as MP3s (BUG_LOG 3.5)
export const audiobookPath = (bookId: string) => `${FileSystem.documentDirectory}audiobooks-v2/${bookId}.mp3`;

// Remove once every supported app version includes BUG_LOG 3.5
export const dropUnverifiedAudiobooks = () =>
  FileSystem.deleteAsync(`${FileSystem.documentDirectory}audiobooks/`, { idempotent: true }).catch(() => {});
