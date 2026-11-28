# flyrank-capstone

Capstone project for the FlyRank AI-assisted development track.

The app is **Sprintwise**, a personal site for tracking work sprints.

## Status

App shell is in place: brand tokens (light and dark), wordmark, favicon, theme toggle, skip link and footer.

The sprint board lives at `/board`: five columns (Backlog, To do, In progress, In review, Done), an add-task form, and keyboard-operable move and delete buttons with screen reader announcements. Tasks are saved in the browser's `localStorage`; there is no backend yet.

## Stack

- Node.js (LTS), TypeScript (strict)
- Next.js (App Router), Tailwind CSS v4, shadcn/ui
- react-hook-form + zod
- Vitest + Testing Library
- Git with Conventional Commits
- Claude Code as the AI assistant

## Getting started

Prerequisites: Node.js LTS (`nvm use` reads `.nvmrc`) and Git.

```bash
git clone https://github.com/bernardjezua/flyrank-capstone.git
cd flyrank-capstone
npm install
npm run dev
```

Open http://localhost:3000.

| Task | Command |
| --- | --- |
| Dev server | `npm run dev` |
| Lint | `npm run lint` |
| Typecheck | `npm run typecheck` |
| Test | `npm test` |
| Build | `npm run build` |

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). See [CLAUDE.md](CLAUDE.md) for project conventions.

## License

MIT. See [LICENSE](LICENSE).
