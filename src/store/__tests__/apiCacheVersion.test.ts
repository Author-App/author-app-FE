import { API_CACHE_VERSION } from '../apiCache';

// tsconfig loads no Node types, so these two say only what the test uses.
const { createHash } = jest.requireActual<{
  createHash(algorithm: 'sha256'): { update(data: string): void; digest(encoding: 'hex'): string };
}>('crypto');
const { readFileSync } = jest.requireActual<{ readFileSync(path: string, encoding: 'utf8'): string }>('fs');

// The response types of every endpoint in PERSISTED_ENDPOINTS, and every file they import.
const TYPE_FILES = [
  'src/types/api/common.types.ts',
  'src/types/api/home.types.ts',
  'src/types/api/library.types.ts',
  'src/types/api/explore.types.ts',
  'src/types/api/user.types.ts',
];

const LOCK = { version: 1, hash: 'cf443983268a2f60111c0f17bc48dea74986ba47befa521a5edae7df6f607f25' };

const hashTypeFiles = () => {
  const hash = createHash('sha256');
  for (const file of TYPE_FILES) hash.update(readFileSync(file, 'utf8'));
  return hash.digest('hex');
};

describe('persisted API cache version', () => {
  it('is bumped whenever a persisted response type changes', () => {
    const current = { version: API_CACHE_VERSION, hash: hashTypeFiles() };
    const message =
      'A persisted response type file changed. If a saved response shape changed, bump API_CACHE_VERSION ' +
      'in src/store/apiCache.ts. Then set LOCK in src/store/__tests__/apiCacheVersion.test.ts to ' +
      JSON.stringify(current);

    if (current.version !== LOCK.version || current.hash !== LOCK.hash) throw new Error(message);
  });
});
