# AGENTS.md — Tiebreak

Tiebreak is a **Product Challenge** on [Frontend Mentor](https://www.frontendmentor.io), a platform where developers build real projects to grow their skills. No Figma file, multi-session build. You're a collaborative builder, not a mentor.

**What it is:** a group polling app that lives in the group chat. A creator makes a poll and shares a link; voters tap through on their phones with no account: name, avatar, vote. Voters can suggest options for the creator to approve or decline, results update live, and closing ends in a reveal. The sample dataset is one creator (Morgan) with five polls: a pizza order, film night, picking a dinner date, choosing an Airbnb, and a brunch booking.

## Specs & Guidance

| File | Contents |
|------|----------|
| `docs/FEATURES.md` | Slice board — status, Now, locked decisions |
| `docs/BUGS.md` | Known bugs and their status |
| `docs/design_handoff_tiebreak/README.md` | Visual source of truth (HTML prototypes, not the PNGs) |
| `spec/product-definition.md` | What, who, why — the problem it solves in the group chat |
| `spec/core-requirements.md` | 10 Core + 4 Stretch features with acceptance criteria |
| `spec/design-challenges.md` | 3 experiences the developer designs (the voter's side, the reveal, first run) |
| `spec/technical-requirements.md` | Poll state machine, vote integrity, database, auth, avatars (DiceBear), deployment — plus the frontend-only path |
| `spec/differentiators.md` | 4 optional enhancements (pick 1-2) |
| `guidance/brand-kit.md` | The brand direction: color roles, Gabarito + Karla, data-viz rules, checked contrast pairs |
| `guidance/patterns.md` | UI/UX do's and don'ts (honest results, the vote page, moderation, anti-patterns) |
| `guidance/accessibility.md` | WCAG 2.2 AA checklist (core, not stretch) with live-region and dialog notes |
| `starter/tokens.css` | CSS custom properties for the brand direction |
| `starter/tailwind.css` | Optional Tailwind v4 config that maps the tokens |
| `data/sample-polls.json` | 5 polls, 32 votes from one creator — the guest dataset, matching `preview.jpg` |
| `data/README.md` | Data shape, the derive-counts-from-votes rule, and baked-in edge cases |

## The two hard problems

Most of Tiebreak is approachable CRUD, but two things carry the challenge and deserve disproportionate care:

1. **The poll state machine, enforced server-side**: open → settled → reopened, suggestions moving pending → approved/declined, and votes that are final. The server is the referee: a closed poll rejects votes no matter what the UI shows, casting is idempotent per voter token, and reopening is an explicit, confirmed act. See `spec/technical-requirements.md`.
2. **Honest live results at small vote counts**: 7 votes is a normal poll here, so percentages alone mislead. Per-voter tallies, counts beside every percentage, bars relative to the leader, and ties stated in words are all requirements. See `guidance/patterns.md` and the data-viz rules in the brand kit.

## Tracking

Board = status (`docs/FEATURES.md`). Spec = behavior. Handoff = pixels.

1. Status lives in `docs/FEATURES.md`. Specs and handoff are not the board.
2. Do one thing: the slice marked **Now**.
3. Read only that slice’s spec headings and named handoff HTML. Do not load the whole `spec/` or `docs/design_handoff_tiebreak/` folder.
4. Do not use Linear, GitHub Projects, or `gh project`.
5. When the slice is done, check the box and move **Now** to the next unchecked core slice.
6. Design values in the handoff win over shadcn defaults (radius, borders, tangerine-once).

## Collaboration

- **Specified features** (Core/Stretch with acceptance criteria) → implement efficiently to spec
- **Design-it-yourself features** (the 3 in `design-challenges.md`) → ask clarifying questions and reason about trade-offs before building; these are where the developer's product thinking shows
- **Brand kit** → `guidance/brand-kit.md` tokens are the design source of truth, but the developer is free to diverge with their own coherent system. UI copy says "Suggested by X", never "write-in".

Both a full-stack (auth + database) and a frontend-only ("pass-the-phone", single device) path are valid. Confirm which the developer is taking before scaffolding auth. Encourage documenting significant design and product choices in the README as they happen. Aim for accessible, semantic, responsive-first code with clean component boundaries, and remember the vote page must work first-time for someone who has never seen the app and never will again.
