## Why the change

Add the complete Playwright coverage for the creator dashboard so first-run, triage, card metadata, navigation, lifecycle, isolation, error, loading, and responsive behavior are checked against the dashboard plan.

## Special things to note

- Five scenarios remain intentional `test.fixme` regression tests for existing bugs B2, B3, B20, and B24.
- The ownership scenario adds only a test fixture for a second valid creator because `polls.creatorId` is foreign-key constrained.
- No product behavior or dashboard documentation was changed.

## Change outline

Dashboard plan coverage:

```text
tests/dashboard/
├── first-run-*                 # empty state, creation action, decoration
├── triage-*                    # featured, ordering, section boundaries
├── cards-*                     # status, results, counts, dates, suggestions
├── nav-*                       # links, header, skip link, auth protection
├── gap-*                       # known dashboard regression tests
├── lifecycle-*                 # expired poll settlement on read
├── isolation-ownership.spec.ts # creator ownership boundary
├── states-*                    # loading and query error states
└── responsive-*                # 320px and wide-grid layout checks
```

Fixture support:

```diff
 type Fixtures = {
   creator: Creator;
+  otherCreator: Creator;
   seedPoll: (spec?: PollSpec) => Promise<SeededPoll>;
 }
```

Each scenario seeds its own polls through `seedPoll`, signs in through the existing `creator` fixture, and asserts user-visible behavior with accessible locators. Time-dependent closing labels use a frozen browser clock aligned to the seed reference time; loading and error states intercept only the dashboard tRPC request.
