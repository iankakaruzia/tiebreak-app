# F2 Schema and Seed Design

## Scope

Implement the persistence foundation for polls, options, and votes. This slice does not add API routes or UI behavior. It provides the Drizzle schema, migration, deterministic sample-data seed, and focused verification needed by later slices.

## Data Model

- `polls` stores the creator identity, title, voting type, `maxChoices`, suggestion setting, lifecycle status, UTC timestamps, nullable settlement time, and display-only share URL.
- `options` belongs to a poll and stores the fixture id, label, source, display order, nullable suggestion status, and nullable suggester name/avatar. Suggestions are options with a status rather than a separate table.
- `votes` belongs to both a poll and option and stores voter name/avatar, voter token, and cast time. Counts are always derived from vote rows.
- Foreign keys cascade from polls to options and votes. A unique `(pollId, optionId, voterToken)` constraint prevents duplicate selections; later vote-write logic must atomically enforce one submission per voter token and the poll's `maxChoices` limit.
- Avatars are stored as JSON-compatible `{ seed, tint }` values; no rendered URLs are persisted.

## Seed Behavior

The seed maps `data/sample-polls.json` one-to-one into the three tables. It uses a single timestamp offset from the fixture anchor `2026-09-17T15:00:00Z` to the current time, preserving all intervals while keeping the open pizza poll's deadline on the current day. The seed is safe to rerun by clearing the sample creator's polls before inserting the fixture.

The seed verification covers Morgan's five polls and 32 votes, the pending pizza suggestion without votes, the film tie for second, early and on-time settled polls, and the zero-vote multi-choice brunch poll.

## State and API Boundaries

The schema represents `open`, `settled`, and suggestion `pending`/`approved`/`declined` states. Later server procedures must enforce transitions, evaluate closing deadlines on reads, withhold voter attribution while polls are open, and keep votes final. This slice adds no denormalized counts and no vote mutation API.

## Voter-Token Trade-off

The voter token is a casual browser-level guard, not forensic identity. The database prevents accidental duplicate selections from one token, while later vote-write logic prevents duplicate submissions and enforces `maxChoices`; a determined voter can still use another browser or token. This matches the product's social setting and keeps voting account-free.
