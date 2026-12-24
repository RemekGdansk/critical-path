// Decides which GitHub milestones the roadmap sync (scripts/sync-roadmap.mjs) closes: the open ones the
// roadmap records as finished (roadmap S-12, MS-07). Finished is the current milestone with Status
// `done`, or a `## Milestone History` bullet that says `closed <date>`; an abandoned one is not finished.
// A current milestone that is not `done` is never closed, even if the history names it: closing by
// mistake would hide open work.
// Pure: roadmap text and milestones in, milestones out; no file system, no `gh`, no clock and no config.
//
// Imported by node directly (scripts/sync-roadmap.mjs), so erasable TypeScript only.

export interface GithubMilestone {
  number: number;
  title: string;
  state: string;
}

const CURRENT_HEADING = "## Milestone";
const HISTORY_HEADING = "## Milestone History";
// The level-2 heading prefix; "### …" does not start with it.
const SECTION_PREFIX = "## ";
const CURRENT_LINE = /^\*\*(M-\d+: .+?)\*\* — Status: (\w+)/;
const CLOSED_BULLET = /^- \*\*(M-\d+: .+?)\*\*(?: \([^)]*\))? — closed \d{4}-\d{2}-\d{2}/;

/** The titles (`M-N: Name`) of the milestones the roadmap records as finished. */
function finishedTitles(roadmapText: string): Set<string> {
  const finished = new Set<string>();
  const unfinished = new Set<string>();
  let heading = "";
  for (const line of roadmapText.split("\n")) {
    if (line.startsWith(SECTION_PREFIX)) {
      heading = line.trim();
    } else if (heading === CURRENT_HEADING) {
      const match = CURRENT_LINE.exec(line);
      if (match !== null) (match[2].toLowerCase() === "done" ? finished : unfinished).add(match[1]);
    } else if (heading === HISTORY_HEADING) {
      const title = CLOSED_BULLET.exec(line)?.[1];
      if (title !== undefined) finished.add(title);
    }
  }
  for (const title of unfinished) finished.delete(title);
  return finished;
}

/** The open GitHub milestones whose title the roadmap records as finished, in input order. */
export function milestonesToClose<T extends GithubMilestone>(roadmapText: string, milestones: readonly T[]): T[] {
  const finished = finishedTitles(roadmapText);
  return milestones.filter(({ title, state }) => state === "open" && finished.has(title));
}
