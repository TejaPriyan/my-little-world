/* ---------- sound, all made on the spot ---------- */
const Sound = (() => {
  let ctx = null, out = null, noiseBuf = null, rainGain = null, engine = null, engineGain = null, muted = false;
  try { muted = localStorage.getItem("little-world.muted") === "1"; } catch (e) { /* storage can be unavailable */ }
  const LEVEL = .6;

  function start() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { ctx = new AC(); } catch (e) { return; }
      out = ctx.createGain();
      out.gain.value = muted ? 0 : LEVEL;
      const comp = ctx.createDynamicsCompressor();
      out.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const bed = ctx.createBufferSource(); bed.buffer = noiseBuf; bed.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1100;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 6500;
      rainGain = ctx.createGain(); rainGain.gain.value = 0;
      bed.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(out); bed.start();

      engine = ctx.createOscillator(); engine.type = "sawtooth"; engine.frequency.value = 55;
      const ef = ctx.createBiquadFilter(); ef.type = "lowpass"; ef.frequency.value = 300;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engine.connect(ef); ef.connect(engineGain); engineGain.connect(out); engine.start();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  const ok = () => !!ctx && !muted && ctx.state === "running";

  function tone(f, dur, o = {}) {
    if (!ok()) return;
    const t = ctx.currentTime + (o.when || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || .2, t + (o.attack || .008));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + dur + .03);
  }
  function hiss(dur, o = {}) {
    if (!ok()) return;
    const t = ctx.currentTime + (o.when || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || "bandpass"; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.from || 800, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || .2, t + Math.min(.05, dur * .3));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t, Math.random()); src.stop(t + dur + .03);
  }
  const SCALE = [0, 2, 4, 7, 9];
  const note = i => 261.63 * Math.pow(2, (SCALE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);
  const each = (arr, fn) => arr.forEach(fn);

  const FX = {
    pop: () => tone(360, .14, { to: 920, vol: .26 }),
    click: () => tone(700, .06, { vol: .1, type: "triangle" }),
    pluck: n => tone(note(n === undefined ? 5 + Math.floor(Math.random() * 8) : n), .55, { type: "triangle", vol: .17 }),
    thud: () => { tone(130, .22, { to: 52, vol: .35 }); hiss(.1, { from: 300, type: "lowpass", vol: .18 }); },
    honk: () => each([0, .2], w => { tone(392, .16, { type: "square", vol: .075, when: w }); tone(494, .16, { type: "square", vol: .06, when: w }); }),
    knock: () => each([0, .15, .3], w => hiss(.07, { from: 620, q: 7, vol: .5, when: w })),
    chime: () => each([0, 2, 4], (n, i) => tone(note(n + 10), .8, { vol: .1, when: i * .09 })),
    giggle: () => each([0, 1, 2, 3], i => tone(note(12 + (i % 2) * 2), .09, { vol: .09, when: i * .09, to: note(13 + (i % 2) * 2) })),
    meow: () => { tone(560, .18, { type: "sawtooth", vol: .05, to: 780, attack: .05 }); tone(780, .34, { type: "sawtooth", vol: .055, to: 430, when: .15, attack: .03 }); },
    woof: () => each([0, .2], w => { tone(260, .12, { type: "square", vol: .09, to: 140, when: w }); hiss(.09, { from: 500, vol: .2, when: w }); }),
    quack: () => each([0, .2], w => { tone(560, .13, { type: "sawtooth", vol: .08, to: 360, when: w }); tone(1120, .1, { type: "square", vol: .02, to: 720, when: w }); }),
    whoosh: len => hiss(len || .7, { from: 250, to: 2400, q: 1.3, vol: .2 }),
    rocket: () => { hiss(3.6, { from: 110, to: 1500, q: .7, vol: .4, type: "lowpass" }); tone(65, 3, { type: "sawtooth", vol: .06, to: 250, attack: .4 }); },
    ufo: () => { tone(480, 1.3, { to: 1500, vol: .07, attack: .1 }); tone(820, 1.3, { to: 390, vol: .07, attack: .1 }); },
    hello: () => { tone(523, .16, { vol: .14, type: "triangle" }); tone(698, .26, { vol: .14, type: "triangle", when: .15 }); },
    whale: () => { tone(170, 1.5, { to: 330, vol: .22, attack: .35 }); tone(320, 1.3, { to: 140, vol: .16, when: 1.1, attack: .25 }); },
    roar: () => { tone(120, 1, { type: "sawtooth", to: 62, vol: .17, attack: .09 }); hiss(.9, { from: 260, type: "lowpass", vol: .3 }); },
    boom: () => { hiss(.8, { from: 1400, to: 90, type: "lowpass", vol: .32 }); each([0, 1, 2, 3], i => tone(note(14 + i * 2), .25, { vol: .035, when: .12 + i * .07 })); },
    magic: () => each([0, 1, 2, 3, 4], i => tone(note(10 + i), .4, { vol: .07, when: i * .055 })),
    star: n => { tone(note(9 + n), .3, { type: "triangle", vol: .18 }); tone(note(14 + n), .6, { type: "triangle", vol: .15, when: .1 }); },
    plip: () => tone(850, .11, { to: 1900, vol: .12 }),
    yawn: () => tone(420, .7, { to: 230, vol: .09, attack: .2, type: "triangle" }),
  };

  /* a small music box that changes with the hour and the distance */
  let nextAt = 0, step = 0, melody = [], chirpAt = 2, cricketAt = 1;
  function compose() {
    let n = 7;
    melody = [];
    for (let i = 0; i < 32; i++) {
      n = clamp(n + Math.round(mr(-2.4, 2.4)), 4, 13);
      melody.push(i % 8 === 0 || Math.random() < .52 ? n : null);
    }
  }
  function music(u) {
    if (!ok()) return;
    const now = ctx.currentTime;
    if (nextAt < now - .5) nextAt = now + .05;
    while (nextAt < now + .25) {
      const far = u > 1.5 || u < -3.5, night = S.night > .5, paper = u < -2.5;
      if (step % 32 === 0 && Math.random() < .55 || !melody.length) compose();
      const m = melody[step % 32], when = nextAt - now;
      if (far) {
        if (step % 4 === 0) tone(note((m || 7) - 5), 2.8, { vol: .045, when, attack: .5 });
        if (step % 8 === 2) tone(note((m || 9) + 5), 1.6, { vol: .02, when, attack: .02 });
      } else if (!paper) {
        if (m !== null) tone(note(night ? m - 5 : m), night ? 1 : .6, { type: night || S.season === "winter" ? "sine" : "triangle", vol: night ? .045 : .05, when });
        if (m !== null && S.season === "winter") tone(note(m + 5), .5, { vol: .014, when });
        if (step % 8 === 0) tone(note([0, 3, 4, 2][Math.floor(step / 8) % 4] - 5), 1.4, { vol: .06, when, attack: .03 });
      }
      step++;
      nextAt += far ? .46 : night ? .42 : .29;
    }
  }

  function update(dt, info) {
    if (!ctx) return;
    const u = info.u, ground = u > -1.5 && u < 1.2;
    const t = ctx.currentTime;
    rainGain.gain.setTargetAtTime(ground && S.season !== "winter" ? S.rain * .1 : 0, t, .25);
    engineGain.gain.setTargetAtTime(S.drive && ground ? .018 + Math.min(Math.abs(info.speed) / 7, 1) * .05 : 0, t, .12);
    engine.frequency.setTargetAtTime(48 + Math.abs(info.speed) * 14, t, .1);
    music(u);
    if (!ok() || !ground || !info.awake) return;
    chirpAt -= dt; cricketAt -= dt;
    if (chirpAt < 0) {
      chirpAt = mr(2.5, 7);
      if (S.night < .3 && S.rain < .3 && S.season !== "winter") {
        const base = mr(2100, 3000);
        for (let i = 0; i < 2 + Math.floor(mr(0, 3)); i++) tone(base * mr(.95, 1.08), .09, { to: base * 1.45, vol: .022, when: i * .13 });
      }
    }
    if (cricketAt < 0) {
      cricketAt = mr(.6, 1.3);
      if (S.night > .7 && S.season !== "winter" && S.rain < .3) for (let i = 0; i < 4; i++) tone(4300, .03, { vol: .013, when: i * .055 });
    }
  }

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem("little-world.muted", m ? "1" : "0"); } catch (e) { /* storage can be unavailable */ }
    if (out) out.gain.value = m ? 0 : LEVEL;
    if (!m) start();
  }
  function setBackgrounded(hidden) {
    if (!ctx) return;
    if (hidden) {
      if (ctx.state === "running") ctx.suspend().catch(() => {});
    } else if (!muted && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  }

  return Object.assign({ start, update, setMuted, setBackgrounded, get muted() { return muted; } }, FX);
})();
