# Archive SHA repoint: unexported-changes-leave-warning

## 2026-12-24

- **Target**: `origin/main` (PR #119's base), snapshot `0d2e9f8a038382142ad38d16f61738a82665422f`
- **Integration commit**: `0d2e9f8` "Ask before leaving the page with unexported changes (#119)"
- **PR**: https://github.com/RemekGdansk/critical-path/pull/119 (squash-merged)
- **Evidence**: the PR commit list holds 3f89a9b, 93f2c69, 882a5a7 and 459eaa0; the diff between 459eaa0 and 0d2e9f8 is empty (identical trees), so 0d2e9f8 integrates both phases. Neither phase SHA is an ancestor of the target snapshot (`git merge-base --is-ancestor` exit 1); 0d2e9f8 is the snapshot itself.
- **Decision**: the user chose "Update and archive".
- **Rows repointed**: 9

| Row ID  | Old suffix (resolved OID)                            | New SHA |
| ------- | ---------------------------------------------------- | ------- |
| 1.1–1.5 | 3f89a9b (`3f89a9bd8f1e649e257c509126bab30ceff492e7`) | 0d2e9f8 |
| 2.1–2.4 | 93f2c69 (`93f2c693904e14785ad888b8d00c0c3cb6d1e7dd`) | 0d2e9f8 |
