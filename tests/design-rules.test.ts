import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

// The rules in docs/DESIGN.md that a computer can check.
const files = (dir: string) => (readdirSync(dir, { recursive: true }) as string[]).filter(f => f.endsWith(".tsx")).map(f => `${dir}/${f}`);
const uses = (paths: string[], pattern: RegExp) => paths.filter(path => pattern.test(readFileSync(path, "utf8")));

test("no page uses a color class that does nothing", () => {
  assert.deepEqual(uses([...files("src"), ...files("app")], /\b(bg|from|to|via|border)-surface-muted/), []);
});
test("Calendar and Goals have no tiny text and no odd corners", () => {
  const paths = ["calendar", "goals", "planner"].flatMap(name => files(`src/features/${name}`));
  assert.deepEqual(uses(paths, /text-\[(\d|10)(\.\d+)?px\]/), []);
  assert.deepEqual(uses(paths, /rounded(-[tblr]{1,2})?-(xl|3xl)\b/), []);
});
test("Shabbos pages use only colors that follow the theme", () => {
  assert.deepEqual(uses(files("src/features/shabbos"), /\b(warning|amber|orange|yellow)(-|\b)/), []);
});
