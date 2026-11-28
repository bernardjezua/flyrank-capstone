# flyrank-capstone

Capstone project for the FlyRank AI-assisted development track. The app is **Sprintwise**, a personal site for tracking work sprints. Mobile-first (360px and up), WCAG 2.2 AA.

## Stack

- Node.js LTS (see `.nvmrc`), TypeScript (strict mode), npm
- Next.js 16 (App Router, no `src/` dir), React 19
- Tailwind CSS v4 (CSS-first config in `app/globals.css`)
- shadcn/ui (Base UI primitives, `base-nova` style) in `components/ui/`; add components with `npx shadcn@latest add <name>`
- `next-themes` for light/dark/system theme (class strategy)
- react-hook-form + zod for forms
- Vitest + Testing Library (jsdom) for tests, in `tests/`
- Web UI follows the `modern-web` skill in `.claude/skills/modern-web/`

## Commands

| Task | Command |
| --- | --- |
| Dev server | `npm run dev` |
| Lint | `npm run lint` |
| Typecheck | `npm run typecheck` |
| Test | `npm test` |
| Build | `npm run build` |

## Design tokens

All tokens live in `app/globals.css` (`:root` for light, `.dark` for dark) and are exposed to Tailwind through `@theme inline`. Use the semantic Tailwind utilities (`bg-primary`, `text-muted-foreground`, `border-border`, ...).

- **Surfaces and text:** `background`/`foreground`, `card`, `popover`, `muted`, `secondary` (each with `-foreground` where applicable)
- **Brand:** `primary` (indigo), `accent` (soft teal tint), `destructive`
- **UI chrome:** `border`, `input`, `ring` (focus outline), each at least 3:1 against `background` and `card`
- **Board columns:** `status-backlog`, `status-todo`, `status-progress`, `status-review`, `status-done`, each with `-foreground`
- **Type:** Geist via `next/font` (`--font-geist-sans`), fluid `--text-xs` to `--text-4xl` scale
- **Spacing and radius:** `--spacing` (0.25rem base), `--radius` (0.5rem) with `rounded-sm` to `rounded-2xl` derived from it

Contrast: text pairs must be at least 4.5:1 and UI borders/focus ring at least 3:1 in both themes. Re-check whenever a color token changes.

## Rules

1. **Forms use react-hook-form + zod.** Define the zod schema, infer the type from it, and link inline errors to fields with `aria-describedby`.
2. **No hardcoded hex colors.** Use tokens only. Raw color values belong in `app/globals.css` (and the static `app/icon.svg`) and nowhere else.
3. **Every interactive feature works by keyboard and is announced to screen readers.** Visible focus (the global `:focus-visible` ring), correct roles and labels, and an `aria-live` message for state changes that have no other announcement.
4. **Drag and drop needs a non-drag alternative and an announcement.** Every drag interaction must also work through a keyboard-operable control (menu item or button), and its result must be announced in an `aria-live` region. Review fails if a move is possible only by dragging, or happens silently.
5. **Board logic lives in `lib/board/` and is tested.** State changes are pure functions in `lib/board/actions.ts`; persistence goes through the `BoardStorage` interface; components never call `localStorage` (tests excepted). Every exported action and storage path has a Vitest test, including reload persistence. Review fails on `localStorage` outside `lib/board/storage.ts` or an exported action without a test.
6. **Scroll containers are `relative`, and pages fit 360px.** Any `overflow-x-auto` or `overflow-auto` element must also be `relative`, because absolutely positioned descendants (such as `sr-only` text) otherwise escape its clipping and widen the page. Every new page must have `scrollWidth <= clientWidth` at 360px, checked in a browser.
7. **Destructive actions confirm, then move focus somewhere real.** Deleting needs a confirmation dialog; once confirmed, focus lands on a named container with `tabIndex={-1}` (for example the column), never on `body`.
8. **Audit shadcn components for focus.** After `npx shadcn@latest add`, search the new file for `outline-none`, `outline-hidden` and `ring-ring/50`. On any interactive element each needs a full-opacity `focus-visible` token outline in its place (3:1 contrast or better); dialog popups, which only hold focus, are exempt. Repeat the check after any `--overwrite`.

## Conventions

- Commits use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/): `type(scope): subject`
  - Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`
  - Imperative mood, lowercase subject, no trailing period, under 72 characters
- Commits are authored by the repo owner only. Never add `Co-Authored-By` or "Generated with" trailers to commits or PR descriptions.
- Small, focused commits; one logical change each.
- Prefer editing existing files over creating new ones. No dead code or speculative abstractions.
- Never commit secrets; keep `.env.example` up to date instead.

## Workflow

- Work on short-lived branches off `main`; keep `main` releasable.
- Run lint, typecheck and tests before committing.
- Keep README.md accurate when behavior or setup changes.
