// Maths questions are generated, so practice never runs out. `r` returns a number from 0 to 1.

const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, list) => list[int(r, 0, list.length - 1)];
const nonZero = (r, m) => int(r, 1, m) * (r() < 0.5 ? -1 : 1);
const minus = (n) => String(n).replace("-", "−");
const plus = (n) => (n < 0 ? ` − ${-n}` : ` + ${n}`);
const term = (n, x) => (n === 0 ? "" : n < 0 ? ` − ${n === -1 ? "" : -n}${x}` : ` + ${n === 1 ? "" : n}${x}`);
const power = (n) => String(n).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("");
const quadratic = (b, c) => `x²${term(b, "x")}${c === 0 ? "" : plus(c)}`;
const factors = (a, b) => `(x${plus(a)})(x${plus(b)})`;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export const fraction = (a, b) => { const g = gcd(a, b); return a === b ? "1" : `${a / g}/${b / g}`; };
const dollars = (n) => `$${n.toFixed(2).replace(/\.00$/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]];

/** Keeps the first three wrong answers that differ from the right one and from each other. */
const question = (q, a, wrong, why) => ({ q, a, wrong: [...new Set(wrong)].filter((w) => w !== a).slice(0, 3), why });

const skill = (id, title, teach, make) => ({ id, title, teach, make });

export const MATHS = [
  skill("m-linear", "Linear equations", ["Do the same thing to both sides until x is alone.", "Undo adding and subtracting first, then multiplying and dividing.", "Example: 3x + 5 = 20. Subtract 5 to get 3x = 15, then divide by 3 to get x = 5."], (r) => {
    const x = nonZero(r, 9), a = int(r, 3, 9), b = nonZero(r, 12);
    if (r() < 0.5) return question(`Solve ${a}x${plus(b)} = ${minus(a * x + b)}`, `x = ${minus(x)}`, [-x, x + 1, x - 1, x + 2].map((n) => `x = ${minus(n)}`), `${b < 0 ? `Add ${-b}` : `Subtract ${b}`}: ${a}x = ${minus(a * x)}. Divide by ${a}: x = ${minus(x)}.`);
    const c = int(r, 1, a - 1), d = (a - c) * x + b, cx = `${c === 1 ? "" : c}x`, k = a - c;
    return question(`Solve ${a}x${plus(b)} = ${cx}${d === 0 ? "" : plus(d)}`, `x = ${minus(x)}`, [-x, x + 1, x - 1, x + 2].map((n) => `x = ${minus(n)}`), `Subtract ${cx} from both sides: ${k === 1 ? "" : k}x${plus(b)} = ${minus(d)}. Then x = ${minus(x)}.`);
  }),
  skill("m-expand", "Expanding brackets", ["Multiply everything in the first bracket by everything in the second.", "(x + a)(x + b) = x² + (a + b)x + ab.", "Example: (x + 2)(x + 3) = x² + 5x + 6."], (r) => {
    const a = nonZero(r, 9); let b = nonZero(r, 9); if (a + b === 0) b = b > 0 ? b + 1 : b - 1;
    return question(`Expand ${factors(a, b)}`, quadratic(a + b, a * b), [quadratic(a + b, -a * b), quadratic(-(a + b), a * b), quadratic(a * b, a + b), quadratic(a + b, a * b + 1), quadratic(a + b + 1, a * b)], `The numbers add to ${minus(a + b)} and multiply to ${minus(a * b)}.`);
  }),
  skill("m-factor", "Factorising quadratics", ["Look for two numbers that multiply to the last number and add to the middle one.", "Check by expanding your answer.", "Example: x² + 7x + 12. The numbers 3 and 4 work, so it’s (x + 3)(x + 4)."], (r) => {
    let a = nonZero(r, 9), b = nonZero(r, 9); if (a + b === 0) b = b > 0 ? b + 1 : b - 1; if (a < b) [a, b] = [b, a];
    return question(`Factorise ${quadratic(a + b, a * b)}`, factors(a, b), [factors(-b, -a), factors(a, -b), factors(-a, b), factors(a + 1, b), factors(a, b - 1), factors(a + 2, b)].filter((w) => w !== factors(b, a)), `${minus(a)} and ${minus(b)} multiply to ${minus(a * b)} and add to ${minus(a + b)}.`);
  }),
  skill("m-quadratic", "Solving quadratics", ["Get zero on one side, then factorise.", "If two things multiply to zero, at least one of them is zero.", "Example: (x − 2)(x + 5) = 0 gives x = 2 or x = −5."], (r) => {
    let p = nonZero(r, 8), q = nonZero(r, 8); if (p + q === 0 || p === q) q = q > 0 ? q + 1 : q - 1; if (p + q === 0 || p === q) q += 2 * Math.sign(q); if (p > q) [p, q] = [q, p];
    const roots = (m, n) => { const [s, t] = m < n ? [m, n] : [n, m]; return `x = ${minus(s)} or x = ${minus(t)}`; };
    return question(`Solve ${quadratic(-(p + q), p * q)} = 0`, roots(p, q), [roots(-p, -q), roots(p, -q), roots(-p, q), roots(p - 1, q), roots(p, q + 1)], `It factorises to ${factors(-p, -q)} = 0, so each bracket can be zero.`);
  }),
  skill("m-simul", "Simultaneous equations", ["You need x and y values that make both equations true.", "Add or subtract the equations to remove one letter.", "Example: x + y = 7 and x − y = 3. Add them: 2x = 10, so x = 5 and y = 2."], (r) => {
    const x = nonZero(r, 8), y = nonZero(r, 8), a = int(r, 2, 5), pair = (m, n) => `x = ${minus(m)}, y = ${minus(n)}`;
    const whole = (s) => s.replace(/ /g, "\u00a0"); // keeps each equation on one line
    return question(`Solve ${whole(`${a}x + y = ${minus(a * x + y)}`)} and ${whole(`x + y = ${minus(x + y)}`)}`, pair(x, y), [pair(y, x), pair(x + 1, y - 1), pair(-x, -y), pair(x - 1, y + 1), pair(x, y + 1)], `Subtract the second from the first: ${a === 2 ? "" : a - 1}x = ${minus((a - 1) * x)}, so x = ${minus(x)}. Then y = ${minus(x + y)}${plus(-x)} = ${minus(y)}.`);
  }),
  skill("m-gradient", "Gradient of a line", ["Gradient = rise ÷ run, or (y₂ − y₁) ÷ (x₂ − x₁).", "A positive gradient goes up from left to right. A negative one goes down.", "Example: from (1, 2) to (3, 8), the rise is 6 and the run is 2, so the gradient is 3."], (r) => {
    const m = nonZero(r, 5), x = int(r, -4, 4), y = int(r, -6, 6), run = int(r, 2, 5), at = (p, q) => `(${minus(p)}, ${minus(q)})`;
    return question(`What is the gradient from ${at(x, y)} to ${at(x + run, y + m * run)}?`, minus(m), [-m, m * run, run, m + 1, m - 1, m + 2].map(minus), `Rise = ${minus(m * run)} and run = ${run}. ${minus(m * run)} ÷ ${run} = ${minus(m)}.`);
  }),
  skill("m-pythag", "Pythagoras’ theorem", ["In a right-angled triangle, a² + b² = c², where c is the longest side.", "The longest side is always opposite the right angle.", "Example: sides 3 and 4 give 9 + 16 = 25, so the longest side is 5."], (r) => {
    const k = int(r, 1, 3), [a, b, c] = pick(r, TRIPLES).map((n) => n * k);
    if (r() < 0.5) return question(`A right-angled triangle has shorter sides of ${a} cm and ${b} cm. How long is the longest side?`, `${c} cm`, [a + b, c + 1, c - 1, b - a, c + 2].map((n) => `${n} cm`), `${a}² + ${b}² = ${a * a + b * b}, and √${c * c} = ${c}.`);
    return question(`The longest side of a right-angled triangle is ${c} cm and another side is ${a} cm. How long is the third side?`, `${b} cm`, [c - a, b + 1, b - 1, c + a, b + 2].map((n) => `${n} cm`), `${c}² − ${a}² = ${c * c - a * a}, and √${b * b} = ${b}.`);
  }),
  skill("m-trig", "Sine, cosine and tangent", ["SOH CAH TOA: sin = opposite ÷ hypotenuse, cos = adjacent ÷ hypotenuse, tan = opposite ÷ adjacent.", "The hypotenuse is the longest side. Opposite means across from the angle.", "Example: opposite 3, adjacent 4, hypotenuse 5 gives sin θ = 3/5."], (r) => {
    let [o, a, h] = pick(r, TRIPLES); if (r() < 0.5) [o, a] = [a, o];
    const all = { sin: `${o}/${h}`, cos: `${a}/${h}`, tan: `${o}/${a}` }, f = pick(r, Object.keys(all));
    return question(`For angle θ, the opposite side is ${o}, the adjacent is ${a} and the hypotenuse is ${h}. What is ${f} θ?`, all[f], [...Object.values(all), `${h}/${o}`, `${a}/${o}`], { sin: "Sine is opposite over hypotenuse.", cos: "Cosine is adjacent over hypotenuse.", tan: "Tangent is opposite over adjacent." }[f]);
  }),
  skill("m-interest", "Percentages and interest", ["To increase by 5%, multiply by 1.05.", "Compound interest: final amount = start × (1 + rate)ⁿ, where n is the number of years.", "Example: $1,000 at 10% for 2 years is 1,000 × 1.1² = $1,210."], (r) => {
    const p = int(r, 2, 20) * 100, rate = pick(r, [5, 10, 20]), years = pick(r, [2, 3]), whole = Math.round(p * (100 + rate) ** years * 100 / 100 ** years) / 100;
    return question(`${dollars(p)} earns ${rate}% a year, compounding yearly. What is it worth after ${years} years?`, dollars(whole), [p * (1 + rate * years / 100), p * (1 + rate / 100), p * (1 + rate / 100) ** (years + 1), p * rate * years / 100, p + rate * years].map(dollars), `${dollars(p)} × ${(100 + rate) / 100}${power(years)} = ${dollars(whole)}. Interest is earned on earlier interest too.`);
  }),
  skill("m-index", "Index laws", ["Multiplying: add the powers. Dividing: subtract them.", "A power of a power: multiply them.", "Example: x³ × x² = x⁵, x⁵ ÷ x² = x³ and (x³)² = x⁶."], (r) => {
    const b = int(r, 2, 5), a = b + int(r, 2, 6), x = (n) => `x${n === 1 ? "" : power(n)}`, kind = int(r, 0, 2), all = [a + b, a - b, a * b, a, a + b + 1, a * b + 1].map(x);
    if (kind === 0) return question(`Simplify ${x(a)} × ${x(b)}`, x(a + b), [x(a * b), x(a - b), ...all], `Add the powers: ${a} + ${b} = ${a + b}.`);
    if (kind === 1) return question(`Simplify ${x(a)} ÷ ${x(b)}`, x(a - b), all, `Subtract the powers: ${a} − ${b} = ${a - b}.`);
    return question(`Simplify (${x(a)})${power(b)}`, x(a * b), all, `Multiply the powers: ${a} × ${b} = ${a * b}.`);
  }),
  skill("m-chance", "Probability", ["Probability = ways it can happen ÷ all possible outcomes.", "For one event and then another, multiply along the branches.", "If you don’t put the first item back, both numbers change for the second pick."], (r) => {
    const red = int(r, 2, 6), blue = int(r, 2, 6), n = red + blue;
    if (r() < 0.4) return question(`A bag has ${red} red and ${blue} blue marbles. What is the chance of picking a red one?`, fraction(red, n), [fraction(blue, n), `${red}/${blue}`, fraction(1, n), fraction(red + 1, n + 1), fraction(1, 2)], `${red} of the ${n} marbles are red.`);
    return question(`A bag has ${red} red and ${blue} blue marbles. You take two without putting any back. What is the chance both are red?`, fraction(red * (red - 1), n * (n - 1)), [fraction(red * red, n * n), fraction(red, n), fraction(blue * (blue - 1), n * (n - 1)), fraction(red * blue, n * n), fraction(red - 1, n - 1)], `${red}/${n} × ${red - 1}/${n - 1}. The second pick has one fewer red marble and one fewer in total.`);
  }),
];
