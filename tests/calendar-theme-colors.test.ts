import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = (path: string) => readFileSync(path, "utf8");

test("month observances and progress all use calendar theme roles", () => {
  const month = source("src/features/calendar/components/month-grid.tsx");
  for (const role of ["calendar-shabbos", "calendar-festival-ribbon", "calendar-festival-label",
    "calendar-observance-minor", "calendar-observance-fast", "calendar-progress-track",
    "calendar-progress-done", "calendar-progress-missed"]) {
    assert.ok(month.includes(role), `Missing month role: ${role}`);
  }
  assert.doesNotMatch(month, /\b(?:bg-slate-(?:100|200|300)|bg-amber-50|text-amber-(?:800|900)|bg-emerald-500|bg-violet-500|bg-success|bg-penalty)\b/);
  const week = source("src/features/calendar/components/week-grid.tsx");
  assert.ok(week.includes("calendar-progress-active-fill"));
  assert.ok(week.includes("calendar-progress-done"));
  assert.ok(week.includes("calendar-festival-label"));
  assert.doesNotMatch(week, /bg-emerald-500/);
  const pills = source("src/features/planner/components/calendar-meta-pills.tsx");
  assert.ok(pills.includes("calendar-observance-pill-fast"));
});

test("theme CSS protects selected days and distinguishes missed progress without a fixed palette", () => {
  const css = source("app/calendar-colors.css");
  assert.match(css, /\.calendar-shabbos:not\(\[aria-pressed="true"\]\)/);
  assert.match(css, /\.calendar-progress-missed\s*\{\s*background:\s*repeating-linear-gradient/);
  assert.match(css, /--color-secondary-soft/);
  assert.match(css, /--color-progress-small/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  assert.ok(source("app/layout.tsx").includes('import "./calendar-colors.css";'));
});
