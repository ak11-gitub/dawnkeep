import test from "node:test";
import assert from "node:assert/strict";
import { SUBJECTS } from "../docs/lessons.js";
import { MATHS } from "../docs/maths.js";

const seeded = (s) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
const num = (s) => Number(s.replace("−", "-"));

test("written questions are complete and well formed", () => {
  const ids = new Set(), prompts = new Set(); let n = 0, longest = 0;
  for (const u of SUBJECTS.flatMap((s) => s.units)) {
    assert.ok(!ids.has(u.id), u.id); ids.add(u.id); assert.equal(u.teach.length, 3);
    for (const q of u.questions ?? []) {
      assert.equal(q.length, 6, q[0]); assert.ok(q.every((t) => typeof t === "string" && t.trim()), q[0]);
      assert.equal(new Set(q.slice(1, 5)).size, 4, q[0]); assert.ok(!prompts.has(q[0] + q[1]), q[0]); prompts.add(q[0] + q[1]);
      n++; if (q.slice(2, 5).every((w) => w.length < q[1].length)) longest++;
    }
  }
  console.log(`written questions: ${n}, answer is longest in ${Math.round(longest / n * 100)}%`);
});

test("40,000 generated questions each have four different options and a correct answer", () => {
  for (const u of MATHS) {
    const r = seeded(7);
    for (let i = 0; i < 4000; i++) {
      const { q, a, wrong, why } = u.make(r), all = [a, ...wrong];
      assert.equal(new Set(all).size, 4, `${u.id}: ${q} -> ${all}`); assert.ok(!/NaN|undefined|−−|\+ −|--/.test([q, why, ...all].join(" ")), `${q} ${why} ${all}`);
      const poly = (s, x) => { const m = s.replace(/−/g, "-").replace(/\s/g, "").match(/^x²(?:([+-]\d*)x)?([+-]\d+)?$/); const b = m[1]; return x * x + (b ? (b.length === 1 ? Number(b + 1) : Number(b)) : 0) * x + Number(m[2] ?? 0); };
      const fac = (s, x) => [...s.replace(/−/g, "-").replace(/\s/g, "").matchAll(/\(x([+-]\d+)\)/g)].reduce((p, m) => p * (x + Number(m[1])), 1);
      const same = (f, g) => [0, 1, 2, -3].every((x) => f(x) === g(x));
      const right = {
        "m-linear": () => { const e = q.replace("Solve ", "").replace(/−/g, "-").replace(/\s/g, "").split("=").map((s) => { let t = 0; for (const m of s.matchAll(/([+-]?\d*)(x?)/g)) if (m[0]) t += m[2] ? (m[1] === "" || m[1] === "+" ? 1 : m[1] === "-" ? -1 : Number(m[1])) * num(o.slice(4)) : Number(m[1]); return t; }); return e[0] === e[1]; },
        "m-expand": () => same((x) => poly(o, x), (x) => fac(q, x)),
        "m-factor": () => same((x) => fac(o, x), (x) => poly(q.replace("Factorise ", ""), x)),
        "m-quadratic": () => o.match(/−?\d+/g).every((v) => poly(q.replace("Solve ", "").replace(" = 0", ""), num(v)) === 0),
        "m-simul": () => { const [x, y] = o.match(/−?\d+/g).map(num), [k, c, d] = q.match(/−?\d+/g).map(num); return k * x + y === c && x + y === d; },
        "m-gradient": () => { const [x1, y1, x2, y2] = q.match(/−?\d+/g).map(num); return (y2 - y1) / (x2 - x1) === num(o); },
        "m-pythag": () => { const [s, t] = q.match(/\d+/g).map(Number), v = parseInt(o); return q.includes("shorter") ? s * s + t * t === v * v : s * s - t * t === v * v; },
        "m-trig": () => { const [op, ad, hy] = q.match(/\d+/g).map(Number), [n, d] = o.split("/").map(Number); return Math.abs(n / d - (q.includes("sin") ? op / hy : q.includes("cos") ? ad / hy : op / ad)) < 1e-9; },
        "m-interest": () => { const [p, rate, y] = q.replace(/,(?=\d)/g, "").match(/\d+/g).map(Number); let v = p; for (let k = 0; k < y; k++) v *= 1 + rate / 100; return Math.abs(v - Number(o.replace(/[$,]/g, ""))) < 0.006; },
        "m-index": () => { const d = (s) => Number([...s].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)).join("")); const [x, y] = q.match(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g).map(d), v = d(o.slice(1)) || 1; return v === (q.includes("×") ? x + y : q.includes("÷") ? x - y : x * y); },
        "m-chance": () => { const [red, blue] = q.match(/\d+/g).map(Number), n = red + blue, [p, d] = o.split("/").map(Number); return Math.abs(p / d - (q.includes("two") ? red * (red - 1) / (n * (n - 1)) : red / n)) < 1e-9; },
      }[u.id];
      let o = a; assert.ok(right(), `${q} -> ${a}`);
      for (o of wrong) assert.ok(!right(), `also correct: ${q} -> ${o}`);
    }
  }
});
