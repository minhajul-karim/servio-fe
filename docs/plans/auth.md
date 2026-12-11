# Plan: auth screens

Status: approved 2026-11-29 (grilled with the owner). No slice started yet.

Goal: the customer auth flow from `docs/mockups/auth.html` working against the real API: register, verify email, login, code, logout, forgot/reset and change password. You write the app code. Claude explains each concept before the slice, then reviews what you wrote.

References:

- Screens: `docs/mockups/auth.html`
- What each screen does with the API: `servio-be/docs/frontend-handoff.md`
- Endpoints: `https://servio-be-lt5w.onrender.com/docs`
- Next 16 guides: `node_modules/next/dist/docs/01-app/02-guides/authentication.md` and `01-getting-started/16-proxy.md`

## Facts that shape the decisions

- `POST /api/auth/verify-otp` and `/refresh` return `{ accessToken, refreshToken }` in the body. No cookies come from the API.
- Protected endpoints (`/me`, `/change-password`) want `Authorization: Bearer <accessToken>`.
- The access token lasts 15 min. The refresh token **rotates**: each refresh returns a new pair and the old refresh token stops working.
- A session ends 1 day after login, or 30 days with `rememberMe`. Refreshing doesn't extend it.
- servio-be sends email by calling Brevo's HTTP address, hard-coded in `src/common/utils/mailer.ts`.

## Decisions

### D1. Where the frontend keeps the tokens — picked (user, 2026-11-29)

| Option                                                                                                                                                                                                                | Effort               | Risk                                                                                             | Fit                                                                                                             | Long-term cost                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **A. Next is the middleman (BFF, "backend for frontend").** Server actions call the API, then store both tokens in httpOnly cookies on the Next domain. Server components read the cookie and send the Bearer header. | Medium               | Low: browser JavaScript can't read the tokens.                                                   | Covers the brief's goals: server actions, `proxy.ts`, cookie forwarding. API unchanged. CORS no longer matters. | One place owns the session; later slices reuse it. |
| B. Browser only: access token in React memory, refresh token in `localStorage`.                                                                                                                                       | Low                  | High: any XSS can steal the refresh token. Logged-out flash. `proxy.ts` can't see the session.   | Weak: skips the Next concepts to learn.                                                                         | Refresh races in every tab.                        |
| C. Backend sets the refresh token as an httpOnly cookie itself.                                                                                                                                                       | Medium, in servio-be | High: API and frontend are on different sites, so it's a third-party cookie that browsers block. | Needs a shared domain first.                                                                                    | Ties the app to a domain we don't own.             |

**A.** B leaves tokens open to XSS. C doesn't work across domains.

### D2. How the code knows the API's types — picked (user, 2026-11-29)

| Option                                                                                                     | Effort | Risk                                              | Fit                                                                   | Long-term cost         |
| ---------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------- | --------------------------------------------------------------------- | ---------------------- |
| **A. Generate types with `openapi-typescript` from `/openapi.json`; write your own small `fetch` wrapper** | Low    | Low: typecheck shows what an API change broke.    | Recommended by the backend handoff. You still write the request code. | One script to re-run.  |
| B. Write the types by hand                                                                                 | Medium | Medium: silent drift.                             | Typing work, not Next work.                                           | Grows per endpoint.    |
| C. Generate a full client (e.g. `orval`)                                                                   | Low    | Medium: hides the request code you want to learn. | Weak in tutor mode.                                                   | Tied to the generator. |

**A.** B drifts. C hides the code you want to write.

### D3. Who refreshes an expired access token — picked (user, 2026-11-29)

| Option                                                                 | Effort | Risk                                                                          | Fit                                         | Long-term cost     |
| ---------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------- | ------------------------------------------- | ------------------ |
| **A. `proxy.ts` only, before each page load; it sets the new cookies** | Medium | Low: one place, so no two refreshes race with a rotating token.               | Server components can't set cookies anyway. | Low                |
| B. Each API helper refreshes on a 401                                  | Medium | High: parallel requests race; the second refresh fails and logs the user out. | Can't set cookies from server components.   | Bugs per call site |
| C. Both                                                                | High   | Medium: two paths to keep in sync.                                            |                                             | High               |

**A.**

### D4. How forms send data — picked (user, 2026-11-29)

| Option                                       | Effort | Risk | Fit                                                   | Long-term cost   |
| -------------------------------------------- | ------ | ---- | ----------------------------------------------------- | ---------------- |
| **A. Server actions with `useActionState`**  | Low    | Low  | Works before JS loads; a concept on the owner's list. | Low              |
| B. Route handlers called with client `fetch` | Medium | Low  | More code for the same result.                        | Medium           |
| C. TanStack Query against route handlers     | High   | Low  | Library not needed for auth.                          | Extra dependency |

**A.**

### D5. Form validation — picked (user, 2026-11-29)

| Option                                                                                        | Effort | Risk                                 | Fit                                           | Long-term cost    |
| --------------------------------------------------------------------------------------------- | ------ | ------------------------------------ | --------------------------------------------- | ----------------- |
| **A. HTML attributes in the browser + `zod` in the server action; then show the API's error** | Low    | Low                                  | Matches the Next auth guide; typed form data. | One small library |
| B. HTML attributes only, then the API's error                                                 | Lowest | Medium: untyped `FormData` handling. |                                               | Low               |
| C. `react-hook-form` + `zod` in the browser                                                   | Medium | Low                                  | Fights server actions.                        | Two libraries     |

**A.**

### D6. How the code screen knows the email — picked (user, 2026-11-29)

| Option                                                           | Effort | Risk                               | Fit                                          | Long-term cost |
| ---------------------------------------------------------------- | ------ | ---------------------------------- | -------------------------------------------- | -------------- |
| **A. A 10-minute httpOnly cookie, code screen at `/login/code`** | Low    | Low                                | Survives a refresh; email stays out of URLs. | Low            |
| B. `?email=` in the URL                                          | Lowest | Medium: email in history and logs. |                                              | Low            |
| C. One page, two steps, email in React state                     | Medium | Medium: a refresh loses it.        |                                              | Medium         |

**A.**

### D7. End-to-end tests — picked (user, 2026-11-29)

| Option                                                                                                         | Effort                                                        | Risk                                                                      | Fit                                                              | Long-term cost                 |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------ |
| **A. Real servio-be run locally + a fake inbox that imitates Brevo; Playwright reads codes and links from it** | Medium: one backend setting, CI starts Postgres and servio-be | Low: real API, real emails, no back door                                  | Covers email-link flows (verify, reset) and rare errors for real | CI depends on the backend repo |
| B. Real backend, tests write to the database directly                                                          | Medium                                                        | Medium: breaks when the schema changes; skips email                       |                                                                  | High coupling                  |
| C. Fixed code `000000` when the backend runs in a test mode                                                    | Low                                                           | Medium: a misconfigured setting is a login bypass; can't test email links | Common (Clerk, Firebase) but only covers codes                   | Hidden danger                  |
| D. Live Render backend + paid inbox service                                                                    | Low                                                           | Slow and flaky when the host sleeps                                       |                                                                  | Ongoing cost                   |
| (Rejected early) Fake the whole API                                                                            | Low                                                           | Never tests the real backend                                              |                                                                  | Fake grows with every feature  |

**A.** The owner rejected a fully faked API. C can't test email links. B is fragile. D is slow and paid.

### Smaller choices — picked (user, 2026-11-29)

- Env var renamed to server-only `API_BASE_URL` (a `NEXT_PUBLIC_` var gets copied into the browser bundle). `CLAUDE.md`, `README.md` and `.env.example` updated.
- `src/lib/api/schema.d.ts` is committed. Re-run `pnpm api:types` by hand when the API changes (the sleeping host would make CI generation slow or flaky).
- After login, return to `?next=`. Only same-site paths (starting with a single `/`) are accepted.
- "Waking the server up" shows once a request has been pending for 5 s. API timeout is 60 s.
- Routes: `/login`, `/login/code`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/account/password`. Verify and reset paths are fixed by the backend's email links.
- Auth code in `src/features/auth/`. Thin pages in `src/app/(auth)/`.
- Cookies: `httpOnly`, `secure` in production, `sameSite: lax`, `path: /`. Access cookie 15 min. Refresh cookie 1 day, or 30 days with `rememberMe`.
- A logged-in user on `/login` or `/register` is sent home.
- Logout always clears the cookies, even if the API call fails. A failed refresh clears the cookies and sends the user to login.
- shadcn components: button, input, label, alert, input-otp, styled to `DESIGN.md`.
- Unit tests: fetch wrapper, cookie helpers, `next` path check. Component tests: each form's error states.
- Out of scope: TanStack Query, staff login.

### Playwright details — picked (user, 2026-11-29)

- Journeys: register → verify → login → code → home; wrong code then lockout after 5; forgot → reset → login; change password; logout, then a protected page redirects to login with `?next=`.
- Each test signs up with its own random email, so no database wipe.
- Log in once, save the cookies (Playwright `storageState`), reuse them in logged-in tests.
- Fake inbox: a tiny Node server in `e2e/fake-inbox/` that imitates Brevo's send endpoint, keeps emails in memory, and can be told to fail.
- servio-be change in its own PR: a `BREVO_API_URL` setting that defaults to the real Brevo address.
- Tests in `e2e/`, run with `pnpm e2e`, Chromium only. Not part of `pnpm check`. Own CI job on every PR (checks out the public servio-be repo, starts Postgres and both apps).

## Steps

### How to use this

- **Who** says who does the step by default. **You** = you write it by hand. **Claude** = tooling, Claude writes it and you review. Any step can be handed over: say "do step 1.3" (Claude then writes it and explains each line), or "review step 1.3" when you've written it.
- **Learn** comes before **Build**. Ask Claude to explain any point there before you start. Doc paths are under `node_modules/next/dist/docs/01-app/`. They match the Next version installed here, so trust them over blog posts.
- **Done when** is how you know the step works. Every step also needs `pnpm check` to pass.
- The whole auth module is **one branch (`feat/auth`) and one PR**. Each step is one or more commits on it. Parts are just groups of steps.
- `cacheComponents` is on in `next.config.ts`. Anything that reads cookies or `searchParams` has to sit inside `<Suspense>`. This comes up in several steps.

### Part 0: foundation

**0.1 Server-only env var.** Who: You.

- Learn: the difference between `API_BASE_URL` and `NEXT_PUBLIC_*` (which gets inlined into browser code at build time), and what `.env.local` and `.env.example` are each for. Doc: `02-guides/environment-variables.md`.
- Build: `.env.local` with `API_BASE_URL`. `src/lib/env.ts` reads it with zod and throws a clear error if it's missing.
- Done when: a missing var fails `pnpm dev` with your message.

**0.2 Keep server code out of the browser.** Who: You.

- Learn: the server/client module graph, and why a server file can end up in the browser bundle by accident. Doc: `01-getting-started/05-server-and-client-components.md` (section on `server-only`).
- Build: add `server-only` and import it at the top of `src/lib/env.ts`.
- Done when: importing `env.ts` from a `"use client"` file breaks the build. Try it, then undo it.

**0.3 Generated API types.** Who: Claude.

- Build: `openapi-typescript` dev dependency, an `api:types` script, a committed `src/lib/api/schema.d.ts`, excluded from lint, format and knip.
- Learn (you): how to read a type out of it, e.g. the login 200 body from `paths["/api/auth/login"]["post"]["responses"]`.
- Done when: `pnpm api:types` regenerates the file with no diff.

**0.4 The fetch wrapper.** Who: You.

- Learn: `fetch` on the Next server (with `cacheComponents` it isn't cached unless you opt in), `AbortSignal.timeout(60_000)`, and returning a result union instead of throwing. Doc: `01-getting-started/06-fetching-data.md`.
- Build: `src/lib/api/client.ts`. It joins `API_BASE_URL` and the path, sends JSON, adds `Authorization: Bearer` when a token is given, and returns `{ ok: true, data }` or `{ ok: false, status, code?, message }`. It also handles timeouts and network errors.
- Done when: unit tests cover success, an error with `code`, an error without `code`, a timeout and a network failure.

**0.5 Session cookie helpers.** Who: You.

- Learn: `cookies()` is async. You can **read** cookies anywhere on the server, but only **set** them in server actions, route handlers and `proxy.ts`, never while a server component renders. Also why each option matters: `httpOnly`, `secure`, `sameSite`, `maxAge`. Docs: `03-api-reference/04-functions/cookies.md`, `02-guides/authentication.md` (Setting cookies).
- Build: `src/features/auth/session.ts` with `setSession(tokens, rememberMe)`, `getAccessToken()`, `getRefreshToken()`, `clearSession()`, `setPendingLogin(email, resendAfterSeconds)`, `getPendingLogin()`, `clearPendingLogin()`.
- Done when: unit tests (mocking `next/headers`) check names, values and options.

**0.6 UI building blocks.** Who: You.

- Learn: shadcn copies component source into your repo; you own it afterwards. `base-nova` is built on Base UI, not Radix. `cva` variants.
- Build: `pnpm dlx shadcn add input label alert input-otp`. Add the button variants `DESIGN.md` needs.
- Done when: a throwaway page shows each one in Basil styling. Delete the page before committing.

### Part 1: login → code → signed in

**1.1 Auth layout and a static login page.** Who: You.

- Learn: route groups (`(auth)` doesn't appear in the URL), layouts that stay mounted across navigation, and the typed `LayoutProps` and `PageProps` helpers. Docs: `03-api-reference/03-file-conventions/route-groups.md`, `layout.md`, `page.md`.
- Build: `src/app/(auth)/layout.tsx` (the card shell from the mockup), `src/app/(auth)/login/page.tsx`, markup only with no logic.
- Done when: `/login` matches the mockup at desktop and phone width.

**1.2 The login server action.** Who: You.

- Learn: `"use server"`, how a form posts `FormData` to a server function, the zod `safeParse` flow, returning state vs calling `redirect()`, and why `redirect()` must sit outside `try/catch` (it works by throwing). Docs: `01-getting-started/07-mutating-data.md`, `02-guides/forms.md`, `02-guides/server-actions.md`.
- Build: `login(prevState, formData)` in `src/features/auth/actions.ts`. It validates, calls `/api/auth/login`, and on success calls `setPendingLogin` and redirects to `/login/code`. On failure it returns `{ code, message, fields }`.
- Done when: unit tests (mocking the client and cookies) cover success and each error `code`.

**1.3 The login form (client component).** Who: You.

- Learn: why only the form is a client component while the page stays a server component; `useActionState` returning `[state, formAction, pending]`; keeping the typed values after an error (`defaultValue` from the returned state); and why the form still posts before JavaScript loads. Docs: `02-guides/forms.md` (useActionState), `02-guides/server-and-client-boundary.md`.
- Build: `src/features/auth/components/LoginForm.tsx`. It disables the button while pending and shows the mockup's alerts: invalid details, `EMAIL_NOT_VERIFIED` (with a resend button), `OTP_LOCKED` (minutes from `retryAfterSeconds`), `EMAIL_SEND_FAILED` (keeps both fields filled), and `RATE_LIMITED`.
- Done when: component tests cover each alert.

**1.4 "Waking the server up".** Who: You.

- Learn: timers in `useEffect` and cleaning them up; testing with fake timers.
- Build: a `useDelayedFlag(pending, 5000)` hook, used by the login form and every later form.
- Done when: tests show the flag after 5 s, not before, and reset when pending ends.

**1.5 The code page.** Who: You.

- Learn: reading the pending-login cookie in a server component; why that read sits inside `<Suspense>` with `cacheComponents` (the rest of the page can still be prerendered); and calling `redirect()` from a server component when there's no pending login. Docs: `03-api-reference/04-functions/cookies.md` (notes), `01-getting-started/06-fetching-data.md`.
- Build: `src/app/(auth)/login/code/page.tsx`, an `OtpForm` client component (input-otp plus a "Keep me logged in" box), and a `verifyOtp` action. On success it calls `setSession`, clears the pending login, and redirects to `next` or `/`. A wrong or expired code shows inline.
- Done when: a real login against Render reaches `/`, and the cookies show `HttpOnly` in DevTools.

**1.6 The resend countdown.** Who: You.

- Learn: passing server data to a client component (props must be serializable), and computing time left from a timestamp so server and browser render the same thing (no hydration mismatch).
- Build: a `ResendCountdown` client component and a `resendOtp` action. A `429` means wait. A `400` with no code sends you back to `/login`.
- Done when: tests with fake timers cover the countdown and the enable moment.

**1.7 Home page showing the user.** Who: You.

- Learn: fetching in a server component with the token from the cookie, `<Suspense>` with a fallback, and `error.tsx` as the error boundary. Docs: `01-getting-started/06-fetching-data.md`, `10-error-handling.md`, `03-api-reference/03-file-conventions/loading.md`.
- Build: replace `src/app/page.tsx` with a placeholder that shows the name from `/api/auth/me`.
- Done when: logged in, it shows your name. With the cookies deleted, the error boundary shows.

**1.8 Check-in.** Who: Claude reviews parts 0–1 before you move on. No PR yet.

### Part 2: Playwright

**2.1 servio-be mail setting.** Who: Claude, in servio-be, after your go.

- Build: a `BREVO_API_URL` env var defaulting to the real address. Fix `.env.example` `PORT` to 5000. Its own PR.

**2.2 Fake inbox.** Who: Claude.

- Build: a small Node server in `e2e/fake-inbox/`. It accepts Brevo's request shape, keeps emails in memory, lists them by recipient, and can be told to fail the next send.

**2.3 Playwright config and the login journey.** Who: Claude, then you review.

- Learn (you): `webServer` starting several apps, `storageState` for "log in once", and locators by role. Doc: `02-guides/testing/playwright.md`.
- Build: `playwright.config.ts`, `pnpm e2e`, a setup test that registers, verifies, logs in and saves cookies, and the login and lockout journeys.
- Done when: `pnpm e2e` passes locally with servio-be and Postgres running.

**2.4 CI job.** Who: Claude.

- Build: a GitHub Actions job that checks out servio-be, starts Postgres, runs migrations, starts the fake inbox and both apps, then runs `pnpm e2e`.
- Done when: green in CI once the PR is open.

### Part 3: session

**3.1 Route protection in `proxy.ts`.** Who: You.

- Learn: proxy runs before every matched request; the `matcher` config; why it's only a quick check (is the cookie there?) and not the real permission check. Docs: `01-getting-started/16-proxy.md`, `03-api-reference/03-file-conventions/proxy.md`, `02-guides/authentication.md` (optimistic checks).
- Build: `src/proxy.ts`. Protected paths without a session go to `/login?next=<path>`. A logged-in user on `/login` or `/register` goes to `/`.
- Done when: unit tests call the proxy function with a `NextRequest` and check the redirects.

**3.2 Refresh in `proxy.ts`.** Who: You.

- Learn: no access cookie but a refresh cookie means refresh. Set the new cookies on the **response** (for the browser) and on the **request** (so this same page render sees them). Why refresh only here (the rotating token race).
- Build: the refresh branch. On failure, clear the cookies and redirect to login.
- Done when: tests cover refresh success, refresh failure, and both cookies being passed on.

**3.3 Data access layer.** Who: You.

- Learn: the DAL pattern, React `cache()` so `/me` is fetched once per request, and returning only the fields the UI needs. Doc: `02-guides/authentication.md` (Data Access Layer, DTO).
- Build: `src/features/auth/dal.ts` with `getCurrentUser()`. The home page uses it.

**3.4 Safe `next` paths.** Who: You.

- Build: `isSafeNext(path)`, which accepts only paths starting with a single `/`. Used by the login action and the proxy.
- Done when: tests cover `/menu`, `//evil.com`, `https://evil.com` and an empty value.

**3.5 Logout.** Who: You.

- Build: a `logout` action. It calls the API, clears the cookies even if the call fails, and redirects to `/login`. Add a button on the home page.

**3.6 Journey.** Who: Claude. Logout, then a protected page redirects to login with `?next=`.

### Part 4: register and verify email

**4.1 Register form and action.** Who: You.

- Learn: reusing the form patterns from slice 1, and showing the server's password message (the byte limit).
- Build: `/register` page, `RegisterForm`, a `register` action. "Email already in use" offers Log in.

**4.2 Check your inbox.** Who: You.

- Build: the screen with the email shown (a short-lived cookie, as with the code screen), plus a `resendVerification` action.

**4.3 `/verify-email?token=`.** Who: You.

- Learn: `searchParams` is a **Promise** in Next 16. Reading it makes the page request-time, so it goes inside `<Suspense>`. Calling the API while rendering is fine here, because the link is opened once from an email. Doc: `03-api-reference/03-file-conventions/page.md`.
- Build: the success and failure screens from the mockup.

**4.4 Journey.** Who: Claude. Register, verify via the fake inbox, then log in.

### Part 5: forgot and reset password

**5.1 Forgot password.** Who: You. Form and action. It always shows the "if an account exists" screen.

**5.2 `/reset-password?token=`.** Who: You. Form and action. On success, clear the cookies (every device is logged out). The invalid-link screen offers a new link.

**5.3 Journey.** Who: Claude. Forgot, reset via the fake inbox, then log in with the new password.

### Part 6: change password

**6.1 Change password page.** Who: You.

- Learn: returning per-field errors from an action (`INVALID_CURRENT_PASSWORD`, `SAME_PASSWORD`), and reading the refresh cookie inside an action.
- Build: the protected `/account/password` page and a `changePassword` action. `INVALID_REFRESH_TOKEN` clears the cookies and sends you to login.

**6.2 Journey.** Who: Claude. Change the password, then the old one fails and the new one works.

### Part 7: finish

**7.1 Final review and PR.** Who: Claude runs `/code-review` on the branch, you fix, then Claude opens the PR after your go. You merge in the web UI.
