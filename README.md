# Servio Web

The web frontend for Servio, a multi-tenant restaurant ordering and POS platform. The API is servio-be (https://servio-be-lt5w.onrender.com, docs at `/docs`).

Stack: Next.js 16 (App Router), TypeScript, Tailwind v4, shadcn/ui (Base UI), Vitest + React Testing Library.

## Getting started

1. Use Node 24 (see `.nvmrc`).
2. `pnpm install`
3. `cp .env.example .env.local`
4. `pnpm dev`

Run the dev server on port 3000. The API's CORS only allows `http://localhost:3000`.

To use a local backend, set `NEXT_PUBLIC_API_BASE_URL=http://localhost:<port>` in `.env.local`, using the backend's `PORT`. servio-be defaults to 5000 in `src/env.ts`, but its `.env.example` uses 3000, which clashes with this app, so pick a different one.

## Scripts

| Script                                       | What it does                                               |
| -------------------------------------------- | ---------------------------------------------------------- |
| `pnpm dev`                                   | Start the dev server                                       |
| `pnpm build`                                 | Production build                                           |
| `pnpm lint`                                  | ESLint, no warnings allowed                                |
| `pnpm typecheck`                             | Generate Next types, then run `tsc`                        |
| `pnpm format` / `pnpm format:check`          | Prettier write / check                                     |
| `pnpm knip`                                  | Find unused files, exports and dependencies                |
| `pnpm test` / `test:watch` / `test:coverage` | Vitest once / watch / with coverage                        |
| `pnpm check`                                 | Lint, typecheck, format check, knip and coverage in one go |

## Quality gates

- pre-commit: lint-staged on staged files.
- commit-msg: conventional commits (commitlint).
- pre-push: `pnpm check`.
- CI: the same check plus `pnpm build`, required on `main`.
- Comment `@claude review` on a PR for an on-demand AI review.

## Docs

- [docs/DESIGN.md](docs/DESIGN.md): design system
- [docs/plans/](docs/plans/): implementation plans
