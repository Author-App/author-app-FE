import { dropUnverifiedAudiobooks } from '../audiobookCache';
import { disk } from '@/src/test-utils/fakeFileSystem';

jest.mock('expo-file-system/legacy', () => require('@/src/test-utils/fakeFileSystem').fakeFileSystem);

describe('dropUnverifiedAudiobooks', () => {
  it('deletes audiobooks saved before downloads were checked and keeps the verified ones', async () => {
    disk.set('file:///docs/audiobooks/book-1.mp3', '<Error>AccessDenied</Error>');
    disk.set('file:///docs/audiobooks-v2/book-2.mp3', 'ID3 whole book');
    disk.set('file:///docs/books/book-3.pdf', '%PDF');

    await dropUnverifiedAudiobooks();

    expect([...disk.keys()]).toEqual(['file:///docs/audiobooks-v2/book-2.mp3', 'file:///docs/books/book-3.pdf']);
  });
});
