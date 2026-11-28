# Plan: servio-fe project setup

Status: approved 2026-11-28. Steps done: 1–8. Step 9 waits for the owner.

Goal: an empty but strict Next.js app at `/home/minhajul/personal/backend/servio-fe`. It runs, it is themed with Basil, and nothing gets in without passing lint, typecheck, format, dead-code and test checks on commit, push and PR. No feature screens. You write those yourself.

Reference: servio-be's CI and review setup, plus the general tooling ideas from your day-job repo (hook layout, strict lint, Vitest + RTL). Nothing is copied from it.

## Decisions

### D1. When the checks run

| Option                                                                | Effort | Risk                                                    | Fit                          | Long-term cost                                           |
| --------------------------------------------------------------------- | ------ | ------------------------------------------------------- | ---------------------------- | -------------------------------------------------------- |
| **A. Fast commit hook (staged files only) + full check on push + CI** | Low    | Low: CI catches anything skipped with `--no-verify`     | Same CI pattern as servio-be | Commits stay ~2 s, so you won't be tempted to skip hooks |
| B. Full check on every commit (with a "files unchanged" shortcut)     | Medium | Low                                                     | Strong, but heavy            | Slow commits once tests grow (tens of seconds)           |
| C. CI only, no git hooks                                              | Lowest | Bad code reaches the branch, you find out minutes later | Weak                         | Many "fix lint" commits                                  |

**Pick A.** B's slowness pushes people to `--no-verify`. C finds problems too late.

### D2. Lint tool

| Option                                                                                           | Effort | Risk                                                       | Fit                    | Long-term cost                                                                          |
| ------------------------------------------------------------------------------------------------ | ------ | ---------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------- |
| **A. ESLint 9 with Next rules + typescript-eslint strict (type-aware) + jsx-a11y + style rules** | Medium | Low                                                        | Same tool as servio-be | Slower lint, but it catches unsafe `any`, floating promises, and accessibility mistakes |
| B. Biome (one fast Rust tool for lint + format)                                                  | Low    | Medium: fewer type-aware rules, weaker Next/React coverage | New tool to learn      | Fast, but misses the bugs AI code tends to have                                         |
| C. `create-next-app` default ESLint only                                                         | Lowest | High: lets `any` and sloppy code through                   |                        | Low setup, more review effort later                                                     |

**Pick A.** Type-aware rules are what actually stop sloppy code.

### D3. Test setup

| Option                                                                                    | Effort                                  | Risk                         | Fit                               | Long-term cost                                                                                       |
| ----------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **A. Vitest + React Testing Library + jsdom + user-event, v8 coverage with an 80% floor** | Low                                     | Low                          | Same as servio-be (Vitest)        | Can't render async server components. Test those through their child parts, or later with Playwright |
| B. Jest + RTL                                                                             | Medium: needs SWC/Babel transform setup | Low                          | Different runner from the backend | Slower, more config                                                                                  |
| C. Vitest browser mode (real Chromium)                                                    | Medium                                  | Medium: newer, heavier in CI |                                   | Most realistic, slower                                                                               |

**Pick A.** It's what you asked for and matches the backend. Playwright end-to-end tests come later, in their own plan.

### D4. Code review gate

| Option                                                                                                          | Effort                    | Risk                                               | Fit                                 | Long-term cost       |
| --------------------------------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------- | ----------------------------------- | -------------------- |
| **A. Required CI check on a `main` ruleset + on-demand `@claude review` (non-blocking) + local `/code-review`** | Low (copy from servio-be) | Low                                                | Same as servio-be                   | Same Pro quota rules |
| B. Claude review on every push, blocking                                                                        | Low                       | Burns Pro quota, and flaky AI output blocks merges | Goes against the servio-be decision | High                 |
| C. Human review only                                                                                            | None                      | AI-written code goes unchecked                     |                                     |                      |

**Pick A.** It's already proven on servio-be.

### Smaller choices (no real alternatives worth a table)

- pnpm 10.33.2 and Node 24 (from `.nvmrc`), the same as servio-be.
- TypeScript `strict` plus `noUncheckedIndexedAccess` (array/object lookups can be undefined), `noImplicitOverride` and `noFallthroughCasesInSwitch`.
- Prettier plus the Tailwind plugin, so class order is always the same.
- **knip** finds unused files, exports and dependencies. AI code often leaves dead code behind.
- **commitlint** enforces conventional commit messages (`feat:`, `fix:`, `docs:`), as already used in servio-be.
- Your style rules enforced by lint: braces on every `if`/`else` (`curly`), a blank line between functions and class methods (`@stylistic/padding-line-between-statements`, `lines-between-class-members`), and no lint-disable without a reason (`eslint-comments/require-description`).
- File and folder naming enforced: components `PascalCase.tsx`, hooks `useX.ts`, other files `kebab-case.ts`, folders kebab-case.
- shadcn's generated `src/components/ui/**` is exempt from naming rules and from a few strict type rules. You'll edit those files, but they start as vendor code.

- ESLint stays on v9: eslint-plugin-jsx-a11y does not support ESLint 10 yet (checked 2026-11-28).
- `lucide-react` removed (unused); `shadcn add` re-adds it when a component needs icons.

## Steps

Each step is one implementer run. I verify after each one.

1. **Scaffold.** Run `create-next-app` (TypeScript, Tailwind, ESLint, App Router, `src/`, `@/*` alias, pnpm). Pin `packageManager`, add `.nvmrc` (24) and `engines`. Run `shadcn init`. Paste the Basil tokens from DESIGN.md into `globals.css`. Load Schibsted Grotesk with `next/font/google`. Move `DESIGN.md`, `mockups/` and this plan into `docs/`. Leave the default home page alone. Verify: `pnpm dev` serves on :3000, `pnpm build` passes.
2. **TypeScript + Prettier.** Add the stricter tsconfig flags. Add a `typecheck` script (`next typegen && tsc --noEmit`). Add Prettier + Tailwind plugin, `.prettierignore`, `format` and `format:check`. Verify: both pass.
3. **ESLint.** Set up the flat config for D2 plus the style and naming rules above. `lint` uses `--max-warnings 0`. Verify: lint passes, and a throwaway file with `if (x) y()`, `any` and a floating promise fails.
4. **Vitest + RTL.** Add `vitest.config.mts` (jsdom, React plugin, `@` alias, `allowOnly: false`, v8 coverage 80% on `src/**` excluding `components/ui`) and `vitest.setup.ts` (jest-dom, cleanup, a `next/font` mock). Write one real test for the `cn()` helper. Verify: `pnpm test` and `pnpm test:coverage` pass.
5. **knip.** Add a config with Next entry points and a `knip` script. Verify: it passes on a clean tree and flags a throwaway unused export.
6. **Git hooks.** Husky with three hooks:
   - `pre-commit`: lint-staged runs eslint `--fix --max-warnings 0` and prettier on staged files.
   - `commit-msg`: commitlint with the conventional config.
   - `pre-push`: `pnpm check` (lint, typecheck, format:check, knip, test).

   Verify: a bad commit message and a lint error are both blocked.

7. **CI + review.** Add:
   - `.github/workflows/ci.yml`: a `quality-gate` job named "Lint, typecheck, build & test" that runs `pnpm check` + `pnpm build`. Actions pinned to SHAs, same as servio-be.
   - `dependabot.yml`: GitHub Actions only, monthly.
   - `claude-review.yml`: adapted from servio-be.

   Verify: `actionlint` passes locally.

8. **Repo docs.** Add:
   - `README.md`: what it is and the scripts.
   - `.env.example`: `NEXT_PUBLIC_API_BASE_URL`.
   - `CLAUDE.md`: Claude is a tutor here (you write app code), the style rules, and "run `pnpm check` before saying done".
9. **GitHub (needs your go, outward-facing).** You make the first commit, or tell me to. Then I create the public repo `minhajul-karim/servio-fe`, push, add the "Protect main" ruleset requiring the CI check, and set `CLAUDE_CODE_OAUTH_TOKEN`. You install the Claude GitHub App on the repo.

## Not in this plan

- Deploying to Vercel: its own plan, which also means updating servio-be's `FRONTEND_URL` for CORS.
- Playwright end-to-end tests.
- Any screens. The login screen is yours to build next.
