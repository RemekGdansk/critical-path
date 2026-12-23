<!-- IMPL-REVIEW-REPORT -->

# Implementation Review: Quiet roadmap sync for finished items

- **Plan**: context/changes/roadmap-sync-skip-done-items/plan.md
- **Scope**: Full plan
- **Reviewed phases**: 1, 2
- **Date**: 2026-12-23
- **Verdict**: APPROVED
- **Findings**: 0 critical, 0 warnings, 3 observations

## Verdicts

| Dimension           | Verdict |
| ------------------- | ------- |
| Plan Adherence      | PASS    |
| Scope Discipline    | PASS    |
| Safety & Quality    | WARNING |
| Architecture        | PASS    |
| Pattern Consistency | WARNING |
| Success Criteria    | PASS    |

Success criteria re-run on HEAD (02fb7ba): `npx vitest run scripts/roadmap/stale-issues.test.ts` (12), `npm test` (627), `npm run lint`, `npx astro check` (0 errors) and `node --check scripts/sync-roadmap.mjs` pass. Manual 1.5 was checked by the agent and accepted by the user; manual 2.4 (`--dry-run`: no warnings, "Skipped 9 closed issue(s) …", one planned change from this branch's S-10 status) was run by both the agent and the user. Every edge case probed in the `## Done` parsing (CRLF, trailing text, double space, indentation, a heading inside a code fence) fails closed — more warnings, never fewer — except a Done-format bullet inside a code fence under `## Done`, which this roadmap never has.

## Findings

### F1 — The warning text is hard-coded in the module

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Pattern Consistency
- **Location**: scripts/roadmap/stale-issues.ts:48
- **Detail**: The message spells "Foundations/Slices", where the old line built it from `ITEM_SECTIONS.join("/")` (still defined at scripts/sync-roadmap.mjs:18). Renaming a section would now need two edits. The plan's contract asked for this byte-identical text, and the pure module cannot import the script's constant.
- **Fix**: Leave as is; optionally return only `{ kind, id, number }` and build the message in sync-roadmap.mjs next to `ITEM_SECTIONS`.
- **Decision**: SKIPPED — the plan asked for this exact text.

### F2 — Line-ending handling is not pinned by a test

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: scripts/roadmap/stale-issues.test.ts
- **Detail**: A CRLF roadmap parses correctly today (heading trimmed, bullet regex anchored at the start), but no fixture row proves it.
- **Fix**: Add one row with a CRLF `## Done` list expecting the same skip verdict.
- **Decision**: SKIPPED.

### F3 — The sync now needs Node with type stripping

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: scripts/sync-roadmap.mjs:12
- **Detail**: Importing `./roadmap/stale-issues.ts` works under `.nvmrc` 24.21.0 with no flag or warning, but a Node older than 22.18 would fail at load and stop the whole sync. `scripts/check-built-csp.ts` has the same dependency.
- **Fix**: Optionally note "needs Node with type stripping (see .nvmrc)" in the script's header comment.
- **Decision**: FIXED — header comment in scripts/sync-roadmap.mjs names the Node type-stripping requirement.
