# flyrank-capstone

Capstone project for the FlyRank AI-assisted development track.

## Stack

- Node.js LTS, TypeScript (strict mode)
- npm for package management
- Web UI follows the `modern-web` skill in `.claude/skills/modern-web/`

Update this section once the framework is chosen.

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
- Run lint, typecheck and tests before committing (once configured).
- Keep README.md accurate when behavior or setup changes.
