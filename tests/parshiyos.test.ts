import test from "node:test";
import assert from "node:assert/strict";
import { PARSHIYOS, parshaForCalendar } from "../src/features/shabbos/content/parshiyos";

test("every parsha has the full shape: steps, quoted Hebrew with a link, a lesson and a question", () => {
  for (const p of PARSHIYOS) {
    assert.ok(p.steps.length >= 5 && p.steps.length <= 7, p.name);
    const d = p.dvarTorah;
    const quotes = d.told.filter(part => typeof part !== "string");
    assert.ok(quotes.length >= 2, p.name);
    d.told.forEach((part, i) => {
      if (typeof part === "string") return;
      assert.equal(typeof d.told[i - 1], "string", `${p.name}: lead into the quote`);
      assert.equal(typeof d.told[i + 1], "string", `${p.name}: explain the quote`);
    });
    for (const s of quotes) {
      assert.match(s.hebrew, /^[\u0590-\u05FF\s.,;:?"'–-]+$/, `${p.name}: ${s.from}`);
      assert.match(s.url, /^https:\/\/www\.sefaria\.org\//);
      assert.ok(s.means);
    }
    assert.ok(d.lesson.length > 150, p.name);
    assert.match(d.askTheTable, /\?$/, p.name);
  }
  assert.equal(new Set(PARSHIYOS.map(p => p.slug)).size, PARSHIYOS.length);
});
test("a week without a page yet has none", () => {
  assert.equal(parshaForCalendar("Vayechi")?.slug, "vayechi");
  assert.equal(parshaForCalendar("Yitro"), undefined);
  assert.equal(parshaForCalendar(undefined), undefined);
});
