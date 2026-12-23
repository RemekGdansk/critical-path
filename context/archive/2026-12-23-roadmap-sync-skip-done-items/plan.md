# Quiet roadmap sync for finished items Implementation Plan

## Overview

Stop the roadmap sync from warning about a closed issue whose roadmap item is listed under `## Done`, while it keeps warning about an issue whose item left the roadmap any other way or that is still open. The decision moves into a small pure module with a fixture-table test, and the sync prints one count line for the issues it skips. Roadmap M-2, slice S-10 (MS-05), issue #114.

## Current State Analysis

- `scripts/sync-roadmap.mjs` mirrors `context/foundation/roadmap.md` into GitHub issues. It parses items only from `## Foundations` and `## Slices` (`ITEM_SECTIONS`, `scripts/sync-roadmap.mjs:14`, parsed at `:120-124`).
- After syncing, it warns about every marked issue whose ID is not among those items (`scripts/sync-roadmap.mjs:400-403`: "#N mirrors X, which is no longer under Foundations/Slices in the roadmap"), whatever the issue's state.
- The roadmap is edited in place per milestone: M-1's items (F-01, S-01–S-08) now appear only as bullets under `## Done` (`context/foundation/roadmap.md`, format `- **S-07: <Outcome>** — Archived <date> → \`context/archive/…\`. Lesson: —.`). Their issues are closed, so every sync prints nine warnings that are not drift.
- The script has no tests and runs everything at import time (`scripts/sync-roadmap.mjs:372-411`), so its logic cannot be imported as is.
- The repository already has the pattern to follow: `scripts/check-built-csp.ts` is a thin CLI over the pure, tested `scripts/csp/check-page.ts`, which Node 24 runs directly (erasable TypeScript, local imports with the `.ts` extension), tested by `scripts/csp/check-page.test.ts` inside `npm test` (`vitest.config.ts` includes `scripts/**/*.test.ts`).
- `.github/workflows/roadmap-sync.yml` runs on pushes to `main` that touch `context/foundation/roadmap.md` or `scripts/sync-roadmap.mjs` only.

## Desired End State

- A sync after a milestone closes prints no warning for a closed issue whose item is listed under `## Done`, and prints one line counting them, e.g. "Skipped 9 closed issues whose items are listed under ## Done."
- It still warns, with today's wording, about an open issue whose item is gone from Foundations/Slices (listed under `## Done` or not) and about a closed issue whose item is gone without a `## Done` entry.
- Every other sync behaviour is unchanged.
- Verify with `npm test` (the fixture table) and a local `node scripts/sync-roadmap.mjs --dry-run`.

### Key Discoveries:

- The warning to narrow: `scripts/sync-roadmap.mjs:400-403`; the issue objects there come from the REST list (`:381`) and carry `number` and `state` (`"open"` / `"closed"`).
- The `## Done` bullets are written by `/10x-archive` in one fixed format, `- **<ID>: <Outcome>** — Archived …`; an ID also appears elsewhere (e.g. "Milestone History": "all nine items (F-01, S-01–S-08)"), which must not count.
- `splitSections(text, 2)` (`scripts/sync-roadmap.mjs:45-58`) already splits by `## ` headings; the new module needs the same split for `## Done` only.
- Pure module precedent and Node-runnable TypeScript rules: test-plan §6.4 "Shape" (`context/foundation/test-plan.md`), `scripts/csp/check-page.ts`.

## What We're NOT Doing

- No change to closing issues of done items (`syncState`), the "closed but the roadmap says …" warning, labels, milestones, dependencies or Project fields.
- No reopening, closing or editing of issues for items listed under `## Done`.
- No change to the `## Done` format or to `/10x-archive`.
- No exemption for open issues, nor for issues whose item is mentioned anywhere other than a `## Done` bullet.
- No refactor of the rest of `sync-roadmap.mjs` into testable modules.

## Implementation Approach

Test-first in a pure module, then a thin wiring change. The module takes the roadmap text and the issues whose item is not under Foundations/Slices, and returns a verdict per issue, so the CLI keeps all `gh` calls and printing. The count line keeps the exemption visible, which is S-10's stated risk ("skipping too much would hide a roadmap item deleted by mistake").

## Phase 1: Decision module and tests

### Overview

Add the pure decision module and prove the rule from S-10's Outcome with a hand-written fixture table.

### Changes Required:

#### 1. Decision module

**File**: `scripts/roadmap/stale-issues.ts` (new)

**Intent**: Decide, for each issue whose roadmap item is no longer under Foundations/Slices, whether it is a finished item to skip or drift to warn about.

**Contract**: Erasable TypeScript only (Node 24 runs it directly, as `scripts/csp/check-page.ts`); no file system, `gh`, clock or config. Exports `doneIds(roadmapText: string): Set<string>`, the IDs of `- **<ID>: …` bullets (`<ID>` = `[FS]-\d+`) under the `## Done` heading only, empty when there is none; and `staleIssueVerdicts(roadmapText, issues: { id: string; number: number; state: string }[])`, returning per issue either skip (closed and listed under `## Done`) or warn with the existing text `#<number> mirrors <id>, which is no longer under Foundations/Slices in the roadmap`.

#### 2. Fixture table

**File**: `scripts/roadmap/stale-issues.test.ts` (new)

**Intent**: Prove both sides of the rule with expected values written by hand from S-10's Outcome, never from the module's output.

**Contract**: A minimal hand-written roadmap fixture with `## Slices`, `## Milestone History` and `## Done` sections. Rows: a closed issue listed under `## Done` → skip; an open issue listed under `## Done` → warn; a closed issue with no `## Done` entry → warn; a closed issue whose ID is named only in Milestone History → warn; a roadmap with no `## Done` heading → every issue warns; `doneIds` on a `## Done` list reads exactly its bullet IDs.

### Success Criteria:

#### Automated Verification:

- Fixture table passes: `npx vitest run scripts/roadmap/stale-issues.test.ts`
- Whole suite passes: `npm test`
- Lint passes: `npm run lint`
- Type check passes: `npx astro check`

#### Manual Verification:

- The fixture roadmap and expected verdicts read as written from S-10's Outcome, not copied from module output

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase. Phase blocks use plain bullets — the corresponding `- [ ]` checkboxes for these items live in the `## Progress` section at the bottom of the plan.

---

## Phase 2: Wire it into the sync

### Overview

Make the sync use the verdicts, print the count line and trigger on changes to the new module.

### Changes Required:

#### 1. Sync script

**File**: `scripts/sync-roadmap.mjs`

**Intent**: Replace the unconditional stale-issue warning with the module's verdicts and report how many finished issues were skipped.

**Contract**: Imports `staleIssueVerdicts` from `./roadmap/stale-issues.ts`; the loop at `:400-403` passes the roadmap text and the issues whose marker ID is not in `issuesById` (`{ id, number, state }`), warns for each warn verdict and, when at least one issue was skipped, prints one line after the summary: `Skipped <n> closed issue(s) whose items are listed under ## Done.` The header comment says a missing item listed under `## Done` with a closed issue is not drift.

#### 2. Workflow trigger

**File**: `.github/workflows/roadmap-sync.yml`

**Intent**: Run the sync when the decision module changes, as it does for the script.

**Contract**: `on.push.paths` gains `scripts/roadmap/**`.

### Success Criteria:

#### Automated Verification:

- Script parses: `node --check scripts/sync-roadmap.mjs`
- Whole suite passes: `npm test`
- Lint passes: `npm run lint`

#### Manual Verification:

- `node scripts/sync-roadmap.mjs --dry-run` (with `gh` authenticated) prints no warning for the nine M-1 issues, prints the skipped-count line, and plans no other changes than before

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Testing Strategy

### Unit Tests:

- The fixture table in `scripts/roadmap/stale-issues.test.ts`: skip only closed issues listed under `## Done`; warn for open issues, missing `## Done` entries, IDs mentioned elsewhere and a roadmap without `## Done`.

### Integration Tests:

- None automated: the sync drives `gh` against the live repository, so it stays out of CI as today.

### Manual Testing Steps:

1. `node scripts/sync-roadmap.mjs --dry-run` with `gh` authenticated: no warnings for F-01 and S-01–S-08, the skipped-count line shows 9 (plus any later archived items), no new planned changes.
2. After merge, the Roadmap sync workflow run on `main` shows the same.

## Performance Considerations

None: one extra pass over the roadmap text per run.

## Migration Notes

None. The roadmap format is unchanged.

## References

- Roadmap: M-2 / S-10, MS-05 in `context/foundation/roadmap.md`; issue #114
- Pure module + CLI pattern: `scripts/csp/check-page.ts`, `scripts/check-built-csp.ts`, test-plan §6.4
- Warning to narrow: `scripts/sync-roadmap.mjs:400-403`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Decision module and tests

#### Automated

- [x] 1.1 Fixture table passes: `npx vitest run scripts/roadmap/stale-issues.test.ts` — a3168fe
- [x] 1.2 Whole suite passes: `npm test` — a3168fe
- [x] 1.3 Lint passes: `npm run lint` — a3168fe
- [x] 1.4 Type check passes: `npx astro check` — a3168fe

#### Manual

- [x] 1.5 The fixture roadmap and expected verdicts read as written from S-10's Outcome, not copied from module output — a3168fe

### Phase 2: Wire it into the sync

#### Automated

- [x] 2.1 Script parses: `node --check scripts/sync-roadmap.mjs` — a3168fe
- [x] 2.2 Whole suite passes: `npm test` — a3168fe
- [x] 2.3 Lint passes: `npm run lint` — a3168fe

#### Manual

- [x] 2.4 `node scripts/sync-roadmap.mjs --dry-run` (with `gh` authenticated) prints no warning for the nine M-1 issues, prints the skipped-count line, and plans no other changes than before — a3168fe
