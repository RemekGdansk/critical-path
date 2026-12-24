---
change_id: roadmap-sync-close-milestones
title: Close the GitHub milestones of finished milestones in the roadmap sync
status: archived
created: 2026-12-24
updated: 2026-12-24
archived_at: 2026-12-24T13:47:18Z
---

## Notes

The roadmap sync (`scripts/sync-roadmap.mjs`) never closes a GitHub milestone: it looks for the Status `closed`, but the roadmap writes `done`, and it looks only at the current milestone, so M-1 stayed open on GitHub after it finished.

Decisions (2026-12-24):

- Finished means the current milestone with Status `done`, or a Milestone History bullet that says `closed <date>`. An abandoned milestone is left alone.
- A current milestone that is not `done` is never closed, even if Milestone History names it.

Roadmap: M-2 slice S-12 (MS-07), GitHub issue #120; the PR closes it with `Closes #120`.
