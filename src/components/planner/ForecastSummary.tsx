import { TriangleAlertIcon } from "lucide-react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { formatDuration } from "@/lib/services/duration";
import { type Forecast, type ForecastDate, weekendMoveNote } from "@/lib/services/forecast";
import { taskLabel } from "@/lib/services/project";
import type { RemainingWorkTime } from "@/lib/services/remaining-work";
import type { DayCountingMode, Task } from "@/types";

interface ForecastSummaryProps {
  forecast: Forecast;
  tasks: readonly Task[];
  /** The START date as set, named in the note when the forecast starts from today instead. */
  startDate: string | undefined;
}

type BaseDateReason = Extract<Forecast, { kind: "forecast" }>["baseDateReason"];

/** The base-date reasons whose base date is today. */
const TODAY_BASED_REASONS: ReadonlySet<BaseDateReason> = new Set([
  "start-date-unset",
  "start-date-in-past",
  "start-successors-done",
]);

/** The dot between two parts of the forecast line; decorative, so screen readers skip it. */
function Separator() {
  return (
    <span aria-hidden="true" className="text-muted-foreground">
      ·
    </span>
  );
}

function ForecastDateValue({ value }: { value: ForecastDate }) {
  return value.kind === "date" ? <time dateTime={value.date}>{value.date}</time> : <>Beyond year 9999</>;
}

function RemainingWorkTimeValue({ time, mode }: { time: RemainingWorkTime; mode: DayCountingMode }) {
  return <>{time.kind === "days" ? formatDuration(time.days, mode) : "Too large to count"}</>;
}

/**
 * The critical-path time and the total-work time of the remaining work, as
 * label and value pairs like the Project Finish Dates before them. The
 * swatch is the diagram's legend: it is the colour the critical path is drawn
 * in. A critical-path time too large to count, or of 0 days once every Task is
 * Done, highlights nothing on the diagram, so it has no swatch either.
 */
function RemainingWorkTimes({ forecast }: { forecast: Extract<Forecast, { kind: "forecast" }> }) {
  const mode = forecast.dayCountingMode;
  return (
    <dl className="flex flex-wrap items-center gap-x-1.5">
      <div className="flex items-center gap-x-1.5">
        <dt className="text-muted-foreground flex items-center gap-x-1.5">
          {forecast.criticalPathTime.kind === "days" && forecast.criticalPathTime.days > 0 && (
            <span aria-hidden="true" className="bg-critical-path size-2.5 shrink-0 rounded-sm" />
          )}
          Critical-path time
        </dt>
        <dd className="font-medium tabular-nums">
          <RemainingWorkTimeValue time={forecast.criticalPathTime} mode={mode} />
        </dd>
      </div>
      <div className="flex items-center gap-x-1.5">
        <dt className="text-muted-foreground flex items-center gap-x-1.5">
          <span aria-hidden="true">·</span>
          Total-work time
        </dt>
        <dd className="font-medium tabular-nums">
          <RemainingWorkTimeValue time={forecast.totalWorkTime} mode={mode} />
        </dd>
      </div>
    </dl>
  );
}

/**
 * The Validation Warning as a count, so the forecast keeps to one line however
 * many Tasks lack a Duration; hovering or focusing it lists them.
 */
function WithheldWarning({
  forecast,
  tasks,
}: {
  forecast: Extract<Forecast, { kind: "withheld" }>;
  tasks: readonly Task[];
}) {
  const count = forecast.warnings.length;
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const labels = forecast.warnings.map((warning) => {
    const task = tasksById.get(warning.taskId);
    return { taskId: warning.taskId, label: task === undefined ? String(warning.taskId) : taskLabel(task) };
  });
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="text-warning focus-visible:ring-ring flex items-start gap-2 rounded-sm text-left underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-2"
          >
            <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
              <span className="font-medium">Validation Warning:</span> {count} {count === 1 ? "Task" : "Tasks"} without
              Duration.
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" align="start" className="max-h-64 overflow-y-auto text-left">
          <ul>
            {labels.map(({ taskId, label }) => (
              <li key={taskId}>{label}</li>
            ))}
          </ul>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * Both Project Finish Dates and the remaining-work times, or why they are
 * withheld, or that forecast calculation is off, on one line below the header
 * controls (wrapping only when the window is too narrow): always visible
 * whatever is selected, and announced politely on every change.
 */
export function ForecastSummary({ forecast, tasks, startDate }: ForecastSummaryProps) {
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      {/* Off first: with no Tasks, "Add Tasks to see a forecast." would promise one that adding Tasks does not bring. */}
      {forecast.kind === "off" ? (
        <p className="text-muted-foreground">Forecast calculation is off.</p>
      ) : tasks.length === 0 ? (
        <p className="text-muted-foreground">Add Tasks to see a forecast.</p>
      ) : forecast.kind === "withheld" ? (
        <>
          <WithheldWarning forecast={forecast} tasks={tasks} />
          <Separator />
          <p className="text-warning">Forecast not possible until every Task that is not Done has one.</p>
        </>
      ) : (
        <ForecastDates forecast={forecast} startDate={startDate} />
      )}
    </div>
  );
}

/**
 * Both Project Finish Dates and the remaining-work times, then why the
 * forecast starts where it does, one after another on the line. The notes
 * name the real today: in weekdays mode that is the weekend day the base date
 * moved from, and the weekend sentence names the Monday it moved to.
 */
function ForecastDates({
  forecast,
  startDate,
}: {
  forecast: Extract<Forecast, { kind: "forecast" }>;
  startDate: string | undefined;
}) {
  const { movedFromWeekend, baseDateReason } = forecast;
  // The real today, defined only for the reasons whose base date is today (before
  // any weekend move). Not under start-date (the START date) or all-tasks-done
  // (the latest completion date).
  const today = TODAY_BASED_REASONS.has(baseDateReason) ? (movedFromWeekend ?? forecast.baseDate) : undefined;
  // One note after one separator: the weekend sentence continues the sentence before it.
  const notes = [
    baseDateReason === "all-tasks-done" ? "Every Task is Done." : undefined,
    baseDateReason === "start-date-in-past" && startDate !== undefined
      ? `START date ${startDate} is in the past: forecasting from today, ${String(today)}.`
      : undefined,
    baseDateReason === "start-date-unset" ? `START date not set: forecasting from today, ${String(today)}.` : undefined,
    baseDateReason === "start-successors-done"
      ? `The Tasks that follow START are Done: forecasting from today, ${String(today)}.`
      : undefined,
    movedFromWeekend === undefined ? undefined : weekendMoveNote({ baseDate: forecast.baseDate, movedFromWeekend }),
  ].filter((sentence) => sentence !== undefined);
  return (
    <>
      <dl className="flex flex-wrap items-center gap-x-3">
        <div className="flex items-center gap-1.5">
          <dt className="text-muted-foreground">Resource-Unconstrained Project Finish Date</dt>
          <dd className="font-medium tabular-nums">
            <ForecastDateValue value={forecast.resourceUnconstrainedProjectFinishDate} />
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="text-muted-foreground flex items-center gap-x-3">
            <span aria-hidden="true">·</span>
            Resource-Constrained Project Finish Date
          </dt>
          <dd className="font-medium tabular-nums">
            <ForecastDateValue value={forecast.resourceConstrainedProjectFinishDate} />
          </dd>
        </div>
      </dl>
      <Separator />
      <RemainingWorkTimes forecast={forecast} />
      {notes.length > 0 && (
        <>
          <Separator />
          <p className="text-muted-foreground text-xs">{notes.join(" ")}</p>
        </>
      )}
    </>
  );
}
