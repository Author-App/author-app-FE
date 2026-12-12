# P2: Persisted cache (offline first)

Branch: `fix/offline-and-poor-connectivity`. Background and P0/P1: `docs/OFFLINE.md`.

## Goal

Open the app with no network and see Home, Library, Explore and every screen you already visited, as you left them. Online, show the saved data at once and refresh it in the background, with no skeleton.

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | `redux-persist` saves chosen RTK Query entries to AsyncStorage, one persist key per API slice. | `redux-persist` and AsyncStorage are already used. The cache is a few hundred KB and read once at launch, so MMKV has no measured need. One key per slice keeps each value far under Android's 2 MB row limit. |
| D2 | Persisted: `userApi.getMe`, `homeApi.getHomeFeed`, `libraryApi.getBooks`, `libraryApi.getBookDetail`, `exploreApi.getArticles`, `getArticleDetail`, `getEvents`, `getEventDetail`, `getCommunities`, `mediaApi.getMedia`, `getMediaDetail`. Only entries with status `fulfilled`. | Read-only, shown at launch or worth reading offline, small. |
| D3 | Never persisted: `authApi`, `ordersApi`, `printApi`, `pushTokenApi`, `bugReportApi`, `getCommunityDetail`, `getBookReviews`, every mutation, and RTK's `subscriptions` and `config`. | Money must be live. Community detail is a live chat holding other people's messages. Reviews have little offline value. |
| D4 | A persisted entry never holds a playable or readable signed link. `master` (books) and `fileUrl` (media) are removed before saving. Image links (covers, thumbnails, avatars) are kept. | The backend signs every storage link for 1 hour (`author-app-be` `storage.service.ts`). A saved `master` or `fileUrl` is dead within the hour, and a player could start on it before fresh data arrives. `expo-image` caches images on disk by full URL, so a saved image link still shows offline. |
| D5 | Persisted APIs set `refetchOnMountOrArgChange: 300`. | Saved entries load as `fulfilled`, and RTK Query does not fetch on mount when it already has data. Without this, a cold start would never refresh. 300 s keeps today's freshness online. |
| D6 | Persisted endpoints set `keepUnusedDataFor` to 7 days. | The current 5 to 10 minutes would remove a saved entry from memory, and then from disk, soon after launch. |
| D7 | Saved entries older than 30 days (by `fulfilledTimeStamp`) are dropped when the cache loads. | Online, a saved entry is replaced seconds after launch, so age only matters offline, where old data beats nothing. The limit only stops old book details piling up. `keepUnusedDataFor` cannot do this: its timers stop while the app is closed. |
| D8 | `API_CACHE_VERSION`, bumped by hand when a persisted response shape changes. On a mismatch the saved cache is dropped. A tripwire test fails when a persisted response type file changes without a bump. The rule also goes in CLAUDE.md. | New app code must never read an old saved shape. Dropping on every build would empty the offline cache after each OTA update. |
| D9 | Logout also removes the saved keys from disk, in `resetCacheOnLogout`. | `redux-persist` writes later. If the app is killed before that write, the last account's data stays on disk. |
| D10 | A screen shows its error only when it has no data. Data plus a failed refresh keeps the data. | Home already works this way. Library, Explore and the detail screens show the error over cached data today. |
| D11 | No new stale marker. The "You're offline" strip and Home's "Showing saved content" toast are the signals. | Online, the refresh takes seconds. Offline, the strip already says it. |
| D12 | The P1.1 Library fallback stays, narrower: downloaded books are listed only when the request failed **and** Library has no cached books. With a cache, a tap goes through the normal detail screen. | A version bump or the 30-day limit can leave no cache offline. The user must still reach books they downloaded. The download record also stays as proof that this account downloaded the book. |
| D13 | `userApi.getProfileImage` is deleted. | Zero callers. The avatar comes from `getMe`. |

## Behaviour

| Situation | What the user sees |
|---|---|
| Cold start online, with a cache | Saved data at once, no skeleton. Each screen refetches in the background and swaps in fresh data. |
| Cold start online, no cache | Same as today: skeleton, then data. |
| Cold start offline, with a cache | Saved data on every screen visited before, plus the offline strip. No error screen. |
| Cold start offline, no cache, or a cache older than 30 days | Same as today: error with Retry. Library lists downloaded books (D12). |
| Offline, a screen never visited | Error with Retry. |
| Offline, video or podcast page | Title, description and related items. The player has no source, because `fileUrl` was not saved. |
| Offline, book detail, then Read Now | Detail from the cache. The reader opens the downloaded file as today. |
| Online, refresh fails with data on screen | The data stays (D10). Home keeps its toast. |
| Logout | Memory and disk cache are empty. The next account starts with no saved data. |
| App update that bumps `API_CACHE_VERSION` | First launch behaves like "no cache". |

## Out of scope

- MMKV, or any new storage dependency.
- A per-screen "last updated" or stale label.
- Persisting community chat, reviews, or anything with money.
- Offline video and podcast playback (needs downloads, like books).
- Queuing writes made offline (progress, reviews, messages).
- The unused Zod `createResponseValidator`. Noted, not touched here.

## Risks, and how each is tested

| Risk | Test |
|---|---|
| Another account sees the last one's data | After `logOut`, AsyncStorage holds no saved query for any persisted key, read with `waitFor` (T2). |
| An old shape loaded after an update | A saved cache with a lower version is dropped on load (T1). A changed type file without a bump fails the tripwire test (T3). |
| A dead signed link reaches a player | The saved book detail has no `master`, the saved media entries have no `fileUrl` (T1). |
| A cold start never refreshes | After loading a saved cache into a new store, mounting the query sends a request and the saved data shows before it answers (T1). |
| Money or chat on disk | Saved state holds only the D2 endpoints, `fulfilled` entries only (T1). |
| Cached data hidden by an error screen | A screen seeded with data whose refetch fails still shows the data (T4). |
| Library offline with no cache | No cached books plus a failed request lists the downloaded books; cached books plus a failed request lists the cached books (T5). |
| Size | Covered by D2 and D7. Not tested. |

Not tested in Jest, checked by hand: a Release build cold start offline on the simulator (`npx expo run:ios --configuration Release`, Mac Wi-Fi off), and that `expo-image` shows a cached cover offline.

## Tickets

Order and parallel runs:

- **Wave 1, in parallel:** T1, T4, T5. No shared files.
- **Wave 2, after T1, in parallel:** T2, T3. No shared files.
- Phase 5 (after all): the P2 BUG_LOG entry, `OFFLINE.md`, CLAUDE.md.

| Ticket | Depends on | Shares files with |
|---|---|---|
| T1 Persisted cache core | none | none in its wave (T3 reads `apiCache.ts`, after T1) |
| T2 Logout clears the disk cache | T1 | none |
| T3 Version tripwire and rule | T1 | CLAUDE.md (Phase 5 edits it later) |
| T4 Error only when no data | none | `docs/BUG_LOG.md` (the only ticket that writes it) |
| T5 Narrow the Library fallback | none | none |

### T1. Persisted cache core

**Goal.** D1, D2, D3, D4, D5, D6, D7, D8 (the version itself), D13.

**Files.**
- New `src/store/apiCache.ts`: `API_CACHE_VERSION`, `CACHE_MAX_AGE_MS` (30 days), `PERSISTED_KEEP_SEC` (7 days), the endpoint allowlist, the transform (allowlist, `fulfilled` only, strip `master` and `fileUrl`, drop entries over the max age), the persist config builder (version and migrate that drops on mismatch), and the `extractRehydrationInfo` helper that matches the slice's own persist key.
- `src/store/index.ts`: wrap the five content API reducers.
- `src/store/api/homeApi.ts`, `libraryApi.ts`, `exploreApi.ts`, `mediaApi.ts`, `userApi.ts`: `extractRehydrationInfo`, `refetchOnMountOrArgChange: 300`, `keepUnusedDataFor: PERSISTED_KEEP_SEC` on persisted endpoints (replace the old "cache for 5 minutes" comments). Delete `getProfileImage` and its hook export.
- New `src/store/__tests__/apiCache.test.ts`.

**Done when.**
- A fresh store built from saved AsyncStorage data shows the saved Home feed and book detail.
- Mounting a persisted query on that store sends a request.
- Saved state holds no `master`, no `fileUrl`, no non-allowlisted endpoint, no `pending` or `rejected` entry, no mutations.
- `pnpm tsc --noEmit` and the store, home, library and hook tests pass.

**Tests** (only `fetch` faked; AsyncStorage is the library's in-memory mock, already global).
- saves only the allowlisted, fulfilled entries
- never saves a book `master` or a media `fileUrl`
- a cold start shows saved data and still asks the server
- drops the saved cache when the version changed
- drops an entry older than 30 days and keeps one just under it (boundary at exactly 30 days)

### T2. Logout clears the disk cache

**Goal.** D9.

**Files.** `src/store/resetCacheOnLogout.ts`, `src/store/__tests__/resetCacheOnLogout.test.ts`.

**Done when.** After `logOut`, every persisted API key in AsyncStorage holds no query, and the existing logout tests still pass.

**Tests.**
- logout removes the saved API cache from disk (read with `waitFor`, the listener is async)
- logout keeps other keys (extend the existing "keeps every other key" test if it fits)

### T3. Version tripwire and rule

**Goal.** D8: a red test when a persisted response type changes without a version bump.

**Files.** New `src/store/__tests__/apiCacheVersion.test.ts`. CLAUDE.md, offline section: one rule line, "Changed a response type of a persisted endpoint? Bump `API_CACHE_VERSION` in `src/store/apiCache.ts`, then update the lock in `apiCacheVersion.test.ts`."

**Done when.** The test hashes (Node `crypto`, sha256) the type files the persisted endpoints return, `src/types/api/common.types.ts`, `home.types.ts`, `library.types.ts`, `explore.types.ts`, `user.types.ts` and whatever they import, plus the media detail types, and compares `{ version, hash }` to a lock in the test. The failure message says what to do. Editing one of those files without a bump turns it red.

**Tests.** The tripwire itself. Proof: add a field to `HomeFeedResponse`, see red, revert.

### T4. Error only when no data

**Goal.** D10, on every screen whose data can come from the cache.

**Files.** `src/library/components/LibraryScreen.tsx`, `src/explore/components/ExploreScreen.tsx`, `src/book/components/BookDetailScreen.tsx`, `src/article/components/ArticleScreen.tsx`, `src/eventDetail/components/EventDetailScreen.tsx`, `src/videoDetail/components/VideoDetailScreen.tsx`, `src/podcastDetail/components/PodcastDetailScreen.tsx`, `src/settings/components/UserProfileCard.tsx`, `src/communityDetail/components/CommunityDetailScreen.tsx` (not persisted, but a failed poll hides the chat the same way). `docs/BUG_LOG.md` entry 6.20.

**Done when.** Each screen shows its error only when it has nothing to show (`!book`, `items.length === 0`), never when `isError` is true with data.

**Tests** (real store seeded with `upsertQueryData`, `fetch` answers 500 or `FETCH_ERROR`).
- Library: cached books stay on screen when the refresh fails
- one detail screen (Article or Book detail): the cached page stays when the refetch fails
- the same screen with no data and a failed request shows the error with Retry

### T5. Narrow the Library fallback

**Goal.** D12.

**Files.** `src/library/hooks/useLibraryData.ts`, `src/library/hooks/__tests__/useLibraryData.test.tsx`.

**Done when.** Downloaded books are listed only when the request failed and there are no cached books. With cached books, `navigateToBook` goes to `/(app)/book/<id>`.

**Tests.**
- no cached books and a failed request lists the downloaded books and opens the reader
- cached books and a failed request lists the cached books and opens the detail screen
