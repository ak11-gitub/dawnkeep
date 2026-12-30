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
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setTargetAtTime(0.0001, t, 0.4);
      setTimeout(() => ctx.close(), 4500);
    },
  };
}
