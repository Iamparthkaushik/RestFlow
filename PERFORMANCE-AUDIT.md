# RestFlow — Why the site is slow on Vercel

> Read-only performance audit. **No application code was changed.**

| | |
|---|---|
| Audited | 2026-12-13 |
| Commit | `b0ecebb` (build `pXA9zT8tTfLZ1v3PikYat`, 2026-11-12 22:17) |
| Deployment | https://restflows.vercel.app |
| Stack | Next.js 16.3.0 (App Router, `proxy.ts`), React 19, NextAuth 5 beta, next-intl 4, MongoDB + Mongoose |
| Method | Static analysis of source + existing `.next` build output, plus live HTTP probes of the deployment |
| Status | **Fixes implemented** — see [Fixes applied](#fixes-applied-2026-12-13) at the end |

## TL;DR

There is no single slow endpoint. The app is built so that **every page view is a fresh serverless
render in `iad1`, which then makes 3–4 more serverless calls back into its own API to read the
user record**. Nothing is ever CDN-cached, the Mongo connection is never reused across invocations,
and a page render performs database writes before it returns HTML. That fan-out — not any one
function — is the slowness.

## Measured on the live deployment

| Signal | Value | Meaning |
|---|---|---|
| `X-Vercel-Id` | `bom1::iad1::…` | Enters at the Mumbai edge, **renders in us-east-1** |
| `Cache-Control` on `/en` | `private, no-cache, no-store, max-age=0, must-revalidate` | HTML can never be CDN-cached |
| `X-Vercel-Cache` on `/en` | `MISS` | Confirms a function hit on every page view |
| TTFB `/en`, warm | 0.41 s – 1.37 s | For a 42 KB document |
| TTFB, first request of session | 2.07 s | Cold start is visible |
| `GET /` | `307` → `/en` | Homepage costs 2 round trips before render |
| Client JS total | 1,503 KB | Two chunks of 196 KB + 234 KB load on **every** page |
| CSS | 48,920 B (single file) | Fine in isolation |
| `_middleware` bundle | 590,029 B, Node.js runtime | Boots per proxy invocation |

Reproduce with:

```powershell
curl.exe -s -D - -o NUL https://restflows.vercel.app/en | Select-String 'cache-control|x-vercel'
curl.exe -s -o NUL -w "ttfb=%{time_starttransfer} total=%{time_total}" https://restflows.vercel.app/en
curl.exe -s -I https://restflows.vercel.app/   # shows the 307 -> /en hop
```

## Root causes, ranked

### F1 — No page is cacheable, and rendering runs in the wrong region  `severity: critical`

`.next/prerender-manifest.json` contains only `/_not-found` and `/_global-error`; every
user-facing route in `.next/routes-manifest.json` is a `dynamicRoute`. Cause:

- `app/[locale]/(root)/layout.tsx:46` — the **root layout** does `await auth()`. Reading the session
  reads cookies, which makes the whole tree dynamic, *including the signed-out marketing page*.
- `[locale]` has no `generateStaticParams`, so nothing can be prerendered even without the above.

On Vercel this means: no CDN HTML, one function invocation per navigation, and (measured) execution
in `iad1` while the user's edge is `bom1`. Every render pays an intercontinental round trip.

**Fix:** set the project's function region to where users actually are; export `generateStaticParams`
for `[locale]`; move the session read out of the root layout so public pages are static/ISR.

### F2 — Every `auth()` is an HTTPS call to the app's own API; 4 per logged-in page view  `severity: critical`

`auth.config.ts:87-101` — the `jwt` callback calls `getUserByEmail()` on **every** session read.
`lib/api-client/user.ts:7` implements that as `fetch()` via `lib/fetcher.ts:25` to
`getBaseUrl()` (`lib/utils.ts:19-25`), i.e. `https://<deployment>/api/user?email=…`, which lands in
`app/api/user/route.ts:13` → `connectDB()` → `User.findOne()` (`:21`).

Confirmed in `node_modules/next-auth/lib/index.js`: `auth()` builds a fresh `Auth()` per call
(`:60-63` RSC path) and `handleAuth` runs a full session action (`:144`), which reaches
`@auth/core/actions/session.js:28` → `callbacks.jwt`. There is **no memoisation**.

One logged-in view of `/` triggers it four times:

| # | Site |
|---|---|
| 1 | `proxy.ts:14` (NextAuth wrapper around every request) |
| 2 | `app/[locale]/(root)/layout.tsx:46` |
| 3 | `app/[locale]/(root)/page.tsx:8` |
| 4 | `lib/actions/workout.ts:201` (inside `getUserDashboardData`) |

So a single homepage render fans out to roughly 6 invocations (proxy + page + 4 API calls), each
with its own TLS handshake and its own Mongo connect. Signed-out users skip the DB read
(`auth.config.ts:88` early-returns) but still pay the proxy invocation.

**Fix:** cache the user per request, remove the DB read from the `jwt` callback, and query the model
in-process instead of over HTTP to your own deployment.

### F3 — The Mongo connection is never reused  `severity: high`

`lib/database/db.ts:3-21`:

- No `globalThis` promise cache → every new lambda repeats the full Atlas handshake (~100–300 ms).
- `if (mongoose.connections[0].readyState)` is truthy for `2` (connecting) and `3` (disconnecting),
  so it wrongly reports "connected" during connect and teardown.
- `mongoose.connect()` is called with no options: defaults are `bufferCommands: true`,
  `serverSelectionTimeoutMS: 30000`, `maxPoolSize: 100`.
- The boolean result is discarded at every call site, so a failed connect becomes a 10 s buffer
  hang rather than a fast error.

**Fix:** cache the connection promise on `globalThis`, require `readyState === 1`, set
`bufferCommands: false`, a small `maxPoolSize`, a 5 s `serverSelectionTimeoutMS`, and throw when
connect fails.

### F4 — Page renders write to the database  `severity: high`

- `lib/actions/workout.ts:258-292` (`getUserDashboardData`) and `:411-437` (`getRecordsData`) loop
  over the week and `await WorkoutRecord.findOneAndUpdate()` **sequentially during render** — up to
  7 write round trips before HTML is produced.
- `lib/actions/workout.ts:567` does `Session.find({ userId }).select("sets")` over the user's whole
  history to compute one average, and `lib/database/models/session.model.ts` declares **no index on
  `userId`** → a growing collection scan.
- `lib/actions/workout.ts:522-567` awaits independent reads serially (`User.findById`,
  `Exercise.findById`, `Session.findById`) although only one depends on the others.

**Fix:** one `bulkWrite` (or move missed-record materialisation to a cron / `after()`), add a
`{ userId: 1 }` index on Session, and `Promise.all` the independent reads.

### F5 — The proxy performs full session management on every request  `severity: high`

`proxy.ts:14` wraps all traffic in NextAuth's `auth()`. Next.js 16's own docs (
`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:223`, and the
getting-started guide) state that proxy defaults to the **Node.js runtime** and "should not be used
as a full session management or authorization solution". Compiled output is 590 KB and includes
zod, bcryptjs, next-intl and NextAuth, so each proxy instance boots a heavy bundle.

Minor: the matcher excludes only `api`, `_next/static`, `_next/image`, `images`, `favicon.ico`.
`public/` is currently empty, so nothing is broken today — but any future file dropped in `public/`
would be gated by the auth redirect in `middleware/with-auth-middleware.ts:32`.

**Fix:** use an optimistic cookie check in the proxy and keep real authorization in the data layer.

### F6 — Heavy client payload for mostly-static pages  `severity: medium`

- `app/[locale]/(root)/page.tsx:5` statically imports `DashboardClient`, so **framer-motion ships to
  signed-out visitors** who only see marketing text. It is the 121,576 B chunk `6567-*.js`, and its
  use in `DashboardClient.tsx:278-346` is limited to fade/stagger transitions.
- Root layout always renders `Navbar`, `Footer`, `BottomNav`, `Toaster` — all client components
  (`components/shared/navbar.tsx`, `footer.tsx`, `bottom-nav.tsx`, `components/ui/toaster.tsx`).
- Three icon libraries for a dozen glyphs: `lucide-react`, `react-icons` (per-pack subpaths only —
  no barrel blowup), `@radix-ui/react-icons`.
- `messages/en.json` (8,247 B) is passed whole to `NextIntlClientProvider` at `layout.tsx:58`, so the
  entire catalogue is serialised into every RSC payload (only the active locale loads —
  `i18n/request.ts:14`).

**Fix:** `next/dynamic` for motion-heavy widgets (or CSS transitions), ship only the namespaces each
route needs, and standardise on one icon library.

### F7 — `/schedule` fetches its data twice  `severity: medium`

`app/[locale]/(root)/(protected)/schedule/page.tsx:5` renders the schedule server-side, then
`ScheduleClient.tsx:50-57` refetches the same data on mount (and again on every day tap) — a second
lambda + full auth chain. `workout/page.tsx` already does this correctly by passing `initialData`.

### F8 — Credentials login does 4 user reads over 3 hops  `severity: low-medium`

`lib/actions/auth/signin-with-credentials.ts:34` → `signIn()` `:92` → `authorize()`
`auth.config.ts:32` → `signIn` callback `:71`. Each `getUserBy*` is another self-HTTP call, and
`bcryptjs` (pure JS) plus an awaited Resend email sit on the response path
(`signup-with-credentials.ts:40-51`, `reset-password.ts:41-46`, `settings.ts:74-77`).

## Explicitly ruled out

| Suspect | Finding |
|---|---|
| Fonts | No `next/font`; `globals.css:22` names "Inter" but no `@font-face`/`@import` exists, so a system fallback is used and **zero** blocking font requests are made. |
| Images | `public/` contains 0 files, no `<img>`, `isNextImageImported: false`. |
| Third-party scripts | No analytics, chat widget or `<script>` in any layout. |
| i18n payload | Only the active locale loads; files are 8 KB. |
| Barrel imports | `react-icons` is imported by subpath (`si`, `fi`, `io`, `fa`, `fc`, `rx`) — no pack-wide barrel. |
| Tailwind bloat | `tailwind.config.ts:5-8` globs are correct, no safelist. |
| Client root layout | No `page.tsx`/`layout.tsx` is `"use client"` — the dynamic root layout is a server-side cause. |

## Fix plan

| Order | Fix | Effort | Expected win |
|---|---|---|---|
| 1 | Set the Vercel function region to the users' region | 1 setting | Removes the intercontinental RTT on **every** request |
| 2 | Drop the `jwt` callback's DB read; cache the user per request; call models in-process | medium | Removes 3–4 chained invocations per page view |
| 3 | Cache the Mongo connection on `globalThis`; `bufferCommands:false`; 5 s selection timeout | small | Cuts cold-start handshake; turns hangs into fast errors |
| 4 | `generateStaticParams` for `[locale]`; move `auth()` out of the root layout | medium | Marketing/auth pages become static or ISR → CDN-served |
| 5 | Move the 7 missed-workout upserts out of render; add the Session `userId` index | medium | Removes writes from TTFB; stops a full scan |
| 6 | Lazy-load motion widgets; trim icon libraries and i18n namespaces | small | ~120 KB less JS on the landing page |
| 7 | Pass `initialSchedule` instead of refetching on `/schedule` | small | One less lambda per visit |

## Could not verify

- Actual Vercel function duration / cold-start split (no dashboard access; only client-side TTFB was
  measured from a single location in Asia).
- The MongoDB Atlas tier and its region relative to `iad1` — the `MONGODB_URI` host is
  `restflow.clwffx7.mongodb.net`, which encodes no region.
- Whether `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` / `NEXT_PUBLIC_APP_URL` are set in all
  Vercel environments. If none are set, `lib/utils.ts:24` falls back to `http://localhost:3000` and
  every internal fetch fails silently, because `lib/api-client/*` swallows errors (`user.ts:13`).
- Real query plans / index state on the deployed database (indexes exist in code only for
  `UserSchedule`, `WorkoutRecord`, `Adjustment`).

## Unrelated security note

`NEXT_PUBLIC_INTERNAL_API_SECRET` is exposed to the browser, and `lib/fetcher.ts:62` falls back to it
for signing internal service JWTs — so anyone who loads the site can mint a token that passes
`verifyBearerToken` (`middleware/internal-auth.ts:16`). Rename it to a server-only variable.

---

## Fixes applied (2026-12-13)

Implemented in the working tree on top of `b0ecebb`. Verified with `pnpm build` (exit 0) and a local
`next start` probe run.

| Finding | Change | Verified effect |
|---|---|---|
| F1 | `app/[locale]/(root)/layout.tsx` no longer calls `auth()` or seeds `SessionProvider`; added `generateStaticParams` + `setRequestLocale`; `(protected)/layout.tsx` now verifies the session server-side | **12 static pages** (6 auth routes × 2 locales), served with `Cache-Control: s-maxage=31536000` |
| F2 | `lib/api-client/user.ts` and `twofac.ts` query Mongoose in-process instead of fetching `/api/*`; the `jwt` callback only reads the DB on initial sign-in | One page view no longer fans out into 4 extra invocations |
| F3 | `lib/database/db.ts` caches the connection promise on `globalThis`, requires `readyState === 1`, and fails fast | No repeat handshake per invocation; no 10 s buffer hang |
| F4 | Both render-time upsert loops are a single `bulkWrite` + one re-read; `Session` has a `userId` index; set logging runs independent reads in parallel and filters sessions by `sets.exerciseId` | Render path does 1 write batch instead of up to 7 sequential writes; history query no longer scans everything |
| F5 | `proxy.ts` no longer instantiates NextAuth; `with-auth-middleware.ts` does an optimistic session-cookie check | No DB work or auth library in the proxy path |
| F6 | `DashboardLoader.tsx` puts `DashboardClient` behind a client-side `dynamic()` boundary; `useSearchParams` removed from the navbar locale selector and auth forms | framer-motion chunk is **absent** from the `/en` and `/en/signin` HTML; client JS 1,503 KB → 1,140 KB |
| F7 | `schedule/page.tsx` fetches exercises + all schedules with `Promise.all` and passes them in; `ScheduleClient` seeds from props | No action round trip on mount |
| extra | `i18n/request.ts` merges English over the active locale | Fixed a build-blocking `MISSING_MESSAGE` for `zh` (footer/navbar keys were untranslated) |

Behaviour changes worth knowing:

- The navbar session is now hydrated client-side, so the avatar renders one tick later than before.
- The proxy no longer redirects signed-in users away from `/signin` (this is what prevents an expired
  cookie from bouncing between `/signin` and a protected route).
- `useSearchParams` reads moved into event handlers / effects (`window.location.search`), which is what
  lets the auth pages prerender as real HTML instead of a Suspense fallback.

Still open:

1. **Function region** — still `iad1` while the edge is `bom1`. This is a Vercel project setting
   (`Settings → Functions → Region`); confirm the Atlas cluster region first so the DB does not become
   the new bottleneck.
2. **`NEXT_PUBLIC_INTERNAL_API_SECRET`** — still public. Rename to a server-only variable.
3. **Email + bcrypt on the response path** (`signup-with-credentials.ts:40-51`, `reset-password.ts`) — left
   as is: deferring the Resend call with `after()` would swallow send failures silently.
4. **`/` itself is still dynamic** because it branches on the session to show either the marketing page or
   the dashboard. Making it static needs either a route split (`/` public + `/dashboard` private) or Cache
   Components (`cacheComponents: true` + `<Suspense>`), which was out of scope for this pass.

