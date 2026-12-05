import * as FileSystem from 'expo-file-system/legacy';

// downloadAsync resolves on an HTTP error, so only a complete 200 is moved into the cached path
export async function downloadFile(url: string, fileUri: string, onProgress?: (percent: number) => void) {
  const tempUri = `${fileUri}.download`;
  await FileSystem.makeDirectoryAsync(fileUri.slice(0, fileUri.lastIndexOf('/') + 1), { intermediates: true });

  try {
    const result = await FileSystem.createDownloadResumable(url, tempUri, {}, ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
      if (onProgress && totalBytesExpectedToWrite > 0) {
        onProgress(Math.round((totalBytesWritten / totalBytesExpectedToWrite) * 100));
      }
    }).downloadAsync();

    if (result?.status !== 200) throw new Error(`Download failed with status ${result?.status}`);
    await FileSystem.moveAsync({ from: tempUri, to: fileUri });
  } finally {
    await FileSystem.deleteAsync(tempUri, { idempotent: true });
  }
}
