// Pictures that move with your breath, and the burst when you finish something.
import { h } from "./ui.js";

/** `draw(size, seconds)`: size runs from 0 (breathed out) to 1 (full). */
export function createScene(kind, still) {
  const stage = (cls, ...children) => h("div", { class: `stage ${cls}`, "aria-hidden": "true" }, ...children);
  if (kind === "stars") return stars(stage, still);
  const el = kind === "ripples" ? stage("ripples", h("i"), h("i"), h("i"), h("i"))
    : kind === "tide" ? stage("tide", h("div", { class: "basin" }, h("i"), h("i")))
      : stage("sun-scene", h("div", { class: "orb" }));
  return { el, draw: (size, t) => { el.style.setProperty("--s", still ? ".6" : size.toFixed(3)); el.style.setProperty("--t", still ? "0" : t.toFixed(2)); } };
}

function stars(stage, still) {
  const canvas = h("canvas"), el = stage("stars", canvas), ctx = canvas.getContext("2d");
  const field = Array.from({ length: 130 }, (_, i) => ({ angle: i * 2.39996, far: Math.sqrt((i + 1) / 130), size: 0.7 + (i * 7 % 10) / 6, beat: i * 1.7 }));
  let drawn = false;
  return { el, draw: (size, t) => {
    if (still && drawn && canvas.width) return;
    const w = canvas.clientWidth, tall = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (!w) return;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(tall * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, w / 2 * dpr, tall / 2 * dpr);
    ctx.clearRect(-w / 2, -tall / 2, w, tall);
    const reach = Math.min(w, tall) * (0.3 + 0.24 * (still ? 0.6 : size));
    ctx.fillStyle = "#ffe3c4";
    for (const s of field) {
      const a = s.angle + t * 0.02;
      ctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(t * 0.5 + s.beat));
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s.far * reach, Math.sin(a) * s.far * reach, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    drawn = true;
  } };
}

export function burst(from) {
  if (!from?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = from.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
  const colours = ["#ff9a4d", "#ffd9a8", "#ffffff", "#f27a3a", "#7fb6da"];
  for (let i = 0; i < 26; i++) {
    const size = 6 + i % 4 * 3, a = i / 26 * Math.PI * 2, far = 130 + i * 37 % 90;
    const dot = h("span", { class: "burst", "aria-hidden": "true" });
    Object.assign(dot.style, { width: `${size}px`, height: `${size}px`, left: `${x - size / 2}px`, top: `${y - size / 2}px`, background: colours[i % 5] });
    document.body.append(dot);
    dot.animate([{ transform: "scale(.2)", opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${Math.cos(a) * far}px, ${Math.sin(a) * far + 50}px)`, opacity: 0 }],
      { duration: 1300, delay: 450, easing: "cubic-bezier(.1, .7, .3, 1)", fill: "both" }).onfinish = () => dot.remove();
  }
}
