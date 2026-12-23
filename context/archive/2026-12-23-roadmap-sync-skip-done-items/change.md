---
change_id: roadmap-sync-skip-done-items
title: Stop roadmap sync warnings for issues of finished items
status: archived
created: 2026-12-23
updated: 2026-12-23
archived_at: 2026-12-23T22:42:19Z
---

## Notes

The roadmap sync (`scripts/sync-roadmap.mjs`) warns about every issue whose roadmap item is no longer under `## Foundations` or `## Slices`. Since the roadmap is edited in place per milestone, every item a closed milestone finished (now listed only under `## Done`) raises that warning on every sync, which buries real drift. The sync should no longer warn about a closed issue whose item is listed under `## Done`; it still warns about an issue whose item has left the roadmap any other way, or that is still open.

Decisions (2026-12-23):

- The decision lives in a pure, tested module (`scripts/roadmap/stale-issues.ts`) that the sync imports, following `scripts/csp/check-page.ts`.
- Skipped issues are summed up in one count line on every run, so the exemption stays visible.
- An ID counts as listed only as a `- **<ID>: …**` bullet under the `## Done` heading.

Roadmap: M-2 slice S-10 (MS-05), GitHub issue #114; the PR closes it with `Closes #114`.
