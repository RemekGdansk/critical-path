// Decides what the roadmap sync (scripts/sync-roadmap.mjs) reports for an issue whose roadmap item is
// no longer under Foundations/Slices: a closed issue whose item is listed under `## Done` was finished
// by a milestone and is skipped; anything else is drift and is warned about (roadmap S-10, MS-05).
// The exemption is deliberately narrow, so a roadmap item deleted by mistake still raises a warning.
// Pure: roadmap text and issues in, verdicts out; no file system, no `gh`, no clock and no config.
//
// Imported by node directly (scripts/sync-roadmap.mjs), so erasable TypeScript only.

export interface StaleIssue {
  id: string;
  number: number;
  state: string;
}

export type StaleIssueVerdict =
  { kind: "skip"; id: string; number: number } | { kind: "warn"; id: string; number: number; message: string };

const DONE_HEADING = "## Done";
// The level-2 heading prefix; "### …" does not start with it.
const SECTION_PREFIX = "## ";
const DONE_BULLET = /^- \*\*([FS]-\d+):/;

/** The IDs of the `- **<ID>: …` bullets under the `## Done` heading; empty when there is none. */
export function doneIds(roadmapText: string): Set<string> {
  const ids = new Set<string>();
  let inDone = false;
  for (const line of roadmapText.split("\n")) {
    if (line.startsWith(SECTION_PREFIX)) {
      inDone = line.trim() === DONE_HEADING;
    } else if (inDone) {
      const id = DONE_BULLET.exec(line)?.[1];
      if (id !== undefined) ids.add(id);
    }
  }
  return ids;
}

/** One verdict per issue, in input order: skip a closed issue whose ID `## Done` lists, warn about every other. */
export function staleIssueVerdicts(roadmapText: string, issues: readonly StaleIssue[]): StaleIssueVerdict[] {
  const done = doneIds(roadmapText);
  return issues.map(({ id, number, state }) =>
    state === "closed" && done.has(id)
      ? { kind: "skip", id, number }
      : {
          kind: "warn",
          id,
          number,
          message: `#${String(number)} mirrors ${id}, which is no longer under Foundations/Slices in the roadmap`,
        },
  );
}
