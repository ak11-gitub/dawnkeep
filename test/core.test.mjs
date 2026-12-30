import test from "node:test";
import assert from "node:assert/strict";
import * as c from "../docs/core.js";

const at = (d, h, m = 0) => new Date(2027, 0, d, h, m);

test("day turns over at the start time, not midnight", () => {
  assert.equal(c.dayKey(at(1, 3, 59), 240), "2026-12-31");
  assert.equal(c.dayKey(at(1, 4), 240), "2027-01-01");
});
test("streak ignores an unfinished today and stops at a gap", () => {
  const d = { "2027-01-02": { done: true }, "2027-01-03": { done: true }, "2026-12-30": { done: true } };
  assert.equal(c.streak(d, at(4, 9), 240), 2);
  assert.equal(c.streak({}, at(4, 9), 240), 0);
});
test("streak crosses the Melbourne clock change", () => {
  const d = Object.fromEntries(["2027-04-03", "2027-04-04", "2027-04-05"].map((k) => [k, { done: true }]));
  assert.equal(c.streak(d, new Date(2027, 3, 5, 8), 240), 3);
});
test("week key is Monday, and early Monday belongs to last week", () => {
  assert.equal(c.weekKey(at(11, 3), 240), "2027-01-04");
  assert.equal(c.weekKey(at(11, 5), 240), "2027-01-11");
});
test("vision tidies dictation and skips blanks", () => {
  assert.equal(c.compose(["my  family\n", "", "a studio!", " ", ""]), "This is what matters most to me. My family.\n\nThis is what I am building. A studio!");
});
test("script keeps every word", () => {
  const j = { ...c.emptyJournal(), vision: "I run 2.5 km. Really?\n\nno stop", packs: ["calm"] };
  const flat = c.script(j).flat().join(" ").replace(/\s/g, "");
  assert.ok(flat.startsWith("Irun2.5km.Really?nostop"));
  assert.ok(flat.endsWith("Icanputthisdownforawhile."));
});
test("restore accepts backups and rejects anything else", () => {
  const j = c.emptyJournal();
  j.vision = "x"; j.days["2027-01-01"] = { gratitude: "g", reflection: "", seconds: 60, done: true };
  assert.deepEqual(c.restore(JSON.parse(JSON.stringify(j))), j);
  for (const bad of [null, [], {}, { vision: 1, days: {} }]) assert.throws(() => c.restore(bad));
  assert.equal(c.restore({ vision: "", days: {}, settings: { minutes: 9999 } }).settings.minutes, 5);
});
