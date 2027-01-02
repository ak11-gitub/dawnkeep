// Speech, recordings, ambient sound and bells. All sound is generated on the phone.

/** Lets sound play with the silent switch on, where iOS supports it. */
export function audioMode(type) {
  try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* not supported */ }
}

export function recordedPlayer({ recording, progress, playing, done, trouble }) {
  const url = URL.createObjectURL(recording);
  const audio = new Audio(url);
  const fail = () => trouble("Your recording won’t play. Read your vision, then carry on.");
  audio.ontimeupdate = () => { if (Number.isFinite(audio.duration) && audio.duration > 0) progress(audio.currentTime / audio.duration); };
  audio.onplay = () => playing(true);
  audio.onpause = () => { if (!audio.ended) playing(false); };
  audio.onended = done;
  audio.onerror = fail;
  return {
    toggle: () => { audioMode("playback"); if (audio.paused) audio.play().catch(fail); else audio.pause(); },
    stop: () => { audio.onpause = audio.onerror = audio.onended = null; audio.pause(); URL.revokeObjectURL(url); },
  };
}

/** Speaks one sentence at a time: iOS often loses its place when long speech is paused. */
export function spokenPlayer({ spans, rate, voice, progress, playing, done, trouble }) {
  const synth = window.speechSynthesis;
  const message = "No sound? Check your volume and silent switch, or read it instead.";
  const smooth = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  let index = 0, speaking = false, turn = 0, watchdog;
  const mark = (i) => spans.forEach((s, j) => s.classList.toggle("now", i === j));
  const speak = () => {
    if (index >= spans.length) { speaking = false; mark(-1); return done(); }
    const mine = ++turn;
    const line = new SpeechSynthesisUtterance(spans[index].textContent);
    const chosen = synth.getVoices?.().find((v) => v.voiceURI === voice);
    if (chosen) line.voice = chosen;
    line.lang = chosen?.lang ?? navigator.language;
    line.rate = rate / 100;
    line.onstart = () => clearTimeout(watchdog);
    line.onend = () => { if (mine === turn && speaking) { index++; progress(index / spans.length); speak(); } };
    line.onerror = () => { if (mine === turn && speaking) { pause(); trouble(message); } };
    mark(index);
    spans[index].scrollIntoView({ block: "center", behavior: smooth });
    clearTimeout(watchdog);
    watchdog = setTimeout(() => trouble(message), 4000);
    synth.speak(line);
  };
  const pause = () => { speaking = false; turn++; clearTimeout(watchdog); synth?.cancel(); playing(false); };
  return {
    toggle: () => {
      if (!synth) return trouble("This browser can’t read aloud. Read your vision, then carry on.");
      if (speaking) return pause();
      audioMode("playback");
      speaking = true;
      playing(true);
      speak();
    },
    stop: () => { speaking = false; turn++; clearTimeout(watchdog); synth?.cancel(); },
  };
}

/** Must be created inside a tap, or iOS keeps it silent. */
export function createSound(kind) {
  let ctx;
  try { ctx = new (window.AudioContext ?? window.webkitAudioContext)(); } catch { return { bell() {}, stop() {}, resume() {} }; }
  audioMode("playback");
  ctx.resume?.();
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, ctx.currentTime);
  out.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 3);
  out.connect(ctx.destination);

  const gain = (value, to = out) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g; };
  const filter = (type, frequency, to) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.connect(to); return f; };
  const wave = (frequency, to) => { const o = ctx.createOscillator(); o.frequency.value = frequency; o.connect(to); o.start(); return o; };
  const timers = [];
  const noise = (brown, to) => {
    const seconds = 8, buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * white) / 1.02; data[i] = last * 3.5; } else data[i] = white;
    }
    // Blend the ends so the loop has no click.
    const fade = Math.floor(ctx.sampleRate / 2);
    for (let i = 0; i < fade; i++) { const k = i / fade; data[data.length - fade + i] = data[data.length - fade + i] * (1 - k) + data[i] * k; }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = fade / ctx.sampleRate;
    source.connect(to);
    source.start();
  };

  if (kind === "rain") {
    noise(false, filter("highpass", 900, filter("lowpass", 7000, gain(0.07))));
    noise(true, filter("lowpass", 500, gain(0.25)));
  } else if (kind === "waves") {
    const swell = gain(0.32);
    noise(true, filter("lowpass", 700, swell));
    wave(0.09, gain(0.24, swell.gain));
  } else if (kind === "brown") {
    noise(true, filter("lowpass", 900, gain(0.4)));
  } else if (kind === "drone") {
    for (const [f, v] of [[110, 0.09], [110.4, 0.09], [165, 0.05], [220.6, 0.03]]) wave(f, gain(v));
  } else if (kind === "stream") {
    const flow = filter("bandpass", 900, gain(0.5)), splash = filter("bandpass", 2600, gain(0.12));
    noise(false, flow);
    noise(false, splash);
    wave(0.7, gain(320, flow.frequency));
    wave(1.9, gain(700, splash.frequency));
    noise(true, filter("lowpass", 400, gain(0.2)));
  } else if (kind === "wind") {
    const gust = gain(0.9), pitch = filter("bandpass", 420, gust);
    pitch.Q.value = 1.6;
    noise(true, pitch);
    wave(0.07, gain(180, pitch.frequency));
    wave(0.11, gain(0.45, gust.gain));
  } else if (kind === "night") {
    noise(true, filter("lowpass", 500, gain(0.12)));
    // Each cricket is a high tone chopped into quick chirps, with its own rhythm.
    for (const [pitch, chirp, pace, level] of [[4300, 17, 0.55, 0.011], [4720, 21, 0.4, 0.008], [3950, 14, 0.31, 0.007]]) {
      const phrase = gain(level / 2), pulse = gain(0.5, phrase);
      wave(pitch, pulse);
      wave(chirp, gain(0.5, pulse.gain));
      wave(pace, gain(level / 2, phrase.gain));
    }
  } else if (kind === "fire") {
    noise(true, filter("lowpass", 350, gain(0.55)));
    const crackle = () => {
      const t = ctx.currentTime + 0.05;
      for (let i = 0; i < 1 + Math.random() * 3; i++) pop(t + Math.random() * 0.3);
    };
    const pop = (t) => {
      const g = gain(0), length = 0.015 + Math.random() * 0.03, o = wave(900 + Math.random() * 2600, g);
      o.type = "square";
      g.gain.setValueAtTime(0.02 + Math.random() * 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      o.stop(t + length);
    };
    crackle();
    timers.push(setInterval(crackle, 380));
  } else if (kind === "bowls") {
    for (const [f, v] of [[110, 0.05], [110.5, 0.05]]) wave(f, gain(v));
    let turn = 0;
    const strike = () => {
      const base = [220, 293.7, 247, 330][turn++ % 4], t = ctx.currentTime + 0.05;
      for (const [ratio, level, ring] of [[1, 0.1, 9], [2.71, 0.035, 6], [5.2, 0.012, 3]]) {
        const g = gain(0), o = wave(base * ratio, g);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(level, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
        o.stop(t + ring);
      }
    };
    strike();
    timers.push(setInterval(strike, 8000));
  } else if (kind === "pink") {
    noise(false, filter("lowpass", 700, gain(0.1)));
    noise(false, filter("lowpass", 3000, gain(0.035)));
    noise(true, filter("lowpass", 250, gain(0.2)));
  }

  return {
    resume: () => ctx.resume?.(),
    bell: () => {
      const g = ctx.createGain(), t = ctx.currentTime;
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
      g.connect(ctx.destination);
      for (const f of [528, 1056, 1584]) { const o = wave(f, g); o.stop(t + 4); }
    },
    stop: () => {
      timers.forEach(clearInterval);
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setTargetAtTime(0.0001, t, 0.4);
      setTimeout(() => ctx.close(), 4500);
    },
  };
}

let effects;
/** Short cues. They mix with your music and follow the silent switch. */
export function cue(kind) {
  try {
    effects ??= new (window.AudioContext ?? window.webkitAudioContext)();
    audioMode("ambient");
    effects.resume?.();
    const notes = { right: [659, 988], wrong: [262, 233], tick: [880], done: [523, 659, 784, 1047] }[kind];
    notes.forEach((f, i) => {
      const o = effects.createOscillator(), g = effects.createGain(), t = effects.currentTime + 0.02 + i * 0.09;
      o.type = kind === "wrong" ? "sine" : "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.11, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "done" ? 0.7 : 0.28));
      o.connect(g).connect(effects.destination);
      o.start(t);
      o.stop(t + 0.8);
    });
  } catch { /* sound is optional */ }
}

const voiceFor = (lang) => {
  const voices = window.speechSynthesis?.getVoices?.() ?? [], home = { fr: "fr-FR", es: "es-ES" }[lang];
  return voices.find((v) => v.lang?.replace("_", "-") === home) ?? voices.find((v) => v.lang?.toLowerCase().startsWith(lang));
};
export const speaks = (lang) => Boolean(voiceFor(lang));
export const hush = () => window.speechSynthesis?.cancel();

/** Reads a phrase in its own language. `done` runs when it finishes, not when it's interrupted. */
export function speak(text, lang, { rate = 0.85, done } = {}) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.cancel();
  audioMode("playback");
  const line = new SpeechSynthesisUtterance(text.replace(/[«»“”]/g, "").replaceAll(" / ", ", ")), voice = voiceFor(lang);
  if (voice) line.voice = voice;
  line.lang = voice?.lang ?? lang;
  line.rate = rate;
  if (done) line.onend = done;
  synth.speak(line);
}
