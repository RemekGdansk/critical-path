import { describe, expect, it } from "vitest";

import { milestonesToClose } from "./finished-milestones.ts";

// Every fixture and expectation is written by hand from roadmap S-12's Outcome and Risk in
// context/foundation/roadmap.md: the GitHub milestone of a finished milestone is closed, an earlier
// one still open on GitHub included, and that of an open milestone stays open. Nothing is copied from
// the module's output or from the real roadmap.

const HISTORY = [
  "## Milestone History",
  "",
  "- **M-1: First milestone** (`first-milestone`) — closed 2026-11-01. Shipped before **M-7: Named in passing** — closed 2026-11-02.",
  "- **M-2: Dropped milestone** (`dropped-milestone`) — abandoned 2026-11-10. No longer needed.",
  "- **M-3: Milestone without a slug** — closed 2026-11-20. Shipped.",
  "",
];

/** A roadmap whose current milestone is M-4 with the given Status, plus the given history section. */
function roadmap(status: string, history: string[] = HISTORY): string {
  return [
    "# Roadmap: Fixture",
    "",
    "## Milestone",
    "",
    `**M-4: Current milestone** — Status: ${status}`,
    "",
    "- **Intent:** Follow **M-8: Next milestone** — Status: done.",
    "",
    "## Slices",
    "",
    "### S-20: Something",
    "",
    "- **Status:** done",
    "",
    ...history,
    "## Done",
    "",
    "- **M-6: Milestone in the wrong section** (`wrong-section`) — closed 2026-11-30.",
    "",
  ].join("\n");
}

const rows: { name: string; status: string; title: string; state: string; closes: boolean }[] = [
  {
    name: "closes the current milestone once it is done",
    status: "done",
    title: "M-4: Current milestone",
    state: "open",
    closes: true,
  },
  {
    name: "keeps the current milestone while it is open",
    status: "open",
    title: "M-4: Current milestone",
    state: "open",
    closes: false,
  },
  {
    name: "closes an earlier finished milestone",
    status: "open",
    title: "M-1: First milestone",
    state: "open",
    closes: true,
  },
  {
    name: "closes an earlier finished milestone recorded without a slug",
    status: "open",
    title: "M-3: Milestone without a slug",
    state: "open",
    closes: true,
  },
  {
    name: "leaves a finished milestone already closed on GitHub",
    status: "done",
    title: "M-1: First milestone",
    state: "closed",
    closes: false,
  },
  {
    name: "keeps an abandoned milestone",
    status: "done",
    title: "M-2: Dropped milestone",
    state: "open",
    closes: false,
  },
  {
    name: "keeps a milestone the roadmap does not record",
    status: "done",
    title: "Made by hand",
    state: "open",
    closes: false,
  },
  {
    name: "keeps a milestone that shares only the ID",
    status: "done",
    title: "M-1: Renamed by hand",
    state: "open",
    closes: false,
  },
  {
    name: "keeps a milestone named only in another entry's text",
    status: "done",
    title: "M-7: Named in passing",
    state: "open",
    closes: false,
  },
  {
    name: "keeps a milestone named only in the current one's Intent",
    status: "done",
    title: "M-8: Next milestone",
    state: "open",
    closes: false,
  },
  {
    name: "keeps a milestone recorded outside Milestone History",
    status: "done",
    title: "M-6: Milestone in the wrong section",
    state: "open",
    closes: false,
  },
];

describe("milestonesToClose", () => {
  it.each(rows)("$name", ({ status, title, state, closes }) => {
    const milestone = { number: 9, title, state };
    expect(milestonesToClose(roadmap(status), [milestone])).toStrictEqual(closes ? [milestone] : []);
  });

  it("keeps an open current milestone even when Milestone History says it is closed", () => {
    const history = [
      "## Milestone History",
      "",
      "- **M-4: Current milestone** (`current`) — closed 2026-12-01. Reopened.",
      "",
    ];
    const milestone = { number: 4, title: "M-4: Current milestone", state: "open" };
    expect(milestonesToClose(roadmap("open", history), [milestone])).toStrictEqual([]);
  });

  it("considers only the current milestone when there is no Milestone History", () => {
    const first = { number: 1, title: "M-1: First milestone", state: "open" };
    const current = { number: 4, title: "M-4: Current milestone", state: "open" };
    expect(milestonesToClose(roadmap("done", []), [first, current])).toStrictEqual([current]);
  });

  it("returns several in input order", () => {
    const current = { number: 4, title: "M-4: Current milestone", state: "open" };
    const dropped = { number: 2, title: "M-2: Dropped milestone", state: "open" };
    const first = { number: 1, title: "M-1: First milestone", state: "open" };
    expect(milestonesToClose(roadmap("done"), [current, dropped, first])).toStrictEqual([current, first]);
  });
});
