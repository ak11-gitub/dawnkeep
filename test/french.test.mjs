import test from "node:test";
import assert from "node:assert/strict";
import { FRENCH } from "../docs/french.js";
import { ACTIVITIES, PRESETS, STARTER, minutesIn } from "../docs/routine.js";
import * as c from "../docs/core.js";
import * as s from "../docs/study.js";

test("French entries are unique and well formed", () => {
  let n = 0;
  for (const u of FRENCH) {
    assert.equal(u.teach.length, 3); assert.ok(u.words.length >= 12);
    for (const i of [0, 1]) assert.equal(new Set(u.words.map((w) => w[i])).size, u.words.length, u.id);
    for (const w of u.words) { assert.equal(w.length, 2); assert.ok(!/['"]/.test(w[0]), `straight quote: ${w[0]}`); n++; }
  }
  console.log(`French phrases: ${n}`);
});
test("every French exercise can be answered, and only one option is right", () => {
  const j = c.emptyJournal(), kinds = new Set();
  for (const u of FRENCH) u.words.forEach(([fr, en], i) => { for (let k = 0; k < 60; k++) {
    const q = s.build(`${u.id}-${i}`, j, Math.random, true);
    if (q.tiles) { kinds.add("build"); const pool = [...q.tiles]; for (const w of q.answer.split(" ")) { const at = pool.indexOf(w); assert.ok(at >= 0); pool.splice(at, 1); } }
    else { kinds.add(q.heard ? "listen" : q.answer === fr ? "recall" : "read"); assert.equal(new Set(q.options).size, 4); assert.ok(q.options.includes(q.answer)); }
  } });
  assert.equal(kinds.size, 4);
  for (let k = 0; k < 200; k++) assert.ok(!s.build("f-hello-0", j, Math.random, false).heard);
});
test("a French-only set stays in French", () => { const ids = s.dailyFor(c.emptyJournal(), new Date(2027, 0, 1, 9), "french", 8); assert.equal(ids.length, 8); assert.ok(ids.every((id) => id.startsWith("f-"))); });
test("routines only use real activities, and timed moves match the stated minutes", () => {
  const ids = ACTIVITIES.map((a) => a.id); assert.equal(new Set(ids).size, ids.length);
  for (const [, set] of PRESETS) assert.ok(set.every((id) => ids.includes(id)) && minutesIn(set) > 0);
  assert.deepEqual(c.emptyJournal().routine, STARTER);
  for (const a of ACTIVITIES.filter((x) => x.moves)) assert.ok(Math.abs(a.moves.reduce((n, [, t]) => n + t, 0) - a.minutes * 60) <= 20, a.id);
});
test("a version 2 journal gains French, a goal and a routine", () => {
  const old = { version: 2, vision: "V", onboarded: true, answers: ["", "", "", "", "run a marathon"], days: {}, weeks: { "2026-12-28": { text: "ship", done: true } }, learn: { subjects: ["maths"], items: {}, done: {}, decks: [] } };
  const j = c.restore(old);
  assert.deepEqual(j.learn.subjects, ["french", "maths"]); assert.equal(j.goal.text, "Run a marathon."); assert.equal(j.routine.length, 5); assert.equal(j.weeks["2026-12-28"].text, "ship");
  j.learn.subjects = ["maths"]; j.goal.text = ""; j.routine = [];
  const again = c.restore(JSON.parse(JSON.stringify(j))); assert.deepEqual([again.learn.subjects, again.goal.text, again.routine], [["maths"], "", []]);
});
test("loops, notes and letters survive a backup", () => {
  const j = c.emptyJournal(); j.loops = [{ id: "1", text: "x", date: "2027-01-01", state: "step", step: "y" }]; j.notes = [{ id: "2", kind: "letter", date: "2027-01-01", title: "t", text: "secret", opens: "2028-01-01", read: false }];
  assert.deepEqual(c.restore(JSON.parse(JSON.stringify(j))), j); assert.ok(!c.toText(j, new Date(2027, 0, 2)).includes("secret"));
  assert.equal(c.daysUntil("2027-01-11", new Date(2027, 0, 1, 23)), 10); assert.equal(c.nextWeekKey("2026-12-28"), "2027-01-04");
});
