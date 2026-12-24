# Close GitHub milestones of finished milestones Implementation Plan

## Overview

Make the roadmap sync close the GitHub milestone of every milestone the roadmap records as finished, and never that of an open one. Roadmap M-2, slice S-12 (MS-07), issue #120.

## Current State Analysis

- `scripts/sync-roadmap.mjs:415` closes the GitHub milestone when `milestone.status === "closed"`, but the roadmap's milestone Status is `open` or `done`, so the branch never runs.
- It considers only the milestone under `## Milestone`. M-1 finished on 2026-11-01, is recorded in `## Milestone History`, and is still open on GitHub.
- The pattern for testable sync logic is `scripts/roadmap/stale-issues.ts`: a pure module the script imports, with a hand-written fixture table.

## Desired End State

- A sync closes every open GitHub milestone whose title the roadmap records as finished: the current one with Status `done`, and each Milestone History bullet that says `closed <date>`.
- The GitHub milestone of an open milestone, and any the roadmap does not record, stay as they are.
- Verify with `npm test` and `node scripts/sync-roadmap.mjs --dry-run`.

### Key Discoveries:

- Milestone History bullets read `- **M-1: First usable planner** (`first-usable-planner`) — closed 2026-11-01. …`; an abandoned milestone is recorded there with `abandoned <date>`, so the word matters, not only the title.
- GitHub milestones are matched by title, as `syncMilestone` already does.

## What We're NOT Doing

- No reopening of milestones, and no closing of an abandoned one.
- No change to issues, labels, Project fields, the stale-issue check or `/10x-roadmap`.

## Implementation Approach

A pure module returns the GitHub milestones to close; the script keeps every `gh` call and all printing.

## Phase 1: Decision module and tests

### Overview

Prove the rule from S-12's Outcome with a hand-written fixture table.

### Changes Required:

#### 1. Decision module

**File**: `scripts/roadmap/finished-milestones.ts` (new)

**Intent**: Decide which GitHub milestones the sync closes.

**Contract**: Erasable TypeScript, pure. `milestonesToClose(roadmapText, milestones: { number, title, state }[])` returns, in input order, the open ones whose title is finished. A current milestone that is not `done` is never returned, even if Milestone History names it.

#### 2. Fixture table

**File**: `scripts/roadmap/finished-milestones.test.ts` (new)

**Intent**: Prove both sides of the rule with expectations written by hand from S-12.

**Contract**: Rows: current and `done` → close; current and `open` → keep; closed in Milestone History → close; already closed on GitHub → keep; abandoned → keep; open but named in Milestone History → keep; unknown title → keep; named only in another bullet's text or outside Milestone History → keep; no Milestone History section → only the current one is considered.

### Success Criteria:

#### Automated Verification:

- Fixture table passes: `npx vitest run scripts/roadmap/finished-milestones.test.ts`
- Whole suite passes: `npm test`
- Lint passes: `npm run lint`
- Type check passes: `npx astro check`

## Phase 2: Use it in the sync

### Overview

Replace the check that never matches.

### Changes Required:

#### 1. Sync script

**File**: `scripts/sync-roadmap.mjs`

**Intent**: Close what the module returns.

**Contract**: After the items are synced, the script lists the GitHub milestones again and closes each one `milestonesToClose` returns, as a `step`, so a dry run only prints it. The header comment says so. `.github/workflows/roadmap-sync.yml` already runs on `scripts/roadmap/**`.

### Success Criteria:

#### Automated Verification:

- Script parses: `node --check scripts/sync-roadmap.mjs`
- Lint and suite pass: `npm run lint && npm test`

#### Manual Verification:

- `node scripts/sync-roadmap.mjs --dry-run` plans to close M-1 and not M-2, and with M-2's Status temporarily `done` it plans to close both

## Testing Strategy

### Unit Tests:

- The fixture table of Phase 1.

### Manual Testing Steps:

1. The two dry runs of Phase 2.
2. After merge, the Roadmap sync run on `main` closes M-1 and leaves M-2 open.

## References

- Roadmap: M-2 / S-12, MS-07 in `context/foundation/roadmap.md`; issue #120
- Pattern: `scripts/roadmap/stale-issues.ts` (S-10)

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Decision module and tests

#### Automated

- [x] 1.1 Fixture table passes: `npx vitest run scripts/roadmap/finished-milestones.test.ts` — 38dd145
- [x] 1.2 Whole suite passes: `npm test` — 38dd145
- [x] 1.3 Lint passes: `npm run lint` — 38dd145
- [x] 1.4 Type check passes: `npx astro check` — 38dd145

### Phase 2: Use it in the sync

#### Automated

- [x] 2.1 Script parses: `node --check scripts/sync-roadmap.mjs` — 38dd145
- [x] 2.2 Lint and suite pass: `npm run lint && npm test` — 38dd145

#### Manual

- [x] 2.3 `node scripts/sync-roadmap.mjs --dry-run` plans to close M-1 and not M-2, and with M-2's Status temporarily `done` it plans to close both — 38dd145
