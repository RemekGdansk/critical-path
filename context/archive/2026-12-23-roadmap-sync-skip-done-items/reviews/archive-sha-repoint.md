# Archive SHA repoint: roadmap-sync-skip-done-items

## 2026-12-23

- **Target**: `origin/main` (remote default branch, PR #116's base), snapshot `00bba809015547e48fc5f3f1236ddb8e50ad36e2`
- **Integration commit**: `a3168fe` "Stop roadmap sync warnings for issues of finished items (#116)"
- **PR**: https://github.com/RemekGdansk/critical-path/pull/116 (squash-merged)
- **Evidence**: the PR commit list holds c97b723, b0f4c01, e0dbee5, 02fb7ba and 7e93329; the branch was based on 86160c4, which is also a3168fe's parent; `git diff 7e93329 a3168fe` is empty (identical trees), so a3168fe integrates both phases. Neither phase SHA is an ancestor of the target snapshot (`git merge-base --is-ancestor` exit 1); a3168fe is (exit 0).
- **Decision**: the user chose "Update and archive".
- **Rows repointed**: 9

| Row ID  | Old suffix (resolved OID)                            | New SHA |
| ------- | ---------------------------------------------------- | ------- |
| 1.1–1.5 | b0f4c01 (`b0f4c01591fb29682db9e9a2a13d010fc481d9c8`) | a3168fe |
| 2.1–2.4 | e0dbee5 (`e0dbee57acc6b52fb61b6a592d99a37908f7fca0`) | a3168fe |
