import test from "node:test";
import assert from "node:assert/strict";
import { SUBJECTS } from "../docs/lessons.js";
import * as c from "../docs/core.js";
import * as s from "../docs/study.js";

const LANGUAGES = SUBJECTS.filter((x) => x.lang);
test("each language has its 100 words in full, with nothing repeated", () => {
  assert.deepEqual(LANGUAGES.map((x) => x.id), ["french", "spanish"]);
  for (const l of LANGUAGES) {
    const units = l.units.filter((u) => u.top), words = units.flatMap((u) => u.words);
    assert.equal(units.length, 10); assert.equal(words.length, 100); assert.equal(new Set(words.map((w) => w[0])).size, 100);
    for (const w of words) { assert.equal(w.length, 4); assert.ok(w.every((t) => t.trim()) && !/["']/.test(w.join("")), w.join()); }
  }
});
test("word questions have four different options, name their language, and never ask you to build a slash", () => {
  const j = c.emptyJournal();
  for (const l of LANGUAGES) for (const u of l.units.filter((x) => x.top)) for (let i = 0; i < 10; i++) for (let k = 0; k < 20; k++) {
    const q = s.build(`${u.id}-${i}`, j, Math.random, (lang) => lang === l.lang);
    assert.ok(!q.tiles); assert.equal(new Set(q.options).size, 4); assert.ok(q.options.includes(q.answer)); assert.equal(q.lang, l.lang); assert.equal(q.from, u.title);
  }
});
test("stories are complete, and each question has three different answers", () => {
  const ids = new Set(s.UNITS.map((u) => u.id));
  for (const l of LANGUAGES) for (const x of l.stories) {
    assert.ok(!ids.has(x.id)); ids.add(x.id); assert.equal(x.lines.length, 8); assert.equal(x.questions.length, 3);
    for (const [a, b] of x.lines) { assert.ok(a && b); assert.equal((a.match(/[«“]/g) ?? []).length, (a.match(/[»”]/g) ?? []).length, a); assert.equal((a.match(/¿/g) ?? []).length, l.lang === "es" ? (a.match(/\?/g) ?? []).length : 0, a); }
    for (const q of x.questions) assert.equal(new Set(q).size, 4);
  }
});
test("stories come in order, and only from languages you chose", () => {
  const j = c.emptyJournal(); assert.ok(!j.learn.subjects.includes("spanish")); assert.equal(s.nextStory(j).story.id, "fs-1");
  j.learn.done["fs-1"] = "2027-01-01"; assert.equal(s.nextStory(j).story.id, "fs-2");
  j.learn.subjects = ["spanish"]; assert.equal(s.nextStory(j).story.id, "es-1");
  j.learn.subjects = ["maths"]; assert.equal(s.nextStory(j), null);
});
test("known words count after two right answers, and listening survives a backup", () => {
  const j = c.emptyJournal(), fr = LANGUAGES[0]; j.learn.items = { "fw-1-0": { box: 2, due: "2027-01-05" }, "fw-1-1": { box: 1, due: "2027-01-03" }, "f-hello-0": { box: 4, due: "2027-01-20" } };
  assert.equal(s.wordsKnown(j, fr), 1);
  j.days["2027-01-02"] = { ...c.emptyDay(), listened: 20 }; j.learn.subjects.push("spanish");
  const k = c.restore(JSON.parse(JSON.stringify(j))); assert.equal(k.days["2027-01-02"].listened, 20); assert.ok(k.learn.subjects.includes("spanish")); assert.equal(k.learn.items["fw-1-0"].box, 2);
});
