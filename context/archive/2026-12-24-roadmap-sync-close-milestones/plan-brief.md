# Close GitHub milestones of finished milestones — Plan Brief

> Full plan: `context/changes/roadmap-sync-close-milestones/plan.md`

## What & Why

The roadmap sync never closes a GitHub milestone, so M-1 is still open there although it finished on 2026-11-01. S-12 (MS-07) makes the sync close the GitHub milestone of every milestone the roadmap records as finished.

## Starting Point

`scripts/sync-roadmap.mjs:415` waits for the Status `closed`; the roadmap writes `done`. It also looks only at the current milestone.

## Desired End State

Marking a milestone done in the roadmap is enough: the next sync closes it on GitHub. M-1 is closed by the first sync after the merge, and an open milestone stays open.

## Key Decisions Made

| Decision  | Choice                                                           | Why (1 sentence)                                       |
| --------- | ---------------------------------------------------------------- | ------------------------------------------------------ |
| Finished  | Current with Status `done`, or `closed <date>` in the History    | Covers M-1 and a milestone replaced between two syncs. |
| Abandoned | Left alone                                                       | MS-07 is about finished milestones only.               |
| Conflict  | A current milestone that is not `done` wins over the History     | Closing by mistake would hide open work.               |
| Structure | Pure `scripts/roadmap/finished-milestones.ts` with fixture tests | Same pattern as the stale-issue check.                 |

## Scope

**In scope:** the module, its tests, the sync using it.

**Out of scope:** reopening milestones, issues, labels, Project fields, `/10x-roadmap`.

## Architecture / Approach

The script passes the roadmap text and GitHub's milestones to `milestonesToClose` and closes what it returns.

## Phases at a Glance

| Phase                        | What it delivers           | Key risk                       |
| ---------------------------- | -------------------------- | ------------------------------ |
| 1. Decision module and tests | The rule and its fixtures  | Closing an open milestone      |
| 2. Use it in the sync        | The sync closes milestones | Only a dry run proves the glue |

**Prerequisites:** `gh` authenticated for the dry runs.
**Estimated effort:** one short session across 2 phases.

## Open Risks & Assumptions

- Assumes `/10x-roadmap` keeps writing Milestone History as `- **M-N: Title** … — closed <date>`; another format leaves the milestone open, as today.

## Success Criteria (Summary)

- The next sync closes M-1 on GitHub and leaves M-2 open.
- Marking M-2 done closes it with no step by hand.
