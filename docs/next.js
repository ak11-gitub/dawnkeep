// Joins the parts of the app up: what to do next, and what is left today. No DOM, so it can be tested.
import { dayKey, dayStart, emptyDay, nextKey, weekKey } from "./core.js";
import { due, nextStory } from "./study.js";
import { chosen } from "./routine.js";

/** Late afternoon hands over to the evening at 6, until the next day starts. */
export const isEvening = (now, startMinute) => now.getHours() >= 18 || now.getHours() * 60 + now.getMinutes() < startMinute;

/** The single most useful thing to do now, as { id, title, detail }. */
export function nextUp(j, now) {
  const start = j.settings.startMinute, key = dayKey(now, start), d = { ...emptyDay(), ...j.days[key] };
  const left = chosen(j.routine).filter((a) => !d.routine.includes(a.id));
  const week = j.weeks[weekKey(now, start)], loops = j.loops.filter((l) => l.state === "open").length;
  const reviewed = Boolean(d.good || d.reflection), planned = Boolean(j.days[nextKey(now, start)]?.priority);
  const step = (id, title, detail) => ({ id, title, detail });

  if (isEvening(now, start)) {
    if (!reviewed || !planned) return step("evening", "Look back on today", reviewed ? "Choose tomorrow’s priority" : "A few lines, then tomorrow’s priority");
    return step("wind", "Wind down", "Tomorrow is planned. Slow your breathing, then put your phone away");
  }
  if (!d.done) return step("session", "Start your morning", "Your words first");
  if (now.getHours() < 12 && left.length) return step("routine", left.length === 1 ? left[0].title : `${left.length} things left this morning`, left.length === 1 ? "The last thing in your routine" : `Next: ${left[0].title}`);
  if (!d.priority) return step("priority", "Choose one thing for today", week?.text && !week.done ? `This week’s action: ${week.text}` : "What would make today a good day?");
  if (!d.priorityDone) return step("focus", d.priority, d.focus ? `${d.focus} min so far. Carry on?` : "Today’s priority. Start a focus timer");
  const waiting = due(j, now).length;
  if (waiting) return step("review", waiting === 1 ? "1 question to review" : `${waiting} questions to review`, "Two minutes, before you forget them");
  if ([0, 6].includes(dayStart(now, start).getDay()) && !week?.wins) return step("weekly", "Look back on your week", "Then choose next week’s one action");
  if (loops) return step("loops", loops === 1 ? "1 open loop" : `${loops} open loops`, "Give one a next step, or let it go");
  const next = d.listened ? null : nextStory(j);
  if (next) return step("story", next.story.title, `A two-minute story in ${next.subject.title}`);
  return step("clear", "Nothing left to do", "Enjoy the rest of your day");
}

/** How many things are still to do today: the number on the app’s icon. */
export function leftToday(j, now) {
  const d = { ...emptyDay(), ...j.days[dayKey(now, j.settings.startMinute)] };
  return (d.done ? 0 : 1) + (d.priority && !d.priorityDone ? 1 : 0) + chosen(j.routine).filter((a) => !d.routine.includes(a.id)).length
    + j.habits.filter((x) => !d.habits.includes(x.id)).length;
}

/** What today added up to, for the evening review. Only things that happened. */
export function daySoFar(j, now) {
  const d = { ...emptyDay(), ...j.days[dayKey(now, j.settings.startMinute)] }, plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const routine = chosen(j.routine).filter((a) => d.routine.includes(a.id)).length, habits = j.habits.filter((x) => d.habits.includes(x.id)).length;
  return [d.done && "Morning session", routine && plural(routine, "routine step"), habits && plural(habits, "habit"), d.focus && `${d.focus} min of focus`,
    d.answered && plural(d.answered, "question"), d.listened && `${d.listened} min of listening`, d.steps && `${d.steps.toLocaleString()} steps`].filter(Boolean);
}
