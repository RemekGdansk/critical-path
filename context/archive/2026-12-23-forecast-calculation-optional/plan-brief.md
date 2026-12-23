# Optional forecast calculation — Plan Brief

> Full plan: `context/changes/forecast-calculation-optional/plan.md`

## What & Why

A planner who only needs the task graph should be able to turn forecast calculation off: no Project Finish Dates, remaining-work times, critical-path highlight or missing-Duration Validation Warning, and no Duration on the diagram, so Task names get more room. Durations stay editable and are kept, so turning it back on restores the forecast. Roadmap M-2, slice S-09, issue #113.

## Starting Point

The M-1 planner always forecasts: a not-Done Task without a Duration is a Validation Warning that withholds the dates and warns the node. The day-counting mode is the one existing per-project setting, from the model through the file (version `"1.0"`), and is the pattern to follow.

## Desired End State

A "Forecast calculation" switch beside Day counting, on for a new project. Off: the forecast area says "Forecast calculation is off.", nodes show no Duration, warning or highlight, and names wrap over two lines; the Task panel's Duration field and all Validation Error rules work as before. Exported files are version `"1.1"` with `"forecastCalculation": true|false`; older files import with it on.

## Key Decisions Made

| Decision         | Choice                                                               | Why (1 sentence)                                                  |
| ---------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Term             | "forecast calculation", never "duration calculation"                 | A Duration is set by the user, never calculated.                  |
| What "off" hides | Both Project Finish Dates, both remaining-work times, the highlight  | With no forecast, a partial one would mislead.                    |
| Inputs while off | START date, day-counting mode and Duration stay visible and editable | Values are kept and apply again when it is turned on.             |
| Default          | On for a new project and for 0.1/1.0 files                           | Non-breaking; the PRD's MVP flow stays valid.                     |
| Control          | shadcn Switch (`@radix-ui/react-switch`)                             | The usual on/off look; its CSP safety is proven in the built app. |
| File field       | `"forecastCalculation": true/false`, required in 1.1, unknown before | Plainest form, easy to hand-edit and diff.                        |
| Node while off   | Same size, name clamped to two lines                                 | More room for the name without changing the layout.               |
| Status icon      | In front of the name, on or off; none for To Do                      | Nodes look the same whichever way forecast calculation is set.    |
| Docs             | PRD FR-020, PROJECT_RULES term, test-plan §6.3, roadmap M-2 (done)   | The PRD stays the test oracle and the term cannot drift.          |
| Testing          | Unit, golden files, hook, `Planner`, one E2E spec                    | The E2E proves the new Radix component under the CSP.             |

## Scope

**In scope:** the setting and its edit; warnings, forecast and diagram honouring it; file version 1.1 with golden files; the switch, forecast line, START panel note and node layout; PRD, rules and test-plan updates; kitchen-sink state; one E2E spec.

**Out of scope:** any Validation Error rule change; node size or layout changes; hiding the START date, day-counting or Duration inputs; the roadmap-sync warnings (S-10).

## Architecture / Approach

The domain decides "off" in three pure functions: `validationWarnings` returns none, `forecast()` returns `{ kind: "off" }` before scheduling, and `projectDiagram` marks nothing critical and drops Duration text. `remainingWork` is untouched and simply not called while off. The views render what the domain returns; the file module gains a version-aware root key set.

## Phases at a Glance

| Phase                       | What it delivers                                                   | Key risk                                                    |
| --------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------- |
| 1. PRD, rules and domain    | The PRD oracle, the model field and the domain "off"               | Scheduling Tasks without a Duration if `remainingWork` runs |
| 2. Project file version 1.1 | Writer and reader at 1.1, hand-written golden file, rejection rows | An older file no longer importing, or a lossy round-trip    |
| 3. Planner UI               | Switch, forecast line, START note, node layout, kitchen sink       | A stale memo keeping the old highlight or dates             |
| 4. Built app and gates      | E2E round-trip under the CSP, full gate                            | The Radix Switch tripping the CSP                           |

**Prerequisites:** roadmap M-2 / S-09 opened (done, issue #113); branch `forecast-calculation-optional`.
**Estimated effort:** ~3–4 sessions across 4 phases.

## Open Risks & Assumptions

- Assumes the Radix Switch injects no inline style the CSP blocks; Phase 4 proves it, and a failure means a native checkbox styled as a switch instead.
- Two lines of `text-sm` fit the 52 px node with its padding; the kitchen sink confirms it.

## Success Criteria (Summary)

- Turning forecast calculation off hides the forecast, warnings, highlight and Durations; turning it on restores exactly what was shown.
- Durations set while off are kept and exported.
- Every shipped file still imports; a new file is 1.1 and round-trips the setting exactly.
