// Tiny DOM helpers. Text is always inserted as text, never HTML.

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k in el && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false && c !== ""));
  return el;
}

const PATHS = {
  today: "M12 4V2M5.6 6.6 4.2 5.2M18.4 6.6l1.4-1.4M3 18h18M6 14a6 6 0 0 1 12 0M8 22h8",
  vision: "M4 5h16M4 10h16M4 15h10M4 20h6",
  journal: "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 3v18M12.5 8H16M12.5 12H16",
  progress: "M4 20V11M10 20V4M16 20v-7M21 20H3",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5",
  next: "m9 5 7 7-7 7",
  back: "m15 5-7 7 7 7",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.5 2.6c-.8.4-1.1.9-1.1 1.7M12 16.7v.1",
  gratitude: "M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10C19.5 15.400 12 20 12 20z",
  still: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  check: "m5 12.5 4.5 4.5L19 7.5",
  breathe: "M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7",
  evening: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z",
  save: "M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14",
  learn: "M2 9l10-5 10 5-10 5zM6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v6",
  focus: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M9.5 2h5",
  phone: "M8 2h8a1.5 1.5 0 0 1 1.5 1.5v17A1.5 1.5 0 0 1 16 22H8a1.5 1.5 0 0 1-1.5-1.5v-17A1.5 1.5 0 0 1 8 2zM11 18.5h2",
  sound: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  routine: "M4 6.5l1.5 1.5L8 5M4 12.5l1.5 1.5L8 11M4 18.5l1.5 1.5L8 17M12 6.5h8M12 12.5h8M12 18.5h8",
  loop: "M20 12a8 8 0 1 1-2.5-5.8M20 3v4.5h-4.5",
  think: "M9 18h6M10 21h4M8.5 15.5A6.5 6.5 0 1 1 15.5 15.5C15 16 15 17 15 18H9c0-1 0-2-.5-2.5z",
  letter: "M3 6h18v12H3zM3.5 6.5 12 13l8.5-6.5",
  week: "M4 5h16v15H4zM4 10h16M8 3v4M16 3v4",
  cards: "M4 8h12v12H4zM8 8V4h12v12h-4",
  bell: "M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4",
  steps: "M8 3c2 0 3 2 3 4.500S10 12 8.500 12 5 9.500 5 7s1-4 3-4zM6.500 15h3.500v1.500a1.800 1.800 0 0 1-3.500 0zM16 7c2 0 3 1.500 3 4s-1.500 5-3.500 5S13 13.500 13 11.500 14 7 16 7zM14 19h3.500v.8a1.700 1.700 0 0 1-3.500 0z",
  weather: "M7 18a4 4 0 0 1-.3-8A5.500 5.500 0 0 1 17 9.500a4.200 4.200 0 0 1 0 8.500zM16 4.500 17 3M20 8l1.500-.5",
  share: "M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2",
  add: "M12 5v14M5 12h14",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
};

export function icon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg"), path = document.createElementNS(ns, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "icon");
  path.setAttribute("d", PATHS[name]);
  svg.append(path);
  return svg;
}

export const button = (label, onclick, props = {}) => h("button", { type: "button", onclick, ...props }, label);
export const main = (label, onclick, props = {}) => button(label, onclick, { class: "main", ...props });
export const section = (title, ...children) => h("section", {}, title && h("h2", {}, title), ...children);

/** A short explanation in a glass sheet, opened from the question mark beside a heading. */
export function sheet(title, text, ...actions) {
  const close = () => box.close();
  const box = h("dialog", { class: "sheet", "aria-label": title, onclose: () => box.remove(), onclick: (e) => { if (e.target === box) close(); } },
    h("div", {}, h("h2", {}, title), [text].flat().map((t) => h("p", {}, t)), actions, main("Got it", close)));
  document.body.append(box);
  box.showModal();
}

export const explained = ({ title, text }, ...children) => h("section", {}, h("div", { class: "between" }, h("h2", {}, title),
  button(icon("help"), () => sheet(title, text), { class: "round", "aria-label": `What is ${title}?` })), ...children);
export const list = (...rows) => h("div", { class: "list" }, ...rows);

/** A row that opens another screen. */
export const link = (title, detail, onclick, name) =>
  h("button", { type: "button", class: "row", onclick }, name && h("span", { class: "badge" }, icon(name)), h("span", { class: "grow" }, title, detail && h("span", { class: "sub" }, detail)), icon("next"));

/** `toggle` draws a switch (settings); otherwise a tick (things you do). */
export function check(title, checked, onchange, detail, toggle = false) {
  const box = h("input", { type: "checkbox", checked, switch: toggle ? "true" : undefined, class: toggle ? "toggle" : "tick", onchange: () => onchange(box.checked) });
  return h("label", { class: "row" }, h("span", { class: "grow" }, title, detail && h("span", { class: "sub" }, detail)), box);
}

export function select(title, value, options, onchange) {
  const el = h("select", { onchange: () => onchange(el.value) }, options.map(([v, label]) => h("option", { value: String(v), selected: String(v) === String(value) }, label)));
  return h("label", { class: "row" }, h("span", { class: "grow" }, title), el);
}

export function field(value, label, oninput, { rows = 3, placeholder = label } = {}) {
  const grow = () => { el.style.height = "auto"; el.style.height = `${el.scrollHeight + 2}px`; };
  const el = h("textarea", { rows, "aria-label": label, placeholder, oninput: () => { grow(); oninput(el.value); } });
  el.value = value;
  requestAnimationFrame(grow);
  return el;
}

/** One line of text with its own save button. */
export function lineForm(label, placeholder, action, onsave, value = "") {
  const input = h("input", { type: "text", "aria-label": label, placeholder, value, enterkeyhint: "done", maxlength: "140" });
  return h("form", { onsubmit: (e) => { e.preventDefault(); const t = input.value.trim(); if (t) onsave(t); } }, input, h("button", {}, action));
}

let group = 0;
export function choices(legend, options, value, onchange) {
  const name = `choice-${++group}`;
  return h("fieldset", {}, h("legend", {}, legend), h("div", { class: "choices" }, options.map(([v, label]) =>
    h("label", {}, h("input", { type: "radio", name, checked: v === value, onchange: () => onchange(v) }), h("span", {}, label)))));
}
