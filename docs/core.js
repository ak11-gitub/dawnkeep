// Day, streak and writing logic. No DOM, so `node --test` can check it.

export const QUESTIONS = [
  { prompt: "What matters most to you?", hint: "People, principles, anything you would protect.", lead: "This is what matters most to me." },
  { prompt: "How do you want your days to feel?", hint: "Describe an ordinary Tuesday a year from now.", lead: "This is how I live." },
  { prompt: "What do you want to make or build?", hint: "Work, a home, a body, a body of work.", lead: "This is what I am building." },
  { prompt: "How do you want people to know you?", hint: "What would they say when you leave the room?", lead: "This is how people know me." },
  { prompt: "What will be true a year from today?", hint: "One goal. Be specific enough to check.", lead: "A year from now, this is true." },
];

export const PACKS = [
  { id: "confidence", title: "Confidence", lines: ["I trust the work I have already put in.", "I can be nervous and still go first.", "I say what I mean, plainly and kindly."] },
  { id: "body", title: "Strength", lines: ["I move today because my body is worth looking after.", "Showing up counts, even on the slow days.", "I rest on purpose, and I come back."] },
  { id: "money", title: "Money", lines: ["I make money by being useful.", "I look at my numbers without flinching.", "I choose the patient option."] },
  { id: "calm", title: "Calm", lines: ["I do one thing, then the next thing.", "Not everything that arrives needs an answer now.", "I can put this down for a while."] },
];

export const emptyJournal = () => ({
  version: 1,
  answers: QUESTIONS.map(() => ""),
  vision: "",
  onboarded: false,
  packs: [],
  days: {},
  weeks: {},
  settings: { startMinute: 240, minutes: 5, unlock: false },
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

/** Consecutive finished days. Today being unfinished does not break the run. */
export function streak(days, now, startMinute) {
  let d = dayStart(now, startMinute);
  const back = () => { d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1); };
  if (!days[format(d)]?.done) back();
  let n = 0;
  while (days[format(d)]?.done) { n++; back(); }
  return n;
}

/** Monday of the current week. */
export function weekKey(now, startMinute) {
  const d = dayStart(now, startMinute);
  return format(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
}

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
  return [...journal.vision.split(/\n+/), ...extra].map((p) => p.trim()).filter(Boolean)
    .map((p) => (p.match(/[^.!?…]+[.!?…]*["”]?\s*|[.!?…]+/g) ?? [p]).map((s) => s.trim()).filter(Boolean));
}

/** Accepts a backup only if it looks like one; fills anything missing. */
export function restore(value) {
  const base = emptyJournal();
  const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  if (!isObject(value) || typeof value.vision !== "string" || !isObject(value.days)) throw new Error("This isn't a Dawnkeep backup.");
  const s = isObject(value.settings) ? value.settings : {};
  const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
  return {
    ...base,
    answers: base.answers.map((_, i) => (typeof value.answers?.[i] === "string" ? value.answers[i] : "")),
    vision: value.vision,
    onboarded: value.onboarded === true,
    packs: PACKS.map((p) => p.id).filter((id) => Array.isArray(value.packs) && value.packs.includes(id)),
    days: Object.fromEntries(Object.entries(value.days).filter(([, d]) => isObject(d)).map(([k, d]) => [k, {
      gratitude: String(d.gratitude ?? ""), reflection: String(d.reflection ?? ""), seconds: int(d.seconds, 0, 86400, 0), done: d.done === true,
    }])),
    weeks: Object.fromEntries(Object.entries(isObject(value.weeks) ? value.weeks : {}).filter(([, w]) => isObject(w))
      .map(([k, w]) => [k, { text: String(w.text ?? ""), done: w.done === true }])),
    settings: { startMinute: int(s.startMinute, 0, 1439, 240), minutes: int(s.minutes, 1, 60, 5), unlock: s.unlock === true },
  };
}
