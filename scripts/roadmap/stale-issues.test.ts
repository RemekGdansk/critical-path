import { describe, expect, it } from "vitest";

import { doneIds, staleIssueVerdicts } from "./stale-issues.ts";
import type { StaleIssueVerdict } from "./stale-issues.ts";

// Every fixture and expected verdict is written by hand from roadmap S-10's Outcome and Risk in
// context/foundation/roadmap.md: a closed issue whose item is listed under `## Done` raises no warning;
// an issue whose item is gone without a `## Done` entry, or that is still open, still does. Nothing is
// copied from the module's output or from the real roadmap.

// Shaped like context/foundation/roadmap.md: S-20 is still a slice; S-11 and F-02 are finished and
// listed under `## Done`; S-12 is named only in Milestone History; S-13 is named only inside S-11's
// Done bullet text; S-15 is named in a plain line under `## Done`, not as a bullet; S-16 has a bullet in
// the Done format, but under `## Parked`, after `## Done` ends; S-14 appears nowhere.
const roadmap = [
  "# Roadmap: Fixture",
  "",
  "## Slices",
  "",
  "### S-20: Still planned",
  "",
  "- **Status:** ready",
  "",
  "## Milestone History",
  "",
  "- **M-1: First milestone** (`first-milestone`) — closed 2026-11-01. Shipped S-12 among others.",
  "",
  "## Done",
  "",
  "- **F-02: (foundation) checks run in both gates.** — Archived 2026-09-26 → `context/archive/2026-09-26-f02/`. Lesson: —.",
  "- **S-11: user can export a file that S-13's import reads.** — Archived 2026-10-11 → `context/archive/2026-10-11-s11/`. Lesson: —.",
  "",
  "S-15 was dropped before it started, so it has no entry here.",
  "",
  "## Parked",
  "",
  "- **S-16: an idea for later.** — Why parked: not in this milestone.",
  "",
].join("\n");

const roadmapWithoutDone = [
  "# Roadmap: Fixture",
  "",
  "## Slices",
  "",
  "### S-20: Still planned",
  "",
  "## Milestone History",
  "",
  "- **M-1: First milestone** — closed 2026-11-01.",
  "",
].join("\n");

function warning(id: string, number: number): StaleIssueVerdict {
  return {
    kind: "warn",
    id,
    number,
    message: `#${String(number)} mirrors ${id}, which is no longer under Foundations/Slices in the roadmap`,
  };
}

const rows: { name: string; issue: { id: string; number: number; state: string }; expected: StaleIssueVerdict }[] = [
  {
    name: "a closed issue listed under ## Done is skipped",
    issue: { id: "S-11", number: 11, state: "closed" },
    expected: { kind: "skip", id: "S-11", number: 11 },
  },
  {
    name: "a closed foundation issue listed under ## Done is skipped",
    issue: { id: "F-02", number: 2, state: "closed" },
    expected: { kind: "skip", id: "F-02", number: 2 },
  },
  {
    name: "an open issue listed under ## Done still warns",
    issue: { id: "S-11", number: 11, state: "open" },
    expected: warning("S-11", 11),
  },
  {
    name: "a closed issue with no ## Done entry still warns",
    issue: { id: "S-14", number: 14, state: "closed" },
    expected: warning("S-14", 14),
  },
  {
    name: "a closed issue named only in Milestone History still warns",
    issue: { id: "S-12", number: 12, state: "closed" },
    expected: warning("S-12", 12),
  },
  {
    name: "a closed issue named only inside another ## Done bullet's text still warns",
    issue: { id: "S-13", number: 13, state: "closed" },
    expected: warning("S-13", 13),
  },
  {
    name: "a closed issue named in a plain line under ## Done, not as a bullet, still warns",
    issue: { id: "S-15", number: 15, state: "closed" },
    expected: warning("S-15", 15),
  },
  {
    name: "a closed issue with a Done-style bullet in the section after ## Done still warns",
    issue: { id: "S-16", number: 16, state: "closed" },
    expected: warning("S-16", 16),
  },
];

describe("staleIssueVerdicts", () => {
  it.each(rows)("$name", ({ issue, expected }) => {
    expect(staleIssueVerdicts(roadmap, [issue])).toStrictEqual([expected]);
  });

  it("keeps the input order across mixed verdicts", () => {
    const issues = [
      { id: "S-14", number: 14, state: "closed" },
      { id: "S-11", number: 11, state: "closed" },
      { id: "S-12", number: 12, state: "open" },
    ];
    expect(staleIssueVerdicts(roadmap, issues)).toStrictEqual([
      warning("S-14", 14),
      { kind: "skip", id: "S-11", number: 11 },
      warning("S-12", 12),
    ]);
  });

  it("warns about every issue when the roadmap has no ## Done heading", () => {
    const issues = [
      { id: "S-11", number: 11, state: "closed" },
      { id: "F-02", number: 2, state: "closed" },
      { id: "S-12", number: 12, state: "open" },
    ];
    expect(staleIssueVerdicts(roadmapWithoutDone, issues)).toStrictEqual([
      warning("S-11", 11),
      warning("F-02", 2),
      warning("S-12", 12),
    ]);
  });
});

describe("doneIds", () => {
  it("reads exactly the bullet IDs of the ## Done list", () => {
    expect(doneIds(roadmap)).toStrictEqual(new Set(["F-02", "S-11"]));
  });

  it("is empty when the roadmap has no ## Done heading", () => {
    expect(doneIds(roadmapWithoutDone)).toStrictEqual(new Set());
  });
});
