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
  assert.ok(flat.endsWith("Iamallowedtobestill."));
});
test("restore accepts backups and rejects anything else", () => {
  const j = c.emptyJournal();
  j.vision = "x"; j.days["2027-01-01"] = { ...c.emptyDay(), gratitude: "g", seconds: 60, done: true };
  assert.deepEqual(c.restore(JSON.parse(JSON.stringify(j))), j);
  for (const bad of [null, [], {}, { vision: 1, days: {} }]) assert.throws(() => c.restore(bad));
  assert.equal(c.restore({ vision: "", days: {}, settings: { minutes: 9999 } }).settings.minutes, 5);
});

test("a version 1 journal upgrades without losing anything", () => {
  const old = { version: 1, answers: ["a", "b", "c", "d", "e"], vision: "V", onboarded: true, packs: ["calm"],
    days: { "2026-12-30": { gratitude: "rain", reflection: "quiet", seconds: 300, done: true } },
    weeks: { "2026-12-28": { text: "ship", done: false } }, settings: { startMinute: 390, minutes: 10, unlock: true } };
  const j = c.restore(old);
  assert.deepEqual([j.answers, j.vision, j.onboarded, j.packs, j.weeks["2026-12-28"].text], [old.answers, "V", true, ["calm"], "ship"]);
  assert.deepEqual(j.days["2026-12-30"], { ...c.emptyDay(), ...old.days["2026-12-30"] });
  assert.equal(j.settings.startMinute, 390); assert.equal(j.settings.minutes, 10); assert.equal(j.settings.unlock, true);
  assert.deepEqual(j.settings.steps, { gratitude: true, vision: true, still: true, learn: true });
});
const done = (...keys) => Object.fromEntries(keys.map((k) => [k, { ...c.emptyDay(), done: true }]));
test("a rest day bridges one miss in seven, and only one", () => {
  const d = done("2027-01-01", "2027-01-02", "2027-01-04", "2027-01-05");
  assert.equal(c.streak(d, at(5, 9), 240, true), 4);
  assert.equal(c.streak(d, at(5, 9), 240, false), 2);
  assert.equal(c.streak(done("2027-01-01", "2027-01-03", "2027-01-05"), at(5, 9), 240, true), 2);
  assert.equal(c.streak(done("2027-01-01", "2027-01-02"), at(5, 9), 240, true), 0);
});
test("best run and totals ignore future days", () => {
  const j = c.emptyJournal();
  j.days = { ...done("2026-12-01", "2026-12-02", "2026-12-03", "2027-01-04"), "2027-01-05": { ...c.emptyDay(), priority: "x" } };
  const s = c.stats(j, at(4, 9));
  assert.deepEqual([s.run, s.best, s.mornings, s.moodGap], [1, 3, 4, null]);
  assert.equal(c.entries(j, at(4, 9)).length, 0);
});
test("breathing follows its phases", () => {
  const box = c.BREATHS.find((b) => b.id === "box").phases;
  assert.deepEqual(c.breathAt(box, 0), { label: "Breathe in", count: 4, size: 0 });
  assert.deepEqual(c.breathAt(box, 5), { label: "Hold", count: 3, size: 1 });
  assert.equal(c.breathAt(box, 10).size, 0.5);
  assert.deepEqual(c.breathAt(box, 15.5), { label: "Hold", count: 1, size: 0 });
  assert.equal(c.breathAt(box, 16).label, "Breathe in");
});
test("month grid starts on Monday", () => {
  const g = c.monthGrid(2027, 0);
  assert.equal(g.indexOf("2027-01-01"), 4); assert.equal(g.length % 7, 0); assert.equal(g.filter(Boolean).length, 31);
});
test("search and text export", () => {
  const j = c.emptyJournal(); j.vision = "V.";
  j.days["2027-01-01"] = { ...c.emptyDay(), gratitude: "Rain", mood: 4 };
  assert.equal(c.entries(j, at(4, 9), "rAi").length, 1); assert.equal(c.entries(j, at(4, 9), "snow").length, 0);
  assert.match(c.toText(j, at(4, 9)), /2027-01-01\nMood: Good\nGrateful for: Rain/);
});
