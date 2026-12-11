# Auth study page

Lessons for `docs/plans/auth.md`, one section per commit-group. Written in plain words: what to look at in the diff, why it was built that way, and one short exercise.

## Commit group: `chore(auth): add env, api client, session cookies and ui primitives` (Part 0)

- **Topics:** server-only env vars; `server-only` package; OpenAPI-to-TypeScript types; `fetch` with timeouts and result unions; httpOnly cookies; shadcn-style components on Base UI.
- **Where in the diff:** `src/lib/env.ts` (zod-validated `API_BASE_URL`), `src/lib/api/client.ts` (`apiFetch` returning `{ ok: true, data } | { ok: false, ... }` instead of throwing), `src/features/auth/session.ts` + `cookies.ts` (cookie names/options in one pure file, helpers in Next-aware file), `src/lib/api/schema.d.ts` (generated, committed, excluded from lint/format/knip).
- **Why:** The browser must never see the API URL or tokens, so only Next server code calls servio-be ("BFF" pattern). Tokens live in httpOnly cookies the browser JS cannot read. A result union (not thrown errors) makes every API failure visible to the type checker. Generated types mean an API change shows up as a type error.
- **Exercise:** In DevTools on any page, look at Application → Cookies after login later in Part 1: confirm the tokens say `HttpOnly`. Then delete `API_BASE_URL` from `.env.local`, run `pnpm dev`, and read the error — that's `env.ts` failing loudly instead of making confusing empty-URL requests.

## Commit group: `chore(be): make Brevo endpoint configurable via BREVO_API_URL` (servio-be, Step 2.1)

- **Topics:** env defaults in zod schemas; dependency direction (config injected, not hard-coded); test isolation with `vi.stubEnv` + `vi.resetModules`.
- **Where in the diff:** servio-be `src/env.ts` (`BREVO_API_URL` defaults to the real Brevo URL), `src/common/utils/mailer.ts` (uses `env.BREVO_API_URL`), `tests/mailer.test.ts` (proves custom URL is used; env unstubbed in `afterEach` so tests can't leak into each other).
- **Why:** E2E tests (Part 2) need emails to go to a fake inbox instead of real Brevo. A default keeps production behavior identical, and resetting modules makes the env-dependent test honest.
- **Exercise:** Set `BREVO_API_URL=http://localhost:4010/send`, re-run the mailer test, and see the stubbed fetch receive the fake URL. Then unset it and confirm the default test still passes.

## Commit group: `feat(auth): login, otp code screen and signed-in home` (Part 1)

- **Topics:** Server Actions with `useActionState`; server/client component boundary (only the form is a client component); `redirect()` works by throwing, so it stays outside `try/catch`; reading cookies/`searchParams` inside `<Suspense>` when Cache Components is on; controlled OTP inputs with paste/backspace handling.
- **Where in the diff:** `src/features/auth/actions.ts` (`login` validates with zod, calls the API, stores the pending email in a cookie, redirects to `/login/code`), `components/LoginForm.tsx`/`OtpForm.tsx` (alert per error `code`, "waking the server up" after 5s via `useDelayedFlag`), `src/app/(auth)/login/code/page.tsx` (reads the pending cookie, redirects to `/login` if absent), `src/app/page.tsx` (shows the name from `/me`).
- **Why:** Forms post to server actions, so they work before JS loads and the API password is never handled in the browser bundle. The token pair is only created after the email code is verified — login alone just parks the email in a short-lived httpOnly cookie. Branching on the error `code` (not the message text) is what the backend handoff requires.
- **Exercise:** Log in with a wrong password (error alert), then with correct details (code screen, cookie `servio-pending-login` in DevTools). Refresh the code page — it still works because the email is in a cookie, not React state. Delete that cookie and refresh: you should bounce to `/login`.

## Commit group: `feat/auth: protect routes, refresh sessions in proxy, add logout` (Part 3)

- **Topics:** Proxy (Next 16's renamed middleware) as an optimistic gate; rotating refresh tokens (old refresh token dies on use, so exactly one place may refresh); forwarding mutated cookies to server components; Data Access Layer with React `cache()`.
- **Where in the diff:** `src/proxy.ts` (protected `/` + `/account*`, auth pages bounce logged-in users home, refresh happens only here before the page renders), `src/features/auth/dal.ts` (`getCurrentUser()`, cached per request, returns only id/name/email), `logout` in `actions.ts` (always clears cookies, even if the API call fails).
- **Why:** If every API helper refreshed on a 401, parallel requests would race the rotating refresh token and log people out. Proxy runs first, sets the new cookies on both the response (browser) and the forwarded request (this render), so server components never set cookies themselves. The DAL is the real check close to the data; proxy is only the quick "is there a cookie?" gate.
- **Exercise:** Log in, wait for the 15-minute access cookie to expire or delete just `servio-access-token`, then reload `/`. You should stay logged in (proxy refreshed) and see new cookie values. Then delete the refresh cookie too and reload: you should land on `/login?next=%2F`.

## Commit group: `feat(auth): register and verify email screens` (Part 4)

- **Topics:** Reusing one server action (`resendVerification`) from two screens; the pending-signup cookie (same pattern as pending-login); `searchParams` is a Promise in Next 16; calling an API during render for a one-time email link; password length counted in UTF-8 bytes, not characters.
- **Where in the diff:** `register` in `actions.ts` (409 → "email already in use" with a Log in offer; BE validation `details` mapped to per-field errors), `components/ResendVerificationForm.tsx` (shared by login's unverified alert and the check-your-inbox screen, with a resend countdown), `app/(auth)/verify-email/page.tsx` (reads `?token=`, shows success/invalid/rate-limited screens), `verify-email.ts` helper (`"success" | "invalid" | "rate-limited"`).
- **Why:** The check-your-inbox screen needs the email after a redirect, so it rides in the same kind of short-lived httpOnly cookie as the OTP screen — a refresh keeps working and the email stays out of the URL. A 40-emoji password is under 64 _characters_ but over 72 _bytes_, so the zod schema checks both, matching the backend exactly.
- **Exercise:** Register with a password of ampersands/emojis over 72 bytes and watch the field error. Then open the verification link twice: the second visit must show "This link doesn't work", because the token is deleted on first use.

## Commit group: `feat(auth): forgot and reset password screens` (Part 5)

- **Topics:** Anti-enumeration responses (forgot-password always shows the same "sent" screen, even on generic API failure — only rate-limiting is surfaced); one-time tokens in email links; clearing the local session after a reset.
- **Where in the diff:** `forgotPassword`/`resetPassword` in `actions.ts` (shared `passwordSchema` with register; reset success clears session + both pending cookies), `components/ForgotForm.tsx` (form ⇄ sent screen on `state.sent`), `components/ResetForm.tsx` (form ⇄ done/invalid screens on state), `app/(auth)/reset-password/page.tsx` (no `?token=` → server-rendered invalid-link screen).
- **Why:** If forgot-password said "no such account", anyone could probe which emails are registered. The reset action clearing cookies here is belt-and-braces: the backend already deletes every session, and this browser's cookies are removed so the topbar can't show a stale logged-in state.
- **Exercise:** Request a reset for an email that has no account — you get the identical "Check your inbox" screen. Then use a reset link twice: the second visit shows the invalid-link screen with a "Request a new link" button.

## Commit group: `feat(auth): change password screen in account shell` (Part 6)

- **Topics:** Auth checks in layouts vs pages (a layout alone doesn't stop a page rendering, so the check lives in the DAL/`AccountShell` close to the data); reading the refresh cookie inside a server action; per-field errors from one action.
- **Where in the diff:** `components/AccountShell.tsx` (topbar + account nav; redirects to `/login?next=/account/password` when `getCurrentUser()` is null), `components/UserTopBar.tsx` (shared with home), `changePassword` in `actions.ts` (`INVALID_CURRENT_PASSWORD`/`SAME_PASSWORD` → field errors, `INVALID_REFRESH_TOKEN` → clear cookies + login), `app/account/layout.tsx` wraps the shell in `<Suspense>` because Cache Components forbids `cookies()` blocking prerender.
- **Why:** Change-password needs the _current session's_ refresh token — the backend keeps that one session logged in and deletes all others. If the refresh token is gone/invalid, the honest move is to clear everything and send the user through login again, not to show a form error they can't fix.
- **Exercise:** Change your password in one browser, then try changing it again in a second browser where you were already logged in: the second browser's session was deleted by the backend, so its next visit should bounce you to login.

## Commit group: `test(auth): playwright journeys with fake brevo inbox` (Part 2)

- **Topics:** Playwright `webServer` (starts fake inbox + servio-be + Next together); `storageState` (log in once in setup, reuse cookies); polling a fake inbox for OTP codes/links instead of a test-mode back door; rate limits are shared state between tests.
- **Where in the diff:** `e2e/fake-inbox/server.mjs` (imitates Brevo's `/send`, keeps mail in memory, `/__fail-next` arms a 500), `e2e/support/mail.ts` (`waitForOtp`/`waitForLink` with `expect.poll`), `playwright.config.ts` (three projects: `setup`, `anon`, `logged-in`; BE runs with `BREVO_API_URL` pointed at the fake inbox and `BCRYPT_ROUNDS=4`), `.github/workflows/e2e.yml` (CI: Postgres service + both repos + `prisma migrate deploy`).
- **Why:** The journeys test the _real_ backend and real emails — no fake API, no hard-coded `000000` code (a misconfigured test-mode bypass would be a login hole). Test order is load-bearing and documented in the config: servio-be allows 10 failed attempts per 15 min across login/code/change, and the suite spends exactly 10, so the lockout journey runs last.
- **Exercise:** Run `pnpm e2e` with a local Postgres on port 5435. Then deliberately break the fake inbox URL in `playwright.config.ts` (`BREVO_API_URL`) and watch the register journey fail waiting for the verification link — that timeout is the test telling you mail went to the wrong place.

## Commit group: `fix(auth): avoid nested form on code screen` + final review (Part 7)

- **Topics:** Invalid HTML nesting (`<form>` inside `<form>` is dropped by the browser parser → hydration warnings); code review as a checklist (security of cookies/redirects, error-code mapping, leftover TODO/console); repo quality gates (`pnpm check` incl. knip, which even scans CI workflows for binaries).
- **Where in the diff:** `components/OtpForm.tsx` (verify form now contains only OTP + checkbox + submit; the resend form is a sibling below), `OtpForm.test.tsx` regression test (`form form` selector must be empty), `knip.json` (`ignoreBinaries: ["prisma"]` because the CI workflow legitimately runs BE's prisma binary).
- **Why:** The bug was invisible in unit tests (jsdom tolerates it) and only showed as a console warning in a real browser during e2e. The fix and its regression test came from the e2e run, not from reading the component — end-to-end tests catch the class of bugs unit tests structurally cannot.
- **Exercise:** Open `/login/code` in DevTools → Elements, find both forms, and confirm neither is inside the other. Then purposely nest one and reload: watch the hydration warning appear in the console.
