/* sound.js, a starter player for both sites. Exposes window.Snd. Use it, change it or replace it.
   Files are <base><name>.mp3, one per sound. Anything missing, blocked or undecodable is simply silent.
     Snd.bed(name,vol)      a looping background; the next bed crossfades over it; bed(null) fades out
     Snd.hit(name,vol,sec)  one sound, after a delay in seconds
     Snd.ui(name)           a very quiet interface sound
     Snd.say(name,{after,tail,min})  a voice. Everything else ducks under it. Returns a promise: resolves when it is time to move on,
                            rejects if it cannot play. after: ms before it starts; tail: ms of quiet after it; min: shortest total ms
     Snd.shh()              stops the voice at once
     Snd.set(true/false)    sound on or off, remembered on the iPad      Snd.unlock()  call from a touch
     Snd.hold(true/false)   everything asleep while the iPad is upright  Snd.preload([names])
   What it already takes care of on an iPad: starting only from a touch, waking after a lock or a phone call, going quiet when the page is
   hidden, joining the two ends of a loop so there is no click, skipping the bit of silence MP3 puts in front, and a limiter. */
(() => {
'use strict';
const KEY = window.SNDKEY || 'memoranda.sound';
const EXT = '.mp3';
// Output levels. Files in a family are stored at one measured loudness (beds -21 LUFS, one-shots -19, interface -21),
// so one number per family sets what the listener hears. At vol 1: beds -32 LUFS, one-shots -26, interface -32.
const LEVEL = { bed: 0.44, hit: 0.58, ui: 0.24, voice: 1 };   // voice is meant for files at about -18 LUFS
const FADE = 1.6;                 // seconds for one bed to become another
const LAP = 1.5;                  // seconds of overlap where a bed's end melts into its start
const LATE = 300;                 // ms: a one-shot later than this is dropped, never played late
const REPEAT = 80;                // ms: the same one-shot again inside this is ignored
const DUCK = { bed: 0.25, hit: 0.45, ui: 0.6 };
const CACHE = 26 * 1024 * 1024;   // bytes of decoded sound to keep
const UI = ['tap', 'next', 'back', 'open', 'close', 'done'];
const AC = window.AudioContext || window.webkitAudioContext;
const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;

let on = true, held = false;
const asleep = () => document.hidden || held;
try { const v = localStorage.getItem(KEY); if (v !== null) on = v !== 'false' && v !== '0' && v !== '"off"' && v !== 'off'; } catch (e) {}

let ctx = null, out, bedBus, hitBus, uiBus, voiceBus;
let want = null, cur = null, ducked = false, pausing = 0, armed = false;
const cache = new Map(), pending = new Map(), missing = new Map(), last = new Map(), live = new Set();
const now = () => performance.now();
const quiet = p => { if (p && p.catch) p.catch(() => {}); return p; };
const clamp = (v, d) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(2, v)) : d);
const running = () => !!ctx && ctx.state === 'running';
// glide a gain from wherever it is now; about 95% there after `sec`
const glide = (p, to, sec) => { const t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(to, t, Math.max(0.005, sec / 3)); };

/* ---- the audio graph ---- */
// Limiter: exactly transparent below about -8 dBFS, then rounds off smoothly and never passes about -3 dBFS.
function limiter() {
  const s = ctx.createWaveShaper(), n = 4097, c = new Float32Array(n), knee = 0.4, top = 0.7;
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a <= knee ? a : knee + (top - knee) * Math.tanh((a - knee) / (top - knee))); }
  s.curve = c; return s;
}
function build() {
  if (ctx || !AC) return ctx;
  try {
    // 'ambient' mixes with other audio and obeys silent mode. LuJean's page should set window.SNDSESSION = 'playback', so a voice is heard even then
    try { const s = navigator.audioSession; if (s && (!s.type || s.type === 'auto')) s.type = window.SNDSESSION || 'ambient'; } catch (e) {}
    ctx = new AC({ latencyHint: 'interactive' });
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
    out = g(on ? 1 : 0); bedBus = g(ducked ? DUCK.bed : 1); hitBus = g(ducked ? DUCK.hit : 1); uiBus = g(ducked ? DUCK.ui : 1); voiceBus = g(LEVEL.voice);
    [bedBus, hitBus, uiBus, voiceBus].forEach(b => b.connect(out));
    out.connect(limiter()).connect(ctx.destination);
    ctx.onstatechange = () => { if (running()) { disarm(); playBed(); } else if (on && !asleep()) arm(); };
  } catch (e) { ctx = null; }
  return ctx;
}

/* ---- loading: fetched and decoded only when needed, newest kept ---- */
let slowRate = 32000;
function decoder(rate) { try { return new OAC(1, 1, rate); } catch (e) { return new OAC(1, 1, 44100); } }
// Turn a decoded bed into a perfect loop: the last LAP seconds are laid over the first with an equal-power fade,
// so the end of the buffer runs straight into its beginning. Any encoder padding is trimmed first.
function loopOf(b) {
  const sr = b.sampleRate, ch = b.numberOfChannels, x = b.getChannelData(0); let a = 0, z = b.length;
  while (a < z && Math.abs(x[a]) < 1e-4 && a < sr * 0.15) a++;
  while (z > a && Math.abs(x[z - 1]) < 1e-4 && b.length - z < sr * 0.15) z--;
  const lap = Math.min(Math.round(LAP * sr), (z - a) >> 2), n = z - a - lap;
  if (n < sr) return b;
  const r = ctx && ctx.createBuffer ? ctx.createBuffer(ch, n, sr) : new AudioBuffer({ numberOfChannels: ch, length: n, sampleRate: sr });
  for (let c = 0; c < ch; c++) {
    const s = b.getChannelData(c), d = r.getChannelData(c); d.set(s.subarray(a, a + n));
    for (let i = 0; i < lap; i++) { const t = (i + 0.5) / lap * Math.PI / 2; d[i] = s[a + i] * Math.sin(t) + s[a + n + i] * Math.cos(t); }
  }
  return r;
}
// MP3 puts about 25 ms of silence in front; skip it so a touch answers at once
function leadOf(b) { const x = b.getChannelData(0), z = Math.min(x.length, b.sampleRate * 0.12); let i = 0; while (i < z && Math.abs(x[i]) < 1e-4) i++; return i < z ? i / b.sampleRate : 0; }
function load(name, bed) {
  const id = String(name);
  if (cache.has(id)) { const v = cache.get(id); cache.delete(id); cache.set(id, v); return Promise.resolve(v); }
  if (pending.has(id)) return pending.get(id);
  if (!OAC || !/^[\w/-]+$/.test(id) || now() < (missing.get(id) || 0)) return Promise.resolve(null);
  const p = (async () => {
    try {
      const r = await fetch(Snd.base + id + EXT); if (!r.ok) throw 0;
      const raw = await r.arrayBuffer();
      let b = await decoder(bed ? slowRate : 44100).decodeAudioData(raw);
      if (bed) b = loopOf(b); else b.lead = leadOf(b);
      cache.set(id, b); trim(); missing.delete(id); return b;
    } catch (e) { missing.set(id, now() + 30000); return null; }
    finally { pending.delete(id); }
  })();
  pending.set(id, p); return p;
}
function trim() {
  let n = 0; for (const b of cache.values()) n += b.length * b.numberOfChannels * 4;
  for (const [k, b] of cache) { if (n <= CACHE) break; if ((want && want.name === k) || UI.includes(k)) continue; n -= b.length * b.numberOfChannels * 4; cache.delete(k); }
}

/* ---- beds ---- */
function endBed(sec) {
  if (!cur) return; const o = cur; cur = null;
  try { glide(o.g.gain, 0, sec); o.s.stop(ctx.currentTime + sec * 2.4); } catch (e) {}
}
function playBed() {
  if (!running() || !on || asleep()) return;
  if (!want) return endBed(FADE);
  const w = want;
  if (cur && cur.name === w.name) { if (cur.vol !== w.vol) { cur.vol = w.vol; glide(cur.g.gain, w.vol * LEVEL.bed, 0.8); } return; }
  load(w.name, true).then(b => {
    if (want !== w && !(want && want.name === w.name)) return;      // the page moved on while this loaded
    if (!running() || !on || asleep()) return;
    if (cur && cur.name === w.name) return playBed();
    endBed(FADE * 1.15);
    if (!b) return;
    try {
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0;
      s.connect(g).connect(bedBus); s.onended = () => { try { g.disconnect(); } catch (e) {} };
      s.start(0, Math.random() * b.duration);
      cur = { name: w.name, vol: want.vol, s, g }; glide(g.gain, want.vol * LEVEL.bed, FADE * 0.85);
    } catch (e) {}
  });
}

/* ---- one-shots and interface sounds ---- */
function shot(name, vol, delay, ui) {
  if (!on || asleep() || !name || !AC) return;
  const t0 = now(), prev = last.get(name); if (prev !== undefined && t0 - prev < REPEAT) return; last.set(name, t0);
  if (!build()) return;
  if (!running()) quiet(ctx.resume());
  const wait = Math.max(0, Math.min(20, +delay || 0));
  load(name, false).then(async b => {
    if (!b) return;
    while (!running() && now() - t0 < LATE) await new Promise(r => setTimeout(r, 25));
    const age = now() - t0;
    if (!running() || !on || asleep() || age > LATE + wait * 1000) return;
    try {
      const s = ctx.createBufferSource(), g = ctx.createGain(), at = ctx.currentTime + Math.max(0, wait - age / 1000);
      const v = ui ? 0.01 : 0.03, near = () => 1 + (Math.random() * 2 - 1) * v;
      s.buffer = b; s.playbackRate.value = near(); g.gain.value = vol * near() * (ui ? LEVEL.ui : LEVEL.hit);
      s.connect(g).connect(ui ? uiBus : hitBus); s.start(at, b.lead || 0);
      const o = { s, g }; live.add(o); s.onended = () => { live.delete(o); try { g.disconnect(); } catch (e) {} };
      if (live.size > 10) hush(live.values().next().value, 0.15);
    } catch (e) {}
  });
}
function hush(o, sec) { live.delete(o); try { glide(o.g.gain, 0, sec); o.s.stop(ctx.currentTime + sec * 2.4); } catch (e) {} }

/* ---- the voice ---- */
let talk = null;
function shh(sec = 0.12) { const o = talk; talk = null; if (!o) return; clearTimeout(o.t); if (o.s) { try { glide(o.g.gain, 0, sec); o.s.stop(ctx.currentTime + sec * 2.4); } catch (e) {} } Snd.duck(false); }
function say(name, { after = 0, tail = 2200, min = 6000 } = {}) {
  shh(); const t0 = now(), o = talk = { t: 0 };
  return new Promise((ok, no) => {
    if (!on || asleep() || !AC || !build()) return no(new Error('sound is off'));
    if (!running()) quiet(ctx.resume());
    load(String(name), false).then(async b => {
      while (talk === o && !running() && now() - t0 < 2500) await new Promise(r => setTimeout(r, 40));
      if (talk !== o) return;                                   // she has moved on; the page has already let go of this promise
      if (!b || !running() || !on || asleep()) { talk = null; return no(new Error('cannot play ' + name)); }
      try {
        const wait = Math.max(0, after - (now() - t0)) / 1000, s = o.s = ctx.createBufferSource(), g = o.g = ctx.createGain(), len = b.duration - (b.lead || 0);
        s.buffer = b; s.connect(g).connect(voiceBus); s.start(ctx.currentTime + wait, b.lead || 0); Snd.duck(true);
        s.onended = () => { try { g.disconnect(); } catch (e) {} if (talk !== o) return; o.s = null; Snd.duck(false); o.t = setTimeout(() => { if (talk === o) { talk = null; ok(); } }, Math.max(tail, min - (wait + len) * 1000)); };
      } catch (e) { talk = null; Snd.duck(false); no(e); }
    });
  });
}

/* ---- waking up: first tap, after the iPad was locked, after a call ---- */
const TAPS = ['pointerup', 'touchend', 'keydown'];
function arm() { if (!armed) { armed = true; TAPS.forEach(e => addEventListener(e, tapped, { capture: true, passive: true })); } }
function disarm() { if (armed) { armed = false; TAPS.forEach(e => removeEventListener(e, tapped, { capture: true })); } }
function tapped() { Snd.unlock(); }
function sleep() {
  shh(0.05); if (!ctx) return; clearTimeout(pausing);
  try { glide(out.gain, 0, 0.06); } catch (e) {}
  pausing = setTimeout(() => { if (asleep() || !on) quiet(ctx.suspend()); }, 110);
}
function wake() {
  if (!ctx || !on || asleep()) return; clearTimeout(pausing);
  try { glide(out.gain, 1, 0.5); } catch (e) {}
  if (!running()) { quiet(ctx.resume()); arm(); } else playBed();
  // some iPads say 'running' after a lock while the clock stands still; nudge it
  const t = ctx.currentTime; setTimeout(() => { if (ctx && on && !asleep() && running() && ctx.currentTime === t) quiet(Promise.resolve(ctx.suspend()).then(() => ctx.resume())); }, 400);
}
document.addEventListener('visibilitychange', () => (asleep() ? sleep() : wake()));
addEventListener('pagehide', sleep); addEventListener('pageshow', wake);

const Snd = {
  base: 'snd/',
  get on() { return on; },
  set(v) {
    on = !!v; try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) {}
    if (on) { arm(); wake(); warm(); }
    else if (ctx) { shh(); endBed(0.12); live.forEach(o => hush(o, 0.1)); glide(out.gain, 0, 0.12); clearTimeout(pausing); pausing = setTimeout(() => { if (!on) quiet(ctx.suspend()); }, 300); }
  },
  hold(v) { if (held !== !!v) { held = !!v; held ? sleep() : wake(); } },
  unlock() { try { if (!on || asleep() || !build()) return; if (!running()) quiet(ctx.resume()); glide(out.gain, 1, 0.12); playBed(); } catch (e) {} },
  bed(name, vol = 1) { try { want = name ? { name: String(name), vol: clamp(vol, 1) } : null; playBed(); } catch (e) {} },
  hit(name, vol = 1, delay = 0) { try { shot(String(name), clamp(vol, 1), delay, false); } catch (e) {} },
  say, shh,
  ui(name) { try { shot(String(name), 1, 0, true); } catch (e) {} },
  duck(v) { ducked = !!v; if (!ctx) return; try { const s = ducked ? 0.35 : 1.1; glide(bedBus.gain, ducked ? DUCK.bed : 1, s); glide(hitBus.gain, ducked ? DUCK.hit : 1, s); glide(uiBus.gain, ducked ? DUCK.ui : 1, s); } catch (e) {} },
  stopAll() { want = null; if (!ctx) return; endBed(0.25); live.forEach(o => hush(o, 0.15)); },
  preload(names) { return Promise.all([].concat(names || []).map(n => load(n, BEDS.includes(n)))).then(() => {}, () => {}); }
};
const BEDS = window.SNDBEDS || [];      // names of the looping sounds, so preload() knows which ones to loop
const warm = () => { if (on) quiet(Snd.preload(UI)); };
window.Snd = Snd;
arm(); setTimeout(warm, 1500);
})();
