# Archive SHA repoint: roadmap-sync-close-milestones

## 2026-12-24

- **Target**: `origin/main` (PR #121's base), snapshot `38dd145615907f5455e283ed193148cac901f7a9`
- **Integration commit**: `38dd145` "Close the GitHub milestones of finished milestones in the roadmap sync (#121)"
- **PR**: https://github.com/RemekGdansk/critical-path/pull/121 (squash-merged)
- **Evidence**: the PR branch holds 1744567 and a8d6214; the diff between a8d6214 and 38dd145 is empty (identical trees), so 38dd145 integrates both phases. 1744567 is not an ancestor of the target snapshot (`git merge-base --is-ancestor` exit 1); 38dd145 is the snapshot itself.
- **Decision**: the user chose "Update and archive", without an implementation review.
- **Rows repointed**: 7

| Row ID           | Old suffix (resolved OID)                            | New SHA |
| ---------------- | ---------------------------------------------------- | ------- |
| 1.1–1.4, 2.1–2.3 | 1744567 (`1744567366a977b139739dfd8da83962c024b168`) | 38dd145 |
