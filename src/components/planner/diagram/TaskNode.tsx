import { Handle, Position } from "@xyflow/react";
import { CheckIcon, CircleDashedIcon, TriangleAlertIcon } from "lucide-react";
import { memo } from "react";

import type { TaskNodeProps } from "@/components/planner/diagram/flow-elements";
import { taskStatusName } from "@/lib/services/project";
import { cn } from "@/lib/utils";

// Handles only anchor edges: never connectable, and not drawn.
// Focus lands on React Flow's node wrapper, which removes its outline, so the
// focus ring is drawn here from the wrapper's focus (in-focus-visible), in the
// same colour and weight as Input's. It is an outline outside the border, so it
// never hides the selected style, which is a border and a ring.
// React Flow's hover shadow covers only its built-in node types, so hover is
// drawn here too, on a plain node only.
// The border says what the Task is, in one colour per state, in this order:
// warned (a Validation Warning: a missing Duration) --warning, critical
// --critical-path (a 1px ring as well), Done --done, otherwise the plain
// border. A warned Task is never critical, and a Done Task is neither.
// Selection keeps that colour and thickens it: a 3px ring in the same colour
// (--primary on a plain node), outside the border, so the box keeps its size.
// The first line is the Status icon, then the name: a dashed circle for In
// Progress, a --done check for Done, and no icon for To Do. The words
// "In Progress" are in the tooltip and in the accessible name (the domain's
// taskAccessibleName). The second line is the Duration in --muted-foreground,
// whatever the Status; "No Duration" in --warning with the warning icon on a
// warned Task; or "Done" with the completion date on a Done Task.
// While forecast calculation is off, the domain gives no Duration and no
// warning, so a To Do or In Progress Task has no second line, and its name
// wraps over up to two lines instead of truncating to one; a Done Task keeps
// its one-line name and its Done line. Either way the node keeps its size
// (TASK_NODE_SIZE): every line truncates or clamps rather than overflowing.
// The Duration text and the completion date come ready from the domain node;
// nothing is formatted here.

/** Each border state, unselected and selected; whole class names, so Tailwind finds them. */
const BORDER = {
  warned: { idle: "border-warning", selected: "border-warning ring-warning ring-3" },
  critical: {
    idle: "border-critical-path ring-critical-path ring-1",
    selected: "border-critical-path ring-critical-path ring-3",
  },
  done: { idle: "border-done", selected: "border-done ring-done ring-3" },
  plain: { idle: "hover:border-ring", selected: "border-primary ring-primary ring-3" },
} as const;

function TaskNodeComponent({ data: { node }, selected }: TaskNodeProps) {
  const done = node.status === "done";
  const inProgress = node.status === "in-progress";
  // With no second line, a To Do or In Progress name may take two lines.
  const wrapName = !node.forecastCalculation && !done;
  const border = BORDER[node.durationMissing ? "warned" : node.critical ? "critical" : done ? "done" : "plain"];
  return (
    <div
      title={inProgress ? `${node.name} — ${taskStatusName("in-progress")}` : node.name}
      className={cn(
        "bg-card text-card-foreground flex h-full w-full flex-col justify-center rounded-md border px-3 text-sm shadow-xs transition-colors",
        "in-focus-visible:outline-ring/50 in-focus-visible:outline-3 in-focus-visible:outline-offset-3",
        selected ? border.selected : border.idle,
      )}
    >
      <Handle type="target" position={Position.Left} isConnectable={false} className="opacity-0" />
      {/* The icon sits on the name's first line: mt-1 centres a 12px icon on a 20px line. */}
      <span className="flex items-start gap-1">
        {inProgress && <CircleDashedIcon aria-hidden="true" className="mt-1 size-3 shrink-0" />}
        {done && <CheckIcon aria-hidden="true" className="text-done mt-1 size-3 shrink-0" />}
        <span className={cn("min-w-0", wrapName ? "line-clamp-2 wrap-break-word" : "truncate")}>{node.name}</span>
      </span>
      {done ? (
        <span className="text-muted-foreground truncate text-xs">
          {taskStatusName("done")}
          {node.completionDate !== undefined && ` ${node.completionDate}`}
        </span>
      ) : node.durationMissing ? (
        <span className="text-warning flex items-center gap-1 text-xs">
          <TriangleAlertIcon aria-hidden="true" className="size-3 shrink-0" />
          <span className="truncate">No Duration</span>
        </span>
      ) : (
        node.durationText !== undefined && (
          <span className="text-muted-foreground truncate text-xs">{node.durationText}</span>
        )
      )}
      <Handle type="source" position={Position.Right} isConnectable={false} className="opacity-0" />
    </div>
  );
}

export const TaskNode = memo(TaskNodeComponent);
