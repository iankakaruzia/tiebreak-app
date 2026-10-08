# E2E test plans

Plans written by the `playwright-test-planner` agent, one per feature area of `docs/FEATURES.md`. They are the input for the `playwright-test-generator` agent; tests exist for plan 01 (`tests/landing-guest-auth/`); the others have not been generated yet.

| Plan | Slices | Scenarios | Known gaps |
|---|---|---|---|
| [01 Landing, guest mode, creator auth](01-landing-guest-auth.md) | F3, F1 | 45 | 10 |
| [02 Creator dashboard](02-dashboard.md) | F4 | 33 | 3 |
| [03 Create and share](03-create-and-share.md) | F5 | 32 | 3 |
| [04 Vote and confirm](04-vote-and-confirm.md) | F6 | 42 | 4 |
| [05 Suggest and moderate](05-suggest-and-moderate.md) | F7 | 45 | 4 |
| [06 Live race](06-live-race.md) | F8 | 38 | 3 |
| [07 Close and reveal](07-close-and-reveal.md) | F9 | 53 | 6 |
| [08 Hardening](08-hardening.md) | F10, F0, WCAG 2.2 AA | 66 | 11 |

F2 (schema and seed) has no screen. It is covered by the server-enforcement scenarios in plans 03, 04, 05 and 07, which call the tRPC procedures directly, and by the guest dataset assertions in plan 01.

## Conventions

- **Written to spec.** A scenario whose name starts with `[KNOWN GAP]` describes what the spec asks for and notes what the app does today. Generate these as `test.fixme` so they turn green as the gaps close. Their files use a `known-gap-` prefix.
- **Verified vs inferred.** Each plan's overview says which scenarios the planner drove in the real app and which it wrote from source. Treat the inferred ones as needing a first run before trusting the exact text.
- **Seeds.** `tests/seed.spec.ts` is a signed-in creator on `/dashboard`; `tests/seed.voter.spec.ts` is an anonymous voter on an open poll. Each suite names the one it starts from.
- **Fixtures** (`tests/fixtures.ts`): `creator` signs the context in as a new user, `seedPoll` inserts a poll in a chosen state, `asVoter` makes the browser a known voter. Each scenario's first step names the state it needs.

## Running

Copy `.env.e2e.example` to `.env.e2e` and point `DATABASE_URL` at the Neon `e2e` branch. Then:

```bash
pnpm test:e2e
```

Playwright starts its own dev server on port 3101. Next allows one dev server per project, so stop `dev:bare` first.

## Constraints the tests must respect

- The server clock is real. Deadlines are reached with `seedPoll({ state: "expired" })`, not by waiting or by faking the browser clock.
- Both race views refetch every 5 seconds and the live region speaks at most once per 20 seconds. Use `page.clock` for these.
- Clipboard assertions run on the Chromium projects only.
- A double-click on "Yes, cast it" sends the cast twice in one batch; the server keeps one. Assert on the stored vote, not the request count.
- `api.dicebear.com` is stubbed for every test.
- The accessibility scans in plan 08 need `@axe-core/playwright`, which is not installed yet, and must exclude the dev-only React Query and Next.js widgets.

## Core requirement coverage

| `spec/core-requirements.md` | Plans |
|---|---|
| 1 Landing page and guest mode | 01 |
| 2 Creator accounts | 01 (sessions, route protection), 04 (vote link never asks for login) |
| 3 Dashboard | 02 |
| 4 Poll creation | 03 |
| 5 The vote page | 04 |
| 6 Voter suggestions | 05 |
| 7 Suggestion moderation | 05 |
| 8 Live results | 06 |
| 9 Closing and the reveal | 07 |
| 10 Responsive design | 08, plus a 320px scenario in each feature plan |
| 13 (stretch) designed 404 and latecomer | 08, 07 |
| Poll state machine, vote integrity | 04, 05, 07 server-enforcement suites |

## Where the app differs from the spec

Found while reviewing the code and exploring the running app. Each has at least one `[KNOWN GAP]` scenario.

### Behaviour

1. **Pick-up-to-N is create-only.** The create form offers it, but the ballot is single-choice and `castVote` accepts one option per voter. (03, 04)
2. **No route from the dashboard to a settled poll.** Settled cards are not links, so the reveal and Reopen are reachable only by URL. The featured card's "Copy link" is permanently disabled. (02, 07)
3. **Guest mode is a static list.** Cards have no links and no closing times, so a guest cannot open the live poll, a settled result, or the pending suggestion. (01)
4. **Vote-page validation messages are unreachable.** The cast button stays disabled until the form is valid, and Enter in the name field does nothing. (04, 08)
5. **Declining a suggestion is only undoable until reload**, and the voter gets no feedback that it was declined. (05)
6. **"1 votes".** The winner card, tie heading and tie cards do not singularise. Long backer lists are not summarised as "+ N more". (07)
7. **Seeded sample polls copy a mock link** (`tiebreak.test/p/…`) from the reveal. (07)
8. **Unknown poll link** shows an unlabelled empty loading state for several seconds before the designed 404. (04, 08)
9. `castVote` has no length limit on the voter name; a 500-character name is accepted. (04)
10. "Try as guest" on `/login` and `/signup` goes to `/`, not the guest dashboard. Footer links on the landing page are placeholders. (01)
11. A failed background refresh raises a raw error toast over a still-valid race. (06)

### Layout at 320px

12. **Share step** overflows to about 708px; the URL never truncates. (03, 08)
13. **Populated dashboard** overflows to 459px with a 12-character account name; the header row does not shrink. (08)
14. **Creator poll page** overflows to 344px. (08)
15. **Touch targets below 44px:** face buttons on the vote page (32px at 320px, 43.5px at 375px), the suggestions switch and "Cancel" on the create form. (04, 08)

### Chrome, titles, skip links

16. **Leftover scaffold header** ("Home / Dashboard") on `/polls/<id>` and on unknown routes, which also get the framework's default 404. (01, 02, 06, 08)
17. **Skip link missing** on the auth screens, guest dashboard, post-vote race, reveal, creator poll page and the poll 404. (01, 07, 08)
18. **Page titles** are generic on `/login`, `/signup`, the share step, the creator poll page and the reveal; the vote page title shows the raw poll id. (01, 04, 06, 07, 08)
19. **No header or user menu on `/polls/new`.** The page has its own navigation with a static avatar, so a creator cannot sign out from it. (01)

### Open questions for the product

- With zero votes, the pack rows show "0%" beside "0 votes". The leader card shows none.
- A three-way tie reads "A and B and C finished level" on the page but "A, B, C" in the copied result.
- Settled polls on the dashboard have no defined order.
- The default closing date on the create form is computed in UTC, so far from UTC it can be a day off local "tomorrow". (From source, not run.)
