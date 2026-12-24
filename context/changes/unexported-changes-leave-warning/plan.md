# Warn before leaving with unexported changes Implementation Plan

## Overview

Ask the browser to confirm before the tab is closed, refreshed or navigated away from while the project has changes that were not exported, and leave without asking when every change is exported. Roadmap M-2, slice S-11 (MS-06, FR-015), issue #118.

## Current State Analysis

- Leaving the page loses the project silently: nothing in `src/` listens to `beforeunload`, and project data is never kept in browser storage (PRD Access Control, Non-Goals).
- `useProject` already answers the question. `hasUnexportedChanges` compares the latest committed project's file text with the export baseline's, reads refs so an edit committed in the same event counts, returns `true` when either cannot be serialized, and keeps its identity across commits (`src/hooks/useProject.ts`, tested in the "useProject: unexported changes" block).
- New project, Import and the crash fallback's Go back already ask through it (roadmap S-08).
- `Planner` holds the state above `RenderErrorBoundary` (`src/components/planner/Planner.tsx`), so an effect there stays mounted while the crash fallback is shown.

## Desired End State

- With an unexported edit, closing the tab, refreshing or navigating away shows the browser's confirmation; staying keeps the project as it was.
- With no change since the planner opened, or every change exported, leaving asks nothing.
- The same holds while the crash fallback is shown.
- Verify with `npm test` and `npm run test:e2e`.

### Key Discoveries:

- `hasUnexportedChanges` is stable and reads refs, so one listener registered on mount is enough; no new state is needed.
- Browsers show the confirmation only after the user has interacted with the page. Any edit is an interaction, so this never hides a needed confirmation.
- A download through `downloadTextFile` (a blob link with `download`) does not leave the page, so Export raises no confirmation.

## What We're NOT Doing

- No confirmation for text typed in a field and not yet committed (decided 2026-12-24); the rule is the one New project and Import use.
- No custom prompt text or in-app dialog: browsers do not allow either on leaving.
- No storing of project data in the browser, and no restore after a refresh.
- No change to `hasUnexportedChanges`, the export baseline or the S-08 confirmations.

## Implementation Approach

An effect in `Planner` registers one `beforeunload` listener on `window`. The listener calls `hasUnexportedChanges()` when the event fires and, when true, cancels the event, which is what makes the browser ask. jsdom tests prove the decision through the real `Planner`; one E2E case proves the browser really asks in the built app.

## Phase 1: Leave warning

### Overview

Add the listener and prove when it asks.

### Changes Required:

#### 1. Planner

**File**: `src/components/planner/Planner.tsx`

**Intent**: Make the browser ask before the page is left while the project has unexported changes, in the planner and in the crash fallback alike.

**Contract**: An effect in `Planner` (not `PlannerView`, which a crash unmounts) adds a `beforeunload` listener on `window` and removes it on unmount. It calls `event.preventDefault()` only when `hasUnexportedChanges()` is true.

#### 2. Planner tests

**File**: `src/components/planner/Planner.test.ts`

**Intent**: Prove both sides of the rule with expectations taken from FR-015.

**Contract**: A cancelable `beforeunload` event dispatched on `window` stands for leaving; it is cancelled exactly when the browser would ask. Cases: untouched project → not cancelled; one accepted edit → cancelled; exported → not cancelled, and cancelled again after a later edit; a rejected edit → not cancelled; an Export stopped for lack of a name → still cancelled; a typed, uncommitted draft → not cancelled; the crash fallback over an unexported edit → cancelled until exported; after unmount → not cancelled.

### Success Criteria:

#### Automated Verification:

- Planner tests pass: `npx vitest run src/components/planner/Planner.test.ts`
- Whole suite passes: `npm test`
- Lint passes: `npm run lint`
- Type check passes: `npx astro check`

#### Manual Verification:

- The new tests fail when the listener is removed and when it asks unconditionally

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 2: Browser proof and docs

### Overview

Prove the confirmation in the built app and record the behaviour.

### Changes Required:

#### 1. E2E case

**File**: `e2e/unexported-changes.spec.ts`

**Intent**: Prove that Chromium really asks in the built app, which jsdom cannot show.

**Contract**: With an unexported Task: a refresh raises a `beforeunload` dialog, and dismissing it keeps the Task; closing the tab with its unload handlers run raises one too. After Export, a refresh raises none and opens an empty project.

#### 2. Docs

**Files**: `context/foundation/test-plan.md`, `README.md`

**Intent**: Record what the tests now cover and tell users that unexported work is not kept.

**Contract**: test-plan §4 (e2e row) and §6.2 name the leave confirmation; the README intro says the exported file is the only saved copy and that the browser asks before leaving with unexported changes.

### Success Criteria:

#### Automated Verification:

- Build and CSP check pass: `npm run build && npm run check:csp`
- E2E passes: `npm run test:e2e`
- Lint and suite pass: `npm run lint && npm test`

#### Manual Verification:

- In a desktop browser on `npm run preview`: an unexported edit makes refresh and tab close ask, and after Export neither asks

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful.

---

## Testing Strategy

### Unit Tests:

- `Planner.test.ts`, the cases listed in Phase 1. The comparison itself is already covered in `useProject.test.ts`.

### Integration Tests:

- `e2e/unexported-changes.spec.ts` in Chromium against the built app.

### Manual Testing Steps:

1. `npm run build && npm run preview`, add a Task, refresh: the browser asks; choose to stay and the Task is still there.
2. Close the tab: the browser asks.
3. Name and export the project, then refresh: no confirmation.

## Performance Considerations

The comparison runs only when the page is being left; edits cost nothing extra.

## Migration Notes

None.

## References

- Roadmap: M-2 / S-11, MS-06 in `context/foundation/roadmap.md`; FR-015 in `context/foundation/prd.md`; issue #118
- Detection reused from S-08: `context/archive/2026-10-31-start-new-project/`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Leave warning

#### Automated

- [x] 1.1 Planner tests pass: `npx vitest run src/components/planner/Planner.test.ts` — 3f89a9b
- [x] 1.2 Whole suite passes: `npm test` — 3f89a9b
- [x] 1.3 Lint passes: `npm run lint` — 3f89a9b
- [x] 1.4 Type check passes: `npx astro check` — 3f89a9b

#### Manual

- [x] 1.5 The new tests fail when the listener is removed and when it asks unconditionally — 3f89a9b

### Phase 2: Browser proof and docs

#### Automated

- [x] 2.1 Build and CSP check pass: `npm run build && npm run check:csp` — 93f2c69
- [x] 2.2 E2E passes: `npm run test:e2e` — 93f2c69
- [x] 2.3 Lint and suite pass: `npm run lint && npm test` — 93f2c69

#### Manual

- [x] 2.4 In a desktop browser on `npm run preview`: an unexported edit makes refresh and tab close ask, and after Export neither asks — 93f2c69
