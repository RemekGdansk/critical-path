# Quiet roadmap sync for finished items — Plan Brief

> Full plan: `context/changes/roadmap-sync-skip-done-items/plan.md`

## What & Why

The roadmap sync (`scripts/sync-roadmap.mjs`) warns about every issue whose item is no longer under `## Foundations` or `## Slices`. Since the roadmap is edited in place per milestone, the items a closed milestone finished, now listed only under `## Done`, raise that warning on every run and bury real drift. S-10 (MS-05) makes the sync stop warning about closed issues of finished items while still catching an item deleted by mistake.

## Starting Point

The warning sits at `scripts/sync-roadmap.mjs:400-403` and fires whatever the issue's state; nine closed M-1 issues (F-01, S-01–S-08) trigger it today. The script has no tests and runs at import time; the repository's pattern for testable script logic is `scripts/csp/check-page.ts` behind the thin `scripts/check-built-csp.ts`.

## Desired End State

A sync after a milestone closes prints no warning for a closed issue whose item is listed under `## Done`, and one line counting them ("Skipped 9 closed issues whose items are listed under ## Done."). An open issue whose item is gone, or a closed issue whose item is gone without a `## Done` entry, still warns with today's wording.

## Key Decisions Made

| Decision            | Choice                                                    | Why (1 sentence)                                                                          |
| ------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Structure and tests | Pure `scripts/roadmap/stale-issues.ts` + fixture table    | Same pattern as the CSP checker; the rule meant to catch drift gets an automated test.    |
| Output for skips    | One count line per run                                    | Keeps the exemption visible, so a wrongly exempted issue is still noticeable (S-10 Risk). |
| What "listed" means | A `- **<ID>: …**` bullet under the `## Done` heading only | An ID named elsewhere (e.g. Milestone History) must not exempt an issue.                  |
| Open issues         | Still warn, even when listed under `## Done`              | Fixed by S-10's Outcome: an open issue of a finished item is drift.                       |

## Scope

**In scope:** the decision module and its tests; the sync using it and printing the count line; the workflow triggering on the new module.

**Out of scope:** closing or reopening issues, other warnings, labels, milestones, dependencies and Project fields; the `## Done` format and `/10x-archive`; refactoring the rest of the script.

## Architecture / Approach

The CLI keeps every `gh` call and all printing. It hands the roadmap text and the issues whose item is not under Foundations/Slices (`{ id, number, state }`) to `staleIssueVerdicts`, which returns skip or warn per issue; the CLI warns for each warn verdict and prints the skipped count. Node 24 runs the `.ts` module directly from the `.mjs` script.

## Phases at a Glance

| Phase                        | What it delivers                                             | Key risk                                                    |
| ---------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------- |
| 1. Decision module and tests | `stale-issues.ts` and its hand-written fixture table         | Expected verdicts copied from output instead of the Outcome |
| 2. Wire it into the sync     | The sync uses the verdicts, prints the count, workflow paths | Only a live `--dry-run` proves the wiring (needs `gh` auth) |

**Prerequisites:** `gh` authenticated with the `repo` and `project` scopes for the manual dry run.
**Estimated effort:** one short session across 2 phases.

## Open Risks & Assumptions

- Assumes `/10x-archive` keeps writing `## Done` bullets as `- **<ID>: …**`; a different format would make issues warn again (fails loud, not silent).
- Node 24 importing a `.ts` module from the `.mjs` sync relies on built-in type stripping, as `scripts/check-built-csp.ts` already does in CI.

## Success Criteria (Summary)

- The sync's output after a milestone closes shows only real drift, plus one count line.
- An item deleted from the roadmap by mistake, or a finished item whose issue is still open, still raises a warning.
- The rule is covered by `npm test`.
