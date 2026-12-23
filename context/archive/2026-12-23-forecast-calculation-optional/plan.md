# Optional forecast calculation Implementation Plan

## Overview

Add a per-project **forecast calculation** setting, on by default. While it is on, the planner behaves exactly as today. While it is off, the planner shows no Project Finish Dates, no remaining-work times, no critical-path highlight, no missing-Duration Validation Warning and no Duration on the diagram, and a Task node gives its name more room. Durations stay editable in the Task panel and are kept in the file. The setting is saved in the project file, which moves from version `"1.0"` to `"1.1"`; files of earlier versions import with forecast calculation on. Roadmap M-2, slice S-09, issue #113.

## Current State Analysis

- The model has one per-project setting already, the day-counting mode: a `Project` field (`src/types.ts:43`), set by `setDayCountingMode` (`src/lib/services/project.ts:352`, never rejected), exposed by `useProject` (`src/hooks/useProject.ts:176`), edited through a `NativeSelect` in `ProjectControls` (`src/components/planner/ProjectControls.tsx:260-275`) and written as a required file key (`src/lib/services/project-file.ts:84`, `:331`). The new setting follows the same route.
- `validationWarnings` (`src/lib/services/validation-warnings.ts:17`) is the single definition of a Validation Warning, used by `remainingWork` (`src/lib/services/remaining-work.ts:70`), `forecast` (`src/lib/services/forecast.ts:129`) and `projectDiagram` (`src/lib/services/diagram.ts:185`).
- `forecast()` returns `withheld` or `forecast` (`src/lib/services/forecast.ts:31-42`); `ForecastSummary` renders both; `Planner` memoises it on `[project, today]` (`src/components/planner/Planner.tsx:126`).
- `projectDiagram` takes `Pick<Project, "tasks" | "dayCountingMode">`; `Diagram` memoises the layout on `[tasks, dayCountingMode]` (`src/components/planner/diagram/Diagram.tsx:58-63`). Task nodes are a fixed 180×52 (`src/lib/services/diagram.ts:27`); the name is one truncated line and the second line carries the Duration, "No Duration" or Done with its date; the In Progress dashed icon sits on the Duration line (`src/components/planner/diagram/TaskNode.tsx`).
- The file reader has one schema for every read version (`READ_VERSIONS = ["0.1", "1.0"]`, `project-file.ts:176`), strict root keys (`ROOT_KEYS`, `:252`) and the golden files in `src/lib/services/golden/`, of which `project-file-1.0.json` is the byte-for-byte one (test-plan §6.3).
- `hasUnexportedChanges` compares the serialised file text with the export baseline (`useProject.ts:44-50`), so any new serialised field counts as an unexported change with no hook change.
- `StartPanel` shows forecast notes under the START date (`src/components/planner/StartPanel.tsx:49-63`).
- The UI has no switch component; shadcn components in `src/components/ui/` use Radix (`@radix-ui/react-label`, `-slot`, `-tooltip`), which run under the CSP today.

## Desired End State

- A "Forecast calculation" switch beside the Day counting select. A new project has it on.
- With it off: the forecast area says "Forecast calculation is off."; the diagram has no critical-path highlight, no warned node and no Duration line; a To Do or In Progress Task's name wraps over two lines; a Done Task keeps its Done line; the START panel says the date is used when forecast calculation is on. The Duration field in the Task panel works as before and every Validation Error rule still applies.
- With it on or off, a Task node shows its Status icon in front of the name: the dashed circle for In Progress, the check for Done, none for To Do. This is the one deliberate change to how a node looks with forecast calculation on (user decision, 2026-12-23); the second line keeps the Duration, "No Duration" or "Done" with the completion date, now without an icon of its own.
- Turning it back on shows exactly what the same project showed before it was turned off.
- An exported file has `"version": "1.1"` and `"forecastCalculation": true|false` after `dayCountingMode`; a 0.1 or 1.0 file imports with it on; a 1.1 file without the key, with a non-boolean value, or a 1.0 file with the key, is rejected.
- The PRD, PROJECT_RULES terminology and test-plan §6.3 describe forecast calculation.

Verify with the full gate (`npm run lint && npx astro check && npm test && npm run build && npm run check:csp && npm run test:e2e`) and the manual checks in each phase.

### Key Discoveries:

- `hasUnexportedChanges` is text-based (`src/hooks/useProject.ts:44`): toggling is an unexported change automatically.
- `remainingWork` is called by `forecast` and `projectDiagram` only, and both must skip it while forecast calculation is off: with no warning it would schedule Tasks that have no Duration.
- `KitchenSinkPlanner.tsx:194-204` and `Planner.test.ts`'s `cyclicProject` build `Project` literals by hand; the type checker will list every such literal that needs the new field.
- Radix Tooltip already runs under the CSP; Radix Dialog was ruled out for its scroll lock's injected `<style>` (PROJECT_RULES UI). A Switch has no scroll lock, but this is verified in the built app, not assumed (lesson "Verify the artifact, not the config").

## What We're NOT Doing

- No change to any Validation Error rule, to Durations, Statuses, completion dates, the START date rules or the day-counting mode.
- No wider Task node, no new node size and no layout change.
- No hiding of the START date field, the day-counting select, the START node's date or the Task panel's Duration field.
- No change to the remaining-work arithmetic or the critical-path algorithm.
- No roadmap-sync change (that is S-10, `roadmap-sync-skip-done-items`).

## Implementation Approach

Docs first, so the PRD is the oracle for the tests (test-plan §1). Then the domain: one field, one edit, and an explicit "off" in the three places that read the warnings or the schedule — `validationWarnings`, `forecast` and `projectDiagram` — each a pure function with a table-driven test. Then the file format, with hand-written golden files. Then the views, which only render what the domain returns. Last, one E2E spec for the parts only a browser proves: the Radix Switch under the CSP and the round-trip through a real download and file picker.

## Critical Implementation Details

- **Where "off" is decided.** `remainingWork` stays tasks-only and keeps withholding on a missing Duration; it must not be called while forecast calculation is off. `forecast()` returns `{ kind: "off" }` before calling it, and `projectDiagram` uses "nothing critical" instead of calling it. `validationWarnings` returns `[]` while off, so every other reader (`ForecastSummary`'s count, the node's `durationMissing`) follows.
- **Memo keys.** `Diagram`'s layout memo and any `projectDiagram` input type gain `forecastCalculation`; a memo keyed on `[tasks, dayCountingMode]` alone would keep the old highlight after the switch flips. The `Planner` test's toggle-back-on row exists to catch this.

## Phase 1: PRD, rules and domain

### Overview

Describe forecast calculation in the PRD and PROJECT_RULES, then add the setting to the model and make warnings, forecast and diagram honour it.

### Changes Required:

#### 1. PRD

**File**: `context/foundation/prd.md`

**Intent**: Make the PRD the oracle: forecast calculation is a per-project setting, on by default; while off, no Validation Warning for a missing Duration exists and nothing is forecast or highlighted, while Durations are still set and kept.

**Contract**: New `FR-020` under "Critical path & forecast" (must-have for M-2, with a Socrates note recording the decisions in `change.md`); FR-009 and the Validation section scoped to "while forecast calculation is on"; Business Logic gains the setting among the inputs and one paragraph on "off"; FR-013/FR-014 and US-03's field list gain the forecast calculation setting; Guardrail "no finish date while a Validation Warning exists" unchanged.

#### 2. Terminology

**File**: `PROJECT_RULES.md`

**Intent**: Pin the term so it cannot drift.

**Contract**: One bullet under "Domain terminology": **Forecast calculation** — the per-project setting that turns the forecast, the critical-path highlight and the missing-Duration Validation Warning on or off; never "duration calculation" (a Duration is set, never calculated).

#### 3. Model and edit

**Files**: `src/types.ts`, `src/lib/services/project.ts`

**Intent**: Add the setting, on for a new project, with an edit that is never rejected.

**Contract**: `Project.forecastCalculation: boolean`; `createEmptyProject` sets `true`; `setForecastCalculation(project: CheckedProject, enabled: boolean, context: EditContext): EditResult`, returning the same project when unchanged, like `setDayCountingMode`.

#### 4. Warnings, forecast and diagram

**Files**: `src/lib/services/validation-warnings.ts`, `src/lib/services/forecast.ts`, `src/lib/services/diagram.ts`

**Intent**: While off, no warning, no forecast, nothing critical and no Duration on a node; while on, unchanged.

**Contract**: `validationWarnings(project: Pick<Project, "tasks" | "forecastCalculation">)` returns `[]` while off. `Forecast` gains `{ kind: "off" }`, returned before `remainingWork` runs. `projectDiagram(project: Pick<Project, "tasks" | "dayCountingMode" | "forecastCalculation">)`; `TaskDiagramNode` gains `forecastCalculation: boolean`; while off, no `durationText`, `durationMissing: false`, `critical: false`, no critical edge, and `taskAccessibleName` says the name and the Status only ("A", "A, In Progress", "A, Done on 2026-09-03").

#### 5. Domain tests

**Files**: `src/lib/services/validation-warnings.test.ts`, `forecast.test.ts`, `diagram.test.ts`, `project.test.ts`, `project.property.test.ts`, `fixtures.ts` as needed

**Intent**: Prove each rule from the PRD, never from production output.

**Contract**: Rows: off with a not-Done Task missing a Duration → no warning, `forecast` is `off`; off with every Duration set → still `off`; off → no node or edge critical, no `durationText`, accessible names without Duration; off then on → the same `forecast` and `projectDiagram` result as before turning off (`toStrictEqual`); `setForecastCalculation` accepted both ways and a no-op when unchanged; the property test's step list gains the toggle.

### Success Criteria:

#### Automated Verification:

- Lint passes: `npm run lint`
- Type check passes: `npx astro check`
- Domain tests pass: `npx vitest run src/lib/services/`

#### Manual Verification:

- The PRD and PROJECT_RULES text uses "forecast calculation" only, with no "duration calculation"

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 2: Project file version 1.1

### Overview

Write and read the setting, bump the file version, keep every older file importing.

### Changes Required:

#### 1. Writer and reader

**File**: `src/lib/services/project-file.ts`

**Intent**: Write `"1.1"` with the setting; read every shipped version, defaulting older ones to on.

**Contract**: `PROJECT_FILE_VERSION = "1.1"`; `READ_VERSIONS = ["0.1", "1.0", "1.1"]`. `serializeProject` writes `"forecastCalculation": true|false` after `dayCountingMode`. The version stage passes the read version on, and the shape stage takes the root keys for it: a 1.1 file requires `forecastCalculation` (a boolean; anything else is `file-not-a-project`, "forecastCalculation must be true or false, not …"); in a 0.1 or 1.0 file it is an unknown field ("forecastCalculation is not a known field"), and the project gets `forecastCalculation: true`. `file-version-newer` now names 1.1.

#### 2. Golden files and contract tests

**Files**: `src/lib/services/golden/project-file-1.1.json` (new, hand-written), `src/lib/services/project-file.test.ts`

**Intent**: Pin the 1.1 bytes and prove older files still import.

**Contract**: `project-file-1.1.json` holds forecast calculation off, Durations on some Tasks and a not-Done Task without one; its import is `toStrictEqual` to a hand-written `GOLDEN_1_1_PROJECT`, has no Validation Warning, and gets one once the setting is turned on; it is what `serializeProject` writes, byte for byte. `project-file-1.0.json` becomes import-only, with `forecastCalculation: true`, plus a row: re-exported, it differs only in the version line and the added `"forecastCalculation": true,` line. The 0.1 files import with it on. `fullProject()` and the 100-Task round-trip cover both values. Rejection rows: missing key in 1.1, `"yes"`, `1` and `null` in 1.1, the key in a 1.0 file, version `"1.2"` is `file-version-newer`.

#### 3. Test plan

**File**: `context/foundation/test-plan.md`

**Intent**: Keep §6.3 true.

**Contract**: §6.3 "Version bump" and "Golden file per shipped version" name `"1.1"`, `project-file-1.1.json` as the byte-for-byte file and the forecast calculation default for 0.1 and 1.0; §4's contract row names the new golden file.

### Success Criteria:

#### Automated Verification:

- File contract tests pass: `npx vitest run src/lib/services/project-file.test.ts`
- Whole suite passes: `npm test`
- Type check passes: `npx astro check`

#### Manual Verification:

- `project-file-1.1.json` reads as a plausible hand-edited project file and was written by hand, not by the exporter

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 3: Planner UI

### Overview

The switch, and the views following the domain's "off".

### Changes Required:

#### 1. Switch component

**File**: `src/components/ui/switch.tsx` (via `npx shadcn@latest add switch`)

**Intent**: Use the shadcn Switch rather than hand-building one.

**Contract**: After the CLI, it imports `cn` from `@/lib/utils` and `package.json` gains `@radix-ui/react-switch` but no `cn` package (PROJECT_RULES UI).

#### 2. Hook and controls

**Files**: `src/hooks/useProject.ts`, `src/components/planner/Planner.tsx`, `src/components/planner/ProjectControls.tsx`

**Intent**: Wire the edit; place a labelled "Forecast calculation" switch after the Day counting select.

**Contract**: `ProjectActions.setForecastCalculation: (enabled: boolean) => EditResult`; `ProjectControls` takes `forecastCalculation` and `setForecastCalculation`; the switch commits on change, as the select does.

#### 3. Forecast area, START panel and diagram

**Files**: `src/components/planner/ForecastSummary.tsx`, `src/components/planner/StartPanel.tsx`, `src/components/planner/diagram/Diagram.tsx`, `src/components/planner/diagram/TaskNode.tsx`

**Intent**: Render the domain's "off".

**Contract**: `ForecastSummary` renders `kind: "off"` as one line, "Forecast calculation is off.", in the same `role="status"` region. `StartPanel` (given `forecastCalculation`) replaces its forecast notes with "Forecast calculation is off: this date is used when it is turned on." `Diagram`'s layout memo includes `forecastCalculation`. `TaskNode`, on or off: the Status icon sits in front of the name on the first line — the dashed circle for In Progress, the `--done` check for Done, no icon for To Do (no To Do-specific icon); the second line is the Duration in `--muted-foreground` for To Do and In Progress alike, "No Duration" with only the warning icon, or "Done" with the completion date and no check. With `forecastCalculation: false`: same size; a To Do or In Progress name is clamped to two lines instead of truncated to one; a Done Task keeps its one-line name and its Done line. The design comment at the top of `TaskNode.tsx` is rewritten to match.

#### 4. Kitchen sink

**File**: `src/dev/KitchenSinkPlanner.tsx`

**Intent**: Show the "off" state for the visual check.

**Contract**: The hand-built literal gains the field; one new state: forecast calculation off with long Task names, an In Progress Task, a Done Task and a Task without a Duration.

#### 5. State and view tests

**Files**: `src/hooks/useProject.test.ts`, `src/components/planner/ForecastSummary.test.ts`, `src/components/planner/Planner.test.ts`, `src/components/planner/StartPanel.test.ts`, `src/components/planner/diagram/flow-elements.test.ts` as needed

**Intent**: Prove the views follow the committed setting.

**Contract**: Hook: `setForecastCalculation` commits both ways, a repeat is a no-op (same project reference), and turning it off makes `hasUnexportedChanges()` true. `ForecastSummary`: `off` renders "Forecast calculation is off." and no date, no "Project Finish Date" and no time. `Planner` (§6.2 pattern, START `2999-01-01`): dates shown → switch off → no ISO date in the forecast region, node names without Duration, a Task missing a Duration not warned → set a Duration while off (accepted, still no date) → switch on → the dates for the new Duration, not stale ones. `StartPanel`: off shows the off note.

### Success Criteria:

#### Automated Verification:

- Lint passes: `npm run lint`
- Type check passes: `npx astro check`
- Whole suite passes: `npm test`
- `package.json` has `@radix-ui/react-switch` and no `cn` dependency: `node -e "const p=require('./package.json');process.exit(p.dependencies['@radix-ui/react-switch']&&!p.dependencies.cn?0:1)"`

#### Manual Verification:

- Kitchen sink (`npm run dev`, `/kitchen-sink`): in every state, on and off, the In Progress and Done icons sit in front of the name and To Do has none; the off state shows two-line names, the Done line, no warning colour and no critical colour
- The switch is reachable by keyboard, shows the visible focus ring and toggles with Space

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 4: Built app and gates

### Overview

Prove the switch and the 1.1 round-trip in the built app under the CSP.

### Changes Required:

#### 1. E2E spec

**File**: `e2e/forecast-calculation.spec.ts`

**Intent**: The browser-only evidence: the Radix Switch under `connect-src 'none'` and the setting surviving a real export and import.

**Contract**: Following `e2e/project-file.spec.ts`: create Tasks with Durations, see a Project Finish Date, turn forecast calculation off, see "Forecast calculation is off.", export, import in a fresh browser context, the switch still off and the message shown, turn it on, the Project Finish Dates back; no CSP violation in the console during the run.

### Success Criteria:

#### Automated Verification:

- E2E passes: `npm run test:e2e`
- Full gate passes: `npm run lint && npx astro check && npm test && npm run build && npm run check:csp`

#### Manual Verification:

- `npm run build && npm run preview`: toggling shows no CSP error in the console
- A long Task name reads over two lines with forecast calculation off and on one truncated line with it on

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Testing Strategy

### Unit Tests:

- Domain rows per PRD rule (Phase 1), expected values hand-derived; the off-then-on row compares with the result before turning off.
- File contract: hand-written 1.1 golden file, older golden files with the default, rejection rows per new shape error (Phase 2).

### Integration Tests:

- Hook commit rows and the `Planner` off → edit → on sequence in jsdom (Phase 3).
- One Playwright spec for the switch under the CSP and the round-trip (Phase 4).

### Manual Testing Steps:

1. In the kitchen sink, compare the off state with the on states.
2. In `npm run preview`, turn forecast calculation off and on with a project that has a Task without a Duration; the warning disappears and returns.
3. Export with it off, open the file: `"version": "1.1"` and `"forecastCalculation": false`; import a 1.0 file: the switch is on.

## Performance Considerations

None beyond today's: turning it off skips `remainingWork`, so the 100-Task budget (NFR 200 ms) is only easier to meet.

## Migration Notes

No stored data besides exported files. Files of version 0.1 and 1.0 import with forecast calculation on; every newly exported file is 1.1. A 1.1 file opened in an app that reads only 1.0 is rejected as `file-version-newer`, as designed.

## References

- Change notes and decisions: `context/changes/forecast-calculation-optional/change.md`
- Roadmap: M-2 / S-09 in `context/foundation/roadmap.md`, issue #113
- Similar implementation: day-counting mode — `src/lib/services/project.ts:352`, `src/hooks/useProject.ts:176`, `src/components/planner/ProjectControls.tsx:260`, `src/lib/services/project-file.ts:331`
- Version bump pattern: `context/foundation/test-plan.md` §6.3; E2E pattern: `e2e/project-file.spec.ts`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: PRD, rules and domain

#### Automated

- [x] 1.1 Lint passes: `npm run lint` — b17fa74
- [x] 1.2 Type check passes: `npx astro check` — b17fa74
- [x] 1.3 Domain tests pass: `npx vitest run src/lib/services/` — b17fa74

#### Manual

- [x] 1.4 The PRD and PROJECT_RULES text uses "forecast calculation" only, with no "duration calculation" — b17fa74

### Phase 2: Project file version 1.1

#### Automated

- [x] 2.1 File contract tests pass: `npx vitest run src/lib/services/project-file.test.ts` — b17fa74
- [x] 2.2 Whole suite passes: `npm test` — b17fa74
- [x] 2.3 Type check passes: `npx astro check` — b17fa74

#### Manual

- [x] 2.4 `project-file-1.1.json` reads as a plausible hand-edited project file and was written by hand, not by the exporter — b17fa74

### Phase 3: Planner UI

#### Automated

- [x] 3.1 Lint passes: `npm run lint` — b17fa74
- [x] 3.2 Type check passes: `npx astro check` — b17fa74
- [x] 3.3 Whole suite passes: `npm test` — b17fa74
- [x] 3.4 `package.json` has `@radix-ui/react-switch` and no `cn` dependency: `node -e "const p=require('./package.json');process.exit(p.dependencies['@radix-ui/react-switch']&&!p.dependencies.cn?0:1)"` — b17fa74

#### Manual

- [x] 3.5 Kitchen sink (`npm run dev`, `/kitchen-sink`): in every state, on and off, the In Progress and Done icons sit in front of the name and To Do has none; the off state shows two-line names, the Done line, no warning colour and no critical colour — b17fa74
- [x] 3.6 The switch is reachable by keyboard, shows the visible focus ring and toggles with Space — b17fa74

### Phase 4: Built app and gates

#### Automated

- [x] 4.1 E2E passes: `npm run test:e2e` — b17fa74
- [x] 4.2 Full gate passes: `npm run lint && npx astro check && npm test && npm run build && npm run check:csp` — b17fa74

#### Manual

- [x] 4.3 `npm run build && npm run preview`: toggling shows no CSP error in the console — b17fa74
- [x] 4.4 A long Task name reads over two lines with forecast calculation off and on one truncated line with it on — b17fa74
