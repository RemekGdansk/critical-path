---
change_id: forecast-calculation-optional
title: Toggle to turn forecast calculation on or off, saved in the project file
status: archived
created: 2026-12-23
updated: 2026-12-23
archived_at: 2026-12-23T21:22:53Z
---

## Notes

Add a toggle in UI to enable or disable forecast calculation. If enabled, application behaves as it is now. If disabled, durations are not displayed in the graph even if they are set and there is no warning displayed for missing durations. There is therefore more space to render Task name in the graph nodes. Setting of forecast calculation is saved with the exported file. To make it a non-breaking change, files exported before are assumed to have forecast calculation enabled. However, every newly exported file has version 1.1 and saves the forecast calculation setting. Even if forecast calculation is disabled, it is still possible to set duration in the panel and duration values are kept in the exported file.

Term: "forecast calculation" (not "duration calculation"): a Duration is set by the user, never calculated.

Decisions (2026-12-23):

- Off hides the whole forecast: both Project Finish Dates, critical-path time, total-work time and the critical-path highlight; a short line says forecast calculation is off.
- Off keeps the START date and the calendar-days/weekdays choice visible and editable; their values are saved and apply again when it is turned back on.
- A new project (New project, first open) has forecast calculation on.
- Off: a Task node keeps its size and Status, drops the Duration line, and the Task name wraps onto more lines before it is cut off.
- A Task node always shows its Status icon in front of the name, whether forecast calculation is on or off: the dashed circle for In Progress, the check for Done, no icon for To Do. This changes the M-1 node look with forecast calculation on.

Decisions (2026-12-23, during implementation Phase 3):

- The forecast is a row of its own below the header controls, on one line, its parts separated by dots: both Project Finish Dates, the critical-path time and total-work time, then the note on where the forecast starts. It wraps only when the window is too narrow; the withheld and off states use the same row.

Roadmap: M-2 slice S-09, GitHub issue #113; the PR closes it with `Closes #113`.
