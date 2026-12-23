// risk: roadmap S-09 (MS-01, MS-02, MS-04) / test-plan.md #1, #2 and #7, browser side — the
// forecast calculation switch (a Radix Switch) must work in the built app under the CSP's
// connect-src 'none', and the setting must leave the device in a version "1.1" file and come
// back through the file picker in a fresh browser. The setting's domain rules and the file
// contract are unit-tested in src/lib/services/, and the switch in jsdom in
// src/components/planner/Planner.test.ts; only the built app under the real CSP is left here.
// seed: e2e/seed.spec.ts
import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

/** "Today" in the browser, a week before the START date, so the forecast counts from START, not from the real clock. */
const TODAY = new Date("2029-12-31T12:00:00");
const START_DATE = "2030-01-07";

/**
 * Collects console errors, uncaught exceptions and CSP violations. Chromium reports a CSP
 * violation as a console error too; the `securitypolicyviolation` event names it even if it
 * did not.
 */
async function collectErrors(page: Page): Promise<() => Promise<string[]>> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const violations: string[] = [];
    (window as unknown as { cspViolations: string[] }).cspViolations = violations;
    document.addEventListener("securitypolicyviolation", (event) => {
      violations.push(`CSP violation: ${event.violatedDirective} blocked ${event.blockedURI}`);
    });
  });
  return async () => [
    ...errors,
    ...(await page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations)),
  ];
}

/** Opens the planner and waits until the island has hydrated (the skeleton has no New Task textbox). */
async function openPlanner(page: Page) {
  const response = await page.goto("/");
  // The served page is the built app with the no-egress CSP, not a reused `npm run dev` without one.
  expect(await response?.text()).toContain("connect-src 'none'");
  await expect(page.getByRole("textbox", { name: "New Task" })).toBeVisible();
}

async function addTaskWithDuration(page: Page, name: string, days: number) {
  const newTask = page.getByRole("textbox", { name: "New Task" });
  await newTask.fill(name);
  await newTask.press("Enter");
  await page.getByRole("button", { name: `${name}, no Duration` }).click();
  const duration = page.getByRole("textbox", { name: "Duration (days)" });
  await duration.fill(String(days));
  await duration.press("Enter");
  await expect(page.getByRole("button", { name: `${name}, ${days} days` })).toBeVisible();
}

function forecastCalculationSwitch(page: Page) {
  return page.getByRole("switch", { name: "Forecast calculation" });
}

function forecastRegion(page: Page) {
  return page.getByRole("status").filter({ hasText: /Project Finish Date|Forecast calculation is off/ });
}

/** Both Project Finish Dates, each bound to its own label. */
async function expectProjectFinishDates(page: Page, unconstrained: string, constrained: string) {
  await expect(forecastRegion(page)).toHaveText(
    new RegExp(
      `Resource-Unconstrained Project Finish Date\\s*${unconstrained}\\s*·\\s*Resource-Constrained Project Finish Date\\s*${constrained}`,
    ),
  );
}

/** Forecast calculation off: the message alone, no date, and each Task named without its Duration. */
async function expectForecastCalculationOff(page: Page) {
  await expect(forecastCalculationSwitch(page)).not.toBeChecked();
  await expect(forecastRegion(page)).toHaveText("Forecast calculation is off.");
  await expect(page.getByText("Project Finish Date")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Alpha", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Beta", exact: true })).toBeVisible();
}

test.describe("forecast calculation switch in the built app", () => {
  test("turned off, it survives export and import in a fresh browser, and turned on again it brings the Project Finish Dates back", async ({
    page,
    browser,
  }) => {
    const projectName = `Forecast calculation ${Date.now()}`;
    await page.clock.setFixedTime(TODAY);
    const errorsA = await collectErrors(page);
    await openPlanner(page);

    // Two Tasks in parallel and a START date in the future. Worked by hand from the PRD (finish =
    // start + Duration): with unlimited parallelism Alpha ends last, 2030-01-07 + 3 = 2030-01-10;
    // with none, both run in turn, 2030-01-07 + 3 + 2 = 2030-01-12.
    await addTaskWithDuration(page, "Alpha", 3);
    await addTaskWithDuration(page, "Beta", 2);
    await page.getByRole("button", { name: /^START,/ }).click();
    await page.getByRole("textbox", { name: "START date" }).fill(START_DATE);
    await expect(page.getByRole("button", { name: `START, ${START_DATE}` })).toBeVisible();
    await page.getByRole("textbox", { name: "Project name" }).fill(projectName);
    await expect(forecastCalculationSwitch(page)).toBeChecked();
    await expectProjectFinishDates(page, "2030-01-10", "2030-01-12");

    // Turn forecast calculation off with a click, as a user would.
    await forecastCalculationSwitch(page).click();
    await expectForecastCalculationOff(page);

    // Export from context A: version "1.1", the setting off, and the Durations kept (MS-03).
    const downloadEvent = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export" }).click();
    const download = await downloadEvent;
    expect(download.suggestedFilename()).toBe(`${projectName}.json`);
    const exportedFile = await download.path();
    const file = JSON.parse(await readFile(exportedFile, "utf8")) as {
      version: string;
      forecastCalculation: boolean;
      tasks: { name: string; duration?: number }[];
    };
    expect(file.version).toBe("1.1");
    expect(file.forecastCalculation).toBe(false);
    expect(file.tasks.map(({ name, duration }) => ({ name, duration }))).toEqual([
      { name: "Alpha", duration: 3 },
      { name: "Beta", duration: 2 },
    ]);
    expect(await errorsA()).toEqual([]);

    // Import the downloaded file in a fresh context B, which shares no state with A.
    const contextB = await browser.newContext();
    try {
      const pageB = await contextB.newPage();
      await pageB.clock.setFixedTime(TODAY);
      const errorsB = await collectErrors(pageB);
      await openPlanner(pageB);
      // A new project has forecast calculation on.
      await expect(forecastCalculationSwitch(pageB)).toBeChecked();
      const fileChooser = pageB.waitForEvent("filechooser");
      await pageB.getByRole("button", { name: "Import" }).click();
      await (await fileChooser).setFiles(exportedFile);

      // Context B shows the imported project with forecast calculation still off.
      await expect(pageB.getByRole("textbox", { name: "Project name" })).toHaveValue(projectName);
      await expectForecastCalculationOff(pageB);
      await expect(pageB.getByRole("alert")).toHaveCount(0);

      // Turn it back on from the keyboard: the same Project Finish Dates as before it was turned off.
      await forecastCalculationSwitch(pageB).focus();
      await pageB.keyboard.press("Space");
      await expect(forecastCalculationSwitch(pageB)).toBeChecked();
      await expectProjectFinishDates(pageB, "2030-01-10", "2030-01-12");
      await expect(pageB.getByRole("button", { name: "Alpha, 3 days" })).toBeVisible();
      await expect(pageB.getByRole("button", { name: "Beta, 2 days" })).toBeVisible();
      expect(await errorsB()).toEqual([]);
    } finally {
      // Cleanup: context B is ours, not a fixture, so close it ourselves.
      await contextB.close();
    }
  });
});
