/* ---------- small helpers ---------- */
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const sstep = (a, b, x) => smooth((x - a) / (b - a));
const easeInOut = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeBack = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const easeElastic = t => { t = clamp(t, 0, 1); return t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 10 - .75) * (TAU / 3)) + 1; };
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = makeRng(1224);
const rr = (a, b) => a + rand() * (b - a);
const mr = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const $ = id => document.getElementById(id);
const reduceMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const coarse = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);

function canvas2d(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}
function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/* timers that run on the world clock, so they pause with the page */
const timers = [];
function later(sec, fn) { timers.push({ t: sec, fn }); }
function runTimers(dt) {
  for (let i = timers.length - 1; i >= 0; i--) {
    timers[i].t -= dt;
    if (timers[i].t <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  }
}
const tweens = [];
function tween(dur, step, done, ease) {
  const tw = { t: 0, dur: Math.max(.001, reduceMotion ? dur * .4 : dur), step, done, ease: ease || (x => x) };
  tweens.push(tw); step(tw.ease(0));
  return tw;
}
function runTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    if (!tw) continue;
    tw.t += dt;
    const k = clamp(tw.t / tw.dur, 0, 1);
    tw.step(tw.ease(k));
    if (k >= 1) { const j = tweens.indexOf(tw); if (j >= 0) tweens.splice(j, 1); if (tw.done) tw.done(); }
  }
}

/* ---------- shared state ---------- */
const S = {
  mode: "draw",      // draw -> wake -> world
  time: 0,
  u: 0,              // zoom: below 0 is closer to home, above 0 is out into space
  uTarget: 0,
  tod: 58,           // angle of the sun in degrees; 90 is noon
  todTarget: null,
  season: "summer",
  rain: 0,           // 0..1 eased
  raining: false,
  night: 0,          // 0..1
  drive: false,
  wrap: 0,           // 0 = flat paper, 1 = round planet
  space: 0,          // 0 = under the sky, 1 = out in the dark
  dt: 0,
};
const SEASONS = ["spring", "summer", "autumn", "winter"];
