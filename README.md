# flyrank-capstone

Capstone project for the FlyRank AI-assisted development track.

The app is **Sprintwise**, a personal site for tracking work sprints.

## Status

Every screen is built: a landing page, the board, sprints (list, new, details), settings, the streaming sprint assistant at `/chat` and a health check. Sprints and tasks live in the browser (`localStorage`), so there is no database to set up.

## Stack

- Node.js (LTS), TypeScript (strict)
- Next.js (App Router), Tailwind CSS v4, shadcn/ui
- Space Grotesk (headings) and Figtree (body) via `next/font`
- react-hook-form + zod
- Vitest + Testing Library, Playwright (end to end)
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
| End-to-end test | `npm run test:e2e` |
| Build | `npm run build` |

## Environment variables

Copy `.env.example` to `.env.local`. Never commit real values.

| Name | Purpose |
| --- | --- |
| `HEALTHCHECK_URL` | Public JSON API fetched by `/health`. Defaults to this repo's GitHub API URL. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Server-side key for the `/chat` route. Without it the route returns a 503. Never expose it with a `NEXT_PUBLIC_` prefix. |

## Typography

Headings use Space Grotesk and body text uses Figtree. Proxima Nova is a licensed font, so Figtree stands in for it. To use the real thing, add your Adobe Fonts kit stylesheet (family name `proxima-nova`) to `app/layout.tsx`; the `--font-sans` stack in `app/globals.css` already prefers it.

## Streaming chat

The `/chat` screen streams Gemini replies token by token with the AI SDK.

- Model, effort, system prompt and input limits: [lib/chat-config.ts](lib/chat-config.ts)
- Server route handler (`streamText`): [app/api/chat/route.ts](app/api/chat/route.ts)
- Client chat component (`useChat`): [components/chat/chat.tsx](components/chat/chat.tsx)

The conversation is kept in `localStorage`, so a refresh does not lose it.

## Chat tools

The assistant can call server-side tools. A tool's result streams to the browser as a typed tool part and renders as a component, not text.

### `sprintHealth`

Defined in [lib/chat-tools.ts](lib/chat-tools.ts); scoring logic in [lib/sprint-health.ts](lib/sprint-health.ts); card in [components/chat/sprint-health-card.tsx](components/chat/sprint-health-card.tsx).

- **When it runs:** the user asks how a sprint is going or whether they are on track.
- **Input (zod):** `{ sprint?: string }`, the sprint's name; omitted means the sprint open on the board.
- **Data:** sprints and tasks live in the browser, so each request carries a size-capped `snapshot` (validated by `snapshotSchema`). With sprint data turned off in Settings the tool fails with a clear message.
- **Output:** `{ sprint: { name, goal, range, phase, day, days }, total, counts, donePercent, elapsedPercent, score, verdict, open }`. `score` is pace against the calendar (0 to 100, `null` before the sprint starts); `verdict` is `on-track`, `at-risk`, `behind`, `not-started` or `finished`.
- **Errors:** a missing sprint, a sprint with no tasks or data turned off throws `SprintHealthError`; its message reaches the card as `errorText`. Anything else is masked as a generic message.

| Tool part state | Card | Answers |
| --- | --- | --- |
| `input-streaming` | skeleton of the result | what is it doing? |
| `input-available` | spinner and the sprint being read | with what input? |
| `output-available` | score ring, stacked column bar, open tasks | what came back? |
| `output-error` | destructive card with the reason and a retry | what went wrong? |

## Failure handling

Every failure in the chat has a designed state, an action and a screen-reader announcement.

| Case | What the user sees |
| --- | --- |
| Offline, 429, 503, or the model overloaded | Alert saying what happened, plus **Retry last message** (names the message it will resend; locked while in flight) |
| Reply fails or drops mid-stream | The partial reply stays; the alert says it was cut off |
| Tool fails or returns a bad shape | A card-level error; the rest of the chat keeps working |
| No answer for 10 seconds | "Still working" note next to Stop |
| First run, no sprints, no saved chats | Starter prompts and a link to create a sprint |
| A page crashes or does not exist | `app/error.tsx` (try again) and `app/not-found.tsx` |

Test the failures on any preview or locally (disabled in production) by opening `/chat?sabotage=<mode>` and sending a message. Modes: `error` (503), `rate-limit` (429), `midstream` (partial reply, then an API error), `drop` (partial reply, then the connection is cut) and `bad-tool` (a tool result with the wrong shape). See [lib/chat-sabotage.ts](lib/chat-sabotage.ts); the same paths run on every commit in [tests/chat-errors.test.tsx](tests/chat-errors.test.tsx).

## Testing

- **Component tests** (`tests/`, Vitest + Testing Library) query by role and label, never by class or test id. The chat is tested across empty, pending, streaming, stopped, slow and error states; the sprint form for validation; the sprint health card for each tool state.
- **The AI is always mocked.** Tests replace `fetch` with [tests/helpers/mock-chat-route.ts](tests/helpers/mock-chat-route.ts) (or use the route's own `?sabotage=` modes), so no test calls the model or needs an API key.
- **End to end** (`e2e/`, Playwright, Pixel 7 viewport): home, open the assistant, ask about a sprint, read the answer and health card; plus a failed reply and its retry. First run: `npx playwright install chromium`.
- **CI** ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, typecheck, unit tests, build and e2e on every push and pull request. To make failures block merging, require the `Lint, typecheck, test, build, e2e` check in branch protection for `staging` and `main`.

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
