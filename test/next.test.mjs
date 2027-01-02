import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyJournal, emptyDay, restore } from "../docs/core.js";
import { nextUp, isEvening, leftToday, daySoFar } from "../docs/next.js";
import { stepCounter, readSteps, readWeather, readScreenTime, advice, shortcut, message } from "../docs/phone.js";
import { SHORTCUTS } from "../docs/help.js";

const KEY = "2026-12-30", TOMORROW = "2026-12-31"; // a Wednesday
const at = (h, m = 0) => new Date(2026, 11, 30, h, m);
const journal = (d = {}, more = {}) => ({ ...emptyJournal(), routine: ["water", "bed"], ...more, days: { [KEY]: { ...emptyDay(), ...d } } });

test("suggests the session, routine, priority, focus, then the smaller things", () => {
  assert.equal(nextUp(journal(), at(7)).id, "session");
  assert.equal(nextUp(journal({ done: true }), at(7)).id, "routine");
  assert.match(nextUp(journal({ done: true, routine: ["water"] }), at(7)).title, /bed/);
  assert.equal(nextUp(journal({ done: true }), at(13)).id, "priority", "the morning routine is not pushed after noon");
  assert.equal(nextUp(journal({ done: true, priority: "Essay" }), at(13)).title, "Essay");
  const j = journal({ done: true, priority: "Essay", priorityDone: true });
  assert.equal(nextUp(j, at(13)).id, "story");
  j.days[KEY].listened = 2;
  assert.equal(nextUp(j, at(13)).id, "clear");
  j.loops.push({ id: "a", text: "Car", state: "open", step: "" });
  assert.equal(nextUp(j, at(13)).id, "loops");
  j.learn.items = { "f-hello-0": { box: 1, due: KEY } };
  assert.equal(nextUp(j, at(13)).id, "review");
});

test("offers this week's action as today's priority", () => {
  const j = journal({ done: true });
  j.weeks["2026-12-28"] = { text: "Book a tutor", done: false, wins: "", learned: "" };
  assert.match(nextUp(j, at(13)).detail, /Book a tutor/);
});

test("asks for a weekly review only at the weekend", () => {
  const j = { ...emptyJournal(), routine: [] };
  j.days["2027-01-02"] = { ...emptyDay(), done: true, priority: "x", priorityDone: true };
  assert.equal(nextUp(j, new Date(2027, 0, 2, 13)).id, "weekly");
});

test("the evening takes over at 6 and lasts until the new day", () => {
  assert.equal(isEvening(at(17, 59), 240), false);
  assert.equal(isEvening(at(18), 240), true);
  assert.equal(isEvening(at(3), 240), true);
  assert.equal(isEvening(at(4), 240), false);
  const j = journal();
  assert.equal(nextUp(j, at(20)).id, "evening");
  j.days[KEY].good = "Walk";
  assert.equal(nextUp(j, at(20)).detail, "Choose tomorrow’s priority");
  j.days[TOMORROW] = { ...emptyDay(), priority: "Call Sam" };
  assert.equal(nextUp(j, at(20)).id, "wind");
});

test("counts what is left and sums up the day", () => {
  const j = journal({ priority: "Essay", routine: ["water"], habits: ["h"] }, { habits: [{ id: "h", name: "Walk" }, { id: "i", name: "Read" }] });
  assert.equal(leftToday(j, at(9)), 4);
  assert.equal(leftToday(journal({ done: true, routine: ["water", "bed"] }), at(9)), 0);
  assert.deepEqual(daySoFar(journal(), at(20)), []);
  assert.deepEqual(daySoFar(journal({ done: true, routine: ["water"], focus: 25, steps: 5432, answered: 1 }), at(20)), ["Morning session", "1 routine step", "25 min of focus", "1 question", `${(5432).toLocaleString()} steps`]);
});

const walk = (hz, seconds, push) => { const c = stepCounter(); let n = 0; for (let t = 0; t < seconds * 1000; t += 1000 / 60) n = c(.3, push * Math.sin(2 * Math.PI * hz * t / 1000), 9.81 + push * Math.sin(2 * Math.PI * hz * t / 1000), t); return n; };
test("counts walking, and not a phone lying still or being picked up", () => {
  for (const hz of [1.4, 1.8, 2.3]) { const n = walk(hz, 20, 3); assert.ok(Math.abs(n - hz * 20) <= 3, `${hz} Hz gave ${n}`); }
  assert.equal(walk(2, 20, .3), 0);
  const c = stepCounter();
  let n = 0;
  for (let t = 0; t < 3000; t += 16) n = c(0, 0, t > 1000 && t < 1200 ? 16 : 9.81, t);
  assert.equal(n, 0);
});

test("reads a step count, and nothing else", () => {
  assert.equal(readSteps("5,432 count"), 5432);
  assert.equal(readSteps("5432.0"), 5432);
  assert.equal(readSteps(" 812 "), 812);
  for (const bad of ["", "hello", "https://x.com/123", "12 May", "-4", "9999999"]) assert.equal(readSteps(bad), 0, bad);
});

const raw = (c, d) => ({ current: { temperature_2m: 16.4, weather_code: 61, ...c }, daily: { temperature_2m_max: [17.6], temperature_2m_min: [9.2], precipitation_probability_max: [70], uv_index_max: [5.6], sunrise: ["2026-12-30T05:59"], sunset: ["2026-12-30T20:44"], ...d } });
test("reads the weather and says what to take", () => {
  const w = readWeather(raw());
  assert.deepEqual(w, { now: 16, high: 18, low: 9, sky: "Rain", rain: 70, uv: 6, sunrise: "05:59", sunset: "20:44" });
  assert.equal(advice(w), "Take a jacket, an umbrella and sunscreen.");
  assert.equal(advice({ ...w, high: 25, rain: 0, uv: 2 }), "Nothing extra to take.");
  assert.equal(advice({ ...w, high: 25, rain: 0, uv: 3 }), "Take sunscreen.");
  assert.throws(() => readWeather(raw({ temperature_2m: null })));
  assert.throws(() => readWeather({}));
});

test("links are encoded, and shortcut names match their instructions", () => {
  assert.equal(shortcut("Dawnkeep Remind", "Call Sam & Jo"), "shortcuts://run-shortcut?name=Dawnkeep%20Remind&input=text&text=Call%20Sam%20%26%20Jo");
  assert.equal(shortcut("Dawnkeep Unlock"), "shortcuts://run-shortcut?name=Dawnkeep%20Unlock");
  assert.match(message("Hi there"), /^sms:&body=Hi%20there$/);
  for (const s of SHORTCUTS) assert.ok(s.steps.at(-1).endsWith(s.name), s.id);
});

test("old journals gain the new fields and bad ones are cleaned", () => {
  const j = restore({ vision: "x", days: { [KEY]: { done: true, steps: "lots" } }, settings: { shortcuts: ["timer", 4], badge: "yes" } });
  assert.equal(j.days[KEY].steps, 0);
  assert.deepEqual(j.settings.shortcuts, ["timer"]);
  assert.equal(j.settings.badge, false);
});

test("reads screen time from the shortcut, a report or a typed total", () => {
  const r = readScreenTime("Messages (14m)\nYouTube (1h 12m)\nactivitywatch.net (2m)\nInCallService (6m)\n\u200eSafari\u200e (45s)\nEyeReliefUI (3m)\nYouTube (8m)\ncom.slickdeals.mobile (5m)");
  assert.deepEqual(r, { total: 106, apps: [["YouTube", 80], ["Messages", 14], ["Phone", 6], ["mobile", 5], ["Safari", 1]] });
  assert.deepEqual(readScreenTime("Messages (14 min)Podcasts (1 hr, 2 min)"), { total: 76, apps: [["Podcasts", 62], ["Messages", 14]] });
  assert.deepEqual(readScreenTime("3h 42m"), { total: 222, apps: [] });
  assert.deepEqual(readScreenTime("Yesterday\n3h 42m\nMOST USED\nInstagram\n1h 2m\nMaps\n9m"), { total: 222, apps: [] });
  assert.equal(readScreenTime("A (20h)\nB (20h)").total, 1440);
  for (const bad of ["", "hello", "5432", "I am (very) tired", "12 May", "example.com (20m)", "0m"]) assert.equal(readScreenTime(bad), null, bad);
});
test("app names survive a backup, and bad ones are dropped", () => {
  const j = restore({ vision: "x", days: { [KEY]: { screen: 80, apps: [["YouTube", 80], ["", 3], ["X"], "no", ["Y", 9999]] } } });
  assert.deepEqual(j.days[KEY].apps, [["YouTube", 80]]);
});
