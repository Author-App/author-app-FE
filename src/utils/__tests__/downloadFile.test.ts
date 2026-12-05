import { downloadFile } from '../downloadFile';
import { disk, server } from '@/src/test-utils/fakeFileSystem';

jest.mock('expo-file-system/legacy', () => require('@/src/test-utils/fakeFileSystem').fakeFileSystem);

const BOOK = 'file:///docs/audiobooks/book-1.mp3';

describe('downloadFile', () => {
  beforeEach(() => disk.clear());

  it('never caches the error page of a failed download', async () => {
    server.answer = { status: 403, body: '<Error>AccessDenied</Error>' };

    await expect(downloadFile('https://cdn/book-1.mp3', BOOK)).rejects.toThrow('403');
    expect([...disk.keys()]).toEqual([]);
  });

  it('leaves nothing on disk when the connection drops halfway', async () => {
    server.answer = { status: 200, body: 'ID3 first half', dropped: true };

    await expect(downloadFile('https://cdn/book-1.mp3', BOOK)).rejects.toThrow();
    expect([...disk.keys()]).toEqual([]);
  });

  it('caches a complete download at the book path', async () => {
    server.answer = { status: 200, body: 'ID3 whole book' };

    await downloadFile('https://cdn/book-1.mp3', BOOK);

    expect([...disk.entries()]).toEqual([[BOOK, 'ID3 whole book']]);
  });
});
