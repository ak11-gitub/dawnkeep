// Everything that reaches outside the app: weather, motion, the icon badge, the share sheet and Shortcuts.

export const shortcut = (name, text) => `shortcuts://run-shortcut?name=${encodeURIComponent(name)}${text === undefined ? "" : `&input=text&text=${encodeURIComponent(text)}`}`;
/** Opens Messages with the words ready. Nothing is sent until you press send. */
export const message = (text) => `sms:&body=${encodeURIComponent(text)}`;
export const parks = "https://maps.apple.com/?q=park";

export const canShareText = () => typeof navigator.share === "function";
export async function shareText(text) {
  try { await navigator.share({ text }); return true; } catch { return false; }
}

// ---------- weather ----------
// Off until you turn it on. Kept apart from the journal, so your location is never in a backup.

const KEY = "dawnkeep-weather", HALF_HOUR = 30 * 60000;
const SKY = [[0, "Clear"], [2, "Partly cloudy"], [3, "Cloudy"], [48, "Fog"], [57, "Drizzle"], [67, "Rain"], [77, "Snow"], [82, "Showers"], [86, "Snow showers"], [99, "Thunderstorms"]];

/** Turns Open-Meteo’s answer into the few things worth knowing before you go out. */
export function readWeather(raw) {
  const { current: c, daily: d } = raw, num = (v) => { if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("bad weather"); return v; };
  return { now: Math.round(num(c.temperature_2m)), high: Math.round(num(d.temperature_2m_max[0])), low: Math.round(num(d.temperature_2m_min[0])),
    sky: SKY.find(([to]) => num(c.weather_code) <= to)?.[1] ?? "", rain: Math.round(d.precipitation_probability_max[0] ?? 0), uv: Math.round(d.uv_index_max[0] ?? 0),
    sunrise: String(d.sunrise[0]).slice(11, 16), sunset: String(d.sunset[0]).slice(11, 16) };
}

/** Celsius. Sun protection is advised in Australia from a UV index of 3. */
export function advice(w) {
  const wear = w.high <= 12 ? "a warm coat" : w.high <= 18 ? "a jacket" : "", take = [wear, w.rain >= 50 && "an umbrella", w.uv >= 3 && "sunscreen"].filter(Boolean);
  if (!take.length) return "Nothing extra to take.";
  return `Take ${take.length > 1 ? `${take.slice(0, -1).join(", ")} and ${take.at(-1)}` : take[0]}.`;
}

const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export const weatherOn = () => Boolean(stored());
/** The last forecast, if it is from the last three hours. */
export const weather = () => { const s = stored(); return s?.data && Date.now() - s.at < 6 * HALF_HOUR ? s.data : null; };
export const weatherOff = () => localStorage.removeItem(KEY);

async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset&timezone=auto&forecast_days=1`;
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error("weather");
  localStorage.setItem(KEY, JSON.stringify({ lat, lon, at: Date.now(), data: readWeather(await r.json()) }));
}

/** Asks for your location, rounded to about 10 km before it is used or saved. */
export async function weatherStart() {
  const at = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { maximumAge: 36e5, timeout: 15000 }));
  const near = (n) => Math.round(n * 10) / 10;
  await fetchWeather(near(at.coords.latitude), near(at.coords.longitude));
}

let asking = false;
/** Resolves true when there is something new to show. */
export async function weatherRefresh() {
  const s = stored();
  if (!s || asking || Date.now() - s.at < HALF_HOUR) return false;
  asking = true;
  try { await fetchWeather(s.lat, s.lon); return true; } catch { return false; } finally { asking = false; }
}

// ---------- steps ----------

/**
 * Counts steps from the size of each movement. A step is a push clearly above the running average,
 * at least 0.28 s after the last one. The first few only count once there is a rhythm, so picking the phone up doesn’t.
 */
export function stepCounter() {
  let mean = 9.81, high = false, last = -Infinity, run = 0, steps = 0;
  return (x, y, z, ms) => {
    const size = Math.hypot(x, y, z);
    mean += (size - mean) * .02;
    const over = size - mean;
    if (!high && over > 1.1 && ms - last > 280) {
      run = ms - last < 1600 ? run + 1 : 1;
      steps += run === 4 ? 4 : run > 4 ? 1 : 0;
      last = ms;
      high = true;
    } else if (over < .3) high = false;
    return steps;
  };
}

/** Starts counting. Must be called from a tap, because iPhone asks permission. Returns a stop function. */
export async function countSteps(onstep) {
  if (typeof DeviceMotionEvent === "undefined") throw new Error("none");
  if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== "granted") throw new Error("denied");
  const count = stepCounter();
  let seen = 0;
  const listen = (e) => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x === null) return;
    const n = count(a.x, a.y, a.z, performance.now());
    if (n !== seen) { seen = n; onstep(n); }
  };
  addEventListener("devicemotion", listen);
  return () => removeEventListener("devicemotion", listen);
}

/** “5,432 count” or “5432.0” from the Health shortcut, as a whole number. 0 if it isn’t one. */
export function readSteps(text) {
  const m = /^\s*(\d[\d,\s]*)(\.\d+)?\s*(steps?|count)?\s*$/i.exec(text), n = m ? Number(m[1].replace(/\D/g, "")) : 0;
  return n > 0 && n < 200000 ? n : 0;
}

// ---------- screen time ----------

const SPAN = /^(?:(\d+)\s*(?:hours?|hrs?|h))?[\s,]*(?:(\d+)\s*(?:minutes?|mins?|m))?[\s,]*(?:(\d+)\s*(?:seconds?|secs?|s))?$/i;
const OVERLAYS = ["EyeReliefUI", "User Authentication", "AuthenticationServicesUI", "ServicesPaymentAngel", "BusinessActionSheet", "ScreenTimeUnlock"];
/** “1h 12m” as minutes, or null. */
const span = (text) => { const m = SPAN.exec(text.trim()); return m && (m[1] || m[2] || m[3]) ? Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0) + Number(m[3] ?? 0) / 60 : null; };

/**
 * Reads what the Screen Time shortcut copies: “Messages (14m)”, one app after another. Websites are left out,
 * because their time is already inside the browser’s. Also accepts a total, such as “3h 42m” or text copied from the report.
 * Returns { total, apps: [[name, minutes]] } in whole minutes, or null.
 */
export function readScreenTime(text) {
  const clean = text.slice(0, 50000).replace(/[\u200e\u200f\u2066-\u2069]/g, "").replace(/\u00a0/g, " "), found = new Map();
  let listed = false;
  for (const [, raw, time] of clean.matchAll(/([^()\n]+?)\s*\(([^()\n]{1,30})\)/g)) {
    const minutes = span(time), name = raw.trim().replace(/^[,;•-]\s*/, "").replace(/^com\..*\./, "").replace("InCallService", "Phone");
    if (minutes !== null) listed = true;
    if (minutes === null || OVERLAYS.includes(name) || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+\/?$/.test(name)) continue;
    found.set(name, (found.get(name) ?? 0) + minutes);
  }
  const whole = (n) => Math.min(1440, Math.round(n));
  if (found.size) return { total: whole([...found.values()].reduce((a, b) => a + b, 0)), apps: [...found].map(([n, m]) => [n, whole(m)]).filter(([, m]) => m > 0).sort((a, b) => b[1] - a[1]).slice(0, 8) };
  if (listed) return null; // only websites
  const spans = (clean.match(/\d+\s*(?:hours?|hrs?|h)\b(?:[\s,]*\d+\s*(?:minutes?|mins?|m)\b)?|\d+\s*(?:minutes?|mins?|m)\b/gi) ?? []).map(span).filter((n) => n > 0);
  return spans.length ? { total: whole(Math.max(...spans)), apps: [] } : null;
}

// ---------- icon badge ----------

export const canBadge = () => "setAppBadge" in navigator && "Notification" in globalThis;
/** iPhone only draws the number once notifications are allowed. Dawnkeep never sends any. */
export const badgeStart = async () => (await Notification.requestPermission()) === "granted";
export const badge = (n) => { try { (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch(() => {}); } catch { /* not supported */ } };
