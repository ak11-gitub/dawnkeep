import * as core from "./core.js";
import { h, icon, button, main, section, list, link, check, select, field, lineForm, choices } from "./ui.js";
import { audioMode, recordedPlayer, spokenPlayer, createSound } from "./audio.js";
import { saveRecording, loadRecording, deleteRecording } from "./recording.js";

const { QUESTIONS, PACKS, MOODS, BREATHS, SOUNDS } = core;
const KEY = "dawnkeep";
const SHORTCUT = "Dawnkeep Unlock";
const app = document.getElementById("app");
const tabs = document.getElementById("tabs");
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

let notice = "";
let journal = load();
let screen = "";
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

// ---------- screens ----------

function say(message) { notice = message; document.getElementById("notice").textContent = message; }

const TABS = [["today", "Today", () => todayScreen()], ["vision", "Vision", () => visionScreen()], ["journal", "Journal", () => journalScreen()], ["progress", "Progress", () => progressScreen()]];

/** `sky` paints the whole screen for the ritual; `tab` shows the tab bar. */
function show(name, { sky = "", tab = "" } = {}, ...children) {
  cleanup();
  cleanup = () => {};
  screen = name;
  if (sky) document.documentElement.dataset.sky = sky; else delete document.documentElement.dataset.sky;
  app.className = name;
  app.replaceChildren(...children.flat(2).filter(Boolean));
  tabs.hidden = !tab;
  tabs.replaceChildren(...(tab ? TABS.map(([id, label, open]) =>
    h("button", { type: "button", onclick: open, "aria-current": id === tab ? "page" : undefined }, icon(id), label)) : []));
  scrollTo(0, 0);
  const title = app.querySelector("h1");
  if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  document.getElementById("notice").textContent = notice;
  notice = "";
}

const back = (to, label = "Back") => h("nav", {}, h("button", { type: "button", onclick: to }, icon("back"), label));

// ---------- first run ----------

function welcome() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios && !standalone) {
    show("setup", { sky: "night" },
      h("h1", {}, "Put this on your Home Screen first"),
      h("p", {}, "It then opens like an app, and iOS keeps your words safe. Anything you write in Safari stays in Safari."),
      h("ol", {},
        h("li", {}, "Tap the Share button. It may be behind the ••• button."),
        h("li", {}, "Choose Add to Home Screen."),
        h("li", {}, "Open Dawnkeep from its new icon.")),
      button("Carry on in the browser", question));
    return;
  }
  show("setup", { sky: "night" },
    h("h1", {}, "Your words, before the world’s"),
    h("p", {}, "Answer five questions. Dawnkeep turns them into a short vision that you’ll hear every morning."),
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
    journal.onboarded = true;
    save();
    navigator.storage?.persist?.();
    todayScreen();
  });
  show("setup", { sky: "day" },
    h("h1", {}, "Your vision"),
    h("p", {}, "Change anything that doesn’t sound like you."),
    field(text, "Your vision", (v) => { text = v; keep.disabled = !core.tidy(v); }, { rows: 8 }),
    keep,
    button("Back", () => { step = QUESTIONS.length - 1; question(); }));
}

// ---------- today ----------

const unlockLink = () => h("a", { class: "main", href: `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}` }, "Open my apps");

function ritualSummary() {
  const s = journal.settings;
  const parts = [s.steps.gratitude && "gratitude", s.steps.vision && "your vision", s.steps.still && `${s.minutes} min of stillness`].filter(Boolean);
  const text = parts.length > 1 ? `${parts.slice(0, -1).join(", ")}, then ${parts.at(-1)}` : parts[0];
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}

function todayScreen() {
  const log = day(), wk = core.weekKey(now(), start()), action = journal.weeks[wk];
  const run = core.streak(journal.days, now(), start(), journal.settings.rest);
  const redraw = () => { const y = scrollY; todayScreen(); scrollTo(0, y); };

  const hero = h("header", { class: log.done ? "hero risen" : "hero" },
    h("div", { class: "sun", "aria-hidden": "true" }),
    h("div", { class: "bar" },
      h("p", {}, now().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })),
      button(icon("settings"), settingsScreen, { "aria-label": "Settings", class: "round" })),
    h("h1", {}, log.done ? "The day is yours." : "Your words first."),
    h("p", {}, log.done ? log.gratitude && `Grateful for: ${log.gratitude}` : ritualSummary()),
    log.done ? journal.settings.unlock && unlockLink() : main("Begin", beginRitual));

  const week = h("ol", { class: "week" }, core.recentDays(7, now(), start()).map(({ date, key }) => {
    const done = journal.days[key]?.done;
    return h("li", { class: done ? "done" : "" },
      h("span", { class: "dot", "aria-hidden": "true" }),
      h("span", { "aria-hidden": "true" }, date.toLocaleDateString(undefined, { weekday: "narrow" })),
      h("span", { class: "hidden" }, `${date.toLocaleDateString(undefined, { weekday: "long" })}: ${done ? "done" : "not done"}`));
  }));

  const priority = log.priority
    ? list(check(log.priority, log.priorityDone, (v) => setDay({ priorityDone: v })),
      button("Change", () => { setDay({ priority: "", priorityDone: false }); redraw(); }, { class: "row quiet" }))
    : lineForm("Today’s priority", "The one thing that matters today", "Set", (t) => { setDay({ priority: t }); redraw(); });

  const weekly = action
    ? list(check(action.text, action.done, (v) => { action.done = v; save(); }),
      button("Change", () => { delete journal.weeks[wk]; save(); redraw(); }, { class: "row quiet" }))
    : lineForm("This week’s one action", "The step that moves your year", "Set", (t) => { journal.weeks[wk] = { text: t, done: false }; save(); redraw(); });

  const habits = journal.habits.map((x) => check(x.name, log.habits.includes(x.id), (on) =>
    setDay({ habits: day().habits.filter((id) => id !== x.id).concat(on ? x.id : []) })));

  const stale = Object.keys(journal.days).length >= 7 && (!journal.lastBackup || now() - core.fromKey(journal.lastBackup) > 30 * 864e5);

  show("today", { tab: "today" }, hero,
    h("div", { class: "page" },
      section(run === 1 ? "1 morning in a row" : `${run} mornings in a row`, week),
      section("Today’s priority", priority),
      section("Habits", list(...habits, link(habits.length ? "Edit habits" : "Add a habit", "", habitsScreen))),
      section("This week’s one action", weekly),
      section("Any time", list(
        link("Take a minute", "A short breathing break", breakScreen),
        link("Evening review", log.good || log.reflection ? "Written today" : "Close the day and set up tomorrow", eveningScreen),
        stale && link("Save a backup", "Your journal only exists on this phone", backup)))));
}

function habitsScreen() {
  show("habits", {}, back(todayScreen, "Today"), h("h1", {}, "Habits"),
    h("p", {}, "Small things you want to do most days. Add as many as you like."),
    lineForm("New habit", "Walk for ten minutes", "Add", (t) => {
      journal.habits.push({ id: `${Date.now().toString(36)}${journal.habits.length}`, name: t });
      save();
      habitsScreen();
    }),
    journal.habits.length > 0 && list(journal.habits.map((x) => h("div", { class: "row" }, h("span", { class: "grow" }, x.name),
      button("Remove", () => { journal.habits = journal.habits.filter((y) => y !== x); save(); habitsScreen(); }, { "aria-label": `Remove ${x.name}` })))));
}

const moodPicker = (key = todayKey(), legend = "How are you?") => choices(legend, MOODS.map((m, i) => [i + 1, m]), day(key).mood, (v) => setDay({ mood: v }, key));

function eveningScreen() {
  const key = todayKey(), tomorrow = core.nextKey(now(), start());
  show("evening", {}, back(todayScreen, "Today"), h("h1", {}, "Evening review"),
    moodPicker(key, "How was today?"),
    section("What went well?", field(day(key).good, "What went well?", (v) => setDay({ good: v }, key), { placeholder: "Three small things is plenty" })),
    section("What stayed with you?", field(day(key).reflection, "What stayed with you?", (v) => setDay({ reflection: v }, key), { placeholder: "Anything you want to remember or put down" })),
    section("Tomorrow’s priority", field(day(tomorrow).priority, "Tomorrow’s priority", (v) => setDay({ priority: v.replace(/\n/g, " ") }, tomorrow), { rows: 1, placeholder: "It’ll be waiting in the morning" })),
    main("Done", todayScreen));
}

// ---------- the ritual ----------

const SKIES = { gratitude: "night", vision: "first", still: "dawn" };

function beginRitual() {
  const steps = Object.keys(SKIES).filter((k) => journal.settings.steps[k]);
  const screens = { gratitude, vision: listen, still: (next, head) => sit({ minutes: journal.settings.minutes, next, head }) };
  let seconds = 0;
  const go = (i) => {
    if (i === steps.length) return finish(seconds);
    const head = h("div", { class: "steps", role: "img", "aria-label": `Step ${i + 1} of ${steps.length}` }, steps.map((_, j) => h("span", { class: j <= i ? "on" : "" })));
    screens[steps[i]]((spent = 0) => { seconds += spent; go(i + 1); }, head);
  };
  go(0);
}

const leave = () => button("Leave for now", todayScreen);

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
  show("ritual", { sky: SKIES.vision }, head, h("h1", { class: "hidden" }, "Your vision"), text, h("div", { class: "dock" }, bar, help, control, skip, leave()));
  cleanup = player.stop;
}

function sit({ minutes, next, head }) {
  const { sound: kind, bell } = journal.settings;
  const total = minutes * 60, breath = BREATHS.find((b) => b.id === journal.settings.breath);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sound = createSound(kind);
  let elapsed = 0, last = performance.now(), wake = null, over = false, rung = 0, frame, spoken = "";
  const orb = h("div", { class: breath.phases || calm ? "orb" : "orb idle", "aria-hidden": "true" });
  const cue = h("p", { class: "cue" }, breath.phases ? "" : "Pray, meditate, or just breathe.");
  const clock = h("p", { class: "clock", role: "timer" });
  const draw = () => {
    const left = Math.max(0, Math.ceil(total - elapsed));
    const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    if (clock.textContent !== time) clock.textContent = time;
    if (!breath.phases) return;
    const b = core.breathAt(breath.phases, elapsed), text = `${b.label} ${b.count}`;
    if (text !== spoken) { spoken = text; cue.textContent = text; }
    if (!calm) orb.style.transform = `scale(${0.6 + 0.4 * b.size})`;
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
    h("h1", { class: "hidden" }, "Stillness"), h("div", { class: "stage" }, orb), cue, clock,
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
  const { priority } = day(), { unlock } = journal.settings;
  show("ritual", { sky: "day" },
    h("h1", {}, "The day is yours."),
    priority && h("p", {}, `First thing: ${priority}`),
    h("p", {}, unlock ? "Tap below to take the lock off." : "See you tomorrow."),
    unlock && unlockLink(),
    unlock ? button("Back to today", todayScreen) : main("Finish", todayScreen));
}

function breakScreen() {
  let minutes = 1;
  show("break", {}, back(todayScreen, "Today"), h("h1", {}, "Take a minute"),
    choices("How long?", [1, 3, 5, 10].map((m) => [m, `${m} min`]), minutes, (v) => { minutes = v; }),
    breathPicker(),
    list(soundSelect()),
    main("Start", () => sit({ minutes, next: (spent) => { setDay({ seconds: day().seconds + spent }); todayScreen(); } })));
}

const breathPicker = () => h("fieldset", {}, h("legend", {}, "Breathing"), h("div", { class: "list" }, BREATHS.map((b) =>
  h("label", { class: "row" }, h("span", { class: "grow" }, b.title, h("span", { class: "sub" }, b.about)),
    h("input", { type: "radio", name: "breath", checked: b.id === journal.settings.breath, onchange: () => set({ breath: b.id }) })))),
h("p", { class: "small" }, "Stop holding your breath if you feel light-headed."));

const soundSelect = () => select("Background sound", journal.settings.sound, SOUNDS, (v) => set({ sound: v }));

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
    h("div", { class: "reading" }, field(journal.vision, "Your vision", (v) => { journal.vision = v; save(); }, { rows: 8 })),
    section("Your voice", status, record,
      has && button("Use the system voice", async () => {
        try { await deleteRecording(); } catch { say("The recording couldn’t be removed."); }
        visionScreen();
      })),
    section("Affirmations", list(link("Choose affirmations", chosen || (journal.ownLines.trim() ? "Your own" : "None chosen"), affirmationsScreen))),
    !has && section("System voice", voiceControls()));
  cleanup = () => { left = true; if (recorder?.state === "recording") recorder.stop(); };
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
  show("affirmations", {}, back(visionScreen, "Vision"), h("h1", {}, "Affirmations"),
    h("p", {}, "Read after your vision. If you record your own voice, say them yourself."),
    section("Your own", field(journal.ownLines, "Your own affirmations", (v) => { journal.ownLines = v; save(); }, { placeholder: "One per line" })),
    section("Collections", list(PACKS.map((p) => check(p.title, journal.packs.includes(p.id), (on) => {
      journal.packs = journal.packs.filter((id) => id !== p.id).concat(on ? p.id : []);
      save();
    }, p.lines.join(" "))))));
}

// ---------- journal ----------

const longDate = (key) => core.fromKey(key).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function journalScreen() {
  const results = h("div", { role: "region", "aria-label": "Entries" });
  let limit = 60;
  const fill = (query) => {
    const found = core.entries(journal, now(), query);
    results.replaceChildren(found.length
      ? list(found.slice(0, limit).map(([key, d]) => link(longDate(key), d.gratitude || d.good || d.reflection || d.priority || `Mood: ${MOODS[d.mood - 1]}`, () => entryScreen(key))),
        found.length > limit && button("Show more", () => { limit += 60; fill(query); }, { class: "row quiet" }))
      : h("p", {}, query ? "Nothing matches that." : "What you write each morning and evening collects here."));
  };
  const search = h("input", { type: "search", "aria-label": "Search your journal", placeholder: "Search", oninput: () => { limit = 60; fill(search.value); } });
  fill("");
  show("journal", { tab: "journal" }, h("h1", {}, "Journal"), search, results);
}

function entryScreen(key, from = journalScreen, label = "Journal") {
  const edit = (name, title) => section(title, field(day(key)[name], title, (v) => setDay({ [name]: v }, key), { rows: 2, placeholder: "Nothing written" }));
  show("entry", {}, back(from, label), h("h1", {}, longDate(key)),
    moodPicker(key, "Mood"), edit("gratitude", "Grateful for"), edit("priority", "Priority"), edit("good", "What went well"), edit("reflection", "What stayed with you"));
}

// ---------- progress ----------

function progressScreen(shown) {
  const s = core.stats(journal, now()), today = todayKey(), current = core.fromKey(today);
  const month = shown ?? new Date(current.getFullYear(), current.getMonth(), 1);
  const move = (by) => progressScreen(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const figure = (value, label) => h("div", {}, h("dd", {}, String(value)), h("dt", {}, label));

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

  const actions = Object.entries(journal.weeks).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 12);

  show("progress", { tab: "progress" }, h("h1", {}, "Progress"),
    h("dl", { class: "figures" }, figure(s.run, "in a row"), figure(s.best, "best run"), figure(s.mornings, s.mornings === 1 ? "morning" : "mornings"), figure(s.minutes, "still minutes")),
    h("section", {}, h("div", { class: "between" }, h("h2", {}, month.toLocaleDateString(undefined, { month: "long", year: "numeric" })),
      h("div", {}, button(icon("back"), () => move(-1), { class: "round", "aria-label": "Previous month" }),
        button(icon("next"), () => move(1), { class: "round", "aria-label": "Next month", disabled: month.getFullYear() === current.getFullYear() && month.getMonth() === current.getMonth() }))), calendar),
    section("Mood, last 30 days", rated.length ? moods : h("p", {}, "Pick a mood in the morning or evening and it’ll show here."),
      rated.length > 0 && h("p", { class: "between small" }, h("span", {}, "30 days ago"), h("span", {}, "Today")),
      s.moodGap && h("p", {}, `Your mood averages ${s.moodGap.with.toFixed(1)} out of 5 on days you did your morning, and ${s.moodGap.without.toFixed(1)} on days you didn’t. That’s a pattern, not proof.`)),
    journal.habits.length > 0 && section("Habits, last 30 days", list(journal.habits.map((x) => {
      const n = recent.filter((d) => d.habits.includes(x.id)).length;
      return h("div", { class: "row" }, h("span", { class: "grow" }, x.name, h("progress", { max: "30", value: String(n), "aria-label": `${x.name}: ${n} of 30 days` })), h("span", {}, `${n} ${n === 1 ? "day" : "days"}`));
    }))),
    actions.length > 0 && section("Weekly actions", list(actions.map(([k, a]) => h("div", { class: "row" },
      h("span", { class: "grow" }, a.text, h("span", { class: "sub" }, `Week of ${core.fromKey(k).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`)), h("span", {}, a.done ? "Done" : "Not done"))))));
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
  });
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
  show("settings", {}, back(todayScreen, "Today"), h("h1", {}, "Settings"),
    section("Morning", list(
      h("label", { class: "row" }, h("span", { class: "grow" }, "New day starts at"), time),
      stepRow("gratitude", "Gratitude"), stepRow("vision", "Hear my vision"), stepRow("still", "Stillness"),
      check("Allow a rest day", s.rest, (v) => set({ rest: v }), "One missed morning in seven won’t end your run"))),
    section("Stillness", list(
      select("Length", s.minutes, [...new Set([1, 2, 3, 5, 10, 15, 20, 30, 45, 60, s.minutes])].sort((a, b) => a - b).map((m) => [m, `${m} min`]), (v) => set({ minutes: Number(v) })),
      soundSelect(),
      select("Bell", s.bell, [[0, "At the end"], [1, "Every minute"], [2, "Every 2 min"], [5, "Every 5 min"], [10, "Every 10 min"]], (v) => set({ bell: Number(v) })))),
    breathPicker(),
    section("App lock", list(
      link("Set up the lock", "Uses the free app Foqos and Shortcuts", lockGuide),
      check("Show “Open my apps” when I finish", s.unlock, (v) => set({ unlock: v })))),
    section("Your data", h("p", {}, "Everything stays on this phone, so deleting the app deletes your journal. Backups don’t include your voice recording."),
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

function lockGuide() {
  show("lock", {}, back(settingsScreen, "Settings"),
    h("h1", {}, "Lock your apps"),
    h("p", {}, "About ten minutes, once. Leave out Safari, Shortcuts, Phone, Maps and anything you may need in a hurry."),
    section("1. Choose what gets locked",
      h("ol", {},
        h("li", {}, "Install ", h("a", { href: "https://www.foqos.app", target: "_blank", rel: "noopener" }, "Foqos"), " and allow Screen Time access."),
        h("li", {}, "Create a profile called Morning, pick your distracting apps, and choose the Manual strategy."),
        h("li", {}, "Leave “disable background stops” and any strict unlock options off."))),
    section("2. Lock them each morning",
      h("ol", {},
        h("li", {}, "In Shortcuts, open Automation and add a new one for Time of Day."),
        h("li", {}, "Set it to the time your day starts, every day, and let it run without asking."),
        h("li", {}, "Add the action Start Foqos Profile and choose Morning. Leave the duration empty."))),
    section("3. Let Dawnkeep unlock them",
      h("ol", {},
        h("li", {}, "Create a new shortcut named exactly ", h("strong", {}, SHORTCUT), "."),
        h("li", {}, "Add the action Stop Foqos Profile and choose Morning."),
        h("li", {}, "Come back here and turn on the unlock button."))),
    main("Turn on the unlock button", () => { set({ unlock: true }); settingsScreen(); }),
    h("a", { class: "plain", href: `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}` }, "Test the unlock"),
    h("p", { class: "small" }, "In an emergency, open Foqos and stop the profile there."));
}

// ---------- start ----------

const home = () => (journal.onboarded ? todayScreen() : welcome());
document.addEventListener("visibilitychange", () => {
  // A new day may have started, but never redraw over half-written text.
  const typing = /^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName);
  if (!document.hidden && screen === "today" && !typing) todayScreen();
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
window.speechSynthesis?.getVoices?.(); // Starts loading the voice list.
home();
