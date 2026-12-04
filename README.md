# Sprintwise

A personal site for planning and tracking work sprints: a kanban board, sprint goals and dates, and a streaming AI assistant that reads your sprints and answers with real task names.

**Live:** https://sprint-wise.vercel.app · **Staging:** https://staging-sprint-wise.vercel.app

Capstone project for the FlyRank AI-assisted development track. Mobile-first (360px and up), WCAG 2.2 AA, light theme only.

| Board (mobile) | Sprint assistant (mobile) | Sprints (mobile) |
| --- | --- | --- |
| ![Board with the Backlog and To do columns, task form and progress bar](docs/screenshots/board-mobile.png) | ![Assistant empty state with four starter prompts](docs/screenshots/chat-mobile.png) | ![Sprint list and details](docs/screenshots/sprints-mobile.png) |

![Board on desktop](docs/screenshots/board-desktop.png)

## What it does

- **Board:** five columns (Backlog, To do, In progress, Review, Done). Move cards between columns with the arrow buttons (every control is keyboard-operable) and delete them; changes are announced to screen readers.
- **Sprints:** create sprints with a name, goal, start date and length; see progress and phase (upcoming, active, finished).
- **Assistant (`/chat`):** a streaming chat that is briefed with your sprints and tasks. Ask it to review the sprint, plan the next one or run a retro. Asking "am I on track?" makes it call a server-side `sprintHealth` tool, which renders as a score card, not text.
- **Settings:** turn sharing of sprint data with the assistant on or off.
- **Health (`/health`):** server-side fetch of a public API that reports success or a readable error.

There is no database. Sprints, tasks and chats live in the browser's `localStorage`, so there is nothing to sign in to or set up.

## Run it locally

Prerequisites: Node.js LTS (`nvm use` reads `.nvmrc`) and Git.

```bash
git clone https://github.com/bernardjezua/flyrank-capstone.git
cd flyrank-capstone
nvm use
npm install
cp .env.example .env.local   # then add your Gemini key (see below)
npm run dev
```

Open http://localhost:3000. Everything works without a key except the assistant, which answers 503 "not configured" until you add one. A free key comes from https://aistudio.google.com/apikey.

| Task | Command |
| --- | --- |
| Dev server | `npm run dev` |
| Lint | `npm run lint` |
| Typecheck | `npm run typecheck` |
| Unit and component tests | `npm test` |
| End-to-end tests | `npm run test:e2e` (first run: `npx playwright install chromium`) |
| Production build | `npm run build` then `npm start` |

## Environment variables

Copy `.env.example` to `.env.local`. Never commit real values. On Vercel, set them under Project Settings > Environment Variables for Production (and Preview if you want the assistant on preview URLs).

| Name | Required | Purpose |
| --- | --- | --- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | For the assistant | Server-side Gemini key for `/api/chat`. Without it the route returns 503 and the rest of the app still works. Never prefix it with `NEXT_PUBLIC_`. |
| `HEALTHCHECK_URL` | No | Public JSON API fetched by `/health`. Defaults to this repo's GitHub API URL. |

Variables are read and validated with zod in [lib/env.ts](lib/env.ts), lazily, so a bad value fails the page that needs it instead of the build.

## Architecture

```
Browser                                              Server (Vercel)
┌───────────────────────────────┐                    ┌──────────────────────────────┐
│ Pages (App Router, RSC shell) │                    │ POST /api/chat               │
│  board, sprints, settings     │                    │  1. rate limit (per client)  │
│        │                      │                    │  2. validate messages (zod)  │
│  localStorage store           │   messages +       │  3. size caps                │
│  (lib/sprintwise.ts)          │   briefing +       │  4. streamText -> Gemini     │
│        │                      │   snapshot         │  5. tools: sprintHealth      │
│  /chat: useChat ──────────────┼───────────────────▶│  6. stream UI-message parts  │
│  renders text + tool cards    │◀───────────────────┼──────────────────────────────┘
└───────────────────────────────┘   SSE stream
```

- **State** lives in the browser. [lib/sprint-data.ts](lib/sprint-data.ts) holds types, zod schemas and pure helpers (importable from server components); [lib/sprintwise.ts](lib/sprintwise.ts) is the `localStorage` store read through `useSyncExternalStore`, which is null on the server and first client render so markup matches.
- **The assistant's context** is built client-side by [lib/coach-context.ts](lib/coach-context.ts) (a text briefing, size-capped and sanitized) plus a structured `snapshot` for tools. Both are re-validated on the server.
- **One config file** for the assistant, [lib/chat-config.ts](lib/chat-config.ts): model, thinking level, system prompt, input caps and rate limits.
- **Route handler:** [app/api/chat/route.ts](app/api/chat/route.ts) uses `streamText` from the AI SDK and forwards `req.signal`, so pressing Stop aborts the upstream call.
- **UI:** shadcn/ui on Base UI primitives, Tailwind v4 with tokens in [app/globals.css](app/globals.css). Components never use raw colors.

## Protecting the AI route

The route is public and each call costs quota, so it is guarded in layers, cheapest first:

| Layer | Limit | Where |
| --- | --- | --- |
| Rate limit per client (IP) | 10 requests per minute, then `429` with `Retry-After` | [lib/rate-limit.ts](lib/rate-limit.ts) |
| Daily budget | 500 model calls per server instance per day, then `429` | [lib/rate-limit.ts](lib/rate-limit.ts) |
| Shape validation | `safeValidateUIMessages`; bad bodies get `400` | route handler |
| Input caps | 40 messages, 4,000 characters in the last message (`413` / `400`), briefing and snapshot size-capped | [lib/chat-config.ts](lib/chat-config.ts), [lib/coach-context.ts](lib/coach-context.ts) |
| Output cap | 1,024 tokens per reply, at most 3 model steps | route handler |
| Duration cap | `maxDuration = 60` seconds on the streaming handler | route handler |
| Abort | Client Stop or disconnect cancels the upstream request | `abortSignal: req.signal` |
| Key handling | Read server-side only; errors are masked, details go to the server log | [lib/env.ts](lib/env.ts) |

**Honest limit:** the rate limiter keeps its counters in the memory of one server instance. On Vercel, instances are short-lived and not shared, so it stops a script hammering one instance but is not a strict global cap. The hard backstops are the per-request caps above and the quota on the Gemini key itself. For a strict global limit, swap the in-memory maps for a shared store such as Upstash Redis, or add a Vercel WAF rate-limit rule. Tuning is two constants in [lib/chat-config.ts](lib/chat-config.ts).

## Chat tools

The assistant can call server-side tools. A tool's result streams to the browser as a typed tool part and renders as a component, not text.

### `sprintHealth`

Defined in [lib/chat-tools.ts](lib/chat-tools.ts); scoring in [lib/sprint-health.ts](lib/sprint-health.ts); card in [components/chat/sprint-health-card.tsx](components/chat/sprint-health-card.tsx).

- **When it runs:** the user asks how a sprint is going or whether they are on track.
- **Input (zod):** `{ sprint?: string }`, the sprint's name; omitted means the sprint open on the board.
- **Output:** `{ sprint, total, counts, donePercent, elapsedPercent, score, verdict, open }`. `score` is pace against the calendar (0 to 100, `null` before the sprint starts); `verdict` is `on-track`, `at-risk`, `behind`, `not-started` or `finished`.
- **Errors:** a missing sprint, a sprint with no tasks, or data turned off throws `SprintHealthError`, whose message reaches the card. Anything else is masked as a generic message.

| Tool part state | Card shows |
| --- | --- |
| `input-streaming` | skeleton of the result |
| `input-available` | spinner and the sprint being read |
| `output-available` | score ring, stacked column bar, open tasks |
| `output-error` | destructive card with the reason and a retry |

## Failure handling

Every failure in the chat has a designed state, an action and a screen-reader announcement.

| Case | What the user sees |
| --- | --- |
| Offline, 429, 503, or the model overloaded | Alert saying what happened, plus **Retry last message** |
| Reply fails or drops mid-stream | The partial reply stays; the alert says it was cut off |
| Tool fails or returns a bad shape | A card-level error; the rest of the chat keeps working |
| No answer for 10 seconds | "Still working" note next to Stop |
| First run, no sprints, no saved chats | Starter prompts and a link to create a sprint |
| A page crashes or does not exist | `app/error.tsx` (try again) and `app/not-found.tsx` |

Try the failures on any deployment by opening `/chat?sabotage=<mode>` and sending a message. Modes: `error` (503), `rate-limit` (429), `midstream`, `drop` and `bad-tool`. See [lib/chat-sabotage.ts](lib/chat-sabotage.ts).

## Testing

- **Component tests** (`tests/`, Vitest + Testing Library) query by role and label. The chat is tested across empty, pending, streaming, stopped, slow and error states; the sprint form for validation; the health card for each tool state; the rate limiter for window, daily budget and client identification.
- **The AI is always mocked.** Tests replace `fetch` with [tests/helpers/mock-chat-route.ts](tests/helpers/mock-chat-route.ts), so no test calls the model or needs a key.
- **End to end** (`e2e/`, Playwright, Pixel 7 viewport): home, open the assistant, ask about a sprint, read the answer and health card; plus a failed reply and its retry.
- **CI** ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, typecheck, unit tests, build and e2e on every push and pull request.
- **Audit:** Lighthouse mobile on production scores 98 / 100 / 100 / 100. See [AUDIT.md](AUDIT.md).

## Deployment

Deployed on Vercel. To deploy your own: import the repo, keep the default Next.js settings, add the environment variables above, and deploy. Every push gets a preview URL; `main` is the production branch. Vercel keeps previous deployments, so a bad release is rolled back by promoting an earlier one from the dashboard.

| Branch | Environment | Notes |
| --- | --- | --- |
| `main` | Production | Always releasable. |
| `staging` | Staging | Integration branch with a stable preview URL. |
| `feat/*`, `fix/*` | Preview | Short-lived, branched off `main`, one URL per push. |

Flow: feature branch, PR into `staging`, review on the staging URL, then `staging` into `main`.

## Decisions

- **No database.** The product is personal and single-user, so `localStorage` removes sign-in, hosting and privacy questions. The cost: data does not sync across devices, and the assistant has to be sent the data on each request.
- **Gemini through the AI SDK, not a vendor SDK.** The route started on Anthropic and moved to Google Gemini. Because model and options live in [lib/chat-config.ts](lib/chat-config.ts), the swap touched config, env and one import ([b432286](https://github.com/bernardjezua/flyrank-capstone/commit/b432286)).
- **Structured tool output over prose.** Health scoring is computed in plain code ([lib/sprint-health.ts](lib/sprint-health.ts)), so numbers are deterministic and testable; the model only adds judgement.
- **Mock the model in every test.** Tests are free, fast and stable, and the `?sabotage=` modes make failure states demonstrable in production.
- **Tokens only, no hex values** outside `app/globals.css`, so a palette change is one file and contrast is checked once.
- **Fonts:** Space Grotesk and Figtree via `next/font`. Proxima Nova is licensed, so Figtree stands in; `--font-sans` already prefers a `proxima-nova` Adobe Fonts kit if one is loaded.

## How AI tools built this

Built with **Claude Code** in the terminal and editor, with **Gemini** as the runtime model inside the product.

**How the work was steered**

- [CLAUDE.md](CLAUDE.md) holds the stack, design tokens, three hard rules (forms use react-hook-form + zod, no hardcoded hex, every interactive feature works by keyboard and is announced) and commit conventions. The `modern-web` skill in [.claude/skills/modern-web/](.claude/skills/modern-web/SKILL.md) carries web-UI guidance. Both load into every session, so rules did not need repeating in prompts.
- Work went in small branches and Conventional Commits, one logical change each, with lint, typecheck and tests run before each commit.

**An experiment on prompt quality** (branches `round-1-vague` and `round-2-precise`, written up in `WORKFLOW.md` on the latter): the same board feature built twice. Round 1 was "add a kanban board for my sprints", accepted as delivered; round 2 was a written spec with constraints, example behavior and a verify step, built plan-first with tests run until green.

| | Vague prompt | Precise prompt |
| --- | --- | --- |
| Probes passed (browser) | 9 of 21 | 43 of 43 |
| Files, commits, tests | 9 files, 1 commit, 7 tests | 27 files, 7 commits, 31 tests |
| Time (prompting + review) | 40 min | 60 min |
| Drag and drop, edit, priority | none | yes, with a keyboard sensor (on those branches) |

The vague round still came out accessible because CLAUDE.md steered it; what it lacked were features the spec later named. The precise round cost 20 more minutes and was far easier to review commit by commit.

**What the AI got wrong, and I caught**

- Round 1 swept an unrelated `LICENSE` edit into a `feat(board)` commit, breaking one change per commit.
- Round 2's board page was 1448px wide at a 360px viewport: hidden text in off-screen columns escaped the scroller. Unit tests in jsdom could not see it; a real browser check did, and adding `relative` fixed it.
- Round 2's delete returned focus to the wrong element after confirming.

**Where AI was used in the shipped code**

- Writing most components, the zod schemas, the tool and its card, and the test suites.
- The abuse guard in [lib/rate-limit.ts](lib/rate-limit.ts) and its tests were added in the final polish pass with Claude Code, then run through lint, typecheck and the test suite.

## Browser support

Developed and end-to-end tested in Chromium at a Pixel 7 viewport. Firefox, desktop Safari and iOS Safari rely on standard platform features (CSS custom properties, `useSyncExternalStore`, `fetch` streaming) with no browser-specific code; check them on the production URL before relying on them.

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org/); see [CLAUDE.md](CLAUDE.md).

## License

MIT. See [LICENSE](LICENSE).
