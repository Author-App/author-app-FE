export type DownloadAnswer = { status: number; body: string; dropped?: boolean; wait?: Promise<void> };

export const disk = new Map<string, string>();
export const server: { answer: DownloadAnswer } = { answer: { status: 200, body: '' } };

// In-memory stand-in for expo-file-system/legacy: downloads write the server's answer, moves really move.
export const fakeFileSystem = {
  documentDirectory: 'file:///docs/',
  makeDirectoryAsync: async () => {},
  getInfoAsync: async (uri: string) => ({ exists: disk.has(uri), size: disk.get(uri)?.length ?? 0 }),
  deleteAsync: async (uri: string) => {
    for (const path of [...disk.keys()]) if (path === uri || (uri.endsWith('/') && path.startsWith(uri))) disk.delete(path);
  },
  moveAsync: async ({ from, to }: { from: string; to: string }) => {
    disk.set(to, disk.get(from)!);
    disk.delete(from);
  },
  createDownloadResumable: (_url: string, uri: string) => ({
    downloadAsync: async () => {
      await server.answer.wait;
      disk.set(uri, server.answer.body);
      if (server.answer.dropped) throw new Error('The network connection was lost.');
      return { status: server.answer.status };
    },
  }),
};
