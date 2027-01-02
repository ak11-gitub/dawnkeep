// What to practise and when. Items come back after longer gaps each time you get them right.
import { SUBJECTS } from "./lessons.js";
import { dayKey, fromKey } from "./core.js";

const GAPS = [0, 1, 3, 7, 14, 30, 60];
const LESSON_MINUTES = 5;
export const UNITS = SUBJECTS.flatMap((s) => s.units.map((u) => ({ ...u, subject: s })));

/** Every practisable thing in a unit. A maths skill is one item: it returns with new numbers. */
const itemsIn = (unit) => (unit.make ? [unit.id] : (unit.words ?? unit.questions).map((_, i) => `${unit.id}-${i}`));

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Turns an id into something to show, or null if its lesson or card no longer exists. */
export function build(id, journal, random = Math.random, heard = () => false) {
  if (id.startsWith("deck:")) {
    const [, deckID, cardId] = id.split(":"), deck = journal.learn.decks.find((d) => d.id === deckID), card = deck?.cards.find((c) => c.id === cardId);
    return card ? { id, from: deck.name, prompt: card.front, answer: card.back } : null;
  }
  const unit = UNITS.find((u) => id === u.id || id.startsWith(`${u.id}-`));
  if (!unit) return null;
  if (unit.make) { const { q, a, wrong, why } = unit.make(random); return { id, from: unit.title, prompt: q, answer: a, options: shuffle([a, ...wrong], random), why }; }
  if (unit.words) return phrase(id, unit, random, heard(unit.lang));
  const row = unit.questions[Number(id.slice(unit.id.length + 1))];
  if (!row) return null;
  const [prompt, answer, ...rest] = row;
  return { id, from: unit.title, prompt, answer, options: shuffle([answer, ...rest.slice(0, 3)], random), why: rest[3] };
}

/** The words of a phrase, without the punctuation around them. */
export const words = (text) => text.split(" ").map((w) => w.replace(/[?!,.]/g, "")).filter(Boolean);

/** One of four exercises, so the same phrase is read, heard, recalled and put together. */
function phrase(id, unit, random, audio) {
  const at = Number(id.slice(unit.id.length + 1)), row = unit.words[at];
  if (!row) return null;
  const [fr, en, example, meaning] = row, others = shuffle(unit.words.filter((_, i) => i !== at), random), long = !example && words(fr).length >= 3;
  const kinds = ["read", "recall", ...(audio ? ["listen"] : []), ...(long ? ["build", "build"] : [])], kind = kinds[Math.floor(random() * kinds.length)];
  const base = { id, from: unit.title, lang: unit.lang, say: fr, why: example ? `${fr} = ${en}. ${example} (${meaning})` : `${fr} = ${en}` };
  if (kind === "build") return { ...base, prompt: `Say it in ${unit.subject.title}: ${en}`, answer: words(fr).join(" "), tiles: shuffle([...words(fr), ...words(others[0][0]).slice(0, 2)], random) };
  const pick = (n) => others.slice(0, 3).map((o) => o[n]);
  if (kind === "recall") return { ...base, prompt: `How do you say “${en}”?`, answer: fr, options: shuffle([fr, ...pick(0)], random) };
  return { ...base, prompt: kind === "listen" ? "What do you hear?" : fr, heard: kind === "listen", answer: en, options: shuffle([en, ...pick(1)], random) };
}

/** Right moves an item to a longer gap. Wrong brings it back tomorrow. */
export function grade(item, right, now, startMinute) {
  const box = right ? Math.min((item?.box ?? 0) + 1, GAPS.length - 1) : 1;
  const due = fromKey(dayKey(now, startMinute));
  due.setDate(due.getDate() + GAPS[box]);
  return { box, due: dayKey(due, 0) };
}

/** The next story you haven’t finished, from the languages you’re learning. */
export function nextStory(journal) {
  const open = SUBJECTS.filter((s) => s.stories && journal.learn.subjects.includes(s.id)).map((s) => [s, s.stories.find((x) => !journal.learn.done[x.id])]).filter(([, x]) => x);
  return open[0] ? { subject: open[0][0], story: open[0][1] } : null;
}

/** Words answered right at least twice, out of the most-used 100. */
export const wordsKnown = (journal, subject) => subject.units.filter((u) => u.top).flatMap(itemsIn).filter((id) => journal.learn.items[id]?.box >= 2).length;

const live = (journal, id) => {
  if (id.startsWith("deck:")) return build(id, journal) !== null;
  const unit = UNITS.find((u) => id === u.id || id.startsWith(`${u.id}-`));
  return Boolean(unit) && journal.learn.subjects.includes(unit.subject.id);
};

export function due(journal, now) {
  const today = dayKey(now, journal.settings.startMinute);
  return Object.entries(journal.learn.items).filter(([id, i]) => i.due <= today && live(journal, id)).sort(([, a], [, b]) => (a.due < b.due ? -1 : 1)).map(([id]) => id);
}

/** Lessons not finished yet, one from each chosen subject in turn. */
export function nextUnits(journal) {
  const queues = SUBJECTS.filter((s) => journal.learn.subjects.includes(s.id)).map((s) => s.units.filter((u) => !journal.learn.done[u.id]));
  const out = [];
  for (let i = 0; queues.some((q) => q[i]); i++) for (const q of queues) if (q[i]) out.push(q[i]);
  return out;
}

/** A mixed set: what is due first, then something new. */
export function daily(journal, now, count = 5) {
  const ids = shuffle(due(journal, now).slice(0, count));
  const fresh = nextUnits(journal).map((u) => itemsIn(u).filter((id) => !journal.learn.items[id]));
  for (let i = 0; ids.length < count && fresh.some((q) => q[i]); i++) for (const q of fresh) if (q[i] && ids.length < count) ids.push(q[i]);
  // Everything learned and nothing due: practise the least secure items.
  if (ids.length < count) for (const [id] of Object.entries(journal.learn.items).filter(([id]) => live(journal, id) && !ids.includes(id)).sort(([, a], [, b]) => a.box - b.box)) if (ids.length < count) ids.push(id);
  return ids;
}

/** A set from one subject: reviews first, then the next lesson, then the least secure. */
export function dailyFor(journal, now, subjectID, count) {
  return daily({ ...journal, learn: { ...journal.learn, subjects: [subjectID], decks: [] } }, now, count);
}

export const lessonItems = (unit) => (unit.make ? Array(6).fill(unit.id) : itemsIn(unit));

/** 0 to 1: how firmly a lesson has stuck. Full marks need several right answers over a few weeks. */
export function strength(journal, unit) {
  const ids = itemsIn(unit);
  return ids.reduce((sum, id) => sum + Math.min((journal.learn.items[id]?.box ?? 0) / 4, 1), 0) / ids.length;
}

/** Reads "front = back" lines, or tab-separated text pasted from Quizlet or Anki. */
export function parseCards(text) {
  return text.split(/\r?\n/).map((line) => {
    const mark = ["\t", " = ", " - ", " – ", "="].find((m) => line.includes(m));
    if (!mark) return null;
    const at = line.indexOf(mark), front = line.slice(0, at).trim(), back = line.slice(at + mark.length).trim();
    return front && back ? { front, back } : null;
  }).filter(Boolean);
}

export const lessonsIn = (minutes) => Math.floor(minutes / LESSON_MINUTES);

export function hours(minutes) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
}
