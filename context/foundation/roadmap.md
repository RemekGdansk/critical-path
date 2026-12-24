---
project: "Critical Path"
version: 1
status: draft
created: 2026-09-26
updated: 2026-12-24
prd_version: —
main_goal: quality
top_blocker: none
milestone_id: optional-forecast-calculation
milestone_seq: 2
milestone_status: done
---

# Roadmap: Critical Path

> Derived from the change notes in `context/changes/forecast-calculation-optional/change.md` (user description, anchors below) + auto-researched codebase baseline.
> Edit-in-place; the next milestone continues this file. Archive only when an independent roadmap replaces it.
> Slices below are listed in dependency order. The "At a glance" table is the index.

## Milestone

**M-2: Optional forecast calculation** — Status: done

- **Intent:** Let a planner turn forecast calculation off for a project that only needs its task graph, so the diagram shows no Durations, Validation Warnings or forecast and gives Task names more room, without losing any Duration already set or breaking files exported before. Alongside it, keep the roadmap sync's output readable by no longer warning about issues of items a closed milestone finished and closing the GitHub milestone of a finished milestone, and warn before leaving the page with unexported changes.
- **Source materials:** user description (anchors below), recorded in `context/changes/forecast-calculation-optional/change.md`; MS-05 and MS-06 added from the user's requests on 2026-12-23, MS-07 on 2026-12-24
- **Done when:** every S-NN below is `done`, and the PRD describes forecast calculation (the change's plan adds it), so tests keep a PRD oracle.
- **Scope anchors:**
  - MS-01: User can turn forecast calculation on or off per project; when on, the app behaves as it does now; a new project has it on.
  - MS-02: While forecast calculation is off, no Project Finish Date, remaining-work time or critical-path highlight is shown, no Validation Warning for a missing Duration is shown, and no Duration is shown on the diagram, so Task names get more room.
  - MS-03: While forecast calculation is off, Durations can still be set in the panel and are kept in the exported file.
  - MS-04: The setting is saved in the exported file, which has version `"1.1"`; files exported before are imported with forecast calculation on.
  - MS-05: The roadmap sync (`scripts/sync-roadmap.mjs`) no longer warns about a closed issue whose item is listed under `## Done`; it still warns about an issue whose item has left the roadmap any other way.
  - MS-06: The user is asked by the browser to confirm before closing the tab, refreshing or navigating away while the project has changes that were not exported; with every change exported, leaving needs no confirmation. Nothing is stored on the device.
  - MS-07: The roadmap sync closes the GitHub milestone of every milestone the roadmap records as finished; it never closes the GitHub milestone of an open one.

## Vision recap

Early-stage project planning needs near-zero-friction task capture, with details added later; issue trackers are too slow for that, and whiteboards draw arrows but never check or compute anything. Critical Path lets a planner capture Tasks and their predecessors on an auto-arranged diagram, blocks invalid structures such as cycles as they are entered, and forecasts two finish dates from the critical path — the longest chain of dependent remaining work, which bounds how fast the project can finish. Everything runs locally in the browser with no login and no data leaving the device, which is what makes it usable under corporate data policies.

## North star

**S-09: User can turn forecast calculation off and back on, and the setting round-trips through the exported file** — the smallest end-to-end flow that proves the milestone's main outcome; S-10 is maintenance tooling beside it.

> "North star" here means the smallest end-to-end slice whose successful delivery would prove the milestone is worth having — it is placed as early as its Prerequisites allow, because everything else only matters if this works.

## At a glance

| ID   | Change ID                        | Outcome (user can …)                                                                          | Prerequisites | PRD refs                   | Status |
| ---- | -------------------------------- | --------------------------------------------------------------------------------------------- | ------------- | -------------------------- | ------ |
| S-09 | forecast-calculation-optional    | user can turn forecast calculation off and back on, and the setting round-trips through files | —             | MS-01, MS-02, MS-03, MS-04 | done   |
| S-10 | roadmap-sync-skip-done-items     | maintainer can sync the roadmap without warnings for issues a closed milestone finished       | —             | MS-05                      | done   |
| S-11 | unexported-changes-leave-warning | user is asked to confirm before leaving the page with unexported changes                      | —             | FR-015, MS-06              | done   |
| S-12 | roadmap-sync-close-milestones    | maintainer can sync the roadmap and have the GitHub milestones of finished milestones closed  | —             | MS-07                      | done   |

## Baseline

What's already in place in the codebase as of `2026-12-23` (auto-researched + user-confirmed).
Foundations below assume these are present and do NOT re-scaffold them.

- **Frontend:** present — the M-1 planner: a client-only island (`src/components/planner/Planner.tsx`), the auto-arranged diagram, the side panels and shadcn/ui components in `src/components/ui/`.
- **Backend / API:** absent by design — static output (`astro.config.mjs` `output: "static"`).
- **Data:** present, file only — the project file is JSON at version `"1.0"` (`src/lib/services/project-file.ts`), with hand-written golden files in `src/lib/services/golden/`; no database by design.
- **Auth:** absent by design — PRD §Access Control: single user, no auth.
- **Deploy / infra:** present — Cloudflare Workers Builds (`wrangler.jsonc`), the CI gate with E2E (`.github/workflows/ci.yml`) and the built-artifact CSP check.
- **Observability:** absent by design — no telemetry; `connect-src 'none'` forbids it.

## Foundations

None: every layer the milestone touches is present in the Baseline.

## Slices

### S-09: Optional forecast calculation

- **Outcome:** user can turn forecast calculation off for a project, see the diagram without Durations, Validation Warnings, forecast or critical-path highlight and with more room for Task names, still set Durations in the panel, turn it back on to see the forecast again, and get the setting back after export and import; files exported before import with forecast calculation on.
- **Change ID:** forecast-calculation-optional
- **PRD refs:** MS-01, MS-02, MS-03, MS-04
- **Prerequisites:** —
- **Parallel with:** S-10
- **Blockers:** —
- **Unknowns:** —
- **Risk:** The project file version moves from `"1.0"` to `"1.1"`: every shipped golden file must still import (to forecast calculation on), and the new field must round-trip exactly, per the PRD Guardrails; the PRD's missing-Duration Validation Warning rule and FR-009 change with it.
- **Status:** done

### S-10: Quiet roadmap sync for finished items

- **Outcome:** maintainer can run the roadmap sync after a milestone closes and see warnings only for real drift: an issue that is closed and whose item is listed under `## Done` raises no warning, while an issue whose item is gone from the roadmap without a `## Done` entry, or is still open, still does.
- **Change ID:** roadmap-sync-skip-done-items
- **PRD refs:** MS-05
- **Prerequisites:** —
- **Parallel with:** S-09, S-11
- **Blockers:** —
- **Unknowns:** —
- **Risk:** The check exists to catch drift; skipping too much would hide a roadmap item deleted by mistake, so the exemption is limited to closed issues of items `## Done` lists.
- **Status:** done

### S-11: Warn before leaving with unexported changes

- **Outcome:** a user who closes the tab, refreshes or navigates away while the project has unexported changes is asked by the browser to confirm first; a user whose changes are all exported leaves with no prompt.
- **Change ID:** unexported-changes-leave-warning
- **PRD refs:** FR-015, MS-06
- **Prerequisites:** —
- **Parallel with:** S-10
- **Blockers:** —
- **Unknowns:** —
- **Risk:** It reuses S-08's detection of changes that were not exported. It prevents the loss by asking rather than storing, and is the only planned protection against accidental data loss: keeping project data in browser storage is not planned (PRD FR-015, Access Control and Non-Goals). Browsers show their own generic prompt text, which the app cannot change.
- **Status:** done

### S-12: Close GitHub milestones of finished milestones

- **Outcome:** maintainer can run the roadmap sync after a milestone is marked done and find its GitHub milestone closed, with no step by hand; an earlier finished milestone still open on GitHub (M-1 today) is closed too, and the GitHub milestone of an open milestone stays open.
- **Change ID:** roadmap-sync-close-milestones
- **PRD refs:** MS-07
- **Prerequisites:** —
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** —
- **Risk:** The sync closes a GitHub milestone only when the roadmap's Status reads `closed`, but the roadmap writes `done`, so it never does; it also looks only at the current milestone, so one that is closed and replaced between two syncs is missed. Closing by mistake would hide open work, so only milestones the roadmap records as finished may be closed.
- **Status:** done

## Backlog Handoff

| Roadmap ID | Change ID                        | Suggested issue title                                                  | Ready for `/10x-plan` | Notes                                            |
| ---------- | -------------------------------- | ---------------------------------------------------------------------- | --------------------- | ------------------------------------------------ |
| S-09       | forecast-calculation-optional    | Turn forecast calculation on or off, saved in the project file         | yes                   | Run `/10x-plan forecast-calculation-optional`    |
| S-10       | roadmap-sync-skip-done-items     | Stop roadmap sync warnings for issues of finished items                | yes                   | Run `/10x-plan roadmap-sync-skip-done-items`     |
| S-11       | unexported-changes-leave-warning | Warn before leaving the page with unexported changes                   | yes                   | Run `/10x-plan unexported-changes-leave-warning` |
| S-12       | roadmap-sync-close-milestones    | Close the GitHub milestones of finished milestones in the roadmap sync | yes                   | Run `/10x-plan roadmap-sync-close-milestones`    |

## Open Roadmap Questions

None open. Every behaviour decision for S-09 is recorded in `context/changes/forecast-calculation-optional/change.md`; S-10's rule and S-11's behaviour (warn, not store) are in their Outcomes, as is S-12's.

## Parked

- **FR-018: draw a dependency directly on the diagram** — Why parked: nice-to-have stretch goal per PRD; side-panel editing (S-01) covers the must-have path.
- **Resources, assignees, capacity or resource leveling** — Why parked: PRD §Non-Goals.
- **Parallelism levels other than 1** — Why parked: PRD §Non-Goals; planned after the MVP.
- **In-app collaboration, sync or sharing** — Why parked: PRD §Non-Goals; sharing happens via the exported file.
- **Issue-tracker integration** — Why parked: PRD §Non-Goals.
- **Gantt or timeline view** — Why parked: PRD §Non-Goals.
- **Manual layout** — Why parked: PRD §Non-Goals; layout is never stored.
- **Task-level dates** — Why parked: PRD §Non-Goals; only START has a date.
- **Estimate ranges or probabilistic forecasts** — Why parked: PRD §Non-Goals.
- **Holiday calendars and sub-day Duration units** — Why parked: PRD §Non-Goals.
- **Mobile / small-screen support** — Why parked: PRD §Non-Goals (non-functional).

## Milestone History

- **M-1: First usable planner** (`first-usable-planner`) — closed 2026-11-01. The PRD MVP shipped: all nine items (F-01, S-01–S-08) done, the project file at version `"1.0"`, and the MVP flow (Success Criteria → Primary, steps 1–9) checked end to end on the deployed build with Playwright on 2026-11-01. Released as app version 1.0.0, tag [`v1.0.0`](https://github.com/RemekGdansk/critical-path/releases/tag/v1.0.0) (independent of the project file version `"1.0"`).
- **M-2: Optional forecast calculation** (`optional-forecast-calculation`) — closed 2026-12-24. All four items (S-09–S-12) done: forecast calculation can be turned off and on per project, with the setting saved in the project file, now at version `"1.1"`; the browser asks before the page is left with unexported changes; and the roadmap sync no longer warns about finished items and closes the GitHub milestones of finished milestones. Released as app version 1.1.0, tag [`v1.1.0`](https://github.com/RemekGdansk/critical-path/releases/tag/v1.1.0) (independent of the project file version `"1.1"`).

## Done

- **F-01: (foundation) automated checks of pure domain logic can be written and run locally, and they run in both the pre-merge quality gate and the deploy build, so a failing rule check blocks a merge and a deploy.** — Archived 2026-09-26 → `context/archive/2026-09-26-domain-test-gate/`. Lesson: —.
- **S-01: user can create a Task by name only, rename and delete it, add and remove its predecessors in a side panel, and see the project as an auto-arranged diagram in which Tasks without predecessors hang off START and Tasks without successors feed FINISH.** — Archived 2026-09-29 → `context/archive/2026-09-27-capture-task-graph/`. Lesson: —.
- **S-02: user who tries to add a dependency that would create a cycle, give START a predecessor, or make a Task depend on FINISH is refused, the project stays unchanged, and the message names the rule — for a cycle, the cycle itself (e.g. A → B → C → A).** — Archived 2026-10-04 → `context/archive/2026-10-04-reject-invalid-dependencies/`. Lesson: —.
- **S-04: user can set a START date (today if unset) and positive whole-day Durations, and sees the Resource-Unconstrained Project Finish Date (unlimited parallelism) and the Resource-Constrained Project Finish Date (no parallelism); while any not-Done Task lacks a Duration, no finish date is shown and the affected Tasks are highlighted as a Validation Warning.** — Archived 2026-10-04 → `context/archive/2026-10-04-forecast-finish-dates/`. Lesson: —.
- **S-03: user can set the project name, export the project to a human-readable plain-text file named after it (being asked for a name if none is set), and import that file in another browser to get exactly the same project; a file containing a Validation Error is rejected with a clear error, and a file with only Validation Warnings imports and shows them.** — Archived 2026-10-11 → `context/archive/2026-10-11-project-file-round-trip/`. Lesson: —.
- **S-06: user can choose per project whether Durations count calendar days or weekdays (Mon–Fri) only; all finish dates recalculate, a weekend base date moves to the following Monday, and the choice round-trips through the exported file.** — Archived 2026-10-13 → `context/archive/2026-10-13-weekdays-day-counting/`. Lesson: —.
- **S-08: user can start a new, empty project, and is asked to confirm first when the current project has changes that were not exported; the same confirmation applies before Import replaces the current project.** — Archived 2026-10-31 → `context/archive/2026-10-31-start-new-project/`. Lesson: —.
- **S-05: user can see the critical path(s) of remaining (not-Done) work highlighted on the diagram, and the critical-path time and total-work time of remaining work whenever the project has no Validation Warnings.** — Archived 2026-10-31 → `context/archive/2026-10-31-critical-path-highlight/`. Lesson: —.
- **S-07: user can set a Task's Status (To Do, In Progress, Done) with a completion date for Done, and sees both Project Finish Dates recalculated from today and the actual completion dates; edits that break the Done rules or mark a Task In Progress before its predecessors are Done — directly or indirectly — are rejected with an explanation, and imported files that break them are rejected too.** — Archived 2026-11-01 → `context/archive/2026-11-01-progress-aware-forecast/`. Lesson: —.
- **S-09: user can turn forecast calculation off for a project, see the diagram without Durations, Validation Warnings, forecast or critical-path highlight and with more room for Task names, still set Durations in the panel, turn it back on to see the forecast again, and get the setting back after export and import; files exported before import with forecast calculation on.** — Archived 2026-12-23 → `context/archive/2026-12-23-forecast-calculation-optional/`. Lesson: —.
- **S-10: maintainer can run the roadmap sync after a milestone closes and see warnings only for real drift: an issue that is closed and whose item is listed under `## Done` raises no warning, while an issue whose item is gone from the roadmap without a `## Done` entry, or is still open, still does.** — Archived 2026-12-23 → `context/archive/2026-12-23-roadmap-sync-skip-done-items/`. Lesson: —.
- **S-11: a user who closes the tab, refreshes or navigates away while the project has unexported changes is asked by the browser to confirm first; a user whose changes are all exported leaves with no prompt.** — Archived 2026-12-24 → `context/archive/2026-12-24-unexported-changes-leave-warning/`. Lesson: —.
- **S-12: maintainer can run the roadmap sync after a milestone is marked done and find its GitHub milestone closed, with no step by hand; an earlier finished milestone still open on GitHub (M-1 today) is closed too, and the GitHub milestone of an open milestone stays open.** — Archived 2026-12-24 → `context/archive/2026-12-24-roadmap-sync-close-milestones/`. Lesson: —.
