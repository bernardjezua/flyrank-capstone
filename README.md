# Sprintwise

A personal site for planning and tracking work sprints: a kanban board, sprint goals and dates, and a streaming AI assistant that reads your sprints and answers with real task names.

**Live:** https://sprint-wise.vercel.app · **Staging:** https://staging-sprint-wise.vercel.app

Capstone project for the FlyRank AI-assisted development track. Mobile-first (360px and up), WCAG 2.2 AA, light theme only.

| Board (mobile) | Sprint assistant (mobile) | Sprints (mobile) |
| --- | --- | --- |
| ![Board with the Backlog and To do columns, task form and progress bar](docs/screenshots/board-mobile.png) | ![Assistant empty state with four starter prompts](docs/screenshots/chat-mobile.png) | ![Sprint list and details](docs/screenshots/sprints-mobile.png) |

| Board (desktop) | Assistant with a health card (desktop) |
| --- | --- |
| ![Board with five columns, the new task form and a sprint sidebar](docs/screenshots/board-desktop.png) | ![A reply that starts with the sprint health card: score, status bar, still-open tasks](docs/screenshots/chat-desktop.png) |

| Sprint details and editing | Health check |
| --- | --- |
| ![Sprint details: schedule, tasks by column, edit and delete](docs/screenshots/sprint-details-desktop.png) | ![Health page showing a live GitHub API response](docs/screenshots/health-desktop.png) |

| Profile and account (signed in) | Preferences |
| --- | --- |
| ![Profile form with photo, names, gender, birthdate and read-only email; the navbar shows the account button and no Settings link](docs/screenshots/profile-desktop.png) | ![Default sprint length, the assistant sharing switch and reset](docs/screenshots/preferences-desktop.png) |

## What it does

- **Board:** five columns (Backlog, To do, In progress, Review, Done). Drag a card to another column (mouse, touch with a short press, or keyboard: focus the grip, Space to pick up, Left/Right to choose a column, Space to drop). Dragging is the only way to move a card, and it also reorders: drop a card above or below another one, in the same column or a different one (Up and Down arrows pick the place from the keyboard), and the order is saved. Edit (rename) and delete buttons appear at the card's top right on hover or focus; delete asks for confirmation. Every change is announced to screen readers.
- **Sprints:** create, edit and delete sprints (name, goal, start date, length), including the example sprint; see progress and phase (upcoming, active, finished).
- **Assistant (`/chat`):** a streaming chat that is briefed with your sprints and tasks. Ask it to review the sprint, plan the next one or run a retro. Asking "am I on track?" makes it call a server-side `sprintHealth` tool, which renders as a score card, not text.
- **Accounts:** sign in or sign up with a magic link, no password. `/` is the landing page for visitors and a dashboard for signed-in users, at the same URL.
- **Dashboard (signed in, at `/`):** today's date, four sprint numbers, the current sprint with its day ticks and a status bar, what is in flight, other sprints, and a shortcut to the assistant.
- **Settings:** two tabs. *Profile and account* (name, how to be called, gender, birthdate, picture, sign out, delete account) and *Preferences* (default sprint length, sharing sprint data with the assistant, reset with confirmation). Save buttons stay disabled until something changes.
- **Health (`/health`):** server-side fetch of a public API that reports success or a readable error.

**Demo mode and accounts.** Anyone can open the board, sprints, settings and assistant without an account; that data stays in the browser. The assistant gives visitors **5 free messages**, counted on the server, then asks them to sign in. Signing in moves the work to the user's account (their demo sprints carry over the first time), so it follows them across devices. Deleting a task, sprint, chat, all data or the account always asks first.

## Run it locally

Prerequisites: Node.js LTS (`nvm use` reads `.nvmrc`) and Git.

```bash
git clone https://github.com/bernardjezua/flyrank-capstone.git
cd flyrank-capstone
nvm use
npm install
cp .env.example .env.local   # then add your keys (see below)
npm run dev
```

Open http://localhost:3000. With no keys the app runs in demo-only mode: every screen works and data stays in the browser. Add a Gemini key (free at https://aistudio.google.com/apikey) for the assistant, and the Supabase values for sign-in and saved data ([setup below](#accounts-and-data-supabase)).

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
| `NEXT_PUBLIC_SUPABASE_URL` | For accounts | Your project URL, `https://<project-ref>.supabase.co`. The bare project ref also works. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | For accounts | Publishable key (the old "anon" key). Safe in the browser: Row Level Security protects the data. |
| `SUPABASE_SECRET_KEY` | For accounts | Secret (service role) key. **Server only**, never `NEXT_PUBLIC_`. Counts anonymous trials and deletes accounts. |

Without the three Supabase values there is no sign-in and no assistant limit (demo-only mode). Gemini variables are read and validated with zod in [lib/env.ts](lib/env.ts), lazily, so a bad value fails the page that needs it instead of the build. Supabase values are read in [lib/supabase/env.ts](lib/supabase/env.ts).

## Accounts and data (Supabase)

Do this once per Supabase project (free tier is fine). Keys: Project Settings > API.

1. **Create the tables.** SQL Editor > New query, paste [supabase/migrations/20261204000000_init.sql](supabase/migrations/20261204000000_init.sql), Run. It creates `sprints`, `tasks`, `user_settings` (each with Row Level Security so a user can only touch their own rows) and the `trial_usage` table plus its atomic `consume_trial` function (reachable only with the secret key).
2. **Create the profiles.** Run [supabase/migrations/20261205000000_profiles.sql](supabase/migrations/20261205000000_profiles.sql) the same way. It adds `profiles` (full name, preferred name, gender, birthdate; Row Level Security, own row only) and a public `avatars` bucket (2 MB, PNG, JPEG or WebP, each user writes only to their own folder).
   Then run [supabase/migrations/20261206000000_task_order.sql](supabase/migrations/20261206000000_task_order.sql), which adds `tasks.position` so the order you drag cards into is saved, and [supabase/migrations/20261207000000_otp_limit.sql](supabase/migrations/20261207000000_otp_limit.sql), which adds the counter behind the 5-emails-per-address limit. Without that last one sign-in still works but is not limited per address.
3. **Set the site URL.** Authentication > URL Configuration: *Site URL* is your deployed URL (`https://sprint-wise.vercel.app`); add `http://localhost:3000` and your Vercel preview pattern (`https://*-<team>.vercel.app/**`) under *Redirect URLs*. The email link is built from the Site URL, so this must be right.
4. **Install the email.** Authentication > Emails > Templates. Open **Magic link**, set the subject to `Your Sprintwise sign-in link`, and paste [supabase/templates/magic-link.html](supabase/templates/magic-link.html) as the body. Do the same for **Confirm signup**, which new users receive, so signing up and signing in look identical.
5. **Mind the email limit.** Supabase's built-in mailer is for testing only (a handful of emails per hour). For real use add your own SMTP under Project Settings > Authentication > SMTP (Resend, Postmark, SES). Without it, sign-in will start failing with "too many requests" and the form says so.
6. **Add the env vars** locally in `.env.local` and on Vercel (Production and Preview), then redeploy.

![The sign-in email: Sprintwise logo, a short message, a navy "Sign in to Sprintwise" button and a plain-link fallback](docs/screenshots/magic-link-email.png)

**How sign-in works.** `/login` and `/signup` (the header's *Get started*) share one form and one frame. Both post the email to `/api/auth/otp`, which counts it (**at most 5 emails per address per hour**, keyed on a hash of the address, stored in Postgres) and then calls `signInWithOtp`; sign in uses `shouldCreateUser: false`, so an unknown address is told to get started instead of silently creating an account. The email's button goes to `/auth/confirm?token_hash=…`, a route that verifies the one-time token and sets the session cookie, then sends the user to where they were going (`sw_next` cookie, validated by [lib/auth/next-path.ts](lib/auth/next-path.ts) so it can never point off-site). It uses the token hash and not a PKCE code, so the link works when opened on a different device from the one that asked. Links work once and expire in an hour.

**The proxy** ([proxy.ts](proxy.ts); Next 16 renamed middleware to proxy) refreshes the session on each request and routes people:

| Request | Visitor | Signed in |
| --- | --- | --- |
| `/` | landing page | the dashboard (a rewrite: same URL) |
| `/home` | redirect to `/login` | redirect to `/` |
| `/login`, `/signup` | the forms | redirect to `/` |
| `/welcome` | redirect to `/login?next=/welcome` | onboarding: name, how to be called, gender, birthdate |
| `/account` | redirect to `/login?next=/account` | account page |
| `/api/account` | `401` | works |
| `/board`, `/sprints`, `/chat`, `/settings` | open, demo mode (browser storage) | saved to the account |

**Profile and onboarding.** A new member lands on `/welcome` after their first link and fills in a full name, a preferred name, gender (male, female or prefer not to say) and an optional birthdate; email is shown read-only. A profile picture can be uploaded, replaced or removed there or on `/account`. The preferred name greets them on the dashboard and is passed to the assistant so it addresses them that way. Skipping is allowed; the dashboard keeps a *Finish your profile* banner.

**Motion and states.** Every button that starts async work (sign in, save profile, confirm a delete, send) is a [StatefulButton](components/ui/stateful-button.tsx): idle, loading, success and error share one grid cell so the width never changes, clicks are ignored while loading without dropping focus, stale results are discarded, and state changes are announced. The slime mascot on the auth pages and the hero loops. It is rendered with [pixelfx](https://github.com/patch-gg/pixelfx) (MIT) in the brand palette into sprite sheets in `public/sprites/`, and holds still under `prefers-reduced-motion`.

The demo pages are deliberately open because that is the trial. What they can reach is limited where the data lives, not only at the front door: Row Level Security on every table (a forged request with another user's id writes nothing), the server-side trial counter in `/api/chat`, and a second session check inside `/api/account`. Note the proxy verifies the session token's signature without a network call; the API routes call Supabase to confirm the user still exists.

## Architecture

```
Browser                                              Server (Vercel)
┌───────────────────────────────┐                    ┌──────────────────────────────┐
│ Pages (App Router, RSC shell) │   every request   │ proxy.ts: session refresh,   │
│  board, sprints, settings     │──────────────────▶│  "/" rewrite, route guards   │
│        │                      │                    ├──────────────────────────────┤
│  store (lib/sprintwise.ts)    │                    │ POST /api/chat               │
│   visitor: localStorage       │   messages +       │  1. rate limit (per client)  │
│   member:  Supabase ◀─────────┼─ RLS ─────────────┐│  2. trial gate (visitors)    │
│        │                      │   briefing +       ││  3. validate + size caps     │
│  /chat: useChat ──────────────┼───────────────────▶││  4. streamText -> Gemini     │
│  renders text + tool cards    │◀───────────────────┼│  5. tools: sprintHealth      │
└───────────────────────────────┘   SSE stream       │└──────────────────────────────┘
                                                     ▼
                              Supabase: Auth (magic link) · Postgres (sprints, tasks,
                              user_settings, trial_usage), Row Level Security on
```

- **State** goes through one store. [lib/sprint-data.ts](lib/sprint-data.ts) holds types, zod schemas and pure helpers (importable from server components); [lib/sprintwise.ts](lib/sprintwise.ts) is the store, read through `useSyncExternalStore` (null on the server and first client render so markup matches). For a visitor it persists to `localStorage`. For a signed-in user it loads from Supabase, applies every change instantly (optimistic) and writes through an ordered queue; if a write fails it reloads the saved data and shows a dismissible alert. [AuthProvider](components/auth/auth-provider.tsx) switches the store when the session changes. A first sign-in uploads the demo data so nothing is lost.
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
| Free trial | Visitors get 5 messages, then `401` (`trial_exhausted`). Counted in Postgres per cookie (5) and per hashed IP (15, so clearing cookies does not reset it). Fails closed (`503`) if it cannot count. Signed-in users skip it. | [lib/trial-server.ts](lib/trial-server.ts), `consume_trial` in the migration |
| Sign-in emails | 5 per address per hour, then `429` ("limit"). Counted in Postgres (`consume_otp`), keyed on an HMAC of the address. If the counter is unreachable it lets the request through and logs, because Supabase still applies its own project-wide email limit. | [lib/otp-limit.ts](lib/otp-limit.ts), [app/api/auth/otp/route.ts](app/api/auth/otp/route.ts) |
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

- **Demo first, accounts second.** Visitors use the real app on `localStorage` with no sign-up wall; an account adds sync across devices. The store hides which backend is active, so no screen knows the difference. The assistant is sent the user's data on each request in both modes.
- **Magic link only, no passwords.** One field, nothing to forget or leak, and sign-up and sign-in are the same action. The cost is dependence on email delivery, which is why the README tells you to configure SMTP.
- **Supabase with Row Level Security.** The browser talks to Postgres directly with the publishable key, and the database enforces "own rows only", so there is no hand-written CRUD API to get wrong. The service-role key is confined to two server jobs: the trial counter and account deletion.
- **Trial counted on the server.** A counter in the browser is trivially reset, so it only drives the UI. The enforcement is in `/api/chat`, keyed by cookie and by hashed IP.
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

**What the AI got wrong in the accounts and board work, and how it was caught**

- It printed a Supabase secret key into the terminal while trying to redact it (a `sed` that only masked the first line). The key was flagged and has to be rotated; secrets are now never echoed.
- A dashboard header read `new Date()` in a client component. Unit tests and the dev server passed; only `next build` refused to prerender it ("blocking-prerender-current-time"). The date is now read through `useSyncExternalStore`.
- Keyboard-drag end-to-end tests failed on a phone viewport: the keys were pressed before hydration, and the mouse drag ended inside dnd-kit's auto-scroll zone and dropped the card one column too far. Both were test timing and aim, not app bugs, and were fixed in the spec after reproducing with a script.
- It hid the sign-in page footer with CSS and called it done after a screenshot that only showed the top of the page. The footer is now not rendered on those routes, checked on a production build.
- Shell quoting across Windows, WSL and Git Bash corrupted several scripted edits (a template literal lost its backticks); edits moved to file-based scripts and the Edit tool.

**Where AI was used in the shipped code**

- The Supabase schema and Row Level Security, `proxy.ts`, the magic-link flow, the profile and avatar upload, the drag-and-reorder board and its tests were written with Claude Code, then run through lint, typecheck, Vitest and Playwright. The pixel mascot sheet was rendered with the pixelfx library and the dashboard pass followed the unslop skill.

- Writing most components, the zod schemas, the tool and its card, and the test suites.
- The abuse guard in [lib/rate-limit.ts](lib/rate-limit.ts) and its tests were added in the final polish pass with Claude Code, then run through lint, typecheck and the test suite.

## Browser support

Developed and end-to-end tested in Chromium at a Pixel 7 viewport. Firefox, desktop Safari and iOS Safari rely on standard platform features (CSS custom properties, `useSyncExternalStore`, `fetch` streaming) with no browser-specific code; check them on the production URL before relying on them.

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org/); see [CLAUDE.md](CLAUDE.md).

## License

MIT. See [LICENSE](LICENSE).
