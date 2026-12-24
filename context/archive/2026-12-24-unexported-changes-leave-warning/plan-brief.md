# Warn before leaving with unexported changes — Plan Brief

> Full plan: `context/changes/unexported-changes-leave-warning/plan.md`

## What & Why

The browser asks before the tab is closed, refreshed or navigated away from while the project has changes that were not exported. The app stores nothing on the device, so this is the only protection against losing work by accident (FR-015, MS-06).

## Starting Point

`useProject` already detects unexported changes, and New project, Import and Go back already ask before discarding them. Leaving the page does not ask.

## Desired End State

A user with unexported changes is asked first and, on staying, finds the project as it was. A user whose changes are all exported leaves without being asked.

## Key Decisions Made

| Decision           | Choice                              | Why (1 sentence)                                                        |
| ------------------ | ----------------------------------- | ----------------------------------------------------------------------- |
| What counts        | Changes committed to the project    | Same rule as New project and Import; a half-typed field does not count. |
| Where it listens   | `Planner`, above the error boundary | The crash fallback can hold unexported work too.                        |
| When it is checked | As the page is being left           | The existing check reads the latest commit, so no new state is needed.  |
| Prompt text        | The browser's own                   | Browsers do not let a page set it.                                      |

## Scope

**In scope:** the listener, jsdom tests, one E2E case, test-plan and README notes.

**Out of scope:** uncommitted field text, custom prompt text, browser storage, changes to the S-08 confirmations.

## Architecture / Approach

One `beforeunload` listener, registered by an effect in `Planner`, cancels the event when `hasUnexportedChanges()` is true; that makes the browser ask.

## Phases at a Glance

| Phase                     | What it delivers                      | Key risk                                             |
| ------------------------- | ------------------------------------- | ---------------------------------------------------- |
| 1. Leave warning          | The listener and its jsdom tests      | Asking when everything is exported                   |
| 2. Browser proof and docs | An E2E case in the built app and docs | jsdom shows the decision, only a browser really asks |

**Prerequisites:** none.
**Estimated effort:** one short session across 2 phases.

## Open Risks & Assumptions

- E2E covers Chromium only (test-plan §7); other browsers are assumed to follow the same standard event.

## Success Criteria (Summary)

- Leaving with unexported changes asks first; staying loses nothing.
- Leaving with everything exported never asks.
