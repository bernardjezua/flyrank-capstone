# flyrank-capstone

Capstone project for the FlyRank AI-assisted development track. The app is **Sprintwise**, a personal site for tracking work sprints. Mobile-first (360px and up), WCAG 2.2 AA.

## Stack

- Node.js LTS (see `.nvmrc`), TypeScript (strict mode), npm
- Next.js 16 (App Router, no `src/` dir), React 19
- Tailwind CSS v4 (CSS-first config in `app/globals.css`)
- shadcn/ui (Base UI primitives, `base-nova` style) in `components/ui/`; add components with `npx shadcn@latest add <name>`
- Light theme only (no dark mode, no theme toggle)
- react-hook-form + zod for forms
- Supabase (Auth with magic links, Postgres with Row Level Security) via `@supabase/ssr`; schema in `supabase/migrations/`. `proxy.ts` (Next 16's middleware) guards routes. Everything works without it in demo-only mode
- `@dnd-kit/core` for board drag and drop; confirmations use `ConfirmDialog` from `components/ui/dialog.tsx`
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

All tokens live in `app/globals.css` (`:root`, light only) and are exposed to Tailwind through `@theme inline`. Use the semantic Tailwind utilities (`bg-primary`, `text-muted-foreground`, `border-border`, ...).

- **Surfaces and text:** `background`/`foreground`, `card`, `popover`, `muted`, `secondary` (each with `-foreground` where applicable)
- **Brand:** `primary` (navy: primary actions, dark bands, focus), `highlight` (sky blue: the bright call to action on navy and small accents), `destructive`. `accent` is a neutral surface step for hover and selected rows, not a hue
- **UI chrome:** `border`, `input`, `ring` (focus outline), each at least 3:1 against `background` and `card`. `hairline` is for decorative dividers only and is never the sole edge of a control
- **Board columns:** `status-backlog`, `status-todo`, `status-progress`, `status-review`, `status-done`, each with `-foreground`
- **Type:** Space Grotesk for headings (`--font-space-grotesk`, `font-heading`, weight 600) and Figtree for body text (`--font-figtree`) as a stand-in for Proxima Nova, which is licensed; `--font-sans` prefers a `proxima-nova` Adobe Fonts kit when one is loaded. Fluid `--text-xs` to `--text-4xl` scale
- **Spacing and radius:** `--spacing` (0.25rem base), `--radius` (0.5rem) with `rounded-sm` to `rounded-2xl` derived from it

Contrast: text pairs must be at least 4.5:1 and UI borders/focus ring at least 3:1 in the light theme. Re-check whenever a color token changes.

## Rules

1. **Forms use react-hook-form + zod.** Define the zod schema, infer the type from it, and link inline errors to fields with `aria-describedby`.
2. **No hardcoded hex colors.** Use tokens only. Raw color values belong in `app/globals.css` (and the static `app/icon.svg`) and nowhere else, with one exception: `supabase/templates/*.html`, because email clients cannot use CSS variables. Keep those values in step with the tokens.
3. **Every interactive feature works by keyboard and is announced to screen readers.** Visible focus (the global `:focus-visible` ring), correct roles and labels, and an `aria-live` message for state changes that have no other announcement.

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
