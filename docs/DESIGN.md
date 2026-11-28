# Servio design system: Basil

Chosen on 2026-11-28 from 3 directions in `mockups/customer-otp-login.html` (A · Basil). Follow this file for every mockup and screen.

## Personality

**Fresh, friendly, everyday.** Servio should feel like your local branch: calm and familiar, never flashy. Spend boldness in one place per screen (on login, that's the green side panel). Keep everything else quiet.

## Color

| Token      | Hex       | Use                                                                     |
| ---------- | --------- | ----------------------------------------------------------------------- |
| Basil      | `#2E6B3F` | Primary buttons, links, focus ring, brand panel                         |
| Basil dark | `#1F4D2C` | Hover/pressed primary, staff sidebar                                    |
| Ink        | `#16261C` | Body text, headings                                                     |
| Muted ink  | `#56655B` | Secondary text, hints                                                   |
| Leaf white | `#F5F7F3` | Page background                                                         |
| White      | `#FFFFFF` | Cards, inputs                                                           |
| Line       | `#CFD8CF` | Borders, input outlines                                                 |
| Saffron    | `#F2C14E` | Logo dot, small highlights only. Never text on white (too low contrast) |
| Tomato     | `#B42318` | Errors, destructive actions                                             |

### Order status

Always show the word as well as the color (color-blind users).

| Status    | Background | Text      |
| --------- | ---------- | --------- |
| Pending   | `#FDF1D6`  | `#8A5A00` |
| Accepted  | `#E1EAF7`  | `#244F8F` |
| Preparing | `#EEE6F7`  | `#5E3A91` |
| Ready     | `#DDEEDF`  | `#1F4D2C` |
| Rejected  | `#FBE3E0`  | `#B42318` |

## Typography

One family: **Schibsted Grotesk** (Google Fonts, load with `next/font/google`, weights 400–800).

| Role                  | Size / line-height | Weight  | Notes                   |
| --------------------- | ------------------ | ------- | ----------------------- |
| Display (brand panel) | 38 / 1.12          | 700     | letter-spacing -0.02em  |
| H1                    | 32 / 1.2           | 800     | letter-spacing -0.025em |
| H2                    | 24 / 1.25          | 700     | letter-spacing -0.02em  |
| H3                    | 20 / 1.3           | 700     |                         |
| Body                  | 16 / 1.5           | 400     | Customer screens        |
| Body small            | 14 / 1.45          | 400–600 | Labels, staff screens   |
| Caption               | 12 / 1.4           | 500     | Timestamps, meta        |

Prices and counts use `font-variant-numeric: tabular-nums` (`tabular-nums` in Tailwind) so digits line up.

## Shape and spacing

- **Radius:** 10px for inputs, cards and badges (`--radius: 0.625rem`). Primary and secondary buttons are **pills** (`rounded-full`).
- **Spacing:** Tailwind's 4px scale. Use only 4, 8, 12, 16, 20, 24, 32, 48, 64.
- **Borders over shadows.** Use 1.5px `Line` borders. Use a shadow only for floating things (menus, dialogs, toasts).

## Two densities

|                     | Customer (roomy)                   | Staff POS (dense)                            |
| ------------------- | ---------------------------------- | -------------------------------------------- |
| Base text           | 16px                               | 14px                                         |
| Input height        | 48px                               | 44px                                         |
| Primary button      | 50px pill                          | 56px pill for Accept/Reject; 44px for others |
| Gaps between fields | 18px                               | 12px                                         |
| Layout              | Single column, max 400px for forms | Sidebar + lists/grids, full width            |
| Tap targets         | min 44px                           | min 48px (used on tablets, often in a hurry) |

## shadcn theme tokens

Paste into `app/globals.css` after `npx shadcn@latest init`. Hex values work fine in shadcn's CSS variables. Light mode only for now.

```css
:root {
  --radius: 0.625rem;

  --background: #f5f7f3;
  --foreground: #16261c;
  --card: #ffffff;
  --card-foreground: #16261c;
  --popover: #ffffff;
  --popover-foreground: #16261c;

  --primary: #2e6b3f;
  --primary-foreground: #ffffff;
  --secondary: #e6ece5;
  --secondary-foreground: #1f4d2c;
  --muted: #ecf0ea;
  --muted-foreground: #56655b;
  --accent: #e3ede3;
  --accent-foreground: #1f4d2c;
  --destructive: #b42318;

  --border: #cfd8cf;
  --input: #cfd8cf;
  --ring: #2e6b3f;

  --sidebar: #1f4d2c;
  --sidebar-foreground: #eaf2ea;
  --sidebar-primary: #f2c14e;
  --sidebar-primary-foreground: #16261c;
  --sidebar-accent: #2e6b3f;
  --sidebar-accent-foreground: #ffffff;
  --sidebar-border: #2e6b3f;
  --sidebar-ring: #f2c14e;

  --highlight: #f2c14e;

  --status-pending: #fdf1d6;
  --status-pending-foreground: #8a5a00;
  --status-accepted: #e1eaf7;
  --status-accepted-foreground: #244f8f;
  --status-preparing: #eee6f7;
  --status-preparing-foreground: #5e3a91;
  --status-ready: #ddeedf;
  --status-ready-foreground: #1f4d2c;
  --status-rejected: #fbe3e0;
  --status-rejected-foreground: #b42318;
}

@theme inline {
  --font-sans: var(--font-schibsted-grotesk);
  --color-highlight: var(--highlight);
  --color-status-pending: var(--status-pending);
  --color-status-pending-foreground: var(--status-pending-foreground);
  --color-status-accepted: var(--status-accepted);
  --color-status-accepted-foreground: var(--status-accepted-foreground);
  --color-status-preparing: var(--status-preparing);
  --color-status-preparing-foreground: var(--status-preparing-foreground);
  --color-status-ready: var(--status-ready);
  --color-status-ready-foreground: var(--status-ready-foreground);
  --color-status-rejected: var(--status-rejected);
  --color-status-rejected-foreground: var(--status-rejected-foreground);
}
```

The custom tokens give you classes like `bg-status-ready text-status-ready-foreground`. shadcn's own `@theme inline` block already maps the standard tokens. Add these lines to it; don't replace it.

## shadcn components to start with

`button`, `input`, `label`, `checkbox`, `input-otp` (the 6-box code field), `card`, `badge` (status chips), `sonner` (toasts), `alert` (inline errors). For staff later: `sidebar`, `table`, `tabs`, `dialog`.

## Writing

- Sentence case everywhere ("Log in", not "LOG IN" or "Log In").
- Short, plain, human: "Check your email", "That code isn't right".
- Errors say what happened and what to do next.
- No arrows (→) in button text. No ALL-CAPS labels.

## Avoid (these make a UI look AI-generated)

- Gradients, glows and glass effects.
- Grids of identical rounded cards that all have the same grey shadow.
- Small ALL-CAPS "eyebrow" labels above headings.
- Fade-and-slide animations on every section. Only animate in response to the user (opening, confirming).
- Mixing in a second font.

## Accessibility floor

- Text contrast at least 4.5:1. All tokens above pass on `#F5F7F3` and white.
- Visible focus ring on every interactive element: 3px Basil ring with 2px offset (on the dark sidebar, Saffron).
- Respect `prefers-reduced-motion`.
- Works at 360px wide with no sideways scroll.

## Decisions

| Decision         | Chosen                         | Rejected and why                                                                                                   |
| ---------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Visual direction | A · Basil (fresh, friendly)    | B · Ticket rail: more "tool" than "brand" for customers. C · Aubergine: serif + dark band felt heavier than needed |
| Focus ring       | Basil green                    | Saffron (mockup): fails 3:1 contrast on light backgrounds                                                          |
| Fonts            | One family (Schibsted Grotesk) | Two-font pair: extra weight, no gain for a simple app                                                              |
| Dark mode        | Not now                        | Doubles token work; add later if needed                                                                            |
