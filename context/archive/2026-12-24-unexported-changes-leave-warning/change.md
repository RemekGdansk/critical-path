---
change_id: unexported-changes-leave-warning
title: Warn before leaving the page with unexported changes
status: archived
created: 2026-12-24
updated: 2026-12-24
archived_at: 2026-12-24T13:14:50Z
---

## Notes

— roadmap S-11 (MS-06, FR-015), issue #118

Decisions (2026-12-24):

- Only changes committed to the project count, the same rule as New project and Import: text typed in a field and not yet committed raises no confirmation.
- The confirmation is the browser's own; the app cannot set its text. Nothing is stored on the device.

The PR closes the issue with `Closes #118`.
