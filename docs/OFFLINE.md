# Offline and poor connectivity

How Stanley Paden behaves with no network or a weak one, what was built, and what comes next.
Branch: `fix/offline-and-poor-connectivity`. Bug details live in `docs/BUG_LOG.md`.

## The rules we follow

1. **No answer is not a rejection.** Only a `401` from `/auth/refresh` ends a session. No answer, a timeout, a `5xx` or a captive portal page keeps the user signed in.
2. **Nobody waits on the OS.** Every request has a timeout: 15 s for normal calls, 60 s for uploads. Downloads have their own limits.
3. **A cache only holds complete, verified data.** Downloads go to a temp file and are moved into place only on `200`.
4. **Offline first.** Show what the phone already has, then refresh when the network allows. Never a blank screen when there is data on the device.
5. **Money is never offline.** Checkout always uses fresh data, and a request that might charge is never retried without an idempotency key.

## Done

| Step | What changed | BUG_LOG |
|---|---|---|
| P0.1 | Startup with no network no longer logs out or wipes the keychain. | 6.8 |
| P0.2 | 15 s request timeout, 60 s for uploads. The two copies of the token refresh became one `refreshSession`. | 6.9 |
| P0.3 | One shared `downloadFile` (temp file, check `200`, move) for e-books and audiobooks. Audiobooks moved to `audiobooks-v2/`, and the old folder is deleted at startup. | 3.4, 3.5 |
| P1.1 | A kept session enters the app offline. Downloaded books are listed in Library and open from disk. | 6.10 |
| P1.2 | Every logout, an expired session included, deletes downloaded PDFs and MP3s. Paths live in `src/storage/bookFiles.ts`. | 6.11 |
| P1.3 | `expo-network` feeds RTK Query's `setupListeners`; content APIs refetch on reconnect. "You're offline" full-width strip on signed-in screens. While offline, the state is checked again every 5 s, because the OS listener can miss a reconnect. | 6.12, 6.14 |
| P1.4 | Pay and Buy are blocked offline with an honest label; checkout re-quotes on reconnect. Read Now and print Order still work. | 6.13 |
| P1.4b | A charged e-book or audiobook purchase whose confirmation times out or drops says "Payment received", not an error. Only a definite `failed` is an error. Buy stays busy for the whole flow. | 6.15 |
| P1.5 | GET requests retry twice with backoff on no answer or a `5xx`. Never a write, a timeout, a 4xx, or while offline. The two payment polls opt out. | 6.16 |
| P1.6 | A closed or failed Payment Sheet asks Stripe for the PaymentIntent before doing anything. Charged follows the success path; unknown warns "don't pay again". Print's Pay stays busy for the whole flow. | 6.17 |
| P1.7 | An audiobook streams at once and downloads in the background; the file plays from the next open, never swapped mid-play. The offline record is saved only when the download completes while the player is open. One download per file at a time. _(not yet verified on device)_ | 6.18 |

### How P1.1 works today, and what will replace part of it

- Each finished download saves a small record, `BOOK_DOWNLOADED_<id>`, holding the book's details without the signed link.
- That record does two jobs:
  1. **It proves this account downloaded the book.** A PDF left by another account does not open.
  2. **It is the offline book list.** Library shows these books, and a tap goes straight to the reader through `readerHref`, because the detail screen needs the API.
- Job 2 is a stopgap. Once the persisted cache below lands, Library and the book detail come from the cache. Then the offline branch in `useLibraryData` and the offline use of `readerHref` get deleted, and a tap goes through the normal detail screen again. Job 1 stays.

## Next: the persisted cache (offline first)

The goal is the Facebook behaviour: open the app with no network and see Home, Library and every screen as you left them, until the saved data runs out.

### How

- RTK Query keeps responses in Redux. `redux-persist` saves chosen API slices to disk.
- Each `createApi` gets an `extractRehydrationInfo`, so the saved data loads back into the cache at startup.
- Screens read the cache as usual. The first request after reconnecting refreshes it.

### Which endpoints, and why

We persist only what is read-only, shown on launch, and still safe when a few days old.

| Endpoint | Persist | Why |
|---|---|---|
| `userApi.getMe` | yes | Name and avatar on every screen. Small. |
| `homeApi.getHomeFeed` | yes | The first screen after launch. |
| `libraryApi.getBooks` | yes | The library and what the user owns. |
| `libraryApi.getBookDetail` | yes | The detail of every book the user opened. The `master` signed link inside it expires, so the readers always fetch it fresh and never read it from the cache. |
| `exploreApi.getArticles`, `getArticleDetail` | yes | Articles are worth reading offline. |
| `exploreApi.getEvents`, `getEventDetail` | yes | Times are already worked out on the phone's clock (BUG_LOG 2.1), so a saved event still shows the right "join" state. |
| `exploreApi.getCommunities`, `mediaApi.getMedia` | yes | Lists only. |
| `exploreApi.getCommunityDetail` | no | Live chat. It goes stale in minutes and holds other people's messages. |
| `mediaApi.getMediaDetail` | no | Video and podcast playback streams, so the saved page cannot play offline anyway. |
| `libraryApi.getBookReviews` | no | Low value offline. |
| `ordersApi.verifyPayment`, `printApi.getPrintOrderStatus` | **never** | Money. Must always be live. |
| every mutation | **never** | A write is not data to show. |

### Versioning

- **A version number on the saved cache.** The saved data skips the Zod response validators, so an old shape loaded after an app update could crash a screen. Keep `API_CACHE_VERSION` next to the persist config. Bump it whenever the schema of a persisted endpoint changes. On a mismatch, the saved cache is dropped and fetched fresh.
- **A maximum age.** Drop saved entries older than 7 days. Data that old is more likely wrong than useful.
- **Keep it alive.** `keepUnusedDataFor` is 5 to 10 minutes today, which would throw away a saved entry no screen is using. Persisted endpoints need a long value, or offline data disappears after five minutes.

### Risks to cover with tests

1. **Another account's data.** Logout must purge the saved cache as well as the memory cache. This is the same bug class as BUG_LOG 6.6 and 9.5.
2. **Stale data shown as fresh.** Checkout and Pay always refetch.
3. **Size.** Only the endpoints above, never the whole cache.
4. **Version mismatch.** Test that a bumped version drops the old cache.

## Later

- **Backend, later.** Reuse the same print order on retry: the app sends an `Idempotency-Key` per quote, and the backend stores it per user, checks the request body, passes it to Stripe, and cleans up after 24 h. P1.6 stops the app from inviting a second payment; this would make a second payment impossible.

## How to test it

- **Simulator:** turn off the Mac's Wi-Fi. The simulator has no Airplane mode.
- **Cold start offline:** needs a Release build (`npx expo run:ios --configuration Release`). A Debug build loads its JS from Metro, which is unreachable once Wi-Fi is off.
- **Device only:** Airplane mode, Wi-Fi to cellular, captive portals.

## Say it in an interview

"We made the app offline first in steps. First we stopped the damage: a dropped connection no longer logged people out, requests timed out instead of hanging, and a failed download could not poison the cache. Then we made downloaded books readable with no network. The last step is a persisted cache for chosen read-only endpoints, versioned so an app update cannot load an old shape, and wiped on logout so the next account never sees the last one's data. Money paths stay online only, and when we can't tell whether a card was charged, we never invite a second payment."
