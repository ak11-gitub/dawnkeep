import { QUESTIONS, PACKS, emptyJournal, dayKey, weekKey, recentDays, streak, tidy, compose, script, restore } from "./core.js";
import { saveRecording, loadRecording, deleteRecording } from "./recording.js";

const KEY = "dawnkeep";
const SHORTCUT = "Dawnkeep Unlock";
const app = document.getElementById("app");
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

let notice = "";
let journal = load();
let screen = journal.onboarded ? "today" : "welcome";
let step = 0;
let cleanup = () => {};

// ---------- storage ----------

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    return raw ? restore(JSON.parse(raw)) : emptyJournal();
  } catch {
    // Keep the unreadable copy rather than writing over it.
    try { if (raw) localStorage.setItem(`${KEY}-unreadable-${Date.now()}`, raw); } catch { /* storage unavailable */ }
    notice = "Your saved journal couldn't be read, so this is a fresh start. The old copy was kept.";
    return emptyJournal();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(journal));
  } catch {
    notice = "This browser isn't letting Dawnkeep save. Turn off Private Browsing and try again.";
    showNotice();
  }
}

// ---------- small DOM helper: text is always inserted as text, never HTML ----------

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k in el && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const button = (label, onclick, props = {}) => h("button", { type: "button", onclick, ...props }, label);
const main = (label, onclick, props = {}) => button(label, onclick, { class: "main", ...props });

function showNotice() {
  document.getElementById("notice").textContent = notice;
}

function show(next, sky, ...children) {
  cleanup();
  cleanup = () => {};
  screen = next;
  document.documentElement.dataset.sky = sky;
  app.replaceChildren(...children.flat().filter(Boolean));
  scrollTo(0, 0);
  const title = app.querySelector("h1");
  if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  showNotice();
}

function field(value, label, oninput, rows = 4) {
  const el = h("textarea", { rows, "aria-label": label, placeholder: label, oninput: () => { grow(); oninput(el.value); } });
  el.value = value;
  const grow = () => { el.style.height = "auto"; el.style.height = `${el.scrollHeight + 2}px`; };
  requestAnimationFrame(grow);
  return el;
}

const now = () => new Date();
const start = () => journal.settings.startMinute;
const today = () => journal.days[dayKey(now(), start())] ?? { gratitude: "", reflection: "", seconds: 0, done: false };
const setToday = (patch) => { journal.days[dayKey(now(), start())] = { ...today(), ...patch }; save(); };

// ---------- first run ----------

function welcome() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios && !standalone) {
    show("welcome", "night",
      h("h1", {}, "Put this on your Home Screen first"),
      h("p", {}, "It then opens like an app, and iOS keeps your words safe. Anything you write in Safari stays in Safari."),
      h("ol", {},
        h("li", {}, "Tap the Share button. It may be behind the ••• button."),
        h("li", {}, "Choose Add to Home Screen."),
        h("li", {}, "Open Dawnkeep from its new icon.")),
      button("Carry on in the browser", question));
    return;
  }
  show("welcome", "night",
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
  }, { disabled: !tidy(journal.answers[step]) });
  show("question", step < 2 ? "night" : step < 4 ? "first" : "dawn",
    h("p", { class: "count" }, `${step + 1} of ${QUESTIONS.length}`),
    h("h1", {}, q.prompt),
    h("p", {}, q.hint),
    field(journal.answers[step], "Say it or type it", (v) => { journal.answers[step] = v; next.disabled = !tidy(v); save(); }),
    next,
    step > 0 && button("Back", () => { step--; question(); }));
}

function draft() {
  let text = compose(journal.answers);
  const keep = main("Keep this", () => {
    journal.vision = text;
    journal.onboarded = true;
    save();
    navigator.storage?.persist?.();
    todayScreen();
  });
  show("draft", "day",
    h("h1", {}, "Your vision"),
    h("p", {}, "Change anything that doesn’t sound like you."),
    field(text, "Your vision", (v) => { text = v; keep.disabled = !tidy(v); }, 8),
    keep,
    button("Back", () => { step = QUESTIONS.length - 1; question(); }));
}

// ---------- today ----------

function todayScreen() {
  const log = today();
  const n = streak(journal.days, now(), start());
  const wk = weekKey(now(), start());
  const action = journal.weeks[wk];

  const weekRow = h("ol", { class: "week" }, recentDays(7, now(), start()).map(({ date, key }) => {
    const done = journal.days[key]?.done;
    const name = date.toLocaleDateString(undefined, { weekday: "long" });
    return h("li", { class: done ? "done" : "" },
      h("span", { class: "dot", "aria-hidden": "true" }),
      h("span", { "aria-hidden": "true" }, date.toLocaleDateString(undefined, { weekday: "narrow" })),
      h("span", { class: "hidden" }, `${name}: ${done ? "done" : "not done"}`));
  }));

  let actionView;
  if (action) {
    const box = h("input", { type: "checkbox", checked: action.done, onchange: () => { action.done = box.checked; save(); } });
    actionView = [h("label", { class: "check" }, box, h("span", {}, action.text)),
      button("Change it", () => { delete journal.weeks[wk]; save(); todayScreen(); document.getElementById("action").value = action.text; })];
  } else {
    const input = h("input", { id: "action", type: "text", "aria-label": "This week’s one action", placeholder: "The step that moves your year", enterkeyhint: "done" });
    actionView = h("form", { onsubmit: (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      journal.weeks[wk] = { text, done: false };
      save();
      todayScreen();
    } }, input, h("button", {}, "Set it"));
  }

  show("today", log.done ? "day" : "night",
    h("nav", {}, button("My vision", visionScreen), button("Settings", settingsScreen)),
    h("h1", {}, log.done ? "The day is yours." : "Your words first."),
    log.done
      ? log.gratitude && h("p", {}, `Grateful for: ${log.gratitude}`)
      : h("p", {}, `Gratitude, your vision, then ${journal.settings.minutes} min of stillness.`),
    log.done ? journal.settings.unlock && unlockLink() : main("Begin", gratitude),
    h("section", {}, h("h2", {}, n === 1 ? "1 morning in a row" : `${n} mornings in a row`), weekRow),
    h("section", {}, h("h2", {}, "This week’s one action"), actionView),
    log.done && h("section", {}, h("h2", {}, "Tonight"),
      field(log.reflection, "What stayed with you today?", (v) => setToday({ reflection: v }), 3)));
}

const unlockLink = () => h("a", { class: "main", href: `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}` }, "Open my apps");

// ---------- the ritual ----------

const leave = () => button("Leave for now", todayScreen);

function gratitude() {
  let text = today().gratitude;
  const next = main("Next", () => { setToday({ gratitude: text.trim() }); listen(); }, { disabled: !text.trim() });
  show("gratitude", "night",
    h("h1", {}, "What are you grateful for?"),
    field(text, "One thing is enough", (v) => { text = v; next.disabled = !v.trim(); }),
    next, leave());
}

async function listen() {
  let recording = null;
  try { recording = await loadRecording(); } catch { /* fall back to the system voice */ }
  const paragraphs = script(journal);
  const spans = [];
  const text = h("div", { class: "script" }, paragraphs.map((p) =>
    h("p", {}, p.flatMap((s) => { const el = h("span", {}, s); spans.push(el); return [el, " "]; }))));
  const bar = h("progress", { max: "1", value: "0", "aria-label": "Listening" });
  const help = h("p", { class: "small", role: "status" });
  const control = main("Listen", () => player.toggle());
  const skip = button("I’ve read it instead", sit, { hidden: true });
  const player = (recording ? recordedPlayer : spokenPlayer)({
    recording, spans,
    progress: (v) => { bar.value = v; },
    playing: (on) => { control.textContent = on ? "Pause" : "Continue"; },
    done: () => { control.replaceWith(main("Next", sit)); bar.value = 1; skip.hidden = true; help.textContent = ""; },
    trouble: (message) => { help.textContent = message; skip.hidden = false; },
  });
  show("listen", "first", h("h1", { class: "hidden" }, "Your vision"), text, h("div", { class: "dock" }, bar, help, control, skip, leave()));
  cleanup = player.stop;
}

function recordedPlayer({ recording, progress, playing, done, trouble }) {
  const url = URL.createObjectURL(recording);
  const audio = new Audio(url);
  audio.ontimeupdate = () => { if (Number.isFinite(audio.duration) && audio.duration > 0) progress(audio.currentTime / audio.duration); };
  audio.onplay = () => playing(true);
  audio.onpause = () => { if (!audio.ended) playing(false); };
  audio.onended = done;
  audio.onerror = () => trouble("Your recording won’t play. Read your vision, then carry on.");
  return {
    toggle: () => (audio.paused ? audio.play().catch(() => trouble("Your recording won’t play. Read your vision, then carry on.")) : audio.pause()),
    stop: () => { audio.onpause = audio.onerror = audio.onended = null; audio.pause(); URL.revokeObjectURL(url); },
  };
}

/** Speaks one sentence at a time: iOS often loses its place when long speech is paused. */
function spokenPlayer({ spans, progress, playing, done, trouble }) {
  const synth = window.speechSynthesis;
  const message = "No sound? Check your volume and silent switch, or read it instead.";
  let index = 0, speaking = false, turn = 0, watchdog;
  const mark = (i) => spans.forEach((s, j) => s.classList.toggle("now", i === j));
  const speak = () => {
    if (index >= spans.length) { speaking = false; mark(-1); return done(); }
    const mine = ++turn;
    const line = new SpeechSynthesisUtterance(spans[index].textContent);
    line.lang = navigator.language;
    line.rate = 0.9;
    line.onstart = () => clearTimeout(watchdog);
    line.onend = () => { if (mine === turn && speaking) { index++; progress(index / spans.length); speak(); } };
    line.onerror = () => { if (mine === turn && speaking) { pause(); trouble(message); } };
    mark(index);
    spans[index].scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    clearTimeout(watchdog);
    watchdog = setTimeout(() => trouble(message), 4000);
    synth.speak(line);
  };
  const pause = () => { speaking = false; turn++; clearTimeout(watchdog); synth?.cancel(); playing(false); };
  return {
    toggle: () => {
      if (!synth) return trouble("This browser can’t read aloud. Read your vision, then carry on.");
      if (speaking) return pause();
      speaking = true;
      playing(true);
      speak();
    },
    stop: () => { speaking = false; turn++; clearTimeout(watchdog); synth?.cancel(); },
  };
}

function sit() {
  const total = journal.settings.minutes * 60;
  let elapsed = 0, last = performance.now(), wake = null, over = false;
  // Created now, while the tap that opened this screen still allows sound.
  let sound = null;
  try { sound = new (window.AudioContext ?? window.webkitAudioContext)(); } catch { /* silent finish */ }
  const clock = h("p", { class: "clock", role: "timer" });
  const draw = () => {
    const left = Math.max(0, Math.ceil(total - elapsed));
    clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  };
  const keepAwake = async () => {
    try {
      const lock = await navigator.wakeLock?.request("screen");
      if (over) lock?.release(); else wake = lock;
    } catch { /* low battery, or not supported */ }
  };
  // Only counts time with this screen in front.
  const tick = setInterval(() => {
    const t = performance.now();
    if (!document.hidden) elapsed += Math.min((t - last) / 1000, 1);
    last = t;
    draw();
    if (elapsed >= total) { bell(sound); finish(total); }
  }, 250);
  const visible = () => { if (!document.hidden) keepAwake(); };
  document.addEventListener("visibilitychange", visible);
  draw();
  show("sit", "dawn",
    h("h1", {}, "Pray, meditate, or just breathe."),
    h("div", { class: "breath", "aria-hidden": "true" }),
    clock,
    h("p", { class: "small" }, "Keep this screen open. The timer waits if you leave."),
    leave());
  keepAwake();
  cleanup = () => {
    over = true;
    clearInterval(tick);
    document.removeEventListener("visibilitychange", visible);
    wake?.release();
    setTimeout(() => sound?.close(), 4000);
  };
}

function bell(ctx) {
  if (!ctx) return;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.25, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3);
  gain.connect(ctx.destination);
  for (const f of [528, 1056]) {
    const o = ctx.createOscillator();
    o.frequency.value = f;
    o.connect(gain);
    o.start();
    o.stop(ctx.currentTime + 3);
  }
}

function finish(seconds) {
  setToday({ seconds, done: true });
  show("finish", "day",
    h("h1", {}, "The day is yours."),
    h("p", {}, journal.settings.unlock ? "Tap below to take the lock off." : "See you tomorrow."),
    journal.settings.unlock && unlockLink(),
    journal.settings.unlock ? button("Back to today", todayScreen) : main("Finish", todayScreen));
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
        } catch { notice = "That recording couldn’t be saved. Try again."; }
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
  show("vision", "day",
    h("nav", {}, button("Back", todayScreen)),
    h("h1", {}, "My vision"),
    field(journal.vision, "Your vision", (v) => { journal.vision = v; save(); }, 8),
    h("section", {}, h("h2", {}, "Voice"), status, record,
      has && button("Use the system voice", async () => {
        try { await deleteRecording(); } catch { notice = "The recording couldn’t be removed."; }
        visionScreen();
      })),
    h("section", {}, h("h2", {}, "Affirmations"),
      h("p", {}, "Read after your vision. If you record your own voice, say them yourself."),
      PACKS.map((p) => {
        const box = h("input", { type: "checkbox", checked: journal.packs.includes(p.id), onchange: () => {
          journal.packs = journal.packs.filter((id) => id !== p.id).concat(box.checked ? p.id : []);
          save();
        } });
        return h("label", { class: "check" }, box, h("span", {}, h("strong", {}, p.title), h("br"), p.lines[0]));
      })));
  cleanup = () => { left = true; if (recorder?.state === "recording") recorder.stop(); };
}

// ---------- settings ----------

function settingsScreen() {
  notice = "";
  const s = journal.settings;
  const time = h("input", { type: "time", value: `${String(Math.floor(s.startMinute / 60)).padStart(2, "0")}:${String(s.startMinute % 60).padStart(2, "0")}`,
    onchange: () => {
      const [a, b] = time.value.split(":").map(Number);
      if (Number.isInteger(a) && Number.isInteger(b)) { s.startMinute = a * 60 + b; save(); }
    } });
  const minutes = h("select", { onchange: () => { s.minutes = Number(minutes.value); save(); } },
    [...new Set([1, 2, 3, 5, 10, 15, 20, 30, 45, 60, s.minutes])].sort((a, b) => a - b).map((m) => h("option", { value: String(m), selected: m === s.minutes }, `${m} min`)));
  const unlock = h("input", { type: "checkbox", checked: s.unlock, onchange: () => { s.unlock = unlock.checked; save(); } });
  const file = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: async () => {
    if (!file.files[0]) return;
    try {
      const next = restore(JSON.parse(await file.files[0].text()));
      if (!confirm("Replace everything in Dawnkeep with this backup?")) return;
      journal = next;
      save();
      if (journal.onboarded) todayScreen(); else welcome();
    } catch { notice = "That file isn’t a Dawnkeep backup. Nothing was changed."; showNotice(); }
  } });
  show("settings", "day",
    h("nav", {}, button("Back", todayScreen)),
    h("h1", {}, "Settings"),
    h("label", { class: "row" }, h("span", {}, "New day starts at"), time),
    h("label", { class: "row" }, h("span", {}, "Stillness"), minutes),
    h("section", {}, h("h2", {}, "Lock your apps"),
      h("p", {}, "Dawnkeep can take off a real lock, using the free app Foqos and Apple’s Shortcuts."),
      main("Set up the lock", lockGuide),
      h("label", { class: "check" }, unlock, h("span", {}, "Show “Open my apps” when I finish"))),
    h("section", {}, h("h2", {}, "Your data"),
      h("p", {}, "Everything stays on this phone. Deleting the app deletes your journal, so keep a backup. Voice recordings aren’t included."),
      button("Save a backup", backup), button("Restore a backup", () => file.click()), file));
}

async function backup() {
  const f = new File([JSON.stringify(journal, null, 2)], "dawnkeep-backup.json", { type: "application/json" });
  try {
    if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return; }
  } catch (e) { if (e.name === "AbortError") return; }
  const url = URL.createObjectURL(f);
  h("a", { href: url, download: f.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function lockGuide() {
  show("lock", "day",
    h("nav", {}, button("Back", settingsScreen)),
    h("h1", {}, "Lock your apps"),
    h("p", {}, "About ten minutes, once. Leave out Phone, Maps, Shortcuts and anything you may need in a hurry."),
    h("section", {}, h("h2", {}, "1. Choose what gets locked"),
      h("ol", {},
        h("li", {}, "Install ", h("a", { href: "https://www.foqos.app", target: "_blank", rel: "noopener" }, "Foqos"), " and allow Screen Time access."),
        h("li", {}, "Create a profile called Morning, pick your distracting apps, and choose the Manual strategy."),
        h("li", {}, "Leave “disable background stops” and any strict unlock options off."))),
    h("section", {}, h("h2", {}, "2. Lock them each morning"),
      h("ol", {},
        h("li", {}, "In Shortcuts, open Automation and add a new one for Time of Day."),
        h("li", {}, "Set it to the time your day starts, Daily, and Run Immediately."),
        h("li", {}, "Add the action Start Foqos Profile and choose Morning."))),
    h("section", {}, h("h2", {}, "3. Let Dawnkeep unlock them"),
      h("ol", {},
        h("li", {}, "Create a new shortcut named exactly ", h("strong", {}, SHORTCUT), "."),
        h("li", {}, "Add the action Stop Foqos Profile and choose Morning."),
        h("li", {}, "Come back here and tap “I’ve done this”."))),
    main("I’ve done this", () => { journal.settings.unlock = true; save(); settingsScreen(); }),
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
home();
