# flyrank-capstone

Capstone project for the FlyRank AI-assisted development track.

The app is **Sprintwise**, a personal site for tracking work sprints.

## Status

App shell and routing are in place: brand tokens, header navigation and placeholder screens for the board, sprints, new sprint, sprint details, settings and a health check. A streaming AI chat lives at `/chat`. The board itself comes next.

## Stack

- Node.js (LTS), TypeScript (strict)
- Next.js (App Router), Tailwind CSS v4, shadcn/ui
- Playfair Display (headings) and Figtree (body) via `next/font`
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

## Environment variables

Copy `.env.example` to `.env.local`. Never commit real values.

| Name | Purpose |
| --- | --- |
| `HEALTHCHECK_URL` | Public JSON API fetched by `/health`. Defaults to this repo's GitHub API URL. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Server-side key for the `/chat` route. Without it the route returns a 503. Never expose it with a `NEXT_PUBLIC_` prefix. |

## Typography

Headings use Playfair Display and body text uses Figtree. Proxima Nova is a licensed font, so Figtree stands in for it. To use the real thing, add your Adobe Fonts kit stylesheet (family name `proxima-nova`) to `app/layout.tsx`; the `--font-sans` stack in `app/globals.css` already prefers it.

## Streaming chat

The `/chat` screen streams Gemini replies token by token with the AI SDK.

- Model, effort, system prompt and input limits: [lib/chat-config.ts](lib/chat-config.ts)
- Server route handler (`streamText`): [app/api/chat/route.ts](app/api/chat/route.ts)
- Client chat component (`useChat`): [components/chat/chat.tsx](components/chat/chat.tsx)

The conversation is kept in `localStorage`, so a refresh does not lose it.

## Deployment

The app deploys to Vercel. Import the repo, keep the default Next.js settings, and add the variables above under Project Settings > Environment Variables. Every push gets a preview URL.

## Branches and environments

| Branch | Environment | Notes |
| --- | --- | --- |
| `main` | Production | Always releasable. Vercel's production branch. |
| `staging` | Staging | Integration branch with a stable preview URL. |
| `feat/*`, `fix/*` | Preview | Short-lived, branched off `main`. Each push gets its own preview URL. |

Flow: feature branch, then a PR into `staging` for review on the staging URL, then `staging` into `main` to release.

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). See [CLAUDE.md](CLAUDE.md) for project conventions.

## License

MIT. See [LICENSE](LICENSE).
