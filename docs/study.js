// What to practise and when. Items come back after longer gaps each time you get them right.
import { SUBJECTS } from "./lessons.js";
import { dayKey, fromKey } from "./core.js";

export const GAPS = [0, 1, 3, 7, 14, 30, 60];
export const LESSON_MINUTES = 5;
export const UNITS = SUBJECTS.flatMap((s) => s.units.map((u) => ({ ...u, subject: s })));

/** Every practisable thing in a unit. A maths skill is one item: it returns with new numbers. */
const itemsIn = (unit) => (unit.make ? [unit.id] : unit.questions.map((_, i) => `${unit.id}-${i}`));
const cardID = (deck, card) => `deck:${deck.id}:${card.id}`;

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Turns an id into something to show, or null if its lesson or card no longer exists. */
export function build(id, journal, random = Math.random) {
  if (id.startsWith("deck:")) {
    const [, deckID, cardId] = id.split(":"), deck = journal.learn.decks.find((d) => d.id === deckID), card = deck?.cards.find((c) => c.id === cardId);
    return card ? { id, from: deck.name, prompt: card.front, answer: card.back } : null;
  }
  const unit = UNITS.find((u) => id === u.id || id.startsWith(`${u.id}-`));
  if (!unit) return null;
  if (unit.make) { const { q, a, wrong, why } = unit.make(random); return { id, from: unit.title, prompt: q, answer: a, options: shuffle([a, ...wrong], random), why }; }
  const row = unit.questions[Number(id.slice(unit.id.length + 1))];
  if (!row) return null;
  const [prompt, answer, ...rest] = row;
  return { id, from: unit.title, prompt, answer, options: shuffle([answer, ...rest.slice(0, 3)], random), why: rest[3] };
}

/** Right moves an item to a longer gap. Wrong brings it back tomorrow. */
export function grade(item, right, now, startMinute) {
  const box = right ? Math.min((item?.box ?? 0) + 1, GAPS.length - 1) : 1;
  const due = fromKey(dayKey(now, startMinute));
  due.setDate(due.getDate() + GAPS[box]);
  return { box, due: dayKey(due, 0), right: (item?.right ?? 0) + (right ? 1 : 0), seen: (item?.seen ?? 0) + 1 };
}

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
