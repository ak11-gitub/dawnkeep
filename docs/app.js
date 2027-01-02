import * as core from "./core.js";
import { h, icon, button, main, section, sheet, explained, list, link, check, select, field, lineForm, choices } from "./ui.js";
import { HELP, GUIDE, TOUR, LOCK, SHORTCUTS, NUDGE } from "./help.js";
import { audioMode, recordedPlayer, spokenPlayer, createSound, cue, speak, speaks, hush } from "./audio.js";
import { createScene, burst } from "./scenes.js";
import { SUBJECTS } from "./lessons.js";
import * as study from "./study.js";
import { saveRecording, loadRecording, deleteRecording, addPhoto, loadPhotos, updatePhoto, deletePhoto, photoURL } from "./recording.js";
import { ACTIVITIES, PRESETS, THINK, chosen, minutesIn } from "./routine.js";
import { nextUp, isEvening, leftToday, daySoFar } from "./next.js";
import * as phone from "./phone.js";

const { QUESTIONS, PACKS, MOODS, BREATHS, SOUNDS, SCENES } = core;
const KEY = "dawnkeep";
const SHORTCUT = "Dawnkeep Unlock";
const app = document.getElementById("app");
const tabs = document.getElementById("tabs");
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

let notice = "";
let journal = load();
let screen = "";
let hasVoice = false;
let step = 0;
let cleanup = () => {};

// ---------- storage ----------

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    return raw ? core.restore(JSON.parse(raw)) : core.emptyJournal();
  } catch {
    // Keep the unreadable copy rather than writing over it.
    try { if (raw) localStorage.setItem(`${KEY}-unreadable-${Date.now()}`, raw); } catch { /* storage unavailable */ }
    notice = "Your saved journal couldn’t be read, so this is a fresh start. The old copy was kept.";
    return core.emptyJournal();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(journal));
  } catch {
    say("This browser isn’t letting Dawnkeep save. Turn off Private Browsing and try again.");
  }
}

const now = () => new Date();
const start = () => journal.settings.startMinute;
const todayKey = () => core.dayKey(now(), start());
const day = (key = todayKey()) => journal.days[key] ?? core.emptyDay();
const setDay = (patch, key = todayKey()) => { journal.days[key] = { ...day(key), ...patch }; save(); };
const set = (patch) => { Object.assign(journal.settings, patch); save(); };

/** Ticks a routine step you did somewhere else in the app. */
const did = (id) => { if (journal.routine.includes(id) && !day().routine.includes(id)) markRoutine(id, true); };
const setPriority = (text) => { setDay({ priority: text, priorityDone: false }); if (text) did("plan"); };
const hasShortcut = (id) => journal.settings.shortcuts.includes(id);

// ---------- screens ----------

function say(message) { notice = message; document.getElementById("notice").textContent = message; }

const TABS = [["today", "Today", () => todayScreen()], ["learn", "Learn", () => learnScreen()], ["vision", "Vision", () => visionScreen()], ["journal", "Journal", () => journalScreen()], ["progress", "Progress", () => progressScreen()]];

const pill = h("span", { class: "pill", "aria-hidden": "true" });
const tabButtons = TABS.map(([id, label, open]) => h("button", { type: "button", onclick: open, "data-tab": id }, icon(id), label));
tabs.append(h("div", {}, pill, tabButtons));

/** `sky` paints the whole screen for the ritual; `tab` shows the tab bar. */
function show(name, { sky = "", tab = "" } = {}, ...children) {
  cleanup();
  cleanup = () => {};
  document.querySelectorAll(".burst").forEach((dot) => dot.remove());
  // Redrawing the same screen should not animate again.
  app.dataset.enter = String(screen !== name);
  const depth = trail.length;
  screen = name;
  follow(name, tab);
  app.dataset.way = tab || trail.length === depth ? "" : trail.length > depth ? "in" : "out";
  if (sky) document.documentElement.dataset.sky = sky; else delete document.documentElement.dataset.sky;
  app.className = name;
  app.replaceChildren(...children.flat(2).filter(Boolean));
  tabs.hidden = !tab;
  if (tab) {
    const at = TABS.findIndex(([id]) => id === tab);
    pill.style.transform = `translateX(${at * 100}%)`;
    tabButtons.forEach((b, i) => { if (i === at) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  }
  scrollTo(0, 0);
  const title = app.querySelector("h1");
  if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  document.getElementById("notice").textContent = notice;
  notice = "";
}

/** Screens that lead to others, so Back can return to wherever you actually came from. */
const HUBS = {
  today: ["Today", () => todayScreen()], learn: ["Learn", () => learnScreen()], vision: ["Vision", () => visionScreen()], journal: ["Journal", () => journalScreen()],
  progress: ["Progress", () => progressScreen()], settings: ["Settings", () => settingsScreen()], guide: ["Guide", () => guideScreen()], routine: ["Routine", () => routineScreen()],
  evening: ["Evening review", () => eveningScreen()], weekly: ["Weekly review", () => weeklyScreen()], loops: ["Open loops", () => loopsScreen()], goal: ["Goal", () => goalScreen()],
  phone: ["Your iPhone", () => phoneScreen()], wind: ["Wind down", () => windScreen()],
  screentime: ["Screen time", () => screenTimeScreen()], decks: ["My cards", () => decksScreen()], subject: [() => lastSubject.title, () => subjectScreen(lastSubject)],
};
let trail = [], guarded = false, lastSubject = null;

/** Remembers the way here. Returning to a screen forgets what came after it. */
function follow(name, tab) {
  const id = name.split(" ")[0];
  if (tab) trail = [id];
  else if (trail.includes(id)) trail.length = trail.indexOf(id) + 1;
  else trail.push(id);
  // Gives the phone's swipe-back gesture something to go back to.
  if (journal.onboarded && trail.length > 1 && !guarded) { history.pushState("dawnkeep", ""); guarded = true; }
}

const cameFrom = () => trail.slice(0, -1).reverse().find((id) => HUBS[id]) ?? "today";
const goBack = () => HUBS[cameFrom()][1]();
addEventListener("popstate", () => {
  guarded = false;
  const box = document.querySelector("dialog");
  if (box) {
    box.close();
    if (trail.length > 1) { history.pushState("dawnkeep", ""); guarded = true; }
  } else if (journal.onboarded && trail.length > 1) goBack();
});

/** Called while a screen is being built, so the label is filled in once the trail is known. */
function back() {
  const label = h("span", {});
  queueMicrotask(() => { const name = HUBS[cameFrom()][0]; label.textContent = typeof name === "function" ? name() : name; });
  return h("nav", {}, h("button", { type: "button", class: "glass", onclick: goBack }, icon("back"), label));
}
const backTo = (to, label) => h("nav", {}, h("button", { type: "button", class: "glass", onclick: to }, icon("back"), label));

// ---------- first run ----------

const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function welcome() { if (standalone) intro(); else landing(); }

/** The website: what people see before Dawnkeep is on their Home Screen. */
function landing() {
  const start = () => (ios ? install() : intro());
  const picture = (name, alt) => h("img", { class: "shot", src: `shots/${name}.jpg`, alt, width: "390", height: "844", loading: name === "today" ? "eager" : "lazy" });
  const part = (title, text, name, alt) => h("section", { class: "feature" }, h("div", {}, h("h2", {}, title), h("p", {}, text)), picture(name, alt));
  show("landing", { sky: "first" },
    h("header", { class: "top" }, h("img", { src: "icon-180.png", alt: "", width: "44", height: "44" }), h("strong", {}, "Dawnkeep"), h("a", { href: "https://github.com/ak11-gitub/dawnkeep" }, "Source code")),
    h("div", { class: "opening" },
      h("div", { class: "stack" }, h("h1", {}, "Own the first hour."), h("p", { class: "lead" }, "A free morning app that comes before all your other apps."),
        main(ios ? "Add it to my iPhone" : "Try it in this browser", start), !ios && h("p", { class: "small" }, "On an iPhone? Open this page in Safari there to install it.")),
      picture("today", "The Today screen, showing the morning session and what to do next")),
    part("Your words, then the world", "Say one good thing, hear your own vision, sit quietly, answer five questions. With the free app Foqos, your other apps stay locked until you’re done.", "ritual", "Breathing with the sun during stillness"),
    part("Works with your iPhone", "Weather and what to take with you. A step counter that gets you out of bed. Timers, Reminders and Health through Apple’s Shortcuts.", "phone", "The Your iPhone screen, with weather, steps and shortcuts"),
    part("Five minutes of something better", `${study.UNITS.length} short lessons in French, Spanish, maths, science, English and legal studies. Questions come back just before you’d forget them.`, "learn", "The Learn screen, with six subjects"),
    h("section", { class: "closing" }, h("h2", {}, "Free, with nothing to sign up for"),
      h("p", {}, "No account, adverts or subscription. Your journal stays on your phone, and the code is open for anyone to check."), main(ios ? "Add it to my iPhone" : "Try it in this browser", start)));
}

function install() {
  show("setup", { sky: "night" },
    h("h1", {}, "Put this on your Home Screen first"),
    h("p", {}, "It then opens like an app, and iOS keeps your words safe. Anything you write in Safari stays in Safari."),
    h("ol", {},
      h("li", {}, "Tap the Share button. It may be behind the ••• button."),
      h("li", {}, "Choose Add to Home Screen."),
      h("li", {}, "Open Dawnkeep from its new icon.")),
    button("Carry on in the browser", question), button("Back", landing));
}

function intro() {
  show("setup", { sky: "night" },
    h("h1", {}, "Your words, before the world’s"),
    h("p", {}, "Answer five questions. Dawnkeep turns them into a short vision that you’ll hear every morning."),
    list(["Five questions, about five minutes", "Each morning: gratitude, your vision, stillness", "Then your apps open"].map((t, i) =>
      h("div", { class: "row" }, h("span", { class: "badge" }, String(i + 1)), h("span", { class: "grow" }, t)))),
    h("p", {}, "To speak instead of type, tap the microphone on your keyboard."),
    main("Start", question),
    h("p", { class: "small" }, "It’s free. Your answers stay on this phone."));
}

function question() {
  const q = QUESTIONS[step];
  const next = main(step === QUESTIONS.length - 1 ? "Write my vision" : "Next", () => {
    step++;
    if (step < QUESTIONS.length) question(); else draft();
  }, { disabled: !core.tidy(journal.answers[step]) });
  show("setup", { sky: step < 2 ? "night" : step < 4 ? "first" : "dawn" },
    h("p", { class: "small" }, `${step + 1} of ${QUESTIONS.length}`),
    h("h1", {}, q.prompt),
    h("p", {}, q.hint),
    field(journal.answers[step], "Your answer", (v) => { journal.answers[step] = v; next.disabled = !core.tidy(v); save(); }, { rows: 4, placeholder: "Say it or type it" }),
    next,
    step > 0 && button("Back", () => { step--; question(); }));
}

function draft() {
  let text = core.compose(journal.answers);
  const keep = main("Keep this", () => {
    journal.vision = text;
    if (!journal.goal.text) journal.goal.text = core.tidy(journal.answers[4]);
    journal.onboarded = true;
    save();
    navigator.storage?.persist?.();
    home();
  });
  show("setup", { sky: "day" },
    h("h1", {}, "Your vision"),
    h("p", {}, "Change anything that doesn’t sound like you."),
    field(text, "Your vision", (v) => { text = v; keep.disabled = !core.tidy(v); }, { rows: 8 }),
    keep,
    button("Back", () => { step = QUESTIONS.length - 1; question(); }));
}

// ---------- today ----------

const unlockLink = (kind = "main") => h("a", { class: kind, href: shortcutURL }, "Open my apps");

/** What the next session contains, so nothing is a surprise. */
function plan() {
  const s = journal.settings;
  const rows = [["gratitude", "One good thing", "gratitude"], ["vision", "Hear your vision", "vision"], ["still", `Be still for ${s.minutes} min`, "still"], ["learn", "Answer 5 questions", "learn"]];
  return h("ol", { class: "plan" }, rows.filter(([key]) => s.steps[key]).map(([, label, name]) => h("li", {}, icon(name), h("span", {}, label))));
}

function checklist() {
  if (!journal.settings.checklist) return null;
  const items = [
    ["Finish your first morning", Object.values(journal.days).some((d) => d.done), beginRitual],
    ["Record your vision in your own voice", hasVoice, visionScreen],
    ["Finish a lesson", Object.keys(journal.learn.done).length > 0, learnScreen],
    ["Add a habit", journal.habits.length > 0, habitsScreen],
    ["Set up the app lock", journal.settings.unlock, lockGuide],
    ["Connect your iPhone", journal.settings.shortcuts.length > 0 || phone.weatherOn(), phoneScreen],
    ["Save a backup", Boolean(journal.lastBackup), backup],
  ];
  const left = items.filter(([, done]) => !done).length;
  if (!left) return null;
  return h("section", { id: "checklist" }, h("div", { class: "between" }, h("h2", {}, "Getting started"),
    button("Hide", () => { set({ checklist: false }); todayScreen(); })),
  h("p", {}, `${items.length - left} of ${items.length} done`),
  h("progress", { max: String(items.length), value: String(items.length - left), "aria-hidden": "true" }),
  list(items.filter(([, done]) => !done).map(([label, , go]) => h("button", { type: "button", class: "row", onclick: go }, h("span", { class: "badge empty" }), h("span", { class: "grow" }, label), icon("next")))));
}

/** What the button on the “next up” card says and does. */
const NEXT = {
  routine: ["Start", () => runRoutine(chosen(journal.routine).filter((a) => !day().routine.includes(a.id)))], priority: ["Choose it", () => prioritySheet()],
  focus: ["Start", () => focusScreen()], review: ["Review", () => practise(study.daily(journal, now()))], weekly: ["Start", () => weeklyScreen()], loops: ["Open", () => loopsScreen()],
  story: ["Listen", () => { const { story, subject } = study.nextStory(journal); storyScreen(story, subject); }],
  evening: ["Start", () => eveningScreen()], wind: ["Wind down", () => windScreen()],
};

function prioritySheet() {
  const box = h("dialog", { class: "sheet", "aria-label": "Today’s priority", onclose: () => box.remove(), onclick: (e) => { if (e.target === box) box.close(); } });
  const week = journal.weeks[core.weekKey(now(), start())], pick = (t) => { setPriority(t); box.close(); todayScreen(); };
  const ideas = [week?.text && !week.done && week.text, ...journal.loops.filter((l) => l.state === "open").map((l) => l.text)].filter(Boolean).slice(0, 4);
  box.append(h("div", {}, h("h2", {}, "What matters most today?"), lineForm("Your one thing", "The one thing that matters", "Set", pick),
    ideas.length > 0 && [h("p", {}, "Or pick something you’ve already written down:"), list(ideas.map((t) => h("button", { type: "button", class: "row", onclick: () => pick(t) }, h("span", { class: "grow" }, t), icon("next"))))],
    button("Not now", () => box.close())));
  document.body.append(box);
  box.showModal();
}

/** Sends a line to Reminders with your shortcut, or offers the share sheet. */
function sendRow(text, small = false) {
  const kind = small ? "quiet" : "row quiet";
  if (hasShortcut("remind")) return h("a", { class: kind, href: phone.shortcut("Dawnkeep Remind", text) }, small ? "Remind me" : "Add to Reminders");
  return phone.canShareText() && button(small ? "Send" : "Send to Notes, Reminders or a person", () => phone.shareText(text), { class: kind });
}

const clockTime = (hhmm) => { const [a, b] = hhmm.split(":").map(Number); return new Date(2027, 0, 1, a, b).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); };

function weatherSheet(w) {
  sheet(`${w.now}° and ${w.sky.toLowerCase()}`, [`Between ${w.low}° and ${w.high}° today, with a ${w.rain}% chance of rain. UV index up to ${w.uv}.`, `Sunrise ${clockTime(w.sunrise)}, sunset ${clockTime(w.sunset)}.`, phone.advice(w)],
    h("p", { class: "small" }, "Weather data by ", h("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener" }, "Open-Meteo.com"), " (CC BY 4.0)"));
}

function todayScreen() {
  const log = day(), wk = core.weekKey(now(), start()), action = journal.weeks[wk]?.text ? journal.weeks[wk] : null;
  const run = core.streak(journal.days, now(), start(), journal.settings.rest);
  const redraw = () => { const y = scrollY; todayScreen(); scrollTo(0, y); };

  const evening = isEvening(now(), start()), next = nextUp(journal, now()), w = phone.weather(), [label, open] = NEXT[next.id] ?? [];
  const hero = h("header", { class: log.done || evening ? "hero risen" : "hero" },
    h("div", { class: "between" },
      h("div", {}, h("p", {}, now().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })),
        w && h("button", { type: "button", class: "weather", onclick: () => weatherSheet(w) }, icon("weather"), h("span", {}, `${w.now}°, ${evening ? w.sky.toLowerCase() : `up to ${w.high}°`}`))),
      h("div", { class: "tools" },
        button(icon("help"), guideScreen, { "aria-label": "How Dawnkeep works", class: "round glass" }),
        button(icon("settings"), settingsScreen, { "aria-label": "Settings", class: "round glass" }))),
    h("h1", {}, evening ? "Let the day go." : log.done ? "The day is yours." : "Your words first."),
    h("div", { class: "sun", "aria-hidden": "true" }),
    h("div", { class: "panel glass", id: "session" },
      next.id === "session"
        ? [plan(), main("Begin", beginRitual), w && h("p", { class: "small" }, phone.advice(w))]
        : [h("div", { class: "between" }, h("div", {}, h("h2", {}, next.title), h("p", {}, next.detail)),
          button(icon("help"), () => sheet(HELP.next.title, HELP.next.text), { class: "round", "aria-label": "What is Next up?" })), open && main(label, open),
        log.done && !evening && journal.settings.unlock && unlockLink("second"), !log.done && button("Do the morning session", beginRitual)]));

  const week = h("ol", { class: "week" }, core.recentDays(7, now(), start()).map(({ date, key }) => {
    const done = journal.days[key]?.done;
    return h("li", { class: done ? "done" : "" },
      h("span", { class: "dot", "aria-hidden": "true" }, done && icon("check")),
      h("span", { "aria-hidden": "true" }, date.toLocaleDateString(undefined, { weekday: "narrow" })),
      h("span", { class: "hidden" }, `${date.toLocaleDateString(undefined, { weekday: "long" })}: ${done ? "done" : "not done"}`));
  }));

  const priority = log.priority
    ? list(check(log.priority, log.priorityDone, (v) => { setDay({ priorityDone: v }); redraw(); }),
      h("div", { class: "row actions" }, !log.priorityDone && button("Focus", focusScreen, { class: "quiet" }), !log.priorityDone && sendRow(log.priority, true), button("Change", () => { setPriority(""); redraw(); }, { class: "quiet" })))
    : lineForm("Today’s priority", "The one thing that matters", "Set", (t) => { setPriority(t); redraw(); });

  const weekly = action
    ? list(check(action.text, action.done, (v) => { action.done = v; save(); }),
      !action.done && !log.priority && button("Make it today’s priority", () => { setPriority(action.text); redraw(); }, { class: "row quiet" }),
      button("Change", () => { setWeek(wk, { text: "", done: false }); redraw(); }, { class: "row quiet" }))
    : lineForm("This week’s one action", "A step towards your year", "Set", (t) => { setWeek(wk, { text: t, done: false }); redraw(); });

  const habits = journal.habits.map((x) => check(x.name, log.habits.includes(x.id), (on) =>
    setDay({ habits: day().habits.filter((id) => id !== x.id).concat(on ? x.id : []) })));

  const stale = Object.keys(journal.days).length >= 7 && (!journal.lastBackup || now() - core.fromKey(journal.lastBackup) > 30 * 864e5);

  const steps = chosen(journal.routine), ticked = steps.filter((a) => log.routine.includes(a.id)).length;
  const letter = journal.notes.find((n) => n.kind === "letter" && !n.read && n.opens <= todayKey());
  const sunday = [0, 1].includes(core.dayStart(now(), start()).getDay());
  const openLoops = journal.loops.filter((l) => l.state === "open").length;

  const routine = h("div", { id: "routine" }, explained(HELP.routine, h("button", { type: "button", class: "card routine", onclick: routineScreen },
      h("span", { class: "grow" }, h("strong", {}, ticked === steps.length && steps.length ? "All done" : `${minutesIn(journal.routine)} minutes, ${steps.length} things to do`),
        h("span", { class: "sub" }, steps.filter((a) => !log.routine.includes(a.id)).map((a) => a.title).join(", ") || steps.map((a) => a.title).join(", ") || "Choose what to do each morning"),
        h("progress", { max: String(Math.max(1, steps.length)), value: String(ticked), "aria-label": `${ticked} of ${steps.length} done` })), icon("next"))));

  show("today", { tab: "today" }, hero,
    h("div", { id: "tools" }, [["Focus", "focus", focusScreen], ["Write it down", "add", jotScreen], ["Take a minute", "breathe", breakScreen], ["iPhone", "phone", phoneScreen]].map(([t, name, go]) =>
      h("button", { type: "button", class: "card", onclick: go }, icon(name), h("span", {}, t)))),
    letter && list(link("A letter from you has arrived", `Written ${longDate(letter.date)}`, () => letterScreen(letter), "letter")),
    h("div", { id: "focus" }, explained(HELP.priority, priority)),
    !evening && routine,
    checklist(),
    h("div", { id: "run" }, explained({ ...HELP.run, title: run === 1 ? "1 morning in a row" : `${run} mornings in a row` }, h("div", { class: "card" }, week))),
    explained(HELP.habits, list(...habits, link(habits.length ? "Edit habits" : "Add a habit", "", habitsScreen))),
    explained(HELP.goal, list(link(journal.goal.text || "Set your one-year goal", journal.goal.by ? `${core.daysUntil(journal.goal.by, now())} days left` : journal.goal.text ? "Add a date to aim for" : "", goalScreen)),
      h("p", {}, "This week’s one action"), weekly),
    evening && routine,
    section("Reflect", list(
      link("Evening review", log.good || log.reflection ? "Written today" : "Wins, open loops and tomorrow", eveningScreen, "evening"),
      link("Weekly review", sunday && !journal.weeks[wk]?.wins ? "Good time for it" : "Look back, then choose next week’s action", weeklyScreen, "week"),
      link("Open loops", openLoops ? `${openLoops} on your mind` : "Get things out of your head", loopsScreen, "loop"),
      link("Think it through", "Five questions for a hard decision", () => thinkScreen(), "think"),
      link("Letter to future you", "Opens on a day you choose", lettersScreen, "letter"))),
    stale && list(link("Save a backup", "Your journal only exists on this phone", backup, "save")));
  // Quietly brings the forecast up to date, unless you're in the middle of something.
  phone.weatherRefresh().then((fresh) => { if (fresh && screen === "today" && !document.querySelector("dialog") && !/^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName)) redraw(); });
}

/** One place to put a thought down, wherever it belongs. */
function jotScreen() {
  let text = "";
  const clean = () => text.trim().replace(/\s*\n\s*/g, " "), buttons = [];
  const act = (label, go, kind) => { const b = button(label, () => go(clean()), { class: kind, disabled: true }); buttons.push(b); return b; };
  show("jot", {}, back(), h("h1", {}, "Write it down"), h("p", {}, "Get it out of your head, then choose where it goes."),
    field("", "What’s on your mind?", (v) => { text = v; buttons.forEach((b) => { b.disabled = !v.trim(); }); }, { rows: 3, placeholder: "Type or speak" }),
    act("Keep it in open loops", (t) => { addLoop(t); say("Saved to open loops."); goBack(); }, "main"),
    act("Make it today’s priority", (t) => { setPriority(t); say("That’s today’s priority."); goBack(); }, "second"),
    hasShortcut("remind") ? act("Add to Reminders", (t) => { location.href = phone.shortcut("Dawnkeep Remind", t); }, "second")
      : phone.canShareText() && act("Send to Notes, Reminders or a person", (t) => phone.shareText(t), "second"));
}

// ---------- learning the app ----------

function firstTour() {
  if (journal.settings.toured) return;
  set({ toured: true });
  tour();
}

/** Points at the real screen, one part at a time. */
function tour() {
  if (screen !== "today") todayScreen();
  let i = 0;
  const hole = h("div", { class: "hole" });
  const text = h("div", { "aria-live": "polite" });
  const next = main("Next", () => { if (++i === TOUR.length) box.close(); else place(); });
  const card = h("div", { class: "card tip" }, text, next, button("Skip the tour", () => box.close()));
  const box = h("dialog", { class: "tour", "aria-label": "Tour", onclose: () => { removeEventListener("resize", place); box.remove(); scrollTo(0, 0); } }, hole, card);
  const place = () => {
    const { target, title, body } = TOUR[i];
    const el = document.querySelector(target);
    if (!el) { if (++i === TOUR.length) box.close(); else place(); return; }
    if (!el.closest("#tabs")) el.scrollIntoView({ block: "center" });
    text.replaceChildren(h("p", { class: "small" }, `${i + 1} of ${TOUR.length}`), h("h2", {}, title), h("p", {}, body));
    next.textContent = i === TOUR.length - 1 ? "Start using Dawnkeep" : "Next";
    const r = el.getBoundingClientRect(), pad = 6;
    Object.assign(hole.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const below = innerHeight - r.bottom, fits = card.offsetHeight + 28;
    // Beside the highlighted part when there is room, otherwise wherever hides least of it.
    card.style.top = below >= fits ? `${r.bottom + 18}px` : r.top >= fits ? `${r.top - card.offsetHeight - 18}px` : below > r.top ? `${innerHeight - card.offsetHeight - 16}px` : "16px";
  };
  document.body.append(box);
  box.showModal();
  addEventListener("resize", place);
  place();
  next.focus({ preventScroll: true });
}

function guideScreen() {
  show("guide", {}, back(), h("h1", {}, "How Dawnkeep works"),
    h("p", {}, "Do the morning session before you open anything else. The rest is there if it helps."),
    list(link("Take the tour", "One minute, on the real screens", tour, "today"), link("Set up the app lock", "One step at a time", lockGuide, "lock")),
    GUIDE.map(([title, items]) => section(title, h("div", { class: "list" }, items.map(({ title: t, text }) =>
      h("details", { name: "guide" }, h("summary", { class: "row" }, h("span", { class: "grow" }, t), icon("next")), h("div", { class: "answer" }, [text].flat().map((p) => h("p", {}, p)))))))));
}

const setWeek = (key, patch) => { journal.weeks[key] = { text: "", done: false, wins: "", learned: "", ...journal.weeks[key], ...patch }; save(); };

function goalScreen() {
  const input = h("input", { type: "date", value: journal.goal.by, min: todayKey(), onchange: () => { journal.goal.by = input.value; save(); } });
  show("goal", {}, back(), h("h1", {}, "Your one-year goal"),
    h("p", {}, "One goal, specific enough that you’ll know when you’ve done it."),
    field(journal.goal.text, "Your goal", (v) => { journal.goal.text = v; save(); }, { rows: 3, placeholder: "By December, I have…" }),
    list(h("label", { class: "row" }, h("span", { class: "grow" }, "By"), input)),
    h("p", { class: "small" }, "This doesn’t change the vision you hear. Edit that in the Vision tab."),
    list(link("Weekly review", "Choose the next step towards it", weeklyScreen, "week"), link("Vision", "The words you hear each morning", visionScreen, "vision")),
    main("Done", goBack));
}

// ---------- morning routine ----------

function routineScreen() {
  const steps = chosen(journal.routine), done = day().routine, left = steps.filter((a) => !done.includes(a.id));
  show("routine", {}, back(), h("h1", {}, "Morning routine"),
    h("p", {}, steps.length ? `About ${minutesIn(journal.routine)} minutes. Start it for a guided run, or tick things off yourself.` : "Choose a few things to do each morning."),
    left.length > 0 && main(left.length === steps.length ? "Start" : "Carry on", () => runRoutine(left)),
    steps.length > 0 && list(steps.map((a) => check(a.title, done.includes(a.id), (on) => markRoutine(a.id, on), `${a.minutes} min`))),
    list(link("Choose what’s in it", `${ACTIVITIES.length} ideas to pick from`, editRoutine, "routine")));
}

const markRoutine = (id, on) => setDay({ routine: day().routine.filter((x) => x !== id).concat(on ? id : []) });

function editRoutine() {
  const total = h("p", { "aria-live": "polite" });
  const count = () => { total.textContent = `${journal.routine.length} chosen, about ${minutesIn(journal.routine)} minutes`; };
  const groups = [...new Set(ACTIVITIES.map((a) => a.group))];
  count();
  show("routine-edit", {}, back(), h("h1", {}, "Choose your morning"), total,
    section("Start from a set", h("div", { class: "trio" }, PRESETS.map(([name, ids]) =>
      h("button", { type: "button", class: "option", onclick: () => { journal.routine = [...ids]; save(); editRoutine(); } }, h("span", {}, name, h("span", { class: "sub" }, `${minutesIn(ids)} min`)))))),
    groups.map((g) => section(g, list(ACTIVITIES.filter((a) => a.group === g).map((a) => check(a.title, journal.routine.includes(a.id), (on) => {
      journal.routine = journal.routine.filter((x) => x !== a.id).concat(on ? a.id : []);
      save();
      count();
    }, `${a.minutes} min. ${a.how[0]}`))))),
    main("Done", routineScreen));
}

/** Walks through what is left, one screen each. */
function runRoutine(queue) {
  const [now1, ...rest] = queue;
  const finishOne = (did) => {
    if (did) markRoutine(now1.id, true);
    if (rest.length) return runRoutine(rest);
    if (journal.settings.effects) cue("done");
    show("result", { sky: "day" }, h("div", { class: "orb rise", "aria-hidden": "true" }), h("h1", {}, "Morning routine done"),
      h("p", {}, day().done ? "Have a good day." : journal.settings.unlock ? "Your morning session is next. It opens your apps." : "Your morning session is next."),
      day().done ? main("Done", todayScreen) : main("Begin the session", beginRitual), !day().done && button("Later", todayScreen));
    burst(app.querySelector(".orb"));
  };
  const tale = now1.go === "story" && study.nextStory(journal);
  const open = {
    story: () => (tale ? storyScreen(tale.story, tale.subject, { next: () => finishOne(true), quit: routineScreen }) : languageScreen(SUBJECTS[0])),
    steps: () => walkSteps({ goal: now1.steps, next: () => finishOne(true), quit: routineScreen }),
    breathe: () => sit({ minutes: 2, breath: "long", next: (spent) => { setDay({ seconds: day().seconds + spent }); finishOne(true); } }),
    french: () => quiz({ ids: study.dailyFor(journal, now(), "french", 8), quit: routineScreen, next: () => finishOne(true) }),
  }[now1.go];
  const moves = now1.moves;
  const label = h("p", { class: "cue", "aria-live": "polite" }), clock = h("p", { class: "clock", role: "timer" }), bar = h("progress", { max: "1", value: "0", "aria-label": "Time" });
  let left = 0, at = -1, timer = null;
  const nextMove = () => {
    at++;
    if (at >= (moves?.length ?? 1)) { stopTimer(); label.textContent = "That’s it"; if (journal.settings.effects) cue("right"); return; }
    left = moves ? moves[at][1] : now1.minutes * 60;
    label.textContent = moves ? moves[at][0] : "";
    if (at && journal.settings.effects) cue("tick");
    draw();
  };
  const draw = () => { clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; bar.value = 1 - left / (moves ? moves[at][1] : now1.minutes * 60); };
  const stopTimer = () => { clearInterval(timer); timer = null; };
  const timed = h("div", { class: "card stack", hidden: true }, label, clock, bar);
  const begin = button(moves ? "Start the moves" : `Start a ${now1.minutes} min timer`, () => {
    begin.hidden = true;
    timed.hidden = false;
    nextMove();
    timer = setInterval(() => { left--; if (left <= 0) nextMove(); else draw(); }, 1000);
  }, { class: "second" });
  const typed = now1.go === "priority" ? field(day().priority, "Today’s priority", (v) => setDay({ priority: v.replace(/\n/g, " ") }), { rows: 1, placeholder: "The one thing that matters" })
    : now1.go === "loops" ? lineForm("What’s on your mind?", "One thing per line", "Add", (t) => { addLoop(t); say(`Added to open loops: ${t}`); }) : null;
  show(`run ${now1.id}`, { sky: "first" },
    h("p", { class: "small" }, rest.length ? `${rest.length} more after this` : "Last one"),
    h("h1", {}, now1.title),
    h("ul", { class: "how" }, now1.how.map((t) => h("li", {}, t))),
    ["walk", "light"].includes(now1.id) && phone.weather() && h("p", {}, `${phone.weather().now}° and ${phone.weather().sky.toLowerCase()}. ${phone.advice(phone.weather())}`),
    now1.link === "parks" && h("a", { class: "second", href: phone.parks, target: "_blank", rel: "noopener" }, "Find a park in Maps"),
    now1.link === "message" && h("a", { class: "second", href: phone.message("I just wanted to say thank you for ") }, "Write a message"),
    typed, !open && !typed && begin, timed,
    open ? main("Start", open) : main("Done, next", () => finishOne(true)),
    h("div", { class: "between" }, button("Skip", () => finishOne(false)), button("Stop here", routineScreen)));
  cleanup = stopTimer;
}

/** Counts real steps with the phone's motion sensor. There is always a way past it. */
function walkSteps({ goal, next, quit }) {
  let stop = null, left = false;
  const count = h("p", { class: "clock", role: "status" }, "0"), bar = h("progress", { max: String(goal), value: "0", "aria-label": "Steps" });
  const help = h("p", { class: "small", role: "status" }, "Hold your phone and walk. The count starts after a few steps.");
  show("ritual sit walk", { sky: "first" }, h("h1", {}, `Walk ${goal} steps`), h("div", { class: "stage" }, h("div", { class: "stack" }, count, bar)), help,
    button("I’ve done it", next, { class: "second" }), button("Stop", quit));
  cleanup = () => { left = true; stop?.(); };
  phone.countSteps((n) => {
    if (left) return;
    count.textContent = String(Math.min(n, goal));
    bar.value = Math.min(n, goal);
    if (n < goal) return;
    if (journal.settings.effects) cue("done");
    next();
  }).then((s) => { if (left) s(); else stop = s; }, (e) => {
    help.textContent = e.message === "denied" ? "Dawnkeep wasn’t allowed to use motion. Walk anyway, then tap “I’ve done it”." : "This device can’t count steps. Walk anyway, then tap “I’ve done it”.";
  });
}

// ---------- your iPhone ----------

function phoneScreen() {
  const s = journal.settings, redraw = () => { const y = scrollY; phoneScreen(); scrollTo(0, y); };
  const turnOn = async (work, failed) => { try { await work(); } catch { say(failed); } if (screen === "phone") redraw(); };
  const w = phone.weather();
  show("phone", {}, back(), h("h1", {}, "Your iPhone"), h("p", {}, "Connect Dawnkeep to the rest of your phone. Everything here is optional."),
    section("Works straight away", list(
      check("Weather on Today", phone.weatherOn(), (on) => { if (on) turnOn(phone.weatherStart, "The weather couldn’t be loaded. Allow location when asked, and check you’re online."); else { phone.weatherOff(); redraw(); } },
        w ? `${w.now}° and ${w.sky.toLowerCase()}. ${phone.advice(w)}` : "What it’s like out, and what to take", true),
      phone.canBadge() && check("Number on the icon", s.badge, (on) => {
        if (!on) { set({ badge: false }); phone.badge(0); return; }
        turnOn(async () => { if (!await phone.badgeStart()) throw new Error("denied"); set({ badge: true }); phone.badge(leftToday(journal, now())); }, "iPhone needs notifications allowed to show the number. Dawnkeep won’t send any.");
      }, "How many things are left today", true),
      link("Get up and walk", "Counts 30 steps, to get you out of bed", () => walkSteps({ goal: 30, next: () => { did("up"); say("Good. You’re up."); goBack(); }, quit: goBack }), "steps")),
    h("p", { class: "small" }, "Weather sends your location, rounded to about 10 km, to ", h("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noopener" }, "Open-Meteo"), ". Your journal is never sent anywhere.")),
    explained({ title: "With a shortcut", text: HELP.phone.text }, h("p", {}, "Each takes a minute or two to make, once."), list(
      link("Lock apps until you’re done", s.unlock ? "Ready" : "Uses the free app Foqos", lockGuide, "lock"),
      SHORTCUTS.map((x) => link(x.title, hasShortcut(x.id) ? "Ready" : x.about, () => shortcutScreen(x), x.icon)),
      link("An evening nudge", "A notification when it’s time to review your day", nudgeScreen, "evening"))),
    h("p", { class: "small" }, "Apple doesn’t let web apps read Screen Time, set alarms or lock apps directly. That’s why these go through Shortcuts."));
}

function shortcutScreen(x) {
  const ready = hasShortcut(x.id), steps = x.id === "steps", usage = x.id === "screen";
  const finishSetup = () => { if (!ready) set({ shortcuts: [...journal.settings.shortcuts, x.id] }); };
  const saveSteps = (n) => { setDay({ steps: n }); finishSetup(); say(`${n.toLocaleString()} steps saved for today.`); goBack(); };
  const copy = async () => { try { await navigator.clipboard.writeText(x.name); say("Name copied."); } catch { say(`The name is ${x.name}.`); } };
  const paste = async () => {
    let n = 0;
    try { n = phone.readSteps(await navigator.clipboard.readText()); } catch { /* not allowed, or empty */ }
    if (n) saveSteps(n); else say("There’s no step count to paste. Run the shortcut first, then tap Paste when iPhone asks.");
  };
  const run = h("a", { class: "second", href: phone.shortcut(x.name, x.test) }, steps ? "Get today’s steps" : usage ? "Get my screen time" : ready ? "Run it" : "Test it");
  const setup = [h("div", { class: "card" }, h("ol", {}, x.steps.map((t) => h("li", {}, t)))),
    h("a", { class: "second", href: "shortcuts://create-shortcut" }, "Create a shortcut"), button("Copy the name", copy)];
  show("shortcut", {}, back(), h("h1", {}, x.title), h("p", {}, ready ? x.ready : `${x.about}.`),
    !ready && setup, section(ready ? "" : "Then try it", run, !ready && h("p", {}, x.after),
      steps ? [main("Paste my steps", paste), lineForm("Or type your steps", "Or type them, such as 5400", "Save", (t) => { const n = phone.readSteps(t); if (n) saveSteps(n); else say("Enter a whole number of steps."); })]
        : usage ? main("Paste my screen time", () => pasteScreen(() => { finishSetup(); screenTimeScreen(); })) : !ready && main("It worked", () => { finishSetup(); say(`${x.title} is ready. ${x.ready}`); phoneScreen(); })),
    !ready && h("p", { class: "small" }, "“Shortcut could not be found” means the name doesn’t match. Check the capitals and spaces."),
    ready && button("Stop using this", () => { set({ shortcuts: journal.settings.shortcuts.filter((id) => id !== x.id) }); shortcutScreen(x); }));
}

function nudgeScreen() {
  show("nudge", {}, back(), h("h1", {}, "An evening nudge"), h("p", {}, "Your iPhone reminds you at the same time each night. Dawnkeep can’t send notifications without a server, so Shortcuts does it."),
    h("div", { class: "card" }, h("ol", {}, NUDGE.map((t) => h("li", {}, t)))), h("a", { class: "second", href: "shortcuts://" }, "Open Shortcuts"), main("Done", goBack));
}

/** The last thing in the evening. */
function windScreen() {
  const first = day(core.nextKey(now(), start())).priority;
  show("wind", {}, back(), h("h1", {}, "Wind down"), h("p", {}, first ? `Tomorrow starts with: ${first}` : "Nothing else needs you tonight."),
    list(link("Slow your breathing", "3 minutes, breathing out for longer", () => sit({ minutes: 3, breath: "long", next: (spent) => { setDay({ seconds: day().seconds + spent }); windScreen(); } }), "breathe"),
      link("Hear your vision", "End the day with your own words", () => listen(goBack, null), "vision"),
      !first && link("Choose tomorrow’s priority", "So you can stop thinking about it", eveningScreen, "today")),
    hasShortcut("wind") ? h("a", { class: "main", href: phone.shortcut("Dawnkeep Wind Down") }, "Dim and silence my phone") : list(link("Dim and silence my phone", "Set up a one-tap shortcut", () => shortcutScreen(SHORTCUTS.find((x) => x.id === "wind")), "phone")));
}

// ---------- loops, thinking, letters, weekly review ----------

const addLoop = (text) => { journal.loops.unshift({ id: newID(), text, state: "open", step: "" }); save(); };
const openLoopRows = (again) => journal.loops.filter((l) => l.state === "open").map((l) => link(l.text, "", () => loopScreen(l, again)));

function loopsScreen() {
  const rows = openLoopRows(loopsScreen), closed = journal.loops.filter((l) => l.state !== "open");
  show("loops", {}, back(), h("h1", {}, "Open loops"),
    h("p", {}, "Things that keep coming back to you. Write them down, then turn each one into a step or let it go."),
    lineForm("New loop", "What keeps coming to mind?", "Add", (t) => { addLoop(t); loopsScreen(); }),
    rows.length > 0 ? list(rows) : h("div", { class: "card empty" }, icon("loop"), h("p", {}, closed.length ? "Nothing open. Your head is clear." : "Nothing here yet. Try the thing you thought about in the shower.")),
    closed.length > 0 && section("Closed", list(closed.slice(0, 20).map((l) => h("div", { class: "row" }, h("span", { class: "grow" }, l.text, h("span", { class: "sub" }, l.state === "step" ? `Next step: ${l.step}` : "Let go")))))));
}

function loopScreen(loop, from) {
  let when = "today";
  const close = (patch) => { Object.assign(loop, patch); save(); from(); };
  show("loop", {}, back(), h("h1", {}, loop.text),
    section("Turn it into a step", h("p", {}, "What’s the smallest thing that would move this along?"),
      choices("Make it the priority for", [["today", "Today"], ["tomorrow", "Tomorrow"], ["none", "Neither"]], when, (v) => { when = v; }),
      lineForm("Next step", "Email Sam to ask", "Save", (step) => {
        if (when === "today") setPriority(step); else if (when === "tomorrow") setDay({ priority: step, priorityDone: false }, core.nextKey(now(), start()));
        close({ state: "step", step });
      })),
    section("Or let it go", h("p", {}, "If it isn’t yours to fix, or doesn’t matter any more, you can put it down."), button("Let it go", () => close({ state: "gone" }), { class: "second" })),
    list(sendRow(loop.text), button("Think it through first", () => thinkScreen(loop.text), { class: "row quiet" })));
}

function thinkScreen(topic = "") {
  const answers = [topic, "", "", "", ""];
  let i = 0;
  const ask = () => {
    const { ask: q, hint } = THINK[i];
    const next = main(i === THINK.length - 1 ? "Finish" : "Next", () => { i++; if (i < THINK.length) ask(); else end(); }, { disabled: !answers[i].trim() });
    show(`think t${i}`, {}, back(), h("div", {}, h("div", { class: "steps", "aria-hidden": "true" }, THINK.map((_, j) => h("span", { class: j <= i ? "on" : "" }))), h("p", { class: "small" }, `Question ${i + 1} of ${THINK.length}`)),
      h("h1", {}, q), h("p", {}, hint), field(answers[i], q, (v) => { answers[i] = v; next.disabled = !v.trim(); }, { rows: 4, placeholder: "Write or speak" }), next,
      i > 0 && button("Previous question", () => { i--; ask(); }));
  };
  const end = () => {
    const step = answers[4].trim().replace(/\n/g, " ");
    journal.notes.unshift({ id: newID(), kind: "thought", date: todayKey(), title: answers[0].trim(), text: THINK.map((t, j) => `${t.ask}\n${answers[j].trim()}`).join("\n\n"), opens: "", read: true });
    const loop = journal.loops.find((l) => l.state === "open" && l.text === topic);
    if (loop) Object.assign(loop, { state: "step", step });
    save();
    show("think", {}, back(), h("h1", {}, "Your next step"), h("div", { class: "card" }, h("p", { class: "back" }, step)),
      h("p", {}, "The whole thing is saved in your journal."),
      main("Make it today’s priority", () => { setPriority(step); todayScreen(); }), button("Just save it", goBack));
  };
  ask();
}

function lettersScreen() {
  const letters = journal.notes.filter((n) => n.kind === "letter");
  let text = "", months = 12;
  const send = main("Seal it", () => {
    const d = now();
    d.setMonth(d.getMonth() + months);
    const opens = core.dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), 0);
    journal.notes.unshift({ id: newID(), kind: "letter", date: todayKey(), title: "Letter to future you", text: text.trim(), opens, read: false });
    save();
    say(`Sealed until ${longDate(opens)}.`);
    lettersScreen();
  }, { disabled: true });
  show("letters", {}, back(), h("h1", {}, "Letter to future you"),
    h("p", {}, "What do you want to remember about now? What do you hope is true by then? It stays sealed until the day arrives."),
    field("", "Your letter", (v) => { text = v; send.disabled = !v.trim(); }, { rows: 6, placeholder: "Dear me," }),
    choices("Open it in", [[1, "1 month"], [6, "6 months"], [12, "1 year"]], months, (v) => { months = v; }), send,
    letters.length > 0 && section("Your letters", list(letters.map((n) => (n.opens <= todayKey()
      ? link(`Written ${longDate(n.date)}`, "Open to read", () => letterScreen(n), "letter")
      : h("div", { class: "row" }, h("span", { class: "grow" }, `Sealed until ${longDate(n.opens)}`, h("span", { class: "sub" }, `${core.daysUntil(n.opens, now())} days to go`))))))));
}

function letterScreen(note) {
  note.read = true;
  save();
  show("letter", {}, back(), h("h1", {}, "From you"), h("p", {}, longDate(note.date)), h("div", { class: "card reading" }, note.text.split(/\n+/).map((p) => h("p", {}, p))));
}

function weeklyScreen() {
  const wk = core.weekKey(now(), start()), next = core.nextWeekKey(wk), week = () => journal.weeks[wk] ?? {};
  const days = core.recentDays(7, now(), start()).map(({ key }) => day(key)), count = (f) => days.filter(f).length;
  show("weekly", {}, back(), h("h1", {}, "Weekly review"),
    section("Last 7 days", list([["Mornings done", count((d) => d.done)], ["Priorities done", count((d) => d.priorityDone)], ["Questions answered", days.reduce((n, d) => n + d.answered, 0)],
      ["Focus", days.some((d) => d.focus) && study.hours(days.reduce((n, d) => n + d.focus, 0))], ["Listening", days.some((d) => d.listened) && study.hours(days.reduce((n, d) => n + d.listened, 0))], ["Average screen time", days.some((d) => d.screen) && study.hours(Math.round(days.reduce((n, d) => n + d.screen, 0) / count((d) => d.screen)))], ["Steps logged", days.some((d) => d.steps) && days.reduce((n, d) => n + d.steps, 0).toLocaleString()]].filter(([, n]) => n !== false).map(([label, n]) => h("div", { class: "row" }, h("span", { class: "grow" }, label), h("strong", {}, String(n)))))),
    week().text && list(check(week().text, week().done, (v) => setWeek(wk, { done: v }), "This week’s one action")),
    section("What went well this week?", field(week().wins ?? "", "What went well this week?", (v) => setWeek(wk, { wins: v }), { placeholder: "Two or three wins" })),
    section("What did you learn?", field(week().learned ?? "", "What did you learn?", (v) => setWeek(wk, { learned: v }), { placeholder: "Something to do more of, or less of" })),
    list(link(journal.goal.text || "Set your one-year goal", journal.goal.text ? "Your one-year goal" : "", goalScreen, "today")),
    section("Next week’s one action", field(journal.weeks[next]?.text ?? "", "Next week’s one action", (v) => setWeek(next, { text: v.replace(/\n/g, " "), done: false }), { rows: 1, placeholder: "One step towards your goal" })),
    main("Done", goBack));
}

function habitsScreen() {
  show("habits", {}, back(), h("h1", {}, "Habits"),
    h("p", {}, "Small things you want to do most days. Add as many as you like."),
    lineForm("New habit", "Walk for ten minutes", "Add", (t) => {
      journal.habits.push({ id: `${Date.now().toString(36)}${journal.habits.length}`, name: t });
      save();
      habitsScreen();
    }),
    !journal.habits.length && h("div", { class: "card empty" }, icon("check"), h("p", {}, "Start with one. Small enough to do on a bad day.")),
    journal.habits.length > 0 && list(journal.habits.map((x) => h("div", { class: "row" }, h("span", { class: "grow" }, x.name),
      button("Remove", () => { journal.habits = journal.habits.filter((y) => y !== x); save(); habitsScreen(); }, { "aria-label": `Remove ${x.name}` })))));
}

const moodPicker = (key = todayKey(), legend = "How are you?") => choices(legend, MOODS.map((m, i) => [i + 1, m]), day(key).mood, (v) => setDay({ mood: v }, key));

function eveningScreen() {
  const key = todayKey(), tomorrow = core.nextKey(now(), start());
  const rows = openLoopRows(eveningScreen);
  const did1 = daySoFar(journal, now()), { priority, priorityDone } = day(key);
  const again = () => { const y = scrollY; eveningScreen(); scrollTo(0, y); };
  show("evening", {}, back(), h("h1", {}, "Evening review"),
    did1.length > 0 && h("p", {}, `Today: ${did1.map((t) => t.replaceAll(" ", "\u00a0")).join(", ")}.`),
    hasShortcut("steps") && !day(key).steps && list(link("Add today’s steps", "From Health", () => shortcutScreen(SHORTCUTS.find((x) => x.id === "steps")), "steps")),
    priority && list(check(priority, priorityDone, (v) => { setDay({ priorityDone: v }, key); again(); }, "Today’s priority"),
      !priorityDone && !day(tomorrow).priority && button("Carry it over to tomorrow", () => { setDay({ priority, priorityDone: false }, tomorrow); again(); }, { class: "row quiet" })),
    moodPicker(key, "How was today?"),
    section("What went well?", field(day(key).good, "What went well?", (v) => setDay({ good: v }, key), { placeholder: "Three small things is plenty" })),
    section("What stayed with you?", field(day(key).reflection, "What stayed with you?", (v) => setDay({ reflection: v }, key), { placeholder: "Anything you want to remember or put down" })),
    section("Still on your mind?", h("p", {}, "Write it down so you don’t take it to bed. Tap one to give it a next step or let it go."),
      rows.length > 0 && list(rows), lineForm("Open loop", "Something unfinished", "Add", (t) => { const y = scrollY; addLoop(t); eveningScreen(); scrollTo(0, y); })),
    section("Tomorrow’s priority", field(day(tomorrow).priority, "Tomorrow’s priority", (v) => setDay({ priority: v.replace(/\n/g, " ") }, tomorrow), { rows: 1, placeholder: "It’ll be waiting in the morning" })),
    list(link("Wind down", "Slow breathing, your vision, then put your phone away", windScreen, "breathe")),
    main("Done", goBack));
}

// ---------- the ritual ----------

const SKIES = { gratitude: "night", vision: "first", still: "dawn", learn: "day" };
const STEP_NAMES = { gratitude: "Gratitude", vision: "Your vision", still: "Stillness", learn: "Quick questions" };

function beginRitual() {
  const steps = Object.keys(SKIES).filter((k) => journal.settings.steps[k]);
  const screens = { gratitude, vision: listen, still: (next, head) => sit({ minutes: journal.settings.minutes, next, head }),
    learn: (next, head) => quiz({ ids: study.daily(journal, now()), head, next: () => next(), quit: todayScreen }) };
  let seconds = 0;
  const go = (i) => {
    if (i === steps.length) return finish(seconds);
    const head = h("div", {}, h("div", { class: "steps", "aria-hidden": "true" }, steps.map((_, j) => h("span", { class: j <= i ? "on" : "" }))),
      h("p", { class: "small" }, `Step ${i + 1} of ${steps.length}: ${STEP_NAMES[steps[i]]}`));
    screens[steps[i]]((spent = 0) => { seconds += spent; go(i + 1); }, head);
  };
  go(0);
}

const leave = () => button("Leave for now", goBack);

function gratitude(done, head) {
  let text = day().gratitude;
  const next = main("Next", () => { setDay({ gratitude: text.trim() }); done(); }, { disabled: !text.trim() });
  show("ritual", { sky: SKIES.gratitude }, head,
    h("h1", {}, "What are you grateful for?"),
    field(text, "What are you grateful for?", (v) => { text = v; next.disabled = !v.trim(); }, { placeholder: "One thing is enough" }),
    moodPicker(todayKey(), "How are you arriving?"),
    next, leave());
}

async function listen(done, head) {
  let recording = null;
  try { recording = await loadRecording(); } catch { /* fall back to the system voice */ }
  let photos = [];
  try { photos = (await loadPhotos()).map((p) => ({ url: photoURL(p), caption: p.caption })); } catch { /* no board */ }
  const spans = [];
  const text = h("div", { class: "script" }, core.script(journal).map((p) =>
    h("p", {}, p.flatMap((s) => { const el = h("span", {}, s); spans.push(el); return [el, " "]; }))));
  const bar = h("progress", { max: "1", value: "0", "aria-label": "Listening" });
  const help = h("p", { class: "small", role: "status" });
  const control = main("Listen", () => player.toggle());
  const skip = button("I’ve read it instead", () => done(), { hidden: true });
  const player = (recording ? recordedPlayer : spokenPlayer)({
    recording, spans, rate: journal.settings.rate, voice: journal.settings.voice,
    progress: (v) => { bar.value = v; },
    playing: (on) => { control.textContent = on ? "Pause" : "Continue"; },
    done: () => { control.replaceWith(main("Next", () => done())); bar.value = 1; skip.hidden = true; help.textContent = ""; },
    trouble: (message) => { help.textContent = message; skip.hidden = false; },
  });
  const slides = slideshow(photos);
  show("ritual", { sky: SKIES.vision }, head, h("h1", { class: "hidden" }, "Your vision"), slides.el, text, h("div", { class: "dock" }, bar, help, control, skip, leave()));
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: "Your vision", artist: "Dawnkeep", artwork: [{ src: "icon-512.png", sizes: "512x512", type: "image/png" }] });
  cleanup = () => { player.stop(); slides.stop(); };
}

/** Your vision board, one picture at a time, while you listen. */
function slideshow(photos) {
  if (!photos.length) return { el: null, stop() {} };
  const pictures = photos.map((p, i) => h("img", { src: p.url, alt: p.caption, class: i ? "" : "shown" }));
  let at = 0;
  const timer = setInterval(() => { pictures[at].classList.remove("shown"); at = (at + 1) % pictures.length; pictures[at].classList.add("shown"); }, 6000);
  return { el: h("div", { class: "slides" }, pictures), stop: () => { clearInterval(timer); photos.forEach((p) => URL.revokeObjectURL(p.url)); } };
}

function sit({ minutes, next, head, breath: guide = journal.settings.breath }) {
  const { sound: kind, bell } = journal.settings;
  const total = minutes * 60, breath = BREATHS.find((b) => b.id === guide);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sound = createSound(kind);
  let elapsed = 0, last = performance.now(), wake = null, over = false, rung = 0, frame, spoken = "";
  const scene = createScene(journal.settings.scene, calm);
  const label = h("p", { class: "cue" }, breath.phases ? "" : "Pray, meditate, or just breathe.");
  const clock = h("p", { class: "clock", role: "timer" });
  const draw = () => {
    const left = Math.max(0, Math.ceil(total - elapsed));
    const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    if (clock.textContent !== time) clock.textContent = time;
    // With no guide, the picture still swells gently every ten seconds.
    if (!breath.phases) { scene.draw((1 - Math.cos(elapsed * Math.PI / 5)) / 2, elapsed); return; }
    const b = core.breathAt(breath.phases, elapsed), text = `${b.label} ${b.count}`;
    if (text !== spoken) { spoken = text; label.textContent = text; }
    scene.draw(b.size, elapsed);
  };
  const keepAwake = async () => {
    try {
      const lock = await navigator.wakeLock?.request("screen");
      if (over) lock?.release(); else wake = lock;
    } catch { /* low battery, or not supported */ }
  };
  // Only counts time with this screen in front.
  const tick = () => {
    const t = performance.now();
    if (!document.hidden) elapsed += Math.min((t - last) / 1000, 1);
    last = t;
    draw();
    const due = bell ? Math.floor(elapsed / (bell * 60)) : 0;
    if (due > rung && elapsed < total - 5) sound.bell();
    rung = Math.max(rung, due);
    if (elapsed >= total) { sound.bell(); next(total); } else frame = requestAnimationFrame(tick);
  };
  const visible = () => { if (!document.hidden) { keepAwake(); sound.resume(); } };
  document.addEventListener("visibilitychange", visible);
  draw();
  show("ritual sit", { sky: SKIES.still }, head,
    h("h1", { class: "hidden" }, "Stillness"), scene.el, label, clock,
    h("p", { class: "small" }, "Keep this screen open. The timer waits if you leave."), leave());
  keepAwake();
  frame = requestAnimationFrame(tick);
  cleanup = () => {
    over = true;
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", visible);
    wake?.release();
    sound.stop();
  };
}

function finish(seconds) {
  setDay({ seconds: day().seconds + seconds, done: true });
  if (journal.settings.effects) cue("done");
  const { priority } = day(), { unlock } = journal.settings;
  show("ritual finish", { sky: "day" },
    h("div", { class: "orb rise", "aria-hidden": "true" }),
    h("h1", {}, "The day is yours."),
    priority && h("p", {}, `First thing: ${priority}`),
    h("p", {}, unlock ? "Tap below to take the lock off." : "See you tomorrow."),
    unlock && unlockLink(),
    priority && !day().priorityDone && list(link("Focus on it now", "Start a timer", focusScreen, "focus")),
    chosen(journal.routine).some((a) => !day().routine.includes(a.id)) && list(link("Morning routine", "Still a few things to do", routineScreen, "routine")),
    unlock ? button("Back to today", todayScreen) : main("Finish", todayScreen));
  burst(app.querySelector(".orb"));
}

function breakScreen() {
  let minutes = 1;
  show("break", {}, back(), h("h1", {}, "Take a minute"),
    choices("How long?", [1, 3, 5, 10].map((m) => [m, `${m} min`]), minutes, (v) => { minutes = v; }),
    breathPicker(),
    list(soundSelect(), select("Animation", journal.settings.scene, SCENES, (v) => set({ scene: v }))),
    main("Start", () => sit({ minutes, next: (spent) => { setDay({ seconds: day().seconds + spent }); did("breathe"); goBack(); } })));
}

const breathPicker = () => h("fieldset", {}, h("legend", {}, "Breathing"), h("div", { class: "list" }, BREATHS.map((b) =>
  h("label", { class: "row" }, h("span", { class: "grow" }, b.title, h("span", { class: "sub" }, b.about)),
    h("input", { type: "radio", name: "breath", checked: b.id === journal.settings.breath, onchange: () => set({ breath: b.id }) })))),
h("p", { class: "small" }, "Stop holding your breath if you feel light-headed."));

const soundSelect = () => select("Background sound", journal.settings.sound, SOUNDS, (v) => set({ sound: v }));

// ---------- learning ----------

/**
 * Asks each item in turn. Anything missed is asked once more at the end.
 * Written questions show four choices; your own cards are flipped and self-marked.
 */
function quiz({ ids, head, next, quit }) {
  const queue = ids.map((id) => ({ id })), firsts = ids.length;
  let i = 0, right = 0, missed = 0;
  const sound = (kind) => { if (journal.settings.effects) cue(kind); };
  const ask = () => {
    if (i >= queue.length) return next({ right, total: firsts - missed });
    const { id, again } = queue[i], item = study.build(id, journal, Math.random, speaks);
    if (!item) { missed++; i++; return ask(); }
    const mark = (ok) => {
      const { answered, correct } = day();
      setDay({ answered: answered + 1, correct: correct + (ok ? 1 : 0) });
      // A second try is practice. It doesn't undo the miss.
      if (!again) { journal.learn.items[id] = study.grade(journal.learn.items[id], ok, now(), start()); save(); if (ok) right++; else queue.push({ id, again: true }); }
      sound(ok ? "right" : "wrong");
    };
    const forward = main(i === queue.length - 1 ? "Finish" : "Next", () => { i++; ask(); });
    const feedback = h("div", { class: "feedback", role: "status" });
    const settle = (ok, text) => {
      if (item.say) speak(item.say, item.lang);
      forward.textContent = i === queue.length - 1 ? "Finish" : "Next";
      feedback.replaceChildren(h("div", { class: `card ${ok ? "good" : "bad"}` }, h("h2", {}, ok ? "That’s right" : "Not quite"), text && h("p", {}, text)), forward);
      forward.focus({ preventScroll: true });
      feedback.scrollIntoView({ block: "nearest" });
    };
    const judge = (ok) => { mark(ok); settle(ok, item.say ? item.why : ok ? item.why : `The answer is ${item.answer.replace(/\.$/, "")}. ${item.why}`); };
    const options = item.tiles ? tiles(item, judge) : item.options
      ? h("div", { class: "options" }, item.options.map((o) => h("button", { type: "button", class: "option", onclick: (e) => {
        const ok = o === item.answer;
        for (const b of options.children) { b.disabled = true; if (b.dataset.answer === item.answer) b.classList.add("right"); }
        if (!ok) e.currentTarget.classList.add("wrong");
        judge(ok);
      }, "data-answer": o }, o)))
      : h("div", { class: "options" }, main("Show the answer", () => {
        options.replaceChildren(h("div", { class: "card flip" }, h("p", { class: "back" }, item.answer)),
          h("div", { class: "pair" }, h("button", { type: "button", class: "option", onclick: () => { mark(false); i++; ask(); } }, "Not yet"),
            h("button", { type: "button", class: "option", onclick: () => { mark(true); i++; ask(); } }, "I knew it")));
      }));
    const bar = h("progress", { max: String(queue.length), value: String(i), "aria-label": `Question ${i + 1} of ${queue.length}` });
    show(`quiz q${i}`, { sky: head ? SKIES.learn : "" }, head, head ? bar : h("div", { class: "between" }, bar, button("Stop", quit)),
      h("p", { class: "small" }, again ? `One more try: ${item.from}` : item.from), h("h1", { lang: item.say === item.prompt ? item.lang : undefined }, item.prompt),
      (item.heard || item.say === item.prompt) && h("button", { type: "button", class: "second", onclick: () => speak(item.say, item.lang) }, icon("sound"), "Play it"),
      options, feedback, head && leave());
    if (item.heard) speak(item.say, item.lang);
  };
  if (ids.length) ask(); else next({ right: 0, total: 0 });
}

/** Tap words to put a phrase in order. Tap again to take one back. */
function tiles(item, judge) {
  const picked = [], line = h("div", { class: "line", "aria-live": "polite", "aria-label": "Your answer" }), pool = h("div", { class: "pool" });
  const submit = main("Check", () => {
    const ok = picked.map((b) => b.textContent).join(" ") === item.answer;
    [...line.children, ...pool.children].forEach((b) => { b.disabled = true; });
    line.classList.add(ok ? "right" : "wrong");
    submit.remove();
    judge(ok);
  }, { disabled: true });
  item.tiles.forEach((word) => {
    const tile = h("button", { type: "button", class: "tile", lang: "fr", onclick: () => {
      const at = picked.indexOf(tile);
      if (at < 0) { picked.push(tile); line.append(tile); } else { picked.splice(at, 1); pool.append(tile); }
      submit.disabled = !picked.length;
    } }, word);
    pool.append(tile);
  });
  return h("div", { class: "options" }, line, pool, submit);
}

function resultScreen({ right, total }, unit) {
  const perfect = total > 0 && right === total, todo = study.nextUnits(journal), left = todo.find((u) => lastSubject.units.includes(u)) ?? todo[0];
  if (journal.settings.effects) cue("done");
  show("result", { sky: "day" }, h("div", { class: "orb rise", "aria-hidden": "true" }),
    h("h1", {}, perfect ? "All right first time" : `${right} of ${total} right first time`),
    h("p", {}, perfect ? "These come back in a few days, to help them stick." : "The ones you missed come back tomorrow, so you can try them again."),
    main("Done", goBack),
    unit && left && button(`Next lesson: ${left.title}`, () => lessonScreen(left)));
  burst(app.querySelector(".orb"));
}

const practise = (ids, unit) => quiz({ ids, quit: goBack, next: (score) => {
  if (unit) {
    journal.learn.done[unit.id] = todayKey();
    takeUp(lastSubject);
    save();
    if (unit.lang === "fr") did("french");
  }
  resultScreen(score, unit);
} });

function learnScreen() {
  const waiting = study.due(journal, now()).length, log = day(), set5 = study.daily(journal, now());
  show("learn", { tab: "learn" }, h("h1", {}, "Learn"),
    h("div", { class: "panel glass" },
      h("div", {}, h("h2", {}, waiting ? `${waiting} ready to review` : "Today’s five"),
        h("p", {}, waiting ? "A quick mix, starting with what you’re about to forget." : "Five quick questions from your subjects.")),
      set5.length ? main("Start", () => practise(study.daily(journal, now()))) : h("p", {}, "Turn on a subject in Settings to begin."),
      log.answered > 0 && h("p", { class: "small" }, `${log.answered} answered today, ${log.correct} right`)),
    explained(HELP.subjects, list(SUBJECTS.map((s) => {
      const done = s.units.filter((u) => journal.learn.done[u.id]).length;
      return h("button", { type: "button", class: "row", onclick: () => subjectScreen(s) },
        h("span", { class: "grow" }, s.title, h("span", { class: "sub" }, s.about), h("progress", { max: String(s.units.length), value: String(done), "aria-label": `${done} of ${s.units.length} lessons done` })),
        h("span", { class: "small" }, `${done} of ${s.units.length}`), icon("next"));
    }))),
    section("Tools", list(
      link("Your screen time", day(yesterday()).screen ? `${study.hours(day(yesterday()).screen)} yesterday` : hasShortcut("screen") ? "Add yesterday’s" : "See where it goes", screenTimeScreen, "phone"),
      link("My cards", journal.learn.decks.length ? `${journal.learn.decks.reduce((n, d) => n + d.cards.length, 0)} cards` : "Revise anything from class", decksScreen, "cards"))));
}

const figure = (value, label) => h("div", {}, h("dd", {}, String(value)), h("dt", {}, label));

/** Starting a subject you hadn't chosen adds it to your daily five. */
function takeUp(subject) {
  if (journal.learn.subjects.includes(subject.id)) return;
  journal.learn.subjects.push(subject.id);
  say(`${subject.title} now comes up in your daily five. You can turn it off in Settings.`);
}

/** A language, learned in two steps: the words people use most, then lots of listening you can mostly follow. */
function languageScreen(subject) {
  lastSubject = subject;
  const known = study.wordsKnown(journal, subject), heard = Object.values(journal.days).reduce((n, d) => n + (d.listened ?? 0), 0), log = day();
  const units = (wanted) => subject.units.filter((u) => Boolean(u.top) === wanted).map(unitRow), phrases = units(false);
  const next = subject.units.find((u) => u.top && !journal.learn.done[u.id]), search = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${subject.title} comprehensible input beginner`)}`;
  show("subject", {}, back(), h("h1", {}, subject.title),
    h("dl", { class: "figures three" }, figure(known, "of 100 words"), figure(subject.stories.filter((x) => journal.learn.done[x.id]).length, `of ${subject.stories.length} stories`), figure(heard, "min in total")),
    next && main(`Learn ${next.title.toLowerCase()}`, () => lessonScreen(next)),
    explained(HELP.words, list(units(true))),
    explained(HELP.listening, list(subject.stories.map((x, i) => h("button", { type: "button", class: "row", onclick: () => storyScreen(x, subject) },
      h("span", { class: journal.learn.done[x.id] ? "badge" : "badge empty", "aria-hidden": "true" }, journal.learn.done[x.id] ? icon("check") : String(i + 1)), h("span", { class: "grow" }, h("span", { lang: subject.lang }, x.title), h("span", { class: "sub" }, x.about)), icon("next"))))),
    section("Watch something easy", h("p", {}, "Pick videos made for beginners, where pictures and gestures help you follow along."),
      h("a", { class: "second", href: search, target: "_blank", rel: "noopener" }, "Find videos on YouTube"),
      h("p", {}, log.listened ? `${log.listened} minutes logged today. Add more:` : "Then add the time you listened:"),
      list(h("div", { class: "row actions" }, [5, 10, 20, 30].map((n) => button(`${n} min`, () => { setDay({ listened: Math.min(1440, day().listened + n) }); say(`${n} minutes added.`); const y = scrollY; languageScreen(subject); scrollTo(0, y); }, { class: "quiet" }))))),
    phrases.length > 0 && section("Everyday phrases", list(phrases)),
    h("p", { class: "small" }, "Word order comes from ", h("a", { href: "https://github.com/hermitdave/FrequencyWords", target: "_blank", rel: "noopener" }, "FrequencyWords"), " (film and TV subtitles, CC BY-SA 4.0)."));
}

/** Listen first, check the meaning second, then see whether you got the gist. */
function storyScreen(story, subject, { next, quit } = {}) {
  lastSubject = subject;
  const began = Date.now(), voice = speaks(subject.lang), rows = story.lines.map(([line, meaning], i) => h("button", { type: "button", class: "row", "aria-expanded": "false", onclick: () => { stop(); rows[i].setAttribute("aria-expanded", "true"); mark(i); speak(line, subject.lang); } },
    h("span", { class: "grow" }, h("span", { lang: subject.lang }, line), h("span", { class: "sub" }, meaning))));
  let turn = 0, at = 0, playing = false, left = story.questions.length;
  const mark = (i) => rows.forEach((x, j) => x.classList.toggle("now", i === j));
  const play = main("Listen to the story", () => { if (playing) stop(); else { playing = true; play.textContent = "Pause"; line(); } });
  const stop = () => { turn++; playing = false; hush(); play.textContent = at ? "Carry on" : "Listen to the story"; };
  const line = () => {
    const mine = ++turn;
    mark(at);
    rows[at].scrollIntoView({ block: "nearest" });
    speak(story.lines[at][0], subject.lang, { rate: 0.75, done: () => {
      if (mine !== turn) return;
      if (++at < rows.length) { line(); return; }
      at = 0;
      mark(-1);
      playing = false;
      play.textContent = "Listen again";
    } });
  };
  const end = h("div", { class: "feedback", role: "status" });
  const finish = () => {
    setDay({ listened: Math.min(1440, day().listened + Math.min(10, Math.max(1, Math.round((Date.now() - began) / 60000)))) });
    journal.learn.done[story.id] = todayKey();
    takeUp(subject);
    save();
    did("story");
    if (journal.settings.effects) cue("done");
    end.replaceChildren(h("div", { class: "card good" }, h("h2", {}, "Story finished"), h("p", {}, "Play it again tomorrow. You’ll catch more each time.")), main("Done", next ?? goBack));
    end.scrollIntoView({ block: "nearest" });
  };
  const ask = ([question, ...choices]) => {
    const options = h("div", { class: "options" }, study.shuffle(choices).map((o) => h("button", { type: "button", class: "option", "data-answer": o, onclick: (e) => {
      for (const b of options.children) { b.disabled = true; if (b.dataset.answer === choices[0]) b.classList.add("right"); }
      if (o !== choices[0]) e.currentTarget.classList.add("wrong");
      if (journal.settings.effects) cue(o === choices[0] ? "right" : "wrong");
      if (--left === 0) finish();
    } }, o)));
    return h("div", { class: "ask" }, h("h3", {}, question), options);
  };
  const text = h("div", { class: "list glass story" }, rows);
  show("story-page", {}, next ? button("Stop", quit, { class: "quiet" }) : back(), h("h1", { lang: subject.lang }, story.title), h("p", {}, story.about),
    voice ? play : h("p", { class: "small" }, noVoice(subject)),
    h("p", { class: "small" }, "Listen once without checking. Then tap a line to hear it and see what it means."),
    text, button("Show all the English", (e) => { const on = text.classList.toggle("open"); e.currentTarget.textContent = on ? "Hide the English" : "Show all the English"; }, { class: "second" }),
    section("What happened?", story.questions.map(ask)), end);
  cleanup = () => { turn++; hush(); };
}

const noVoice = (subject) => `No ${subject.title} voice was found on this device, so you can’t hear it yet. On iPhone, look for Spoken Content in Settings > Accessibility to add one.`;

const unitRow = (u) => {
  const s = Math.round(study.strength(journal, u) * 100), done = journal.learn.done[u.id];
  return h("button", { type: "button", class: "row", onclick: () => lessonScreen(u) },
    h("span", { class: done ? "badge" : "badge empty" }, done && icon("check")),
    h("span", { class: "grow" }, u.title, h("progress", { max: "100", value: String(s), "aria-label": `${s}% secure` })), icon("next"));
};

function subjectScreen(subject) {
  if (subject.lang) { languageScreen(subject); return; }
  lastSubject = subject;
  show("subject", {}, back(), h("h1", {}, subject.title),
    h("p", {}, "Each lesson is about five minutes. The bar fills as you remember it over several weeks."),
    list(subject.units.map(unitRow)));
}

function lessonScreen(unit) {
  const subject = SUBJECTS.find((s) => s.units.some((u) => u.id === unit.id));
  lastSubject = subject;
  show("lesson", {}, back(), h("h1", {}, unit.title),
    h("ol", { class: "teach" }, unit.teach.map((t, i) => h("li", { class: "card" }, h("span", { class: "badge" }, String(i + 1)), h("p", {}, t)))),
    unit.words && section("Tap to hear", list(unit.words.map(([word, meaning, example, sense]) => h("button", { type: "button", class: "row", onclick: () => speak(example ? `${word}. ${example}` : word, unit.lang) },
      h("span", { class: "grow" }, h("span", { lang: unit.lang }, word), h("span", { class: "sub" }, meaning), example && h("span", { class: "sub example" }, h("i", { lang: unit.lang }, example), ` ${sense}`)), icon("sound"))))),
    unit.lang && !speaks(unit.lang) && h("p", { class: "small" }, noVoice(subject)),
    main("Practise", () => practise(study.lessonItems(unit), unit)));
}

/** Yesterday is a full day, so it's the one to log unless you say otherwise. */
let screenToday = false;
const yesterday = () => core.recentDays(2, now(), start())[0].key;
const screenKey = () => (screenToday ? todayKey() : yesterday());
const saveScreen = ({ total, apps }) => setDay({ screen: total, apps }, screenKey());

/** Reads what the shortcut copied. iPhone shows its own Paste button first. */
async function pasteScreen(then) {
  let found = null;
  try { found = phone.readScreenTime(await navigator.clipboard.readText()); } catch { /* not allowed, or empty */ }
  if (!found) { say("There’s no screen time to paste. Run the shortcut first, then tap Paste when iPhone asks."); return; }
  saveScreen(found);
  say(`${study.hours(found.total)} saved for ${screenToday ? "today so far" : "yesterday"}.`);
  then();
}

/** Two weeks of screen time, with this week against the one before. */
function screenTrend() {
  const days = core.recentDays(15, now(), start()).slice(...(day().screen ? [1] : [0, 14])).map((d) => ({ ...d, minutes: day(d.key).screen })), some = days.filter((d) => d.minutes);
  if (!some.length) return null;
  const top = Math.max(...some.map((d) => d.minutes)), average = (list) => { const on = list.filter((d) => d.minutes); return on.length ? Math.round(on.reduce((n, d) => n + d.minutes, 0) / on.length) : 0; };
  const week = average(days.slice(7)), before = average(days.slice(0, 7)), change = week - before;
  return section("Last 14 days", h("div", { class: "card" },
    h("div", { class: "bars", role: "img", "aria-label": some.map((d) => `${longDate(d.key)}: ${study.hours(d.minutes)}`).join(". ") }, days.map((d) => h("i", { class: d.minutes ? "" : "none", style: `--h: ${d.minutes / top}` }))),
    h("p", {}, week ? `${study.hours(week)} a day this week.` : "Nothing logged this week.", week && before ? ` That’s ${change ? `${study.hours(Math.abs(change))} ${change < 0 ? "less" : "more"} than` : "the same as"} the week before.` : "")));
}

function screenTimeScreen() {
  let { screen: minutes, apps } = day(screenKey()), trade = 15;
  const out = h("div", { "aria-live": "polite", class: "stack" }), connected = hasShortcut("screen"), setup = SHORTCUTS.find((x) => x.id === "screen");
  const left = study.nextUnits(journal), all = study.UNITS.length;
  const fill = () => {
    if (!minutes) { out.replaceChildren(); return; }
    const n = study.lessonsIn(minutes), fits = left.slice(0, Math.min(n, 5)), trend = screenTrend();
    const yearly = Math.round(trade * 365 / 60), weekly = study.lessonsIn(trade * 7);
    out.replaceChildren(
      h("div", { class: "panel glass" }, h("p", {}, `${study.hours(minutes)} is enough time for`), h("p", { class: "huge" }, n === 1 ? "1 lesson" : `${n} lessons`),
        h("p", {}, n >= all ? `That’s more than all ${all} lessons here, in one day.` : `There are ${all} here. Each takes about five minutes.`)),
      apps.length > 0 ? section("Where it went", list(apps.map(([name, m]) => h("div", { class: "row" }, h("span", { class: "grow" }, name, h("progress", { max: String(apps[0][1]), value: String(m), "aria-hidden": "true" })), h("span", {}, study.hours(m)))))) : "",
      trend ?? "",
      fits.length > 0 ? section("You could have learned", list(fits.map((u) => { const s = SUBJECTS.find((x) => x.units.includes(u)); return link(u.title, s.title, () => lessonScreen(u), "learn"); }))) : h("p", {}, "You’ve finished every lesson. Reviews keep them fresh."),
      h("section", {}, choices("Trade a little of it", [10, 15, 30, 60].map((m) => [m, `${m} min`]), trade, (v) => { trade = v; fill(); }),
        h("p", {}, `${trade} minutes a day is ${yearly} hours a year, or about ${weekly} lessons and reviews a week. You’d still have ${study.hours(Math.max(minutes - trade, 0))} of your screen time.`)));
  };
  // A total typed by hand no longer matches the list of apps.
  const pickTime = (label, value, options, change) => select(label, value, options, (v) => { change(Number(v)); apps = []; saveScreen({ total: minutes, apps }); fill(); });
  const hoursNow = () => Math.floor(minutes / 60);
  show("screentime", {}, back(), h("h1", {}, "Your screen time"),
    connected ? [h("p", {}, "Two taps: get it, then paste it."), h("a", { class: "second", href: phone.shortcut(setup.name) }, "Get my screen time"), main("Paste my screen time", () => pasteScreen(screenTimeScreen))]
      : list(link("Connect Screen Time", "Bring in your total and top apps with a shortcut", () => shortcutScreen(setup), "phone")),
    choices("Which day?", [[false, "Yesterday"], [true, "Today so far"]], screenToday, (v) => { screenToday = v; screenTimeScreen(); }),
    section("Or enter the total yourself", list(pickTime("Hours", hoursNow(), Array.from({ length: 25 }, (_, i) => [i, String(i)]), (v) => { minutes = Math.min(1440, v * 60 + minutes % 60); }),
      pickTime("Minutes", minutes % 60, Array.from({ length: 60 }, (_, i) => [i, String(i)]), (v) => { minutes = Math.min(1440, hoursNow() * 60 + v); })),
    h("p", { class: "small" }, "You’ll find it in Settings > Screen Time.")),
    out);
  fill();
}

const newID = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function decksScreen() {
  const { decks } = journal.learn;
  show("decks", {}, back(), h("h1", {}, "My cards"),
    h("p", {}, "Make cards for anything you’re studying. They join your daily reviews."),
    !decks.length && h("div", { class: "card empty" }, icon("cards"), h("p", {}, "No sets yet. Name one below, then paste in your notes.")),
    decks.length > 0 && list(decks.map((d) => link(d.name, d.cards.length === 1 ? "1 card" : `${d.cards.length} cards`, () => deckScreen(d)))),
    lineForm("New set", "Name, such as Chapter 4", "Add", (name) => { const d = { id: newID(), name, cards: [] }; decks.push(d); save(); deckScreen(d); }));
}

function deckScreen(deck) {
  let text = "";
  const add = main("Add cards", () => {
    const found = study.parseCards(text);
    if (!found.length) { say("Put an equals sign between the two sides, like: mitosis = cell division."); return; }
    deck.cards.push(...found.map((c) => ({ id: newID(), ...c })));
    save();
    say(found.length === 1 ? "1 card added." : `${found.length} cards added.`);
    deckScreen(deck);
  }, { disabled: true });
  const drop = (card) => { delete journal.learn.items[`deck:${deck.id}:${card.id}`]; };
  show("deck", {}, back(), h("h1", {}, deck.name),
    deck.cards.length > 0 && main("Practise", () => practise(study.shuffle(deck.cards).slice(0, 15).map((c) => `deck:${deck.id}:${c.id}`))),
    section("Add cards", h("p", {}, "One per line, with an equals sign between the two sides. You can also paste tab-separated text exported from Quizlet or Anki."),
      field("", "New cards", (v) => { text = v; add.disabled = !v.trim(); }, { rows: 4, placeholder: "mitosis = cell division" }), add),
    deck.cards.length > 0 && section("In this set", list(deck.cards.map((c) => h("div", { class: "row" }, h("span", { class: "grow" }, c.front, h("span", { class: "sub" }, c.back)),
      button("Remove", () => { deck.cards = deck.cards.filter((x) => x !== c); drop(c); save(); deckScreen(deck); }, { "aria-label": `Remove ${c.front}` }))))),
    button("Delete this set", () => {
      if (!confirm(`Delete ${deck.name} and its cards?`)) return;
      deck.cards.forEach(drop);
      journal.learn.decks = journal.learn.decks.filter((d) => d !== deck);
      save();
      decksScreen();
    }));
}

function focusScreen() {
  let minutes = 25, task = day().priority;
  show("focus", {}, back(), h("h1", {}, "Focus"),
    h("p", {}, "Choose one task and start the timer. Put your phone out of reach if you can."),
    section("What are you working on?", field(task, "Your task", (v) => { task = v; }, { rows: 1, placeholder: "One task" })),
    choices("How long?", [15, 25, 45, 60].map((m) => [m, `${m} min`]), minutes, (v) => { minutes = v; }),
    list(soundSelect(), !hasShortcut("timer") && link("Ring when my phone is locked", "Set up a real iPhone timer", () => shortcutScreen(SHORTCUTS[0]), "bell")),
    main("Start", () => focusTimer(minutes, task.trim())));
}

/** Runs on the clock, so locking the phone doesn't pause it. */
function focusTimer(minutes, task) {
  const total = minutes * 60000, end = Date.now() + total, sound = createSound(journal.settings.sound);
  const ring = h("div", { class: "ring" }), clock = h("p", { class: "clock", role: "timer" });
  const phoneTimer = h("a", { class: "second" }, "Ring on my iPhone too");
  ring.append(clock);
  let wake = null, over = false;
  const log = () => { const spent = Math.min(minutes, Math.floor((total - Math.max(0, end - Date.now())) / 60000)); if (spent > 0) setDay({ focus: day().focus + spent }); return spent; };
  const draw = () => {
    const left = Math.max(0, end - Date.now()), s = Math.ceil(left / 1000);
    clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    ring.style.setProperty("--done", String(1 - left / total));
    phoneTimer.href = phone.shortcut("Dawnkeep Timer", String(Math.max(1, Math.round(left / 60000))));
    if (left > 0) return;
    sound.bell();
    log();
    const ours = task && task === day().priority && !day().priorityDone;
    show("result", { sky: "day" }, h("div", { class: "orb rise", "aria-hidden": "true" }), h("h1", {}, `${minutes} minutes of focus`),
      ours ? [h("p", {}, `Did you finish “${task}”?`), main("Yes, it’s done", () => { setDay({ priorityDone: true }); say("Priority done."); todayScreen(); }), button("Not yet", goBack, { class: "second" })]
        : [h("p", {}, "Take five minutes away from a screen before the next one."), main("Done", goBack)], button("Take a minute to breathe", breakScreen));
    burst(app.querySelector(".orb"));
  };
  const awake = async () => { try { const l = await navigator.wakeLock?.request("screen"); if (over) l?.release(); else wake = l; } catch { /* not supported */ } };
  const visible = () => { if (!document.hidden) { awake(); sound.resume(); draw(); } };
  show("ritual sit", { sky: "first" }, h("h1", { class: "hidden" }, "Focus"), task && h("p", { class: "cue" }, task), h("div", { class: "stage" }, ring),
    h("p", { class: "small" }, hasShortcut("timer") ? "Tap below and Clock will ring even when your phone is locked." : "The timer keeps going if you lock your phone, but the bell only rings with Dawnkeep open."),
    hasShortcut("timer") && phoneTimer,
    button("End now", () => { const spent = log(); say(spent ? `${spent} min of focus saved.` : "Stopped before the first minute, so nothing was saved."); goBack(); }));
  const timer = setInterval(draw, 500);
  document.addEventListener("visibilitychange", visible);
  awake();
  cleanup = () => { over = true; clearInterval(timer); document.removeEventListener("visibilitychange", visible); wake?.release(); sound.stop(); };
  draw();
}

// ---------- vision ----------

async function visionScreen() {
  let has = false;
  try { has = Boolean(await loadRecording()); } catch { /* treated as none */ }
  let recorder = null, stream = null, left = false;
  const status = h("p", { role: "status" }, has
    ? "You’ll hear your own recording. Record again if you change the words."
    : "You’ll hear the system voice. Your own voice works better.");
  const record = main(has ? "Record again" : "Record my voice", async () => {
    if (recorder) { recorder.stop(); return; }
    try {
      audioMode("auto");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (left) { stream.getTracks().forEach((t) => t.stop()); return; }
      const parts = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      recorder.onstop = async () => {
        const type = recorder.mimeType;
        stream.getTracks().forEach((t) => t.stop());
        recorder = null;
        try {
          if (!parts.length) throw new Error("empty");
          await saveRecording(new Blob(parts, { type }));
          hasVoice = true;
        } catch { say("That recording couldn’t be saved. Try again."); }
        if (!left) visionScreen();
      };
      recorder.start();
      record.textContent = "Stop and save";
      status.textContent = "Recording. Read your vision aloud.";
    } catch {
      recorder = null;
      stream?.getTracks().forEach((t) => t.stop());
      status.textContent = "Dawnkeep couldn’t use the microphone. Allow it when asked, then try again.";
    }
  });
  const chosen = PACKS.filter((p) => journal.packs.includes(p.id)).map((p) => p.title).join(", ");
  show("vision", { tab: "vision" }, h("h1", {}, "Vision"),
    h("p", {}, "The words you hear each morning. Tap to edit."),
    h("div", { class: "reading" }, field(journal.vision, "Your vision", (v) => { journal.vision = v; save(); }, { rows: 3 })),
    list(link("One-year goal", journal.goal.text || "Not set yet", goalScreen, "today"), link("Hear it now", "Listen without starting your morning", () => listen(goBack, null), "sound")),
    explained(HELP.board, list(link("Open your vision board", "Photos of what you’re working towards", boardScreen))),
    explained(HELP.voice, status, record,
      has && button("Use the system voice", async () => {
        try { await deleteRecording(); hasVoice = false; } catch { say("The recording couldn’t be removed."); }
        visionScreen();
      })),
    explained(HELP.affirmations, list(link("Choose affirmations", chosen || (journal.ownLines.trim() ? "Your own" : "None chosen"), affirmationsScreen))),
    !has && section("System voice", voiceControls()));
  cleanup = () => { left = true; if (recorder?.state === "recording") recorder.stop(); };
}

async function boardScreen() {
  let photos = [];
  try { photos = await loadPhotos(); } catch { say("Photos can’t be saved in this browser."); }
  const urls = photos.map(photoURL);
  const file = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true, onchange: async () => {
    const picked = [...file.files].slice(0, Math.max(0, 12 - photos.length));
    let failed = 0;
    for (const f of picked) { try { await addPhoto(f); } catch { failed++; } }
    if (failed) say(failed === 1 ? "One photo couldn’t be added." : `${failed} photos couldn’t be added.`);
    else if (picked.length < file.files.length) say("A board holds 12 photos, so only the first few were added.");
    boardScreen();
  } });
  const edit = (p, url) => {
    let caption = p.caption;
    show("picture", {}, backTo(boardScreen, "Board"), h("h1", {}, "Photo"), h("img", { class: "large", src: url, alt: p.caption }),
      field(caption, "What does this stand for?", (v) => { caption = v; }, { rows: 1 }),
      main("Save", async () => { try { await updatePhoto({ ...p, caption: caption.trim() }); } catch { say("That couldn’t be saved."); } boardScreen(); }),
      button("Remove this photo", async () => { try { await deletePhoto(p.id); } catch { say("That couldn’t be removed."); } boardScreen(); }));
  };
  show("vision-board", {}, back(), h("h1", {}, "Vision board"),
    h("p", {}, "Choose photos that remind you what you’re working towards. They play while you listen to your vision, and never leave this phone."),
    photos.length > 0 && h("div", { class: "board" }, photos.map((p, i) => h("button", { type: "button", class: "photo", "aria-label": p.caption || `Photo ${i + 1}`, onclick: () => edit(p, urls[i]) },
      h("img", { src: urls[i], alt: "" }), p.caption && h("span", {}, p.caption)))),
    !photos.length && h("div", { class: "board" }, ["A person", "A place", "Something you’re making", "How you want to feel"].map((t) => h("button", { type: "button", class: "photo blank", onclick: () => file.click() }, icon("add"), h("strong", {}, t)))),
    photos.length < 12 ? photos.length > 0 && main("Add photos", () => file.click()) : h("p", {}, "Your board is full. Remove a photo to add another."), file,
    photos.length > 0 && h("p", { class: "small" }, "Photos aren’t included in backups."));
}

function voiceControls() {
  const synth = window.speechSynthesis, language = navigator.language.slice(0, 2);
  const voices = (synth?.getVoices?.() ?? []).filter((v) => v.lang?.startsWith(language));
  return [list(
    voices.length > 0 && select("Voice", journal.settings.voice, [["", "Automatic"], ...voices.map((v) => [v.voiceURI, v.name])], (v) => set({ voice: v })),
    select("Speed", journal.settings.rate, [[75, "Slow"], [90, "Calm"], [100, "Normal"], [115, "Brisk"]], (v) => set({ rate: Number(v) }))),
  h("p", { class: "small" }, "iPhone has better voices to download in Settings > Accessibility. Look for Spoken Content.")];
}

function affirmationsScreen() {
  show("affirmations", {}, back(), h("h1", {}, "Affirmations"),
    h("p", {}, "Read after your vision. If you record your own voice, say them yourself."),
    section("Your own", field(journal.ownLines, "Your own affirmations", (v) => { journal.ownLines = v; save(); }, { placeholder: "One per line" })),
    section("Collections", list(PACKS.map((p) => check(p.title, journal.packs.includes(p.id), (on) => {
      journal.packs = journal.packs.filter((id) => id !== p.id).concat(on ? p.id : []);
      save();
    }, p.lines.join(" "))))));
}

// ---------- journal ----------

/** The year appears only when it isn't this one. */
const longDate = (key) => core.fromKey(key).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", ...(core.fromKey(key).getFullYear() === now().getFullYear() ? {} : { weekday: undefined, year: "numeric" }) });

function journalScreen() {
  const results = h("div", { role: "region", "aria-label": "Entries" });
  let limit = 60;
  const fill = (query) => {
    const found = core.entries(journal, now(), query);
    results.replaceChildren(found.length
      ? list(found.slice(0, limit).map(([key, d]) => link(longDate(key), d.gratitude || d.good || d.reflection || d.priority || `Mood: ${MOODS[d.mood - 1]}`, () => entryScreen(key))),
        found.length > limit && button("Show more", () => { limit += 60; fill(query); }, { class: "row quiet" }))
      : query ? h("p", {}, "Nothing matches that.") : h("div", { class: "stack" }, h("p", {}, "What you write each morning and evening collects here."), list(link("Write an evening review", "", eveningScreen, "evening"))));
  };
  const search = h("input", { type: "search", "aria-label": "Search your journal", placeholder: "Search", oninput: () => { limit = 60; fill(search.value); } });
  fill("");
  show("journal", { tab: "journal" }, h("h1", {}, "Journal"), h("p", {}, "Everything you’ve written, newest first."), search, results,
    journal.notes.some((n) => n.kind === "thought") && section("Thought through", list(journal.notes.filter((n) => n.kind === "thought").map((n) => link(n.title, longDate(n.date), () => noteScreen(n))))));
}

function noteScreen(note) {
  show("note", {}, back(), h("h1", {}, note.title), h("p", {}, longDate(note.date)), h("div", { class: "card stack" }, note.text.split(/\n\n+/).map((p) => { const [q, ...a] = p.split("\n"); return h("div", {}, h("h2", {}, q), h("p", {}, a.join("\n"))); })),
    button("Delete this", () => { if (!confirm("Delete this note?")) return; journal.notes = journal.notes.filter((n) => n !== note); save(); journalScreen(); }));
}

function entryScreen(key, from = journalScreen, label = "Journal") {
  const edit = (name, title) => section(title, field(day(key)[name], title, (v) => setDay({ [name]: v }, key), { rows: 2, placeholder: "Nothing written" }));
  show("entry", {}, backTo(from, label), h("h1", {}, longDate(key)),
    moodPicker(key, "Mood"), edit("gratitude", "Grateful for"), edit("priority", "Priority"), edit("good", "What went well"), edit("reflection", "What stayed with you"));
}

// ---------- progress ----------

function progressScreen(shown) {
  const s = core.stats(journal, now()), today = todayKey(), current = core.fromKey(today);
  const month = shown ?? new Date(current.getFullYear(), current.getMonth(), 1);
  const move = (by) => progressScreen(new Date(month.getFullYear(), month.getMonth() + by, 1));

  const calendar = h("div", { class: "calendar" },
    core.recentDays(7, new Date(2027, 0, 10, 12), 0).map(({ date }) => h("span", { class: "head", "aria-hidden": "true" }, date.toLocaleDateString(undefined, { weekday: "narrow" }))),
    core.monthGrid(month.getFullYear(), month.getMonth()).map((key) => {
      if (!key) return h("span", {});
      const d = journal.days[key];
      return h("button", { type: "button", class: d?.done ? "done" : "", disabled: key > today, "aria-label": `${longDate(key)}${d?.done ? ", done" : ""}`,
        "aria-current": key === today ? "date" : undefined, onclick: () => entryScreen(key, () => progressScreen(month), "Progress") }, String(Number(key.slice(8))));
    }));

  const recent = core.recentDays(30, now(), start()).map(({ key }) => day(key));
  const rated = recent.filter((d) => d.mood);
  const moods = h("div", { class: "moods", role: "img", "aria-label": `Mood on ${rated.length} of the last 30 days. Average: ${rated.length ? MOODS[Math.round(rated.reduce((a, d) => a + d.mood, 0) / rated.length) - 1] : "none"}` },
    recent.map((d) => { const bar = h("span", { class: d.mood ? "" : "none" }); bar.style.height = `${d.mood ? d.mood * 20 : 4}%`; return bar; }));

  const actions = Object.entries(journal.weeks).filter(([, a]) => a.text).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 12);

  show("progress", { tab: "progress" }, h("h1", {}, "Progress"),
    h("dl", { class: "figures" }, figure(s.run, "in a row"), figure(s.best, "best run"), figure(s.mornings, s.mornings === 1 ? "morning" : "mornings"), figure(s.minutes, "min still")),
    h("section", {}, h("div", { class: "between" }, h("h2", {}, month.toLocaleDateString(undefined, { month: "long", year: "numeric" })),
      h("div", {}, button(icon("back"), () => move(-1), { class: "round", "aria-label": "Previous month" }),
        button(icon("next"), () => move(1), { class: "round", "aria-label": "Next month", disabled: month.getFullYear() === current.getFullYear() && month.getMonth() === current.getMonth() }))), calendar),
    explained(HELP.mood, rated.length ? h("div", { class: "card" }, moods) : h("p", {}, "Pick a mood in the morning or evening and it’ll show here."),
      rated.length > 0 && h("p", { class: "between small" }, h("span", {}, "30 days ago"), h("span", {}, "Taller is better"), h("span", {}, "Today")),
      s.moodGap && h("p", {}, `Your mood averages ${s.moodGap.with.toFixed(1)} out of 5 on days you did your morning, and ${s.moodGap.without.toFixed(1)} on days you didn’t. That’s a pattern, not proof.`)),
    learningProgress(),
    journal.habits.length > 0 && explained(HELP.habitCount, list(journal.habits.map((x) => {
      const n = recent.filter((d) => d.habits.includes(x.id)).length;
      return h("div", { class: "row" }, h("span", { class: "grow" }, x.name, h("progress", { max: "30", value: String(n), "aria-label": `${x.name}: ${n} of 30 days` })), h("span", {}, `${n} ${n === 1 ? "day" : "days"}`));
    }))),
    actions.length > 0 && section("Weekly actions", list(actions.map(([k, a]) => h("div", { class: "row" },
      h("span", { class: "grow" }, a.text, h("span", { class: "sub" }, `Week of ${core.fromKey(k).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`)), h("span", {}, a.done ? "Done" : "Not done"))))));
}

function learningProgress() {
  const days = core.recentDays(30, now(), start()).map(({ key }) => day(key)), sum = (name) => days.reduce((n, d) => n + d[name], 0);
  const answered = sum("answered"), focus = sum("focus"), screens = days.filter((d) => d.screen).map((d) => d.screen);
  const walked = days.filter((d) => d.steps).map((d) => d.steps);
  const secure = study.UNITS.filter((u) => study.strength(journal, u) >= 1).length;
  const row = (label, value, open) => h("button", { type: "button", class: "row", onclick: open }, h("span", { class: "grow" }, label), h("span", {}, value), icon("next"));
  return explained(HELP.learned, list(
    answered > 0 && row("Questions answered", `${answered}, ${Math.round(sum("correct") / answered * 100)}% right`, learnScreen),
    row("Lessons finished", `${study.UNITS.filter((u) => journal.learn.done[u.id]).length} of ${study.UNITS.length}`, learnScreen), row("Lessons that have stuck", String(secure), learnScreen),
    focus > 0 && row("Focus time", study.hours(focus), focusScreen),
    row("Average screen time", screens.length ? study.hours(Math.round(screens.reduce((a, b) => a + b, 0) / screens.length)) : "Connect", screenTimeScreen),
    sum("listened") > 0 && row("Listening", study.hours(sum("listened")), learnScreen),
    walked.length > 0 && row("Average steps", Math.round(walked.reduce((a, b) => a + b, 0) / walked.length).toLocaleString(), () => shortcutScreen(SHORTCUTS.find((x) => x.id === "steps")))));
}

// ---------- settings ----------

function settingsScreen() {
  const s = journal.settings;
  const time = h("input", { type: "time", value: `${String(Math.floor(s.startMinute / 60)).padStart(2, "0")}:${String(s.startMinute % 60).padStart(2, "0")}`,
    onchange: () => {
      const [a, b] = time.value.split(":").map(Number);
      if (Number.isInteger(a) && Number.isInteger(b)) set({ startMinute: a * 60 + b });
    } });
  const stepRow = (key, title) => check(title, s.steps[key], (on) => {
    const steps = { ...s.steps, [key]: on };
    // A ritual needs at least one step.
    if (Object.values(steps).some(Boolean)) set({ steps }); else { say("Keep at least one step."); settingsScreen(); }
  }, "", true);
  const file = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: async () => {
    if (!file.files[0]) return;
    try {
      const next = core.restore(JSON.parse(await file.files[0].text()));
      if (!confirm("Replace everything in Dawnkeep with this backup?")) return;
      journal = next;
      save();
      home();
    } catch { say("That file isn’t a Dawnkeep backup. Nothing was changed."); }
  } });
  show("settings", {}, back(), h("h1", {}, "Settings"),
    list(link("How Dawnkeep works", "The tour, and a short guide to every part", guideScreen, "help"),
      link("Your iPhone", "Weather, steps, timers, Reminders and the app lock", phoneScreen, "phone")),
    section("Morning", list(
      h("label", { class: "row" }, h("span", { class: "grow" }, "New day starts at"), time),
      stepRow("gratitude", "Gratitude"), stepRow("vision", "Hear my vision"), stepRow("still", "Stillness"), stepRow("learn", "Quick questions"),
      check("Allow a rest day", s.rest, (v) => set({ rest: v }), "One missed morning in seven won’t end your run", true))),
    section("Stillness", list(
      select("Length", s.minutes, [...new Set([1, 2, 3, 5, 10, 15, 20, 30, 45, 60, s.minutes])].sort((a, b) => a - b).map((m) => [m, `${m} min`]), (v) => set({ minutes: Number(v) })),
      soundSelect(),
      select("Animation", s.scene, SCENES, (v) => set({ scene: v })),
      select("Bell", s.bell, [[0, "At the end"], [1, "Every minute"], [2, "Every 2 min"], [5, "Every 5 min"], [10, "Every 10 min"]], (v) => set({ bell: Number(v) })))),
    breathPicker(),
    section("Learning", list(SUBJECTS.map((x) => check(x.title, journal.learn.subjects.includes(x.id), (on) => {
      journal.learn.subjects = core.SUBJECT_IDS.filter((id) => (id === x.id ? on : journal.learn.subjects.includes(id)));
      save();
    }, "", true)), check("Sound effects", s.effects, (v) => set({ effects: v }), "", true))),
    section("App lock", list(
      link("Set up the lock", "Uses the free app Foqos and Shortcuts", lockGuide),
      check("Show “Open my apps” when I finish", s.unlock, (v) => set({ unlock: v }), "", true))),
    section("Your data", h("p", {}, "Your journal stays on this phone, so deleting the app deletes your journal. Backups don’t include your voice recording."),
      list(link("Save a backup", journal.lastBackup ? `Last saved ${longDate(journal.lastBackup)}` : "Never saved", backup),
        link("Export as text", "A copy you can read or print", () => shareFile("dawnkeep-journal.txt", core.toText(journal, now()), "text/plain")),
        link("Restore a backup", "", () => file.click())), file));
}

/** Resolves true once the file has been handed over. */
async function shareFile(name, text, type) {
  const f = new File([text], name, { type });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === "AbortError") return false; }
  }
  const url = URL.createObjectURL(f);
  h("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

async function backup() {
  const stamp = todayKey();
  if (!await shareFile("dawnkeep-backup.json", JSON.stringify({ ...journal, lastBackup: stamp }, null, 2), "application/json")) return;
  journal.lastBackup = stamp;
  save();
  if (screen === "settings") settingsScreen(); else if (screen === "today") todayScreen();
}

const shortcutURL = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}`;

/** One instruction per screen. The place is saved, because each step means leaving the app. */
function lockGuide() {
  const at = Math.min(journal.settings.lockStep, LOCK.length - 1), { title, steps, note, href, action } = LOCK[at];
  const go = (n) => { set({ lockStep: n }); lockGuide(); };
  const last = at === LOCK.length - 1;
  show(`lock step${at}`, {}, back(),
    h("div", {}, h("div", { class: "steps", "aria-hidden": "true" }, LOCK.map((_, j) => h("span", { class: j <= at ? "on" : "" }))),
      h("p", { class: "small" }, `App lock, step ${at + 1} of ${LOCK.length}`)),
    h("h1", {}, title),
    h("div", { class: "card" }, h("ol", {}, steps.map((s) => h("li", {}, s)))),
    note && h("p", {}, note),
    href && h("a", { class: "second", href: href === "test" ? shortcutURL : href, ...(href.startsWith("https") ? { target: "_blank", rel: "noopener" } : {}) }, action),
    last
      ? main("It worked", () => { set({ unlock: true, lockStep: 0 }); say("The lock is ready. “Open my apps” will appear when you finish your morning."); todayScreen(); })
      : main("Done, next step", () => go(at + 1)),
    last && section("If it didn’t work", h("div", { class: "list" }, HELP.trouble.map(({ title: t, text }) =>
      h("details", { name: "trouble" }, h("summary", { class: "row" }, h("span", { class: "grow" }, t), icon("next")), h("div", { class: "answer" }, h("p", {}, text)))))),
    at > 0 && button("Previous step", () => go(at - 1)));
}

// ---------- start ----------

const home = () => { if (journal.onboarded) { todayScreen(); firstTour(); } else welcome(); };
document.addEventListener("visibilitychange", () => {
  if (document.hidden && journal.settings.badge) phone.badge(leftToday(journal, now()));
  // A new day may have started, but never redraw over half-written text.
  const typing = /^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName);
  if (!document.hidden && screen === "today" && !typing) todayScreen();
});
if ("serviceWorker" in navigator) {
  const updating = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register("sw.js").catch(() => {});
  // A new version that arrives while you're still on the first screen takes over at once. Otherwise it waits for next time.
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (updating && performance.now() < 15000 && trail.length < 2 && !document.querySelector("dialog") && !/^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName)) location.reload(); }, { once: true });
}
window.speechSynthesis?.getVoices?.(); // Starts loading the voice list.
/** The opening screen leaves once the app is ready and the sun is up, or as soon as you tap it. */
function openUp() {
  const splash = document.getElementById("splash");
  if (!splash) return;
  const go = () => { splash.classList.add("gone"); setTimeout(() => splash.remove(), 400); };
  splash.addEventListener("pointerdown", go);
  setTimeout(go, matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : Math.max(0, 1500 - performance.now()));
}
home();
openUp();
loadRecording().then((r) => { hasVoice = Boolean(r); if (hasVoice && screen === "today" && !document.querySelector("dialog")) todayScreen(); }).catch(() => {});
