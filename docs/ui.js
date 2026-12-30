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
export const list = (...rows) => h("div", { class: "list" }, ...rows);

/** A row that opens another screen. */
export const link = (title, detail, onclick) =>
  h("button", { type: "button", class: "row", onclick }, h("span", { class: "grow" }, title, detail && h("span", { class: "sub" }, detail)), icon("next"));

export function check(title, checked, onchange, detail) {
  const box = h("input", { type: "checkbox", checked, onchange: () => onchange(box.checked) });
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
