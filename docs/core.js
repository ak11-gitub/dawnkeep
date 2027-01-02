// Day, streak and writing logic. No DOM, so `node --test` can check it.
import { STARTER } from "./routine.js";

export const QUESTIONS = [
  { prompt: "What matters most to you?", hint: "People, principles, anything you would protect.", lead: "This is what matters most to me." },
  { prompt: "How do you want your days to feel?", hint: "Describe an ordinary Tuesday a year from now.", lead: "This is how I live." },
  { prompt: "What do you want to make or build?", hint: "Work, a home, a body, a body of work.", lead: "This is what I am building." },
  { prompt: "How do you want people to know you?", hint: "What would they say when you leave the room?", lead: "This is how people know me." },
  { prompt: "What will be true a year from today?", hint: "One goal. Be specific enough to check.", lead: "A year from now, this is true." },
];

export const PACKS = [
  { id: "confidence", title: "Confidence", lines: ["I trust the work I have already put in.", "I can be nervous and still go first.", "I say what I mean, plainly and kindly.", "I don’t need to be certain to begin."] },
  { id: "focus", title: "Focus", lines: ["I know what matters today, and I start there.", "I finish one thing before I open another.", "My attention is mine to give.", "I can leave the small stuff for later."] },
  { id: "body", title: "Strength", lines: ["I move today because my body is worth looking after.", "Showing up counts, even on the slow days.", "I rest on purpose, and I come back.", "I am building this for the long run."] },
  { id: "money", title: "Money", lines: ["I make money by being useful.", "I look at my numbers without flinching.", "I choose the patient option.", "I know what enough looks like."] },
  { id: "people", title: "People", lines: ["I listen before I answer.", "I say thank you out loud.", "I am fully here with the people I love.", "I can hold a boundary and stay kind."] },
  { id: "patience", title: "Patience", lines: ["Good things are allowed to take time.", "I respond. I don’t react.", "One hard hour is not a hard life.", "I can start again at any point today."] },
  { id: "courage", title: "Courage", lines: ["I have the conversation I have been avoiding.", "I would rather try than wonder.", "I can be wrong and recover.", "I ask for what I need."] },
  { id: "calm", title: "Calm", lines: ["I do one thing, then the next thing.", "Not everything that arrives needs an answer now.", "I can put this down for a while.", "I am allowed to be still."] },
];

export const MOODS = ["Rough", "Low", "Okay", "Good", "Great"];

/** Seconds for each phase. */
export const BREATHS = [
  { id: "free", title: "Your own pace", about: "No guide, just the timer.", phases: null },
  { id: "even", title: "Even", about: "In 5, out 5. Steady and simple.", phases: [["Breathe in", 5], ["Breathe out", 5]] },
  { id: "long", title: "Long exhale", about: "In 4, out 6. Good for settling.", phases: [["Breathe in", 4], ["Breathe out", 6]] },
  { id: "box", title: "Box", about: "In 4, hold 4, out 4, hold 4.", phases: [["Breathe in", 4], ["Hold", 4], ["Breathe out", 4], ["Hold", 4]] },
  { id: "478", title: "4-7-8", about: "In 4, hold 7, out 8. Best sitting down.", phases: [["Breathe in", 4], ["Hold", 7], ["Breathe out", 8]] },
];

export const SOUNDS = [["none", "Silence"], ["rain", "Rain"], ["waves", "Waves"], ["stream", "Stream"], ["wind", "Wind"], ["night", "Night crickets"], ["fire", "Campfire"],
  ["bowls", "Singing bowls"], ["drone", "Low hum"], ["pink", "Pink noise"], ["brown", "Brown noise"]];

/** What you watch while you breathe. */
export const SCENES = [["sun", "Sun"], ["ripples", "Ripples"], ["tide", "Tide"], ["stars", "Stars"]];
export const SUBJECT_IDS = ["french", "spanish", "maths", "science", "english", "legal", "skills"];

export const emptyDay = () => ({ gratitude: "", mood: 0, good: "", reflection: "", priority: "", priorityDone: false, habits: [], seconds: 0, done: false,
  answered: 0, correct: 0, focus: 0, screen: 0, apps: [], listened: 0, steps: 0, routine: [] });

export const emptyJournal = () => ({
  version: 3,
  answers: QUESTIONS.map(() => ""),
  vision: "",
  onboarded: false,
  packs: [],
  ownLines: "",
  habits: [],
  goal: { text: "", by: "" },
  routine: [...STARTER],
  loops: [],
  notes: [],
  learn: { subjects: SUBJECT_IDS.filter((id) => id !== "spanish"), items: {}, done: {}, decks: [] },
  days: {},
  weeks: {},
  lastBackup: "",
  settings: {
    startMinute: 240, minutes: 5, unlock: false, rest: true,
    steps: { gratitude: true, vision: true, still: true, learn: true },
    breath: "free", sound: "none", bell: 0, rate: 90, voice: "",
    scene: "sun", effects: true, toured: false, checklist: true, lockStep: 0, badge: false, shortcuts: [],
  },
});

const pad = (n) => String(n).padStart(2, "0");
const format = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The day starts at startMinute (4:00 by default), so 1 a.m. still belongs to yesterday. */
export function dayStart(now, startMinute) {
  const early = now.getHours() * 60 + now.getMinutes() < startMinute;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (early ? 1 : 0));
}

export const dayKey = (now, startMinute) => format(dayStart(now, startMinute));

export function recentDays(count, now, startMinute) {
  const t = dayStart(now, startMinute);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(t.getFullYear(), t.getMonth(), t.getDate() - (count - 1 - i));
    return { date, key: format(date) };
  });
}

export const nextKey = (now, startMinute) => {
  const d = dayStart(now, startMinute);
  return format(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
};

/** Local noon, so clock changes can never move it to another date. */
export const fromKey = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d, 12); };

/**
 * Consecutive finished days. Today being unfinished does not break the run.
 * With `rest`, one missed day in any seven is bridged but not counted.
 */
export function streak(days, now, startMinute, rest = false) {
  const t = dayStart(now, startMinute);
  const done = (back) => Boolean(days[format(new Date(t.getFullYear(), t.getMonth(), t.getDate() - back))]?.done);
  let i = done(0) ? 0 : 1, n = 0, lastRest = -7;
  for (;; i++) {
    if (done(i)) n++;
    else if (rest && i - lastRest >= 7 && done(i + 1)) lastRest = i;
    else return n;
  }
}

export function stats(journal, now) {
  const { startMinute, rest } = journal.settings;
  const today = dayKey(now, startMinute);
  const past = Object.entries(journal.days).filter(([k]) => k <= today);
  const finished = past.filter(([, d]) => d.done);
  const mean = (list) => (list.length ? list.reduce((a, d) => a + d.mood, 0) / list.length : 0);
  const rated = past.map(([, d]) => d).filter((d) => d.mood);
  const withRitual = rated.filter((d) => d.done), without = rated.filter((d) => !d.done);
  return {
    run: streak(journal.days, now, startMinute, rest),
    best: finished.reduce((best, [k]) => Math.max(best, streak(journal.days, fromKey(k), 0, rest)), 0),
    mornings: finished.length,
    minutes: Math.round(past.reduce((a, [, d]) => a + d.seconds, 0) / 60),
    // Says nothing until there is enough on both sides to be worth reading.
    moodGap: withRitual.length >= 5 && without.length >= 5 ? { with: mean(withRitual), without: mean(without) } : null,
  };
}

/** Weeks of a month, Monday first; null pads the ends. */
export function monthGrid(year, month) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => format(new Date(year, month, i + 1)))];
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Where a breathing pattern is after `t` seconds. `size` runs from 0 (empty) to 1 (full). */
export function breathAt(phases, t) {
  const cycle = phases.reduce((a, [, s]) => a + s, 0);
  let left = t % cycle, size = 0;
  for (const [label, seconds] of phases) {
    const end = label === "Breathe in" ? 1 : label === "Breathe out" ? 0 : size;
    if (left < seconds) return { label, count: Math.ceil(seconds - left), size: size + (end - size) * (left / seconds) };
    left -= seconds;
    size = end;
  }
  return { label: phases[0][0], count: phases[0][1], size: 0 };
}

const hasWords = (d) => Boolean(d.gratitude || d.good || d.reflection || d.priority || d.mood);

export function entries(journal, now, query = "") {
  const today = dayKey(now, journal.settings.startMinute), q = query.trim().toLowerCase();
  return Object.entries(journal.days)
    .filter(([k, d]) => k <= today && hasWords(d))
    .filter(([, d]) => !q || [d.gratitude, d.good, d.reflection, d.priority].some((t) => t.toLowerCase().includes(q)))
    .sort(([a], [b]) => (a < b ? 1 : -1));
}

/** A copy a person can read, for keeping or printing. */
export function toText(journal, now) {
  const out = ["DAWNKEEP", "", "My vision", "", journal.vision, ""];
  for (const [k, d] of entries(journal, now)) {
    out.push(k + (d.done ? "  (morning done)" : ""));
    if (d.mood) out.push(`Mood: ${MOODS[d.mood - 1]}`);
    if (d.priority) out.push(`Priority: ${d.priority}${d.priorityDone ? " (done)" : ""}`);
    if (d.gratitude) out.push(`Grateful for: ${d.gratitude}`);
    if (d.good) out.push(`Went well: ${d.good}`);
    if (d.reflection) out.push(`Reflection: ${d.reflection}`);
    out.push("");
  }
  for (const n of journal.notes) if (n.kind === "thought" || n.read) out.push(n.date, n.title, n.text, "");
  return out.join("\n");
}

export const daysUntil = (key, now) => Math.max(0, Math.round((fromKey(key) - new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)) / 864e5));

/** Monday of the current week. */
export function weekKey(now, startMinute) {
  const d = dayStart(now, startMinute);
  return format(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
}

export const nextWeekKey = (key) => { const d = fromKey(key); return format(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)); };

/** Dictation often arrives without a capital or a full stop. */
export function tidy(raw) {
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text) return "";
  const capped = text[0].toUpperCase() + text.slice(1);
  return /[.!?…"”]$/.test(capped) ? capped : capped + ".";
}

export const compose = (answers) =>
  QUESTIONS.map((q, i) => { const t = tidy(answers[i] ?? ""); return t && `${q.lead} ${t}`; }).filter(Boolean).join("\n\n");

/** Paragraphs of sentences, so speech can be paused and resumed cleanly. */
export function script(journal) {
  const extra = PACKS.filter((p) => journal.packs.includes(p.id)).flatMap((p) => p.lines);
  return [...journal.vision.split(/\n+/), ...journal.ownLines.split(/\n+/), ...extra].map((p) => p.trim()).filter(Boolean)
    .map((p) => (p.match(/[^.!?…]+[.!?…]*["”]?\s*|[.!?…]+/g) ?? [p]).map((s) => s.trim()).filter(Boolean));
}

function restoreLearn(value, base, { isObject, text, int }, version) {
  if (!isObject(value)) return base;
  const date = /^\d{4}-\d\d-\d\d$/;
  return {
    subjects: Array.isArray(value.subjects) ? SUBJECT_IDS.filter((id) => value.subjects.includes(id) || (id === "french" && !(version >= 3))) : base.subjects,
    items: Object.fromEntries(Object.entries(isObject(value.items) ? value.items : {}).filter(([, i]) => isObject(i) && date.test(i.due))
      .map(([id, i]) => [id, { box: int(i.box, 0, 6, 1), due: i.due }])),
    done: Object.fromEntries(Object.entries(isObject(value.done) ? value.done : {}).filter(([, d]) => date.test(d))),
    decks: (Array.isArray(value.decks) ? value.decks : []).filter((d) => isObject(d) && text(d.id) && text(d.name) && Array.isArray(d.cards)).map((d) => ({
      id: d.id, name: d.name, cards: d.cards.filter((c) => isObject(c) && text(c.id) && text(c.front) && text(c.back)).map(({ id, front, back }) => ({ id, front, back })) })),
  };
}

/** Accepts a saved journal or backup from any version; fills anything missing. */
export function restore(value) {
  const base = emptyJournal();
  const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  if (!isObject(value) || typeof value.vision !== "string" || !isObject(value.days)) throw new Error("This isn't a Dawnkeep backup.");
  const s = isObject(value.settings) ? value.settings : {};
  const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
  const text = (v) => (typeof v === "string" ? v : "");
  const oneOf = (v, list, d) => (list.includes(v) ? v : d);
  const dated = (o) => Object.entries(isObject(o) ? o : {}).filter(([k, v]) => /^\d{4}-\d\d-\d\d$/.test(k) && isObject(v));
  const steps = Object.fromEntries(Object.keys(base.settings.steps).map((k) => [k, s.steps?.[k] !== false]));
  return {
    ...base,
    answers: base.answers.map((_, i) => text(value.answers?.[i])),
    vision: value.vision,
    onboarded: value.onboarded === true,
    packs: PACKS.map((p) => p.id).filter((id) => Array.isArray(value.packs) && value.packs.includes(id)),
    ownLines: text(value.ownLines),
    habits: (Array.isArray(value.habits) ? value.habits : []).filter((h) => isObject(h) && text(h.id) && text(h.name)).map(({ id, name }) => ({ id, name })),
    days: Object.fromEntries(dated(value.days).map(([k, d]) => [k, {
      gratitude: text(d.gratitude), mood: int(d.mood, 0, 5, 0), good: text(d.good), reflection: text(d.reflection),
      priority: text(d.priority), priorityDone: d.priorityDone === true,
      habits: (Array.isArray(d.habits) ? d.habits : []).filter((h) => typeof h === "string"),
      seconds: int(d.seconds, 0, 86400, 0), done: d.done === true,
      answered: int(d.answered, 0, 99999, 0), correct: int(d.correct, 0, 99999, 0), focus: int(d.focus, 0, 1440, 0), screen: int(d.screen, 0, 1440, 0), apps: (Array.isArray(d.apps) ? d.apps : []).filter((a) => Array.isArray(a) && text(a[0]) && int(a[1], 1, 1440, 0)).slice(0, 8).map(([name, m]) => [name, m]), listened: int(d.listened, 0, 1440, 0), steps: int(d.steps, 0, 200000, 0),
      routine: (Array.isArray(d.routine) ? d.routine : []).filter((x) => typeof x === "string"),
    }])),
    weeks: Object.fromEntries(dated(value.weeks).map(([k, w]) => [k, { text: text(w.text), done: w.done === true, wins: text(w.wins), learned: text(w.learned) }])),
    // Before version 3 the goal was only the last of the five answers.
    goal: isObject(value.goal) ? { text: text(value.goal.text), by: /^\d{4}-\d\d-\d\d$/.test(value.goal.by) ? value.goal.by : "" } : { text: tidy(text(value.answers?.[4])), by: "" },
    routine: Array.isArray(value.routine) ? value.routine.filter((x) => typeof x === "string") : base.routine,
    loops: (Array.isArray(value.loops) ? value.loops : []).filter((l) => isObject(l) && text(l.id) && text(l.text))
      .map((l) => ({ id: l.id, text: l.text, state: ["open", "step", "gone"].includes(l.state) ? l.state : "open", step: text(l.step) })),
    notes: (Array.isArray(value.notes) ? value.notes : []).filter((n) => isObject(n) && text(n.id) && ["thought", "letter"].includes(n.kind))
      .map((n) => ({ id: n.id, kind: n.kind, date: text(n.date), title: text(n.title), text: text(n.text), opens: text(n.opens), read: n.read === true })),
    learn: restoreLearn(value.learn, base.learn, { isObject, text, int }, value.version),
    lastBackup: text(value.lastBackup),
    settings: {
      startMinute: int(s.startMinute, 0, 1439, 240), minutes: int(s.minutes, 1, 60, 5), unlock: s.unlock === true, rest: s.rest !== false,
      steps: Object.values(steps).some(Boolean) ? steps : base.settings.steps,
      breath: oneOf(s.breath, BREATHS.map((b) => b.id), "free"), sound: oneOf(s.sound, SOUNDS.map(([id]) => id), "none"),
      bell: oneOf(s.bell, [0, 1, 2, 5, 10], 0), rate: oneOf(s.rate, [75, 90, 100, 115], 90), voice: text(s.voice),
      scene: oneOf(s.scene, SCENES.map(([id]) => id), "sun"), effects: s.effects !== false, toured: s.toured === true, checklist: s.checklist !== false, lockStep: int(s.lockStep, 0, 20, 0),
      badge: s.badge === true, shortcuts: (Array.isArray(s.shortcuts) ? s.shortcuts : []).filter((x) => typeof x === "string"),
    },
  };
}
