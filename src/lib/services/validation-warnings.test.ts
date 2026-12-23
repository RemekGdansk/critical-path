import { describe, expect, it } from "vitest";

import {
  addPredecessor,
  type CheckedProject,
  createEmptyProject,
  createTask,
  type EditContext,
  type EditResult,
  setCompletionDate,
  setDuration,
  setForecastCalculation,
  setStatus,
} from "@/lib/services/project";
import { validationWarnings } from "@/lib/services/validation-warnings";

const TODAY = "2026-09-05";
const CONTEXT: EditContext = { today: TODAY };

function accepted(result: EditResult): CheckedProject {
  if (!result.ok) throw new Error(`Expected the edit to be accepted, got ${result.error.rule}`);
  return result.project;
}

/** A project with one Task per [name, Duration] pair; an empty Duration leaves it unset. */
function projectWith(...tasks: [string, string][]): CheckedProject {
  return tasks.reduce((project, [name, duration]) => {
    const created = accepted(createTask(project, name, CONTEXT));
    return accepted(setDuration(created, created.nextTaskId - 1, duration, CONTEXT));
  }, createEmptyProject(CONTEXT));
}

describe("validationWarnings", () => {
  it("has none for a fully estimated project or an empty one", () => {
    expect(validationWarnings(projectWith(["A", "5"], ["B", "3"]))).toEqual([]);
    expect(validationWarnings(createEmptyProject(CONTEXT))).toEqual([]);
  });

  it("raises one duration-missing warning per Task without a Duration, in creation order", () => {
    const project = projectWith(["Design", ""], ["Build", "3"], ["Test", ""]);
    expect(validationWarnings(project)).toEqual([
      { rule: "duration-missing", taskId: 1, message: "Design has no Duration." },
      { rule: "duration-missing", taskId: 3, message: "Test has no Duration." },
    ]);
  });

  it("raises none for a Done Task without a Duration", () => {
    // A Done → B In Progress, neither with a Duration.
    let project = accepted(createTask(accepted(createTask(createEmptyProject(CONTEXT), "A", CONTEXT)), "B", CONTEXT));
    project = accepted(addPredecessor(project, 2, 1, CONTEXT));
    project = accepted(setStatus(project, 1, "done", CONTEXT));
    project = accepted(setCompletionDate(project, 1, "2026-09-03", CONTEXT));
    project = accepted(setStatus(project, 2, "in-progress", CONTEXT));
    expect(validationWarnings(project).map((warning) => warning.taskId)).toEqual([2]);
  });

  // PRD FR-009 and FR-020: the missing-Duration Validation Warning exists only while forecast calculation is on.
  it("raises none while forecast calculation is off, even for a not-Done Task without a Duration", () => {
    const project = projectWith(["Design", ""], ["Build", "3"]);
    const off = accepted(setForecastCalculation(project, false, CONTEXT));
    expect(validationWarnings(off)).toEqual([]);
    expect(validationWarnings(accepted(setForecastCalculation(off, true, CONTEXT)))).toEqual([
      { rule: "duration-missing", taskId: 1, message: "Design has no Duration." },
    ]);
  });
});
