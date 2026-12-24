<!-- IMPL-REVIEW-REPORT -->

# Implementation Review: Warn before leaving with unexported changes

- **Plan**: context/changes/unexported-changes-leave-warning/plan.md
- **Scope**: Full plan
- **Reviewed phases**: 1, 2
- **Date**: 2026-12-24
- **Verdict**: APPROVED
- **Findings**: 0 critical, 0 warnings, 4 observations

## Verdicts

| Dimension           | Verdict |
| ------------------- | ------- |
| Plan Adherence      | PASS    |
| Scope Discipline    | PASS    |
| Safety & Quality    | PASS    |
| Architecture        | PASS    |
| Pattern Consistency | PASS    |
| Success Criteria    | PASS    |

Automated criteria rerun on commit 882a5a7: Planner tests (39), `npm test` (634), lint, `astro check`, build, `check:csp` and `test:e2e` (11) all pass. Manual: 1.5 was run during implementation (3 tests fail with the listener doing nothing, 5 when it always asks); 2.4 was confirmed by the user.

## Findings

### F1 — A cancelled save counts as exported

- **Severity**: 👁 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: README.md:5
- **Detail**: Export marks the project as exported once the download starts, because a page cannot see whether the file was saved. If the browser asks where to save and the user cancels, leaving then asks nothing and the work can be lost. S-08 accepted this limit, but it matters more now that this confirmation is the only protection, and no user-facing text says so.
- **Fix**: Add one sentence to the README: a download cancelled in the browser still counts as exported.
- **Decision**: FIXED

### F2 — Two test checks are weaker than their names

- **Severity**: 👁 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Success Criteria
- **Location**: src/components/planner/Planner.test.ts:925, e2e/unexported-changes.spec.ts:140
- **Detail**: The unmount test never asserts that leaving asks before `cleanup()`, so it would pass if its setup edit stopped committing. The E2E case checks that "Keep me" is absent right after the reload, which can pass before the diagram has rendered its nodes.
- **Fix**: Assert `leavingAsks()` is true before `cleanup()`; in the E2E case also assert that Project name is empty after the reload.
- **Decision**: FIXED — the E2E case also asserts the "No Tasks yet" text

### F3 — The E2E gate row omits the leave confirmation

- **Severity**: 👁 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Plan Adherence
- **Location**: context/foundation/test-plan.md:89
- **Detail**: §4 now says E2E covers the leave confirmation, but the E2E row in §5 (Quality Gates), which lists what the gate catches, does not. The plan named only §4 and §6.2.
- **Fix**: Add the leave confirmation to that row's Catches cell.
- **Decision**: FIXED

### F4 — Leaving can ask about an exported project after Go back

- **Severity**: 👁 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: src/hooks/useProject.ts (`restorePreviousProject`)
- **Detail**: Export a project, import a file that crashes the render, then Go back: the restored project is compared with the imported file, so leaving asks although the project was exported. It needs a render crash and errs towards asking. S-08 designed the baseline this way, and the plan leaves the baseline unchanged.
- **Fix**: None; accept. Fixing it would mean remembering the baseline from before the replacement.
- **Decision**: ACCEPTED — rare, and errs towards asking
