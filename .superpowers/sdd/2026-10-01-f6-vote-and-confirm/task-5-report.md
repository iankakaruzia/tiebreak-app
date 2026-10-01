# Task 5 Report

## Status

Complete. Committed as `54cfa1e` with message `docs: complete F6 vote slice`.

## Changes

- Updated `README.md` to document that voter tokens are scoped per poll and stored in localStorage.
- Documented that the local token prevents duplicate submissions across refreshes and retries, while the database and API enforce the token submission and `maxChoices` rules.
- Documented the trade-off that a determined voter can use another browser.
- Documented opaque, unguessable poll IDs as the public-link access-control boundary.
- Checked F6 in `docs/FEATURES.md`.
- Moved `Now` to F7 without changing the other board statuses.

## Verification

- `git diff --check -- README.md docs/FEATURES.md`: passed.
- Complete branch diff was inspected before commit.
- Commit hook ran successfully; Biome was skipped because no files were applicable.
- No application tests were run because this task changed documentation only.

## Concerns

- Repository-wide `git diff --check` reports pre-existing trailing whitespace in the unrelated working-tree change `apps/web/src/env.ts`. That file was not modified or staged.
- The board intentionally retains `Next: F7 Suggest and moderate` because the task required moving `Now` to F7 without changing other board statuses.

## Review Fix

- Clarified in `README.md` that the API serializes and enforces one submission per poll-scoped token, including `maxChoices`.
- Clarified that the database unique index protects duplicate `(poll, option, token)` rows without preventing a token from selecting multiple options in future multi-choice polls.
- Kept the board and all other documentation unchanged.
- `git diff --check` was run for this fix; the unrelated pre-existing `apps/web/src/env.ts` whitespace remains outside the fix scope.

## Re-review Fix

- Removed the overclaim that the API generally enforces each poll's `maxChoices`.
- Clarified that the API serializes and rejects a second submission for the same poll-scoped token in the F6 single-choice flow.
- Kept the database-index wording and the different-browser trade-off unchanged.
