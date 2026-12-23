<!-- IMPL-REVIEW-REPORT -->

# Implementation Review: Optional forecast calculation

- **Plan**: context/changes/forecast-calculation-optional/plan.md
- **Scope**: Full plan
- **Reviewed phases**: 1, 2, 3, 4
- **Date**: 2026-12-23
- **Verdict**: NEEDS ATTENTION
- **Findings**: 0 critical, 2 warnings, 2 observations

## Verdicts

| Dimension           | Verdict |
| ------------------- | ------- |
| Plan Adherence      | WARNING |
| Scope Discipline    | WARNING |
| Safety & Quality    | WARNING |
| Architecture        | PASS    |
| Pattern Consistency | PASS    |
| Success Criteria    | PASS    |

Success criteria re-run on HEAD (80d553a): `npm run lint`, `npx astro check` (0 errors), `npm test` (612), `npx vitest run src/lib/services/` (402), the `@radix-ui/react-switch`/no-`cn` check, `npm run build`, `npm run check:csp` (2 pages) and `npm run test:e2e` (10/10) all pass. Every manual row was confirmed by the user in the implementing session.

## Findings

### F1 — A rejected toggle fails silently, and "never rejected" is wrong

- **Severity**: ⚠️ WARNING
- **Impact**: 🔎 MEDIUM — real tradeoff; pause to reason through it
- **Dimension**: Safety & Quality
- **Location**: src/components/planner/ProjectControls.tsx:291 (also src/hooks/useProject.ts:31, src/lib/services/project.ts:362)
- **Detail**: `setForecastCalculation` commits through `accept()`, which runs `firstValidationError` on the whole project. When the local today has moved backward past a Done Task's completion date, the PRD says every edit is rejected naming that Task (`completion-date-after-today`), so the toggle is rejected. The switch ignores the `EditResult` and is controlled by `project.forecastCalculation`, so it snaps back with no `role="alert"`, against FR-019 ("rejected … with an explanation"). The plan's contract ("an edit that is never rejected") carries the same mistake. The Day counting select above it (ProjectControls.tsx:272) has the same gap and comment, so this copies an existing pattern rather than adding a new kind of bug.
- **Fix A ⭐ Recommended**: Show a rejected setting edit's message in a `role="alert"` beside the controls, for both the switch and the Day counting select, and correct the three "never rejected" comments.
  - Strength: Meets FR-019 for both settings; ProjectControls already renders a `role="alert"` for file errors, so the pattern exists in the same component.
  - Tradeoff: Touches the pre-existing Day counting select, slightly beyond this change's scope; needs a hook or Planner test with a completion date after the injected today.
  - Confidence: MED — the rejection path is proven in the domain (`accept`), but the UI test for it is new.
  - Blind spot: How the alert should clear (next accepted edit, or a timeout) is a small UX choice not settled here.
- **Fix B**: Correct the comments to "rejected only when the project already holds a Validation Error, such as a clock moved backward", and queue the alert as a follow-up for both controls.
  - Strength: Keeps this change in scope; the rare state (a clock moved backward) already blocks every edit with a named Task elsewhere in the UI.
  - Tradeoff: FR-019 stays unmet for the two setting controls until the follow-up lands.
  - Confidence: HIGH — a comment edit only.
  - Blind spot: None significant.
- **Decision**: FIXED via Fix A — ProjectControls shows a `role="alert"` with the rejection for the Day counting select and the Forecast calculation switch; comments corrected in ProjectControls.tsx, useProject.ts and project.ts; two Planner tests (break-checked).

### F2 — An empty project with forecast calculation off says "Add Tasks to see a forecast."

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Plan Adherence
- **Location**: src/components/planner/ForecastSummary.tsx:131
- **Detail**: The plan says `kind: "off"` renders "Forecast calculation is off.", but the `tasks.length === 0` branch is checked first, so New project → switch off promises a forecast that adding Tasks will not produce. No test covers off with no Tasks.
- **Fix**: Check `forecast.kind === "off"` before the empty-project branch and add a `ForecastSummary.test.ts` row for an empty project with forecast calculation off.
- **Decision**: FIXED — "off" is checked before the empty-project branch; new "no Tasks" row in ForecastSummary.test.ts (fails on the old order).

### F3 — The user-approved one-line forecast is not recorded in the plan

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Scope Discipline
- **Location**: src/components/planner/ForecastSummary.tsx, src/components/planner/Planner.tsx:203, e2e/{forecast-today,progress,project-file,start-date}.spec.ts
- **Detail**: The forecast became a full-width one-line row with "·" separators at the user's request during Phase 3, and four existing E2E specs now expect the separators. Commit 483541c's message records it; plan.md and change.md do not, so a later review using the plan as ground truth would flag it again.
- **Fix**: Add a dated decision line to change.md's Decisions list (the plan's Phase blocks stay read-only), and mention it in the PR description.
- **Decision**: FIXED — dated decision line added to change.md.

### F4 — The file-version check is an exclusion list

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: src/lib/services/project-file.ts:269
- **Detail**: `holdsForecastCalculation` is `version !== "0.1" && version !== "1.0"`, so any version later added to `READ_VERSIONS` is assumed to hold the key. That is correct for an additive schema and gated by `READ_VERSIONS`, so nothing is mis-read today; test-plan §6.3's bump steps already make the next author touch this code.
- **Fix**: None required; optionally leave as is.
- **Decision**: FIXED — `holdsForecastCalculation` reads an explicit `FORECAST_CALCULATION_VERSIONS` list (`["1.1"]`), so a later version fails closed until listed.
