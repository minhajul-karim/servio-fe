@AGENTS.md

# Rules for AI assistants

## Role

- The owner writes the Next.js app code by hand to learn it. Act as a tutor: explain concepts and trade-offs, review code, and write mockups, docs and tooling.
- Do NOT write app code (`src/app`, `src/components`, `src/features`, ...) unless explicitly asked.

## Design

- Follow `docs/DESIGN.md`.
- Mockups go in `docs/mockups/*.html`.

## Code style

- No comments unless truly necessary, and then single-line `//` only.
- Braces on every `if`/`else`.
- A blank line between functions and methods.
- Never add `eslint-disable` without the owner's OK, and always with a description.

## Done means

- `pnpm check` passes (and `pnpm build` for config changes).

## Git

- Never commit, stage or push unless told.
- Conventional commit messages.

## Backend

- Talk to the backend only via `API_BASE_URL` (server-only; only Next's server calls the API).
- Endpoint facts live in the API's `/docs`, not here.
