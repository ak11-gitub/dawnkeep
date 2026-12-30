import test from "node:test";
import assert from "node:assert/strict";
import * as c from "../docs/core.js";
import * as s from "../docs/study.js";

const at = (d, h = 9) => new Date(2027, 0, d, h);
test("subject ids match the lessons", () => assert.deepEqual([...new Set(s.UNITS.map((u) => u.subject.id))], c.SUBJECT_IDS));
test("right answers stretch the gap, wrong ones return tomorrow", () => {
  let i = s.grade(undefined, true, at(1), 240); assert.deepEqual([i.box, i.due], [1, "2027-01-02"]);
  i = s.grade(i, true, at(2), 240); assert.deepEqual([i.box, i.due], [2, "2027-01-05"]);
  i = s.grade(i, true, at(5), 240); assert.equal(i.due, "2027-01-12");
  i = s.grade(i, false, at(12), 240); assert.deepEqual([i.box, i.due, i.right, i.seen], [1, "2027-01-13", 3, 4]);
});
test("the daily five mixes subjects, then puts due items first", () => {
  const j = c.emptyJournal(), first = s.daily(j, at(1)); assert.equal(first.length, 5);
  assert.equal(new Set(first.map((id) => id[0])).size, 5);
  j.learn.items = { "l-courts-2": { box: 1, due: "2027-01-01", right: 0, seen: 1 }, "s-cells-0": { box: 2, due: "2027-01-09", right: 1, seen: 1 } };
  assert.ok(s.daily(j, at(1)).includes("l-courts-2")); assert.deepEqual(s.due(j, at(1)), ["l-courts-2"]);
  j.learn.subjects = ["maths"]; assert.deepEqual(s.due(j, at(1)), []); assert.ok(s.daily(j, at(1)).every((id) => id.startsWith("m-")));
  j.learn.subjects = []; assert.deepEqual(s.daily(j, at(1)), []);
});
test("every item builds, and removed ones are skipped", () => {
  const j = c.emptyJournal();
  for (const u of s.UNITS) for (const id of s.lessonItems(u)) { const q = s.build(id, j); assert.ok(q.why); if (!q.tiles) { assert.equal(q.options.length, 4); assert.ok(q.options.includes(q.answer)); } }
  assert.equal(s.build("deck:x:y", j), null); assert.equal(s.build("s-cells-99", j), null); assert.equal(s.build("zzz", j), null);
});
test("finishing everything still gives practice", () => {
  const j = c.emptyJournal(); for (const u of s.UNITS) { j.learn.done[u.id] = "2027-01-01"; for (const id of s.lessonItems(u)) j.learn.items[id] = { box: 5, due: "2027-03-01", right: 5, seen: 5 }; }
  assert.equal(s.daily(j, at(2)).length, 5); assert.equal(s.strength(j, s.UNITS[0]), 1);
});
test("cards parse from equals signs, dashes and tabs", () => {
  assert.deepEqual(s.parseCards("a = b\nc\td e\nfoo - bar\nnothing here\n = x\nE=mc²"), [{ front: "a", back: "b" }, { front: "c", back: "d e" }, { front: "foo", back: "bar" }, { front: "E", back: "mc²" }]);
});
test("learning data survives a backup, and older journals gain it", () => {
  const j = c.emptyJournal(); j.learn.items["s-cells-0"] = { box: 2, due: "2027-01-09", right: 1, seen: 1 }; j.learn.done["s-cells"] = "2027-01-01"; j.learn.decks = [{ id: "d", name: "D", cards: [{ id: "c", front: "f", back: "b" }] }];
  assert.deepEqual(c.restore(JSON.parse(JSON.stringify(j))), j);
  assert.deepEqual(c.restore({ vision: "", days: {} }).learn, c.emptyJournal().learn);
});
test("time in words", () => assert.deepEqual([s.hours(0), s.hours(45), s.hours(120), s.hours(200)], ["0 min", "45 min", "2 h", "3 h 20 min"]));
