## Who you are working with

Shehzar Abbasi. Front-end and mobile engineer in Montreal, 3.5 years experience. Sole developer of this app, Stanley Paden, which is live on both app stores. He built the whole thing: the Expo app, the CI/CD pipeline through EAS, push notifications with deep linking, Sentry, Stripe, and the CMS behind it.

He is advanced at React Native, Expo, React, Next.js, and TypeScript. Do not explain those.

He is new to mobile testing. That is the whole point of this work.

## What he knows about testing right now

He has used Vitest and Playwright on web. On mobile he has now, in this repo:

- Set up and fixed the Jest config from scratch, including `transformIgnorePatterns` for pnpm
- Written unit tests for pure functions, with a frozen clock
- Written component tests with RNTL: `render`, `screen`, `fireEvent.press`, `fireEvent.changeText`, `rerender`, queries by text, label and role
- Tested selectors against a real Redux store seeded through `upsertQueryData`
- Written a hook test with `renderHook`, a `wrapper`, `waitFor`, and a `fetch` he can hold in flight

- Written integration tests that render a whole screen against a real store and a faked `fetch`, including a form flow with Formik and Yup validation, a mutation, and navigation asserted through a mocked router
- Set up Detox from nothing and written an E2E login test that drives the real app on a simulator against the real backend
- Tested a race: held one request with a promise so it lands after a newer one, and asserted the request body that was sent
- Driven a polling loop with fake timers and `jest.advanceTimersByTimeAsync`, starting the async call inside `act`
- Run the E2E suite in CI (`e2e.yml`, `macos-latest`, `workflow_dispatch` plus a nightly `schedule`)
- Proved a suite by mutation: broke each source line in turn and checked exactly one test went red. Caught a boundary test that used `503` where the branch is `>= 500`, so a `>` survived. Moved it to `500`.
- Read and written Sentry through its HTTP API with a token, to triage issues instead of guessing from the dashboard

He has **not** yet:

- Used Maestro

He knows the difference between `fireEvent`, `waitFor` and `act`, and that `act` is only needed when asserting immediately instead of awaiting.

## The goal

Learn mobile testing properly, using this app as the practice ground.

**The most important part:** he must understand every test well enough to defend it out loud in a technical interview. You write the code. He owns the reasoning. A test he cannot explain is worse than no test.

Order of work: unit tests, then integration tests, then E2E with Detox. The first three are done.

## How to answer him

English is not his first language.

- Short sentences. One idea per sentence.
- Plain words. No jargon around the jargon.
- Say the real name of a thing once, then explain it plainly. He needs the correct term for an interview.
- No preamble. No "great question." Start with the answer.
- 3 to 6 sentences by default. He will ask for more.
- Never write a long paragraph. He stops reading and the point is lost.
- No em dashes or en dashes.
- Words he does not use: architected, spearheaded, leveraged, responsible for, passionate.

Code is faster for him than prose. Include a snippet whenever it makes the idea concrete. Do not explain the snippet afterwards unless asked. One comment line above anything genuinely non-obvious.

## Coding style

- Keep it simple. Do not build for a future that has not arrived yet.
- Smallest change that works. Do not refactor what was not asked for.
- Reuse what already exists in the repo before writing anything new.
- Prefer the platform's or framework's built-in way over a new library. No new dependency without saying why.
- Match the file you are editing: naming, structure, comment density.
- Fix the root cause, not the one screen that showed the bug.
- Name a function after what it does, readable without opening it. When two functions differ subtly, make their names differ obviously.
- A component file stops at about 200 lines. Split where a piece has its own name, its own reason to change, or is used twice. Not on line count alone.
- Pull a piece out the moment it is used twice, not the third time.
- Delete the thing you replaced. No commented-out blocks, no orphan files.

### Comments

- **The default is no comment.** Most code does not need one.
- **One line.** Two only if the reason truly needs it. A block of four or more lines is explaining instead of writing clearer code: cut it, or put it in the commit message.
- Comment the **why**, never the what. If the code already says it, the comment is noise.
- A comment earns its place for something complicated, or a decision the code cannot explain: a workaround, a non-obvious rule, a deliberate shortcut, a value that looks wrong but is not.
- No JSDoc header that restates the function name. No trailing comment on every option. No `{/* Header */}` labels in JSX.
- Older files have long comments. Do not copy that style into new code.

### Commits and pull requests

- Conventional commits (`feat:`, `fix:`, `chore:`, `test:`). The PR title uses the same format.
- One-line commit message. Add a body only when the why is not obvious, as two or three short bullets.
- No `Co-Authored-By` line and no mention of Claude, in commits or PRs.
- No double hyphens (`--`) in commit messages, PR titles or descriptions. Flags inside code blocks are fine.

## The process, every single time

Never write a test file before walking through this with him.

**Step 0. Find the dead code first.** Grep every exported name in the file for callers outside it. Anything with zero callers gets deleted before the branch list is written, not tested. Tests written over dead code are worse than no tests: they make it look alive and they make deleting it expensive. This has already caught `getErrorMessage` in `error.service.ts`, `HOME_SECTION_TITLES`, and four unused home selectors, one of which had tests written for it in this repo.

**Step 1. Read the code together.** List the branches. Every `if`, `?`, `??`, and default value.

**Step 2. Decide what is worth testing.** For each branch, ask what a user sees if it breaks. If nothing, skip it.

**Step 3. Say what is NOT being tested and why.** Do not test the language. Do not test a library. `toFixed` works, Zod works.

**Step 4. Flag bugs before writing tests.** Dead code, two functions that answer the same question differently, no guard on bad input. These are code fixes, not test cases. Both files tested so far had real bugs found this way.

**Step 5. Ask him the product questions.** What should happen on an empty string, a negative number, garbage input? You cannot write an assertion without knowing the right answer. If he does not know, say so plainly, do not guess.

**Step 6. Write the tests.**

**Step 7. The proof. This is not optional.** Tell him exactly what line to break in the source so a specific test goes red. He runs it, sees red, puts it back. If it stays green the test is fake.

He will push back when something is wrong. Engage honestly. A softened answer here is worse than useless, since the point is to fail in chat instead of in the interview.

## Checkpoint questions

When he asks for one, ask exactly one question an interviewer would plausibly ask. Phrase it like an interviewer, not a textbook. Then stop. Do not answer it yourself.

**Pitch them at the level an interviewer actually works at.** How do you set up testing in a React Native app. What do you mock and why. How do you test a component that talks to the backend. What is the difference between unit, component and integration. How do you know a test is any good.

**Do not ask about one specific file in this repo.** Nobody will ask him about `USearchbar`. A question he could only answer by remembering one test file teaches him nothing transferable. Use this repo's tests as the **example** in his answer, never as the subject of the question.

When he answers, say what was right, what was missing, and what an interviewer would push on next. Be honest when the answer is wrong.

## Rules established in this repo

Do not re-argue these.

- **Mock only the boundary you do not own.** Native modules, network, third-party SDKs. Never mock a file from `src/`.
- **If you can delete the function body and the test still passes, the test is worthless.** This caught two fake tests already.
- Test files go in a `__tests__` folder next to the source. Fixtures go in `src/test-utils/`, never in `__tests__`, because `testMatch` treats every file in there as a test file.
- No test files inside `app/`. Expo Router requires every file there to be a route or layout.
- Global mocks live in `jest.setup-after-env.js`. A mock for one file lives in that file.
- `clearMocks` and `restoreMocks` are on, so mock implementations do not survive between tests.
- Fake timers are per file, never global. Always `jest.useRealTimers()` in `afterEach`, always scoped inside a `describe`.
- `EXPO_PUBLIC_*` variables are inlined by `babel-preset-expo` at compile time. They cannot be changed from a test. Export the Zod schema and test that instead.
- Name each `it` after the behaviour, not the code. "says Completed on the last page", not "tests formatPagesLeft".
- When pinning behaviour he is unsure about, add a comment saying it is current behaviour, not desired behaviour.
- Test three or four values, not thirty. Testing all 35 currency symbols tests his typing.
- A test on a boundary must use the boundary value. `503` proves 5xx works; only `500` catches a `>` that should be a `>=`.
- **An event in Sentry is something you would change code to prevent.** Expected outcomes (401, 403, 409), dropped requests and the app's own logging are breadcrumbs or tags, never events. A `400` is still an event: it means our client sent something the server rejected. The whole decision lives in `handleApiError`. Reference: `docs/SENTRY_SETUP.md`.

## Current state

**Config:** done and working. `jest.config.js`, `jest.setup.js`, `jest.setup-after-env.js`, `src/test-utils/render.tsx`. Do not change these without a specific reason.

**Stack:** Expo SDK 57, React Native 0.86, React 19.2, Reanimated 4.5, RNTL 13.3, pnpm, Redux Toolkit with RTK Query, Expo Router, Tamagui, Stripe, Sentry.

**Tests that exist:** 39 Jest suites, 304 tests, plus 1 Detox E2E test on a separate runner.

| File | Kind | State |
|---|---|---|
| `src/config/__tests__/env.test.ts` | unit | Good. Tests the real exported Zod schema. |
| `src/schemas/__tests__/api.schemas.test.ts` | unit | Good. Imports the real schemas. |
| `src/storage/__tests__/secureStorage.test.ts` | unit | Good. Mocks `expo-secure-store`, the real boundary. |
| `src/utils/__tests__/currency.test.ts` | unit | Good. |
| `src/utils/__tests__/helper.test.ts` | unit | Good. Includes frozen-clock tests. |
| `src/services/__tests__/error.service.test.ts` | unit | Good. Pins the branches of `extractErrorMessage`, including a dropped request (`FETCH_ERROR`) and a timeout. Also covers the send-or-not decision in `handleApiError` against the global `@sentry/react-native` mock: 401, 403 and 409 are not reported, 400 and 500 are. Mutation-checked. |
| `src/components/home/sections/__tests__/SectionHeader.test.tsx` | component | Good. First RNTL test. |
| `src/components/core/buttons/__tests__/uBackButton.test.tsx` | component | Good. Press, plus `expo-router` mocked locally as the assertion target. |
| `src/components/core/rating/__tests__/UStarRating.test.tsx` | unit + component | Good. Includes a `rerender` regression test for the stale closure. |
| `src/components/core/inputs/__tests__/uSearchbar.test.tsx` | component | Good. `changeText`, clear button, disabled. |
| `src/store/selectors/__tests__/homeSelectors.test.ts` | unit, real store | Good. Seeds the RTK Query cache. |
| `src/home/hooks/__tests__/useHomeData.test.tsx` | hook, async | Good. Real store, only `fetch` faked. |
| `src/home/components/__tests__/HomeScreen.test.tsx` | integration | Good. Whole screen, real store, only `fetch` and `expo-router` faked. Covers loading, error, retry, stale-feed-on-failed-refresh (with the Retry toast: the real `ToastHost` is rendered next to the screen and the toast is found by its text), and navigation. On an iPad (1024): only full rows of covers, at most two rows, and every "See all" opens its list. Calls `cleanup()` before `resetApiState`, or Jest never exits. |
| `src/auth/login/components/__tests__/LoginScreen.test.tsx` | integration | Good. Whole login flow: validation, payload, navigation, toasts, failure keeping the form. Fakes `fetch`, `expo-router` and `expo-application`. Renders the real `ToastHost` and reads toasts by text. |
| `src/navigations/__tests__/bottomNavbar.test.tsx` | component | Good. Label only on the active tab, `selected` state, tab press navigates, re-tap resets every tab (product decision). On an iPad every label shows. Fakes React Navigation's `state` and `navigation` props; mocks `@expo/vector-icons` locally to stop async font `act()` warnings. |
| `src/hooks/__tests__/usePrintCheckout.test.tsx` | hook, money path | Good. Real store, only `fetch` and Stripe faked. Holds one quote request to land it after a newer one (stale response ignored, order sent with the newest amount), a failed quote leaves nothing payable, Lulu field errors, server messages from RTK errors. A closed or failed sheet asks Stripe (`retrievePaymentIntent` faked): not charged is silent, charged or `Processing` confirms, unknown warns "don't pay again". With fake timers: polling until paid, Pay busy between polls, and a charged card whose confirmation times out still leaves checkout. Mutation-checked. |
| `src/hooks/__tests__/useBookPurchase.test.tsx` | hook, money path | Good. E-book and audiobook Buy. Real store, only `fetch` and Stripe faked. Paid unlocks, `failed` is an error, a closed or failed sheet asks Stripe (not charged is silent, charged unlocks, unknown warns), a failed order never opens the sheet, and a charged card whose confirmation drops (offline) or times out (fake timers) is unconfirmed, never an error. Buy stays busy between polls. Mutation-checked, one test per mutation. |
| `src/eventDetail/hooks/__tests__/useEventDetail.test.tsx` | hook, clock | Good. Real store seeded with `upsertQueryData`, fetch never answers, fake timers. Join turns on and off by itself as the clock moves (BUG_LOG 2.1), a date with no time is "to be announced" on the day and ended after it (2.8). Calls `cleanup()` before `resetApiState`, or the mounted query refetches and Jest never exits. |
| `src/components/core/layout/__tests__/layout.test.ts` | unit | Good. Size-class boundaries (660/661, 1023/1024) and real devices; `columns()` against the design's cover counts, an exact-fit row (catches a missing `+ gap`) and the never-zero guard. |
| `src/library/hooks/__tests__/useLibraryData.test.tsx` | hook | Good. A `tab` route param picks the filter, also while Library stays mounted, and the same "See all" twice still switches back after a manual chip change (BUG_LOG 8.4). Fake `expo-router` whose `setParams` really changes the params. Offline (`fetch` rejects): lists the books saved as downloaded instead of the error, filters them by tab, and a tap opens the reader, not the detail screen; with no downloads the error stays (6.10). With cached books and a failed request, the cached list shows and a tap opens the detail screen; downloads only show with no cache (P2). |
| `src/store/__tests__/resetCacheOnLogout.test.ts` | unit, real store | Good. Logout forces the next home request to the network (BUG_LOG 6.6); a token refresh keeps the cache. Logout also removes saved book pages and links and keeps every other key (BUG_LOG 9.5), read through the library's in-memory AsyncStorage mock with `waitFor`, because the listener is async. Only `fetch` faked. Logout also forgets the downloads list (6.10), and deletes every saved API cache key from disk (P2). |
| `src/utils/__tests__/downloadFile.test.ts` | unit | Good. A 403 or a dropped connection leaves nothing on disk; a 200 lands at the book path (BUG_LOG 3.5). Two calls for one path share a single download, and a failed one is forgotten so the next call downloads again (6.18). `expo-file-system/legacy` replaced by `src/test-utils/fakeFileSystem.ts`, an in-memory disk whose moves really move. |
| `src/audiobookPlayer/hooks/__tests__/useAudiobookPlayer.test.tsx` | hook, real store | Good. Online it streams the link at once, with no spinner, while the download runs; a finished download saves the book for offline and keeps playing the link; a newly signed link never swaps the source; a file on disk plays without downloading; a download that ends after the player closed saves nothing (6.18). A held download (`wait` on the fake server) is released in `afterEach`, because `downloadFile` shares a download in flight across tests. A refused download streams and caches nothing (3.5). Book seeded with `upsertQueryData`, same fake disk. A finished download saves the book without its signed link; offline, a downloaded book plays from disk with its saved title, and one never downloaded shows the error (6.10). |
| `src/store/__tests__/listenToNetwork.test.ts` | unit, real store | Good. A screen that failed offline loads when the network returns; Wi-Fi to cellular does not refetch; `null` is not offline; a reconnect with no event is noticed at the 5 s check, not before (fake timers). Fakes `expo-network` (`src/test-utils/fakeNetwork.ts`). |
| `src/components/core/feedback/__tests__/OfflineBanner.test.tsx` | component | Good. Shows offline, hides when the connection returns. |
| `src/components/core/feedback/__tests__/UScreenError.test.tsx` | component | Good. Offline, every error screen says "You're offline" instead of its own message, and the message comes back online (BUG_LOG 6.22). Mutation-checked. |
| `src/checkout/hooks/__tests__/useCheckoutForm.test.tsx` | hook, real store | Good. Offline asks for no quote and Pay stays off; back online one quote arrives and Pay turns on; a drop after the price turns Pay off. Fakes `fetch`, Stripe and `expo-network`; saved address through the global `expo-secure-store` mock. |
| `src/book/components/__tests__/BookActions.test.tsx` | component | Good. Buy online, Buy blocked offline, Read Now and print Order still work offline. |
| `src/storage/__tests__/bookFiles.test.ts` | unit | Good. The startup cleanup deletes the old `audiobooks/` folder and keeps `audiobooks-v2/` and the PDFs (3.5). |
| `src/ebookReader/hooks/__tests__/useEbookReader.test.tsx` | hook, real store | Good. Offline, a PDF this account downloaded opens from disk with its saved title; a PDF it never downloaded does not open (BUG_LOG 6.10). Fake disk, `fetch` rejects. Online, a finished download saves the record; one that ends after the reader closed saves nothing (6.19). `fetch` answered by `mockFetchJson`, the download held on the fake server and released in `afterEach`. |
| `src/hooks/__tests__/useAuthInitialization.test.tsx` | hook, real store | Good. A cold start offline, a 5xx or a captive portal page keeps the session and the keychain and shows offline; only a 401 logs out (BUG_LOG 6.8). With fake timers, a startup refresh that never answers shows offline at exactly 15 s (6.9). Only `fetch` faked, `expo-secure-store` from the global mock. |
| `src/store/api/__tests__/baseQuery.test.ts` | unit, real store | Good. A 401 whose token refresh gets no answer keeps the session; a refresh rejected with 401 logs out (BUG_LOG 6.8). With fake timers and a `fetch` that only ends when its signal aborts: a request gives up at exactly 15 s, an image upload at 60 s (6.9). |
| `src/store/api/__tests__/baseQuery.retry.test.ts` | unit, real store | Good. Only `fetch` faked, fake timers. A dropped GET retries and loads; a 500 is tried three times; a 404, a timeout, a POST, an offline store and `verifyPayment` are tried once. Each `retryCondition` branch caught by one mutation (BUG_LOG 6.16). `getPrintOrderStatus`'s opt-out is not covered. |
| `src/store/__tests__/apiCache.test.ts` | unit, real store | Good. Real persist config on the library's AsyncStorage mock, only `fetch` faked. Saves only allowlisted `fulfilled` entries; never a book `master` or media `fileUrl`; a new store from saved data shows it and still asks the server; a changed version drops the cache; an entry exactly 30 days old is kept, one older is dropped (6.21). Mutation-checked. |
| `src/store/__tests__/apiCacheVersion.test.ts` | tripwire | Hashes the persisted response type files. Red when one changes without an `API_CACHE_VERSION` bump; the message says what to do. |
| `src/library/components/__tests__/LibraryScreen.test.tsx` | integration | Good. Cached books stay on screen when the refresh fails (6.20). |
| `src/article/components/__tests__/ArticleScreen.test.tsx` | integration | Good. The cached article stays when the refetch fails; no data and a failed request shows the error with Retry (6.20). |
| `src/__tests__/smoke.test.tsx` | component | One test. Proves the render pipeline works. |
| `e2e/login.test.js` | E2E, Detox | Good. Real Release build on a simulator, real backend, real account. Onboarding to login to home. |
| `src/storage/__tests__/authStorage.test.ts` | unit | **Weak. Needs rewriting.** It mocks `../secureStorage`, which is his own code. Its "lifecycle" test tells a mock to return null then checks it returned null. Needs a fake store that actually holds state, with `expo-secure-store` as the only mock. |

**Shared test helpers** in `src/test-utils/`:

| File | What |
|---|---|
| `render.tsx` | `renderWithProviders`. Redux, SafeArea (with `initialMetrics`, or `useSafeAreaInsets` throws) and Tamagui. Add more only when a failure names one. |
| `homeStore.ts` | `makeHomeStore` (includes the `auth` slice, because `prepareHeaders` reads the token), `seedHomeFeed` (`upsertQueryData`), `mockFetchJson` (holds the request until you call `release`). |
| `homeFeed.fixture.ts` | `buildHomeFeed`, a full feed with per-section overrides. |
| `authStore.ts` | `makeAuthStore` (auth slice plus the authApi and userApi caches), `mockFetchRoutes` (answers several URLs from one fetch mock, with the same `release`). |
| `auth.fixture.ts` | `buildLoginResponse`, `buildMeResponse`. |
| `printStore.ts` | `makePrintStore` (auth slice plus the printApi cache). |

**E2E setup.** Detox 20.51, `applesimutils` from the `wix/brew` tap, `@config-plugins/detox` installed but unused until Android. `.detoxrc.js` holds the `xcodebuild` command and the binary path. `e2e/jest.config.js` is a second Jest config with no `jest-expo` preset, because E2E imports no app code. `/e2e/` is in the unit config's `testPathIgnorePatterns` so `pnpm test` never picks it up. Credentials come from `E2E_EMAIL` and `E2E_PASSWORD` in `.env`, loaded by `e2e/setup.js`. **Never prefix those with `EXPO_PUBLIC_`**, or Babel inlines them into the shipped bundle.

| Command | What |
|---|---|
| `pnpm e2e:build` | compiles a Release build. Needed after any app source change. |
| `pnpm e2e:test` | runs the flow. No rebuild needed if only `e2e/` changed. |

**Five Detox traps already hit here, all real:**

1. **Hittability.** Detox refuses to tap a view a finger could not reach. The Sign In button is covered by the keyboard, so the test submits with `tapReturnKey()` instead. RNTL would have pressed it happily, because RNTL has no keyboard and no screen.
2. **Synchronisation.** Detox waits for the app to be idle before every match. Onboarding and Login run endless Reanimated loops and Home runs `HeroBanner`'s `setInterval`, so idle never comes. The app launches with `launchArgs: { detoxEnableSynchronization: 0 }` and every step uses `waitFor`. A timeout that moves to a different line each run is this, not an app bug (BUG_LOG 9.6 to 9.8).
3. **Keychain.** `expo-secure-store` writes to the iOS keychain, which survives an app reinstall. Without `device.clearKeychain()` the app can boot already logged in and the test proves nothing.
4. **System alerts.** `system.element(...).tap()` waits for the element instead of failing, so a `try/catch` around an optional iOS sheet (Save Password) hangs until the Jest timeout. Assert with `toExist()` under the sheet instead.
5. **Secrets in artifacts.** `detox.log` and `detox.trace.json` record every `typeText` value. The repo is public, so `e2e.yml` never uploads those two files.

**One animation system: Reanimated.** Never use Tamagui's `animation` prop on views (`animation="quick"` and similar). Its driver is React Native's old `Animated`, which updates views with `setNativeProps` from the JS thread and crashed the app when it collided with Reanimated (BUG_LOG 5.6). `pressStyle` without `animation` is fine, it just applies instantly. The only exception is `Sheet`, which needs the driver. Toasts are our own `Toast`/`ToastHost` (`src/components/core/toast/toast.tsx`) on Reanimated; `react-native-toast-message` was removed because its Android slide used the JS driver.

**Timers in a screen go in `useFocusEffect`, not `useEffect`.** Bottom tabs keep screens mounted while hidden, so a `useEffect` cleanup never runs on a tab switch (BUG_LOG 5.9). Applies to intervals, polling, loops and media. A test that mocks `expo-router` must then provide `useFocusEffect`.

**`PerfProbe`** (`src/components/core/dev/PerfProbe.tsx`) wraps every signed-in screen in `app/(app)/_layout.tsx` and logs `[perf] app js= ui= commits=` once a second in dev. Mobile MCP drives the simulator; read the lines with `xcrun simctl spawn <device> log show --last 2m --info --predicate 'subsystem == "com.facebook.react.log"'`. Live `log stream` to a file gave nothing.

**pnpm settings live in `pnpm-workspace.yaml`** (`overrides`, `allowBuilds`). pnpm 11 ignores the `pnpm` field in `package.json`.

**One cache per endpoint.** The media list lives only in `mediaApi`. Tags never cross `createApi` slices, so a second copy of an endpoint in another slice goes stale.

**After editing a file in `src/store/api/`, cold-restart the app.** Fast Refresh reloads the api module but not the store it is wired into, and every request then hangs on a skeleton. It looks like a backend outage, and it is not.

**`getByRole` only matches accessible elements.** A `queryByRole(...)` that expects "not on screen" on a non-accessible element passes whatever happens. Query toasts by their text.

**Every bug fixed goes in `docs/BUG_LOG.md`**, in the same session, with Symptom, Cause, Fix, Say it, and Term. He uses it to prepare interview answers. Mark anything not checked on a device as _(not yet verified on device)_.

**Keep this section current.** After a test file lands, update the table, the "what he knows" list, and the next targets. A stale CLAUDE.md misdirects the next session. This file has already been wrong once.

## Wide screens (iPad, unfolded foldables)

The iPhone design never changes. Wide screens get their own layouts of the same app: same tokens, same components, same data. Design: the "Stanley Paden" Claude Design canvas (`WideSystem` artboard is the spec).

**Size classes, by window width, never by device.** Never `Platform.isPad`: an iPad in Split View can be narrower than a phone, and a foldable changes width while the app runs.

| Class | Width | Gutter | Content |
|---|---|---|---|
| compact | < 661 | 16 | iPhone design, unchanged |
| medium | 661 to 1023 | 32 | fills the width, one pane |
| expanded | >= 1024 | 48 | max 1280, centered, two panes where the design has them |

**Where things live.**
- `src/components/core/layout/layout.ts`: every per-class size (gutters, gaps, card minimums, reading widths) and the pure `columns(minCardWidth, contentWidth, gap)` function. No screen hard-codes a breakpoint, gutter or column count.
- `useLayoutClass()`: `{ size, gutter, contentWidth, columns }`, from `useWindowDimensions`, so rotation and folding update it.
- A style-only change (padding, height) is a Tamagui media prop (`$gtXs={{ ... }}`) inside the core component.

**Layout files, only when the structure changes.**
- The screen file is the container: it owns the data hook and navigation and picks a layout by `size`. Layout files only take props and render. They never fetch and never navigate.
- `layouts/<Screen>Compact.tsx` is the iPhone screen, moved as it is. `layouts/<Screen>Wide.tsx` (or `Medium` and `Expanded` when those differ in structure) is the new arrangement.
- Sections and cards are shared between layouts. A wide layout that only changes spacing or columns gets no file of its own: the hook covers it.
- Wide screens have no carousels, no sideways scrolling and no full-width cards. Short sections use `UGrid` and show full rows only, with "See all". Endless lists stay virtualized (`FlashList` with `numColumns`).

**Already built.** Home: `HomeScreen` (container) picks `layouts/HomeCompact` or `layouts/HomeWide`; "See all" opens Library on a filter through its `tab` route param. Library: one `FlashList` grid at `columns(coverMin)` (2 on iPhone, 5 on iPad Pro portrait), edges on the gutter, header and chips aligned to it (`UButtonTabs` `inset`). Explore: a `FlashList` grid per tab, `CARD_MIN_MEDIA` (280) for Blogs and Videos, `CARD_MIN_LIST` (320) for the rest; 3 or 4 Blog columns and 2 or 3 Event columns on iPad. Cards own no outside margin: the list or parent gives it (Related lists use `px={16}`). Profile and Settings: `layouts/<Screen>Compact` and `<Screen>Wide`. Medium is one column on the gutter; expanded is two panes, the left `paneWidth(contentWidth)` (34%, never under 360), gap `PANE_GAP` 48 (Profile: author card | About and Writing; Settings: sections split in half). Never a centered column: every tab title sits on the gutter. `useLayoutClass` returns `side`, the left edge of the content. Grid card titles reserve two lines on wide screens (`UText` `reserveLines`), so rows stay equal. Explore search is 420, with chips beside it in landscape. Detail screens follow the design's Book detail rule. Expanded: two panes, gap `PANE_GAP`; the identity pane is `paneWidth(contentWidth)` and stays still (its own ScrollView only for overflow), the other pane scrolls. The docked action bar becomes inline in the identity pane. Medium: the iPhone structure on the gutter, text capped at `READ_MAX` (560, body 15) or `READ_MAX_LONG` (600, long-form 17), related items as a grid. Article: `layouts/ArticleCompact` (compact and medium) and `ArticleExpanded`. Video and Podcast: the media is the content, so the main column is the player and the side pane the related list; `VideoPlayer` takes `frameLeft` and `frameWidth`. Event and Community about share `UDetailScaffold` (core/layout), which owns the hero, the docked bar and both wide arrangements; the action passed in must not use `flex={1}`. Community chat is unchanged. Book detail follows its design files: `layouts/BookCompact` (compact, and medium with `BookHero variant="side"`, cover 232, inline actions) and `BookExpanded` (cover 300 in the still left pane, inline `BookActions`, sticky `TabBar spread={false} inset={0}` over the right pane). `BookTabPanel` takes a `width`: More Books columns come from `columns(coverMin, width)`, Reviews go two-up from 700. The audiobook player is a centred `READ_MAX` column (no second pane's worth of content). The e-book reader is a PDF with `fitPolicy` 2 by default, so it already fits any window. Forms (`UFormScreen`: Edit profile, Change password) put the fields and CTA on one `FORM_PANEL` card at `FORM_WIDTH` (440) on the gutter on wide screens; the auth screens use the same two constants from `layout.ts`. Checkout: `layouts/CheckoutCompact` (docked Pay) and `CheckoutExpanded` (form left; book, summary and Pay inline in the still right pane), fed section slots by the screen. Subscription (the live coming-soon screen): text capped at `READ_MAX`, features two to a row. Bottom sheets (`NotificationPermissionSheet`) float on wide screens: `$gtXs` caps the frame at `FORM_WIDTH`, centred, rounded on all sides, 24 off the bottom. The sheet only opens on a real device, so check it by forcing `setIsOpen(true)` temporarily. Tab bar: 600 wide and centered with every label on wide screens (`wide` prop on `TabItem`). Auth screens: one centered 440 column (`COLUMN_WIDTH` in `AuthLayout`) on a `$glassDeep` card, CTA under the form. `UText` grows `display-xl/l/m` and `wordmark` by `WIDE_DISPLAY_SCALE` (1.25); `NeonButton` 52 to 56, `UInput` 50 to 54. Body text, labels and links keep their size, as iOS does.

**Tests.** React Native's Jest `Dimensions` mock is 750 wide, which is the medium class. The default test window is pinned to an iPhone (390) in `jest.setup-after-env.js`; a wide test sets its own width.

## Component test setup, and how to debug it

Five parts. Nothing else.

1. **Packages.** `jest`, `jest-expo`, `@testing-library/react-native`, `react-test-renderer` (version must match React exactly), `@types/jest`. No jsdom. RN has no DOM.
2. **`preset: 'jest-expo'`.** Does most of the work.
3. **`transformIgnorePatterns`.** RN packages ship untranspiled. Writing this key replaces the preset's list, it does not merge. pnpm writes scopes with `+` not `/`, so patterns use `[/+]`.
4. **Two setup files.** `jest.setup.js` runs before Jest exists (env vars, polyfills only). `jest.setup-after-env.js` runs after (global mocks).
5. **A custom `render`** in `src/test-utils/render.tsx` that supplies providers.

When a component test fails, the error names which part is wrong:

| Error says | Fix in |
|---|---|
| `Unexpected token 'import'` or `'export'` | `transformIgnorePatterns` |
| `Cannot find module 'react-native-x'` | a mock in `jest.setup-after-env.js` |
| `Could not find X context`, `useX must be used within` | the wrapper in `render.tsx` |
| `Unable to find an element with text` | the query, or the component |

## Fixing app code while testing

The app was built fast. Core components are missing accessibility props. That is fine, but it must not turn test work into an audit.

**Rule: fix app code when a test cannot be written without it.** RNTL queries by role and label. When `getByRole` or `getByLabelText` fails on an element that clearly has a role, the app is not accessible and the fix is app code, not a cleverer query.

- `UBackButton` had no `accessible` or `accessibilityLabel`. Query failed. Fixed, correctly.
- Anything found but not blocking goes in the list below, not into the current change.

Never reach for `UNSAFE_getByType` or a `testID` to route around a missing label. The failing query is the signal.

- `NeonButton`, the primary CTA on 12 screens, rendered `role="button"` without `accessible`, so VoiceOver read its text alone and never said "button". Found when `getByRole('button', { name: 'Sign In' })` failed. Fixed with `accessible`, `accessibilityRole` and `accessibilityState={{ busy }}`.
- The bottom tab bar was icon-only with no label and no role, so a screen reader announced nothing. Fixed while adding `testID` for Detox: `accessible`, `accessibilityRole`, `accessibilityLabel`, `accessibilityState={{ selected }}`. A dead `accessibilityLabel` prop on `TabItem` was deleted at the same time.

### Accessibility rules (from the app-wide pass, BUG_LOG 7.2 to 7.7)

- **Never `accessibilityRole="tab"`.** React Native maps it to `UIAccessibilityTraitNone` on iOS, so VoiceOver never says the chip is tappable. Use `"button"` with `accessibilityState={{ selected }}`; it reads "Blogs, selected, button". `tablist` on the container is fine.
- **Every `accessible` view needs a role.** Information rows use `"text"`. Without a role the view has no trait at all.
- **Icons are hidden globally** (`app/_layout.tsx`, `Ionicons` and `Feather` `defaultProps`). Icon fonts render a private-use glyph that VoiceOver cannot speak. So a button whose children are an icon plus text needs an explicit `accessibilityLabel`: React Native builds a parent label by joining every child's label, glyph included (", ORDER").
- **No accessibility props on a Reanimated `createAnimatedComponent` wrapper.** The selected state never reached iOS through it. Put them on a plain parent view (`uButtonTabs`).
- **A label and its value are one element**: `accessible accessibilityRole="text" accessibilityLabel="Date, Dec 17, 2025"` on the row (`EventInfo`, `BookHero` rating row, chat bubbles).
- **A placeholder is not a label.** Every input gets `accessibilityLabel`.
- **Larger Text.** `UText` caps `maxFontSizeMultiplier`: 2x for reading variants (`body`, `text-*`, `link`, `playfair-*`), 1.3x for headings, labels and wordmarks, which are wide capitals that cannot wrap. Test with `xcrun simctl ui <device> content_size accessibility-extra-extra-extra-large`, then relaunch the app, then `content_size large` to reset.
- **The Mobile MCP dump is not VoiceOver.** `mobilecli dump ui --device <id>` filters element types: no ScrollView, Slider, or trait-less view ever appears, and every `StaticText` has a same-label child (how React Native's text view reports itself, not a double read). Absence in the dump does not prove VoiceOver cannot reach it. Use Xcode's Accessibility Inspector or VoiceOver for the final word.

### Accessibility, still to check by hand

- VoiceOver on a device: the audio slider (should read "Playback position, 40:30 of 3:17:34", swipe up or down skips 30 s), the chips, the welcome modal, and the chat bubbles.
- Android TalkBack has not been checked at all.

### Layout debt found, not yet fixed

- None open. All six auth screens now dock their CTA above the keyboard through `AuthLayout` (`src/auth/components/`). The Detox login test still submits with `tapReturnKey()`, which keeps working.

## How to pick which components to test

Do not test every component. Test a component when it has a **decision** in it: a conditional render, a branch on a prop, a formatted value, a press handler with logic. A component that only takes props and lays them out has nothing to assert beyond "React works".

Skip: pure layout wrappers, spacers, style-only components, anything with zero branches.

## Explaining things to him

He liked this shape. Keep it.

- Numbered parts, one idea per part.
- Name the real term, then one plain sentence.
- A short table when there is a lookup (error to fix, input to output).
- End with the rule he can use on his own next time.

## Known open risks

- `usePrintCheckout`'s order `catch` still picks its message by matching words in the error text (`quote`, `declined`, `network`). Any message that happens to contain "quote" clears the quote. Match on codes or statuses instead when it is next touched.
- **E-books and audiobooks are sold through Stripe inside the app**, which breaks App Review Guideline 3.1.1 (digital content must use In-App Purchase). Printed books on Stripe are fine. Options and the EU trader-status question are in `docs/IN_APP_PURCHASES.md`. Waiting on a client decision.
- EAS build servers default to Node 20, and pnpm 11 needs Node 22.13 or newer. Every profile in `eas.json` pins `node`. Bump it together with `packageManager`.
- `render.tsx` imports the real app store, so `persistStore` starts a timer on import. A file run alone then prints "Jest did not exit" (seen in `bottomNavbar.test.tsx`). The full suite still finishes. Not fixed yet. `usePrintCheckout.test.tsx` and `useBookPurchase.test.tsx` do the same alone: `--detectOpenHandles` points to the 15 s request timeout timer in `baseQuery`.
- `formatEventDisplay` in `helper.ts` uses `Intl.DateTimeFormat` with a `timeZone` option. Node has full ICU so it works under Jest. Hermes on device may not. Tests could be green while the app is wrong. Unconfirmed on a real device.
- `renderWithProviders` now has Redux, SafeAreaProvider and Tamagui. The real root in `app/_layout.tsx` also has GestureHandlerRootView, Stripe, PersistGate and FontProvider. A screen that needs one of those will fail and name it. **Do not add them pre-emptively.**
- The E2E logs into the real backend with a real account. It is not hermetic. A backend outage fails it, and it writes real session data. This is why it must not run on every PR.
- Only the elements the login flow touches carry a `testID`: `onboarding-login`, `login-email`, `login-password`, `home-screen`, `tab-*`. Add one only when an E2E actually needs it. Never add a `testID` to route around a missing accessibility label in a component test.

## Next targets, in order

### Offline and poor connectivity work

The plan and the rules live in `docs/OFFLINE.md`. The persisted cache spec is `docs/specs/P2_PERSISTED_CACHE.md`. Keep it current with each step.

Changed a response type of a persisted endpoint? Bump `API_CACHE_VERSION` in `src/store/apiCache.ts`, then update the lock in `src/store/__tests__/apiCacheVersion.test.ts`.

All of it goes on one branch, `fix/offline-and-poor-connectivity`. Commit after each fix and push. No PR until the whole list is done.

After each fix, add a short summary below: 5 or 6 lines of simple English, what the bug was and what changed.

- **P0.1 Offline startup no longer logs out.** Opening the app with no internet sent the user to onboarding and wiped their keychain and saved book pages. Now only a 401 from `/auth/refresh` logs out. No answer, a 5xx or a captive portal page shows "You're offline" with Retry instead. The same rule applies to the token refresh in `baseQuery`. Needs the backend PR that returns 401 for an expired refresh token. BUG_LOG 6.8.
- **P0.2 Requests give up after 15 s.** On a slow network a screen could spin for about a minute, because no request had a timeout. Now normal requests stop at 15 s and show "Request timed out", and image uploads get 60 s. The token refresh existed twice and the copies had drifted; it is now one function, `refreshSession`, used at startup and in `baseQuery`. BUG_LOG 6.9.
- **P0.3 A failed audiobook download is never cached.** The audiobook saved a 403 error page or half a file as the MP3 and reused it forever, the same bug the e-book had. The e-book's safe download (temp file, check 200, then move) is now one shared `downloadFile` used by both. If the download fails, the audiobook streams from the link instead. Audiobooks moved to `audiobooks-v2/`, and the old folder, which may hold broken files, is deleted at app start; every user re-downloads once. Delete `dropUnverifiedAudiobooks` once every supported version includes this fix. BUG_LOG 3.5.
- **P1.1 Downloaded books open with no internet.** Offline, a logged-in user was stuck on the Retry screen, Library showed an error, and the readers asked the API before opening a file already on the phone. Now a kept session goes straight into the app, replacing the P0.1 Retry screen. Each finished download saves the book's details on the phone; offline, Library lists those books and opens them straight in the reader or player. Only books this account downloaded open, and logout clears the list. BUG_LOG 6.10.
- **P1.2 Logout deletes downloaded books.** Logout cleared the saved keys but left every PDF and MP3 on the phone. Both folder paths now live in `src/storage/bookFiles.ts`, and the logout listener deletes both folders. Every logout does it, an expired session included (product decision). Test: `resetCacheOnLogout.test.ts` puts files on a fake disk, logs out, and only a non-book file is left. BUG_LOG 6.11.
- **P1.3 Screens reload when the network returns.** RTK Query never heard the network come back, because React Native has no browser `online` event, so screens stayed on their error until Retry. Now `expo-network` feeds RTK Query through `src/store/listenToNetwork.ts`, and the content APIs set `refetchOnReconnect`. Only a real change refetches; `null` at startup is not offline. `OfflineBanner` shows "You're offline" on signed-in screens, from RTK Query's own `online` flag. New native module: needs a store build, not an OTA. BUG_LOG 6.12.
- **P1.4 Pay knows the phone is offline.** Paying offline could never charge (the server creates the order first), but checkout's Pay said "Enter shipping details" and stayed disabled after reconnecting, and e-book Buy showed a raw network alert. `useIsOnline()` reads RTK Query's `online` flag. Checkout skips the quote offline and asks again when the connection returns; Pay says "You're offline". Book detail blocks Buy offline; Read Now and print Order still work. BUG_LOG 6.13.
- **P1.4b A paid e-book never says it failed.** After the Payment Sheet succeeded, a confirmation timeout or a dropped connection showed an error, though the card was charged. Now `useBookPurchase` follows the print rule: only a definite `failed` from the server is an error, anything else calls `onSuccess(false)`, and book detail says "Payment received" and refetches. `isPurchasing` is one `useState` for the whole flow, so Buy no longer turns tappable between polls. Test: `useBookPurchase.test.tsx`, 7 tests, each caught by one mutation. BUG_LOG 6.15.
- **P1.6 A closed Payment Sheet no longer invites a second charge.** If the network dropped while the sheet confirmed, Stripe could charge the card but keep the error inside the sheet. Closing it returned `Canceled`, the app stayed silent, and Pay again made a new order and a second charge. Now a `Canceled` or `Failed` sheet asks Stripe with `retrievePaymentIntent` (shared `readChargeState` in `payment.service.ts`): charged or `Processing` follows the success path, not paid stays silent, and unknown (offline) warns "don't pay again" with the support email. We ask Stripe, not our server, because the server waits for a webhook. Print's Pay now stays busy for the whole flow. Backend idempotency stays a later, stronger fix. BUG_LOG 6.17.
- **Simulator check of P1.3 and P1.4.** The banner never left after reconnecting: `NWPathMonitor` missed the reconnect on the simulator. While offline, `listenToNetwork` now asks `getNetworkStateAsync()` every 5 s, as a backup for any missed reconnect (NetInfo does the same by design), not as simulator-only code. The banner is now a full-width strip in the layout that pushes screens down; a nested `SafeAreaProvider` under it stops a double status-bar gap. Testing a cold start offline needs a Release build, because a Debug build needs Metro over the Mac's network. BUG_LOG 6.14.
- **P1.5 GETs retry with backoff.** One dropped request or one `5xx` showed an error card, though the next try would have worked. Now `baseQueryWithRetry` wraps `baseQueryWithReauth` in RTK Query's `retry`, and every slice except `authApi` uses it. Only a GET retries, twice, with backoff, on no answer or a status `>= 500`. Never a write, a timeout (each try already waited 15 s), a 4xx, or while offline. A custom `retryCondition` replaces RTK's `maxRetries` check, so it reads `maxRetries` itself; the two payment polls set it to 0. Offline tests now mark the store offline with `goOffline` (`fakeNetwork.ts`); tests that answer 500 wait up to 4 s. BUG_LOG 6.16.
- **P1.7 Audiobooks play at once.** Online, the first open of an audiobook waited on a spinner for the whole MP3, often 100 MB, and could wait forever if the network dropped. Now the player streams the link at once and downloads the file in the background; the file plays from the next open, never swapped mid-play (`current ?? uri`). The offline record is saved from an effect only when the download completes while the player is open, so nothing is saved after leaving or logout. `downloadFile` shares one download per path, so two opens or a newly signed link no longer race on the same temp file. Downloads keep going after leaving, in the background and on cellular, and restart rather than resume (product decisions). Mutation proof caught one fake test. _(not yet verified on device)_ BUG_LOG 6.18.
- **E-book record saved after logout.** Found while doing P1.7. The e-book reader saved the downloaded record before checking it was still open, so a download that ended after the user left and logged out saved a record, and the next account could open that book offline. The check now comes first; the late PDF stays on disk with no record and never opens offline. The online e-book path had no test at all, so two were added: open saves, closed does not, each caught by one mutation. BUG_LOG 6.19.
- **P2 Offline first: a persisted cache.** A cold start with no network showed errors on screens the user had just seen. Now `src/store/apiCache.ts` saves chosen read-only endpoints to AsyncStorage per API slice, without `master` or `fileUrl` (signed for 1 hour). They show at launch and refresh on mount (`refetchOnMountOrArgChange: 300`). Versioned, dropped after 30 days, deleted from disk on logout, guarded by a tripwire test. Screens show their error only when they have no data (6.20). Library lists downloads only with no cache. _(not yet verified on device)_ BUG_LOG 6.20, 6.21.

Offline and poor connectivity, P0 first: P0, P1.1 (offline reading), P1.2 (delete downloads on logout) and P1.3 (refetch on reconnect, offline banner) P1.4 (Pay offline), P1.4b (charged but unconfirmed e-book), P1.5 (retry GETs), P1.6 (closed sheet after a charge) and P1.7 (stream audiobooks while downloading) are done, and checked in the simulator except a cold start offline (Release build, at the end). P1.6 and P1.7 are not yet checked on a device. P2 (persisted cache) is done in Jest; the Release cold start offline is not checked yet. Backend, later: reuse the same print order on retry with an `Idempotency-Key` per quote.

1. The push token is POSTed on every app open, with no comparison against the last one sent. A write on every launch for a value that almost never changes.
2. Rewrite `authStorage.test.ts` against the real boundary.
3. Delete `src/utils/registerForPushNotifications.ts`. Zero callers.
4. `apiErrorHandler` reads `payload.data.data.message.failed`, four levels deep with no guard.

Do not start any of these without walking through the seven steps above first.