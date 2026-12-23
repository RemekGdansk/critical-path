# Archive SHA repoint: forecast-calculation-optional

## 2026-12-23

- **Target**: `origin/main` (remote default branch, PR #115's base), snapshot `b17fa74ae748771fc5e9e95b3f0824adc2072ca0`
- **Integration commit**: `b17fa74` "Turn forecast calculation on or off, saved in the project file (#115)"
- **PR**: https://github.com/RemekGdansk/critical-path/pull/115 (squash-merged 2026-12-23T21:12:22Z)
- **Evidence**: the PR commit list holds 921ca12, feeecc8, 8122144, 483541c, f7dbcc5, 80d553a and 649c2a8; the branch was based on 3ec1ef3, which is also b17fa74's parent; `git diff 649c2a8 b17fa74` is empty (identical trees), so b17fa74 integrates the whole implementation of phases 1–4. None of the four phase SHAs is an ancestor of the target snapshot (`git merge-base --is-ancestor` exit 1); b17fa74 is (exit 0).
- **Decision**: the user chose "Update and archive".
- **Rows repointed**: 18

| Row ID  | Old suffix (resolved OID)                            | New SHA |
| ------- | ---------------------------------------------------- | ------- |
| 1.1–1.4 | feeecc8 (`feeecc8e5977af3dbeec64d90f31a0f7c96e0d86`) | b17fa74 |
| 2.1–2.4 | 8122144 (`812214489345ed90e05e0229d00ec8289b8e8e7b`) | b17fa74 |
| 3.1–3.6 | 483541c (`483541cef76e58ec4bc8a47ee405e6a0e57b95f5`) | b17fa74 |
| 4.1–4.4 | f7dbcc5 (`f7dbcc5b21e25f2166f4140aaae57fb63dbfd9cb`) | b17fa74 |
