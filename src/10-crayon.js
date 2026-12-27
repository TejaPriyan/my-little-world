/* ---------- crayon: wax on paper ---------- */
const CR = {
  red: "#e2483d", orange: "#f58a1f", yellow: "#ffc71f", green: "#3aa655", dgreen: "#22803f",
  blue: "#2f7fd8", sky: "#85c8f4", purple: "#7c55c4", brown: "#8e5b2e", black: "#2f2a33",
  pink: "#ef7aa6", grey: "#97929d", peach: "#f8b36c", paper: "#fdfbf4",
};

/* one fixed field of paper bumps, so every colour skips the same low spots */
const GRAIN_N = 256;
const grainField = (() => {
  const r = makeRng(77);
  const coarseN = 128;
  const a = new Float32Array(coarseN * coarseN);
  for (let i = 0; i < a.length; i++) a[i] = r();
  const out = new Uint8Array(GRAIN_N * GRAIN_N);
  for (let y = 0; y < GRAIN_N; y++) {
    for (let x = 0; x < GRAIN_N; x++) {
      const fx = x / 2, fy = y / 2;
      const x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0;
      const at = (i, j) => a[((j % coarseN) * coarseN) + (i % coarseN)];
      const v = lerp(lerp(at(x0, y0), at(x0 + 1, y0), tx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), tx), ty);
      out[y * GRAIN_N + x] = (v * .68 + r() * .32) > .345 ? 238 : 0;
    }
  }
  return out;
})();

const waxTiles = new Map();
const waxPatterns = new WeakMap();
function wax(ctx, color) {
  let tile = waxTiles.get(color);
  if (!tile) {
    tile = canvas2d(GRAIN_N, GRAIN_N);
    const g = tile.getContext("2d");
    const img = g.createImageData(GRAIN_N, GRAIN_N);
    const [r, gr, b] = hexRgb(color);
    for (let i = 0; i < grainField.length; i++) {
      img.data[i * 4] = r; img.data[i * 4 + 1] = gr; img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = grainField[i];
    }
    g.putImageData(img, 0, 0);
    waxTiles.set(color, tile);
  }
  let per = waxPatterns.get(ctx);
  if (!per) { per = new Map(); waxPatterns.set(ctx, per); }
  let pat = per.get(color);
  if (!pat) { pat = ctx.createPattern(tile, "repeat"); per.set(color, pat); }
  return pat;
}

/* ---------- shapes, in drawing units (y points up) ---------- */
function wobble(pts, amp = .03, step = .16) {
  const out = [];
  let travelled = 0;
  const ph = rr(0, TAU);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const L = Math.hypot(bx - ax, by - ay);
    if (L < 1e-4) continue;
    const n = Math.max(1, Math.ceil(L / step));
    const nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const off = amp * (Math.sin(ph + travelled * 2.3) + .5 * Math.sin(ph * 2 + travelled * 6.1));
      out.push([ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off]);
      travelled += L / n;
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
function arcPts(cx, cy, r, a0, sweep, n = 40) {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const a = (a0 + sweep * (i / n)) * DEG;
    p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return p;
}
function blobPts(cx, cy, r, bumps, amp = .15, sy = 1) {
  const p = [];
  const n = bumps * 10;
  for (let i = 0; i <= n; i++) {
    const a = 100 * DEG + (i / n) * TAU;
    const k = r * (1 - amp * .6 + amp * Math.abs(Math.sin((i / n) * bumps * Math.PI)));
    p.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k * sy]);
  }
  return p;
}
/* colouring-in: a zigzag that stays inside a polygon */
function hatch(poly, angle, spacing, inset = .05) {
  const c = Math.cos(-angle * DEG), s = Math.sin(-angle * DEG);
  const rot = poly.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  let lo = Infinity, hi = -Infinity;
  rot.forEach(p => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
  const out = [];
  let flip = false;
  for (let y = lo + spacing * .55; y < hi; y += spacing) {
    const xs = [];
    for (let i = 0; i < rot.length; i++) {
      const a = rot[i], b = rot[(i + 1) % rot.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    }
    if (xs.length < 2) continue;
    let x0 = Math.min(...xs) + inset, x1 = Math.max(...xs) - inset;
    if (x1 <= x0) continue;
    x0 += rr(-.03, .06); x1 += rr(-.06, .03);
    const ends = flip ? [x1, x0] : [x0, x1];
    out.push([ends[0], y - spacing * .28], [ends[1], y + spacing * .22]);
    flip = !flip;
  }
  const c2 = Math.cos(angle * DEG), s2 = Math.sin(angle * DEG);
  return out.map(([x, y]) => [x * c2 - y * s2, x * s2 + y * c2]);
}

function makeStroke(group, color, w, pts, extra) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return Object.assign({ group, color, w, pts, cum, len: cum[cum.length - 1] || .01 }, extra || {});
}

/* the sun's left eye is where the whole universe ends up */
const SUN = { x: 4.75, y: 3.55, r: 1.05 };
const EYE = { x: 4.38, y: 3.83, r: .19 };

function buildDrawing() {
  const s = [];
  const add = (group, color, w, pts, o = {}) => {
    if (pts.length < 2) return;
    s.push(makeStroke(group, color, w, wobble(pts, o.amp === undefined ? .028 : o.amp, o.step || .16), o));
  };
  const closed = p => p.concat([p[0]]);
  const dot = (group, color, cx, cy, r) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * TAU * 2.5, k = r * .62 * (1 - i / 48);
      pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]);
    }
    s.push(makeStroke(group, color, r * .95, pts));
  };

  add("ground", CR.green, .18, [[-6.3, -2.62], [-3, -2.67], [.3, -2.58], [3.4, -2.66], [7.1, -2.6]]);

  /* house */
  const wall = [[-5.15, -2.55], [-5.15, .6], [-1.05, .6], [-1.05, -2.55]];
  add("house", CR.black, .12, closed(wall));
  add("house", CR.peach, .17, hatch(wall, 52, .2), { amp: .012 });
  add("house", CR.black, .12, [[-4.72, 1.56], [-4.72, 2.95], [-4.08, 2.95], [-4.08, 2.14]]);
  add("house", CR.brown, .15, hatch([[-4.68, 1.6], [-4.68, 2.9], [-4.12, 2.9], [-4.12, 2.12]], 10, .15), { amp: .01 });
  const roof = [[-5.75, .56], [-3.1, 3.05], [-.45, .56]];
  add("house", CR.black, .13, closed(roof));
  add("house", CR.red, .19, hatch(roof, -38, .2, .09), { amp: .012 });
  const door = [[-3.62, -2.55], [-3.62, -.82], [-2.58, -.82], [-2.58, -2.55]];
  add("house", CR.brown, .17, hatch(door, 74, .17), { amp: .01 });
  add("house", CR.black, .1, door);
  dot("house", CR.yellow, -2.82, -1.72, .11);
  [[-4.8, -3.9], [-2.3, -1.4]].forEach(([a, b]) => {
    const win = [[a, -1.2], [a, -.28], [b, -.28], [b, -1.2]];
    add("house", CR.sky, .15, hatch(win, 45, .14), { amp: .008 });
    add("house", CR.black, .09, closed(win), { amp: .012 });
    add("house", CR.black, .07, [[(a + b) / 2, -1.2], [(a + b) / 2, -.28]], { amp: .012 });
    add("house", CR.black, .07, [[a, -.74], [b, -.74]], { amp: .012 });
  });
  add("house", CR.sky, .14, hatch(arcPts(-3.1, 1.55, .34, 0, 360, 20), 40, .12), { amp: .006 });
  add("house", CR.black, .09, arcPts(-3.1, 1.55, .36, 90, 360, 30), { amp: .01 });

  /* chimney smoke */
  const smoke = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    smoke.push([-4.4 - t * .65 + Math.sin(t * 15) * (.12 + .2 * t), 3.22 + t * 1.7 + Math.cos(t * 15) * (.1 + .14 * t)]);
  }
  add("smoke", CR.grey, .08, smoke, { amp: 0 });

  /* tree */
  add("tree", CR.brown, .17, hatch([[1.22, -2.55], [1.3, -.45], [1.85, -.45], [1.93, -2.55]], 82, .16), { amp: .01 });
  add("tree", CR.black, .11, [[1.14, -2.6], [1.27, -1.6], [1.2, -.5]]);
  add("tree", CR.black, .11, [[2.0, -2.6], [1.84, -1.6], [1.9, -.5]]);
  const crown = blobPts(1.55, .95, 1.72, 9, .17);
  add("tree", CR.green, .22, hatch(crown, 34, .22, .1), { amp: .03 });
  add("tree", CR.dgreen, .13, crown, { amp: .015 });
  [[.85, 1.45], [2.2, 1.7], [1.55, .55], [.75, .2], [2.45, .45], [1.6, 2.05]].forEach(([x, y]) => dot("tree", CR.red, x, y, .19));

  /* car */
  const body = [[3.05, -2.12], [2.98, -1.55], [3.2, -1.3], [3.9, -1.24], [4.36, -.52], [5.7, -.52], [6.3, -1.24], [6.86, -1.38], [6.96, -1.82], [6.9, -2.12]];
  add("car", CR.blue, .2, hatch(body, 46, .2, .08), { amp: .012 });
  add("car", CR.black, .12, closed(body));
  [[[4.47, -.72], [4.98, -.72], [4.98, -1.22], [4.14, -1.22]], [[5.16, -.72], [5.6, -.72], [5.98, -1.22], [5.16, -1.22]]].forEach(win => {
    add("car", CR.sky, .13, hatch(win, 30, .12), { amp: .006 });
    add("car", CR.black, .08, closed(win), { amp: .01 });
  });
  [3.9, 6.0].forEach(x => {
    dot("car", CR.black, x, -2.14, .46);
    add("car", CR.black, .12, arcPts(x, -2.14, .43, 90, 380, 30), { amp: .012 });
    dot("car", CR.grey, x, -2.14, .15);
  });
  dot("car", CR.yellow, 6.8, -1.66, .14);

  /* sun */
  const disk = arcPts(SUN.x, SUN.y, SUN.r - .04, 0, 360, 36);
  add("sun", CR.yellow, .22, hatch(disk, 62, .2, .08), { amp: .012 });
  add("sun", CR.orange, .12, arcPts(SUN.x, SUN.y, SUN.r, 100, 372, 60), { amp: .015 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12 * 360 + 8) * DEG, r0 = SUN.r + .27, r1 = SUN.r + (i % 2 ? .66 : .9);
    add("sun", CR.orange, .13, [[SUN.x + Math.cos(a) * r0, SUN.y + Math.sin(a) * r0], [SUN.x + Math.cos(a) * r1, SUN.y + Math.sin(a) * r1]]);
  }
  dot("sun", CR.black, EYE.x, EYE.y, EYE.r);
  dot("sun", CR.black, 2 * SUN.x - EYE.x, EYE.y, EYE.r * .82);
  dot("sun", CR.paper, EYE.x + .06, EYE.y + .07, .075);
  dot("sun", CR.paper, 2 * SUN.x - EYE.x + .05, EYE.y + .06, .055);
  add("sun", CR.black, .09, arcPts(SUN.x, SUN.y + .05, .55, 205, 130, 24), { amp: .01 });
  dot("sun", CR.pink, 4.08, 3.34, .16);
  dot("sun", CR.pink, 5.42, 3.34, .16);

  /* cloud */
  const cloud = [];
  const bump = (cx, cy, r, a0, a1) => arcPts(cx, cy, r, a0, a1 - a0, 14).forEach(p => cloud.push(p));
  bump(-1.55, 3.75, .45, 250, 100);
  bump(-.95, 4.05, .62, 165, 40);
  bump(-.2, 3.98, .5, 125, -20);
  bump(.12, 3.68, .34, 75, -90);
  cloud.push([-1.7, 3.33]);
  add("cloud", CR.blue, .11, cloud, { amp: .012 });

  add("birds", CR.black, .08, [[1.45, 4.3], [1.68, 4.52], [1.92, 4.28], [2.16, 4.54], [2.42, 4.36]]);
  add("birds", CR.black, .07, [[2.45, 3.5], [2.62, 3.66], [2.8, 3.48], [2.98, 3.68], [3.18, 3.55]]);

  [-6.1, -.35, .45, 2.5, 7.0].forEach(x => {
    add("ground", CR.green, .09, [[x - .2, -2.3], [x - .04, -2.62], [x, -2.16], [x + .06, -2.62], [x + .24, -2.34]], { amp: .008 });
  });

  s.push({ group: "title", type: "text", text: "my little world", x: .35, y: -3.72, size: 1.05, color: CR.purple, len: 7.2, w: .1 });
  return s;
}

/* ---------- drawing a stroke (or part of one) ---------- */
function pointAt(st, d) {
  const { cum, pts } = st;
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
  const seg = cum[hi] - cum[lo] || 1;
  const t = clamp((d - cum[lo]) / seg, 0, 1);
  return [lerp(pts[lo][0], pts[hi][0], t), lerp(pts[lo][1], pts[hi][1], t)];
}
/* xf maps drawing units to pixels: X = ox + x*s, Y = oy - y*s */
function paintStroke(g, st, d0, d1, xf) {
  if (st.type === "text") { paintText(g, st, d1 / st.len, xf); return; }
  if (d1 <= d0) return;
  const X = x => xf.ox + x * xf.s, Y = y => xf.oy - y * xf.s;
  g.save();
  g.strokeStyle = wax(g, st.color);
  g.lineCap = "round"; g.lineJoin = "round";
  g.lineWidth = st.w * xf.s;
  g.beginPath();
  const a = pointAt(st, d0);
  g.moveTo(X(a[0]), Y(a[1]));
  for (let i = 0; i < st.pts.length; i++) if (st.cum[i] > d0 && st.cum[i] < d1) g.lineTo(X(st.pts[i][0]), Y(st.pts[i][1]));
  const b = pointAt(st, d1);
  g.lineTo(X(b[0]), Y(b[1]));
  g.stroke();
  g.restore();
}
function paintText(g, st, frac, xf) {
  if (frac <= 0) return;
  g.save();
  const px = st.size * xf.s;
  g.font = "400 " + px + "px Schoolbell, 'Comic Sans MS', cursive";
  g.textAlign = "center"; g.textBaseline = "middle";
  const X = xf.ox + st.x * xf.s, Y = xf.oy - st.y * xf.s;
  const w = g.measureText(st.text).width;
  g.beginPath();
  g.rect(X - w / 2 - px * .2, Y - px, (w + px * .4) * clamp(frac, 0, 1), px * 2);
  g.clip();
  g.fillStyle = wax(g, st.color);
  g.strokeStyle = wax(g, st.color);
  g.lineWidth = px * .045; g.lineJoin = "round";
  g.fillText(st.text, X, Y);
  g.strokeText(st.text, X, Y);
  g.restore();
}

const paperSpeck = (() => {
  const c = canvas2d(256, 256), g = c.getContext("2d");
  const r = makeRng(5);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = r() < .5 ? "rgba(150,132,100,.10)" : "rgba(255,255,255,.55)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 1.4, 1 + r() * 1.4);
  }
  return c;
})();
function paintPaper(g, w, h) {
  g.fillStyle = CR.paper; g.fillRect(0, 0, w, h);
  g.fillStyle = g.createPattern(paperSpeck, "repeat"); g.fillRect(0, 0, w, h);
}

/* ---------- indoors: a desk, a small artist, a window ---------- */
function buildRoom() {
  const s = [];
  const add = (color, w, pts, o = {}) => s.push(makeStroke("room", color, w, wobble(pts, o.amp === undefined ? .03 : o.amp, .2)));
  const box2 = (x0, y0, x1, y1) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]];
  const fill = (color, poly, angle, gap, w) => add(color, w, hatch(poly, angle, gap), { amp: .012 });
  /* wall and floor */
  add(CR.brown, .09, [[-8.5, -4.6], [8.5, -4.55]]);
  /* window with a view of the same sun */
  fill(CR.sky, box2(-6.7, .9, -3.5, 3.9), 40, .26, .2);
  fill(CR.yellow, arcPts(-4.35, 3.05, .42, 0, 360, 18), 30, .14, .13);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add(CR.orange, .07, [[-4.35 + Math.cos(a) * .56, 3.05 + Math.sin(a) * .56], [-4.35 + Math.cos(a) * .82, 3.05 + Math.sin(a) * .82]]); }
  fill(CR.green, [[-6.65, .95], [-6.65, 1.6], [-5.6, 1.95], [-4.6, 1.5], [-3.55, 1.85], [-3.55, .95]], 60, .18, .16);
  add(CR.black, .11, box2(-6.7, .9, -3.5, 3.9));
  add(CR.black, .08, [[-5.1, .9], [-5.1, 3.9]]);
  add(CR.black, .08, [[-6.7, 2.4], [-3.5, 2.4]]);
  /* desk */
  const top = [[-4.4, -2.9], [-3.6, -.25], [4.4, -.25], [5.2, -2.9]];
  fill(CR.peach, top, 8, .2, .17);
  add(CR.black, .11, top.concat([top[0]]));
  [-3.9, 4.7].forEach(x => add(CR.brown, .26, [[x, -2.95], [x + (x < 0 ? -.15 : .15), -4.55]]));
  add(CR.brown, .2, [[-4.4, -3.05], [5.2, -3.05]]);
  /* the artist, seen from behind, leaning over the page */
  const head = arcPts(-2.35, 1.55, 1.02, 0, 360, 36);
  fill(CR.brown, head, 72, .17, .18);
  add(CR.black, .1, head);
  const shirt = [[-3.55, -.3], [-3.35, .55], [-2.55, .72], [-1.6, .55], [-1.15, -.3]];
  fill(CR.red, shirt, -35, .2, .19);
  add(CR.black, .1, shirt.concat([shirt[0]]));
  /* the drawing arm and its crayon lie over the page, so they are painted after it */
  const front = st => { st.front = true; return st; };
  add(CR.peach, .3, [[-1.5, .25], [-.72, -.45], [-1.2, -1.22]]); front(s[s.length - 1]);
  add(CR.black, .07, [[-1.3, .37], [-.52, -.45], [-1.14, -1.4]]); front(s[s.length - 1]);
  add(CR.blue, .24, [[-1.4, -1.52], [-1.0, -.72]]); front(s[s.length - 1]);
  add(CR.black, .07, [[-1.43, -1.59], [-1.52, -1.78]]); front(s[s.length - 1]);
  /* a few more crayons on the desk */
  [[CR.red, 3.55, -1.0, 4.35, -1.25], [CR.green, 3.75, -1.55, 4.55, -1.5], [CR.yellow, 3.5, -2.3, 4.3, -2.05], [CR.purple, 3.95, -.65, 4.2, -.6]].forEach(([c, x0, y0, x1, y1]) => {
    add(c, .2, [[x0, y0], [x1, y1]], { amp: .006 });
    add(CR.black, .05, [[x1, y1], [x1 + (x1 - x0) * .18, y1 + (y1 - y0) * .18]], { amp: .004 });
  });
  /* a mug and a sleeping cat */
  const mug = [[2.9, .32], [2.95, -.48], [3.1, -.62], [3.45, -.62], [3.6, -.48], [3.65, .32], [2.9, .32]];
  fill(CR.purple, mug, 60, .13, .12);
  add(CR.black, .08, mug);
  add(CR.black, .08, arcPts(3.63, -.14, .23, 90, -180, 14));
  add(CR.grey, .05, [[3.1, .5], [3.22, .68], [3.1, .86], [3.22, 1.06]]);
  add(CR.grey, .05, [[3.4, .46], [3.52, .64], [3.4, .82]]);
  const cat = blobPts(5.9, -3.9, .75, 3, .08, .62);
  fill(CR.orange, cat, 25, .16, .15);
  add(CR.black, .08, cat);
  add(CR.orange, .2, arcPts(6.35, -4.0, .5, -100, 150, 16));
  add(CR.black, .06, [[5.2, -3.55], [5.25, -3.05], [5.55, -3.35]]);
  add(CR.black, .06, [[5.75, -3.33], [6.05, -3.02], [6.1, -3.45]]);
  add(CR.black, .05, arcPts(5.5, -3.75, .12, 200, 140, 8));
  add(CR.black, .05, arcPts(5.95, -3.73, .12, 200, 140, 8));
  s.push({ group: "room", type: "text", text: "z z", x: 6.45, y: -2.6, size: .7, color: CR.blue, len: 2, w: .1 });
  /* a picture on the wall */
  add(CR.black, .09, box2(1.9, 1.5, 4.5, 3.6));
  fill(CR.pink, arcPts(2.75, 2.65, .42, 0, 360, 18), 45, .14, .13);
  add(CR.green, .09, [[2.75, 2.2], [2.75, 1.75]]);
  add(CR.blue, .1, arcPts(3.75, 2.3, .45, 20, 300, 20));
  return s;
}

/* ---------- the sheet on screen ---------- */
const DRAW = { w: 13.7, h: 11.1, cx: .65, cy: .5 };
const Paper = (() => {
  const cv = $("paper"), ctx = cv.getContext("2d");
  const strokes = buildDrawing();
  const GAP = .035, TOTAL = reduceMotion ? .01 : 5.4;
  const sumLen = strokes.reduce((a, s) => a + Math.sqrt(s.len) * 2 + s.len * .35, 0);
  let acc = 0;
  strokes.forEach(s => {
    const dur = (Math.sqrt(s.len) * 2 + s.len * .35) / sumLen * (TOTAL - GAP * strokes.length * (reduceMotion ? 0 : 1));
    s.t0 = acc; s.t1 = acc + Math.max(.0005, dur); s.drawn = 0;
    acc = s.t1 + (reduceMotion ? 0 : GAP);
  });
  const end = acc;
  let W = 1, H = 1, dpr = 1, ppu = 40, ox = 0, oy = 0, t = 0;
  let full = null; /* finished drawing without the sun, for the final zoom */

  const xfScreen = () => ({ s: ppu * dpr, ox: ox * dpr, oy: oy * dpr });

  function layout() {
    W = cv.clientWidth || window.innerWidth; H = cv.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ppu = Math.min(W / (DRAW.w + .5), (H - 110) / DRAW.h, 105);
    ox = W / 2 - DRAW.cx * ppu;
    oy = H / 2 + DRAW.cy * ppu - 22;
    full = null;
    sheetImg = null;
  }
  function invalidateCaches() { full = null; sheetImg = null; }
  function redraw() {
    paintPaper(ctx, cv.width, cv.height);
    const xf = xfScreen();
    strokes.forEach(s => { if (s.drawn > 0) paintStroke(ctx, s, 0, s.drawn, xf); });
  }
  /* draws forward to time `t`; returns where the crayon tip is */
  function advance(dt) {
    t += dt;
    let tip = null;
    const xf = xfScreen();
    for (const s of strokes) {
      if (t <= s.t0) break;
      const k = clamp((t - s.t0) / (s.t1 - s.t0), 0, 1);
      const d = k * s.len;
      if (d > s.drawn) {
        paintStroke(ctx, s, Math.max(0, s.drawn - s.w * .2), d, xf);
        s.drawn = d;
      }
      if (k < 1) {
        if (s.type === "text") {
          const px = s.size * ppu;
          tip = { x: ox + s.x * ppu - px * 2 + px * 4 * k, y: oy - s.y * ppu + Math.sin(k * 40) * px * .22, color: s.color };
        } else {
          const p = pointAt(s, d);
          tip = { x: ox + p[0] * ppu, y: oy - p[1] * ppu, color: s.color };
        }
      }
    }
    return tip;
  }
  function restart() {
    t = 0; strokes.forEach(s => (s.drawn = 0)); redraw();
  }
  function finish() {
    t = end; strokes.forEach(s => (s.drawn = s.len)); redraw();
  }
  const isDone = () => t >= end;

  function groupBounds(name) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    strokes.forEach(s => {
      if (s.group !== name || !s.pts) return;
      s.pts.forEach(([x, y]) => {
        x0 = Math.min(x0, x - s.w / 2); x1 = Math.max(x1, x + s.w / 2);
        y0 = Math.min(y0, y - s.w / 2); y1 = Math.max(y1, y + s.w / 2);
      });
    });
    return { x0: x0 - .06, y0: y0 - .06, x1: x1 + .06, y1: y1 + .06 };
  }
  /* a paper cut-out of one object, for the pop-up moment */
  function cutout(name) {
    const b = groupBounds(name), res = 96;
    const c = canvas2d((b.x1 - b.x0) * res, (b.y1 - b.y0) * res), g = c.getContext("2d");
    const xf = { s: res, ox: -b.x0 * res, oy: b.y1 * res };
    strokes.forEach(s => { if (s.group === name) paintStroke(g, s, 0, s.len, xf); });
    return Object.assign({ canvas: c }, b);
  }
  /* the sheet with only what stays flat on it, covering [-half, half] units */
  function groundSheet(half, size) {
    const c = canvas2d(size, size), g = c.getContext("2d");
    paintPaper(g, size, size);
    const res = size / (half * 2);
    const xf = { s: res, ox: half * res, oy: half * res };
    strokes.forEach(s => { if (s.group === "ground" || s.group === "title") paintStroke(g, s, 0, s.len, xf); });
    return c;
  }

  /* the very last zoom: the universe turns out to be a glint in the sun's eye.
     p = 0: the eye fills the screen. p = 1: the whole drawing is back. */
  function renderFull() {
    full = canvas2d(cv.width, cv.height);
    const g = full.getContext("2d");
    const xf = xfScreen();
    strokes.forEach(s => { if (s.group !== "sun") paintStroke(g, s, 0, s.len, xf); });
  }
  function bounds(st) {
    if (st.bb) return st.bb;
    if (!st.pts) return (st.bb = [st.x - st.size * 4, st.y - st.size, st.x + st.size * 4, st.y + st.size]);
    const xs = st.pts.map(q => q[0]), ys = st.pts.map(q => q[1]);
    return (st.bb = [Math.min(...xs) - st.w, Math.min(...ys) - st.w, Math.max(...xs) + st.w, Math.max(...ys) + st.w]);
  }
  function eyeFrame(p) {
    if (p >= .999) { redrawAll(); return { x: ox + EYE.x * ppu, y: oy - EYE.y * ppu, r: EYE.r * ppu }; }
    if (!full) renderFull();
    const e = ease3(p);
    const rEnd = Math.max(1, EYE.r * ppu);
    const S0 = Math.hypot(W, H) * .64 / rEnd;
    const Sc = Math.exp(Math.log(S0) * (1 - e));
    const k = smooth(clamp(p * 1.15, 0, 1));
    const cx = lerp(W / 2, ox + EYE.x * ppu, k), cy = lerp(H / 2, oy - EYE.y * ppu, k);
    const r = rEnd * Sc;
    const s = ppu * Sc;
    const xf = { s: s * dpr, ox: (cx - EYE.x * s) * dpr, oy: (cy + EYE.y * s) * dpr };
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, cv.width, cv.height);
    ctx.arc(cx * dpr, cy * dpr, r * dpr, 0, TAU, true);
    ctx.clip("evenodd");
    paintPaper(ctx, cv.width, cv.height);

    /* the rest of the drawing, scaled about the eye */
    if (Sc > 1.5) {
      /* close in, only a few strokes are on screen, so paint those sharp */
      const l = -xf.ox / xf.s, rt = (cv.width - xf.ox) / xf.s, top = xf.oy / xf.s, bot = (xf.oy - cv.height) / xf.s;
      strokes.forEach(st => {
        if (st.group === "sun") return;
        const b = bounds(st);
        if (b[0] < rt && b[2] > l && b[1] < top && b[3] > bot) paintStroke(ctx, st, 0, st.len, xf);
      });
    } else {
      const eyeX0 = (ox + EYE.x * ppu) * dpr, eyeY0 = (oy - EYE.y * ppu) * dpr;
      const sx = eyeX0 - cx * dpr / Sc, sy = eyeY0 - cy * dpr / Sc, sw = cv.width / Sc, sh = cv.height / Sc;
      const vx0 = Math.max(0, sx), vy0 = Math.max(0, sy), vx1 = Math.min(cv.width, sx + sw), vy1 = Math.min(cv.height, sy + sh);
      if (vx1 > vx0 && vy1 > vy0) ctx.drawImage(full, vx0, vy0, vx1 - vx0, vy1 - vy0, (vx0 - sx) * Sc, (vy0 - sy) * Sc, (vx1 - vx0) * Sc, (vy1 - vy0) * Sc);
    }

    /* the sun is redrawn at full sharpness because we are nearly inside it */
    const X = x => xf.ox + x * xf.s, Y = y => xf.oy - y * xf.s;
    ctx.beginPath(); ctx.arc(X(SUN.x), Y(SUN.y), SUN.r * xf.s, 0, TAU);
    ctx.fillStyle = wax(ctx, CR.yellow); ctx.fill();
    ctx.globalAlpha = .55; ctx.fillStyle = CR.yellow; ctx.fill(); ctx.globalAlpha = 1;
    strokes.forEach(st => {
      if (st.group !== "sun" || (st.color === CR.yellow)) return;
      const isEye = st.color === CR.black && st.w > .1 && st.pts.length === 41 && Math.hypot(st.pts[0][0] - EYE.x, st.pts[0][1] - EYE.y) < .2;
      const isGlint = st.color === CR.paper && Math.abs(st.pts[0][0] - EYE.x - .06) < .1;
      if (!isEye && !isGlint) paintStroke(ctx, st, 0, st.len, xf);
    });
    ctx.restore();

    /* as we arrive, the eye closes over the universe and keeps only the glint */
    const settle = sstep(.82, .995, p);
    if (settle > 0) {
      ctx.save();
      ctx.globalAlpha = settle;
      strokes.forEach(st => {
        if (st.group !== "sun" || st.w <= .05) return;
        const isEye = st.color === CR.black && st.pts.length === 41 && Math.hypot(st.pts[0][0] - EYE.x, st.pts[0][1] - EYE.y) < .2;
        const isGlint = st.color === CR.paper && Math.abs(st.pts[0][0] - EYE.x - .06) < .1;
        if (isEye || isGlint) paintStroke(ctx, st, 0, st.len, xf);
      });
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = 1 - settle;
    ctx.strokeStyle = wax(ctx, CR.black);
    ctx.lineWidth = Math.min(Math.max(3, r * .24), 60) * dpr;
    ctx.beginPath(); ctx.arc(cx * dpr, cy * dpr, r * dpr * 1.02, 0, TAU); ctx.stroke();
    ctx.restore();
    return { x: cx, y: cy, r };
  }
  function redrawAll() {
    paintPaper(ctx, cv.width, cv.height);
    const xf = xfScreen();
    strokes.forEach(s => paintStroke(ctx, s, 0, s.len, xf));
  }
  const room = buildRoom();
  let sheetImg = null;
  /* p = 0: the whole room. p = 1: the sheet on the desk fills the screen. */
  function roomFrame(p) {
    if (p >= .999) { redrawAll(); return; }
    if (!sheetImg || sheetImg.width !== cv.width || sheetImg.height !== cv.height) {
      sheetImg = canvas2d(cv.width, cv.height);
      const g = sheetImg.getContext("2d");
      paintPaper(g, cv.width, cv.height);
      const xf = xfScreen();
      strokes.forEach(s => paintStroke(g, s, 0, s.len, xf));
    }
    /* the room is drawn in its own units, fitted to the screen */
    const k = Math.min(W / (W < H ? 14.2 : 16), (H - 120) / 11);
    const deskW = 4.2, deskH = 2.8, scx = .4, scy = -1.6;     /* the page as it lies on the desk, in room units */
    const bw = DRAW.w * ppu, bh = DRAW.h * ppu;                /* the drawing's own box on the finished screen */
    const fit = Math.min(deskW / bw, deskH / bh);              /* room units per screen pixel */
    const cx0 = ox + DRAW.cx * ppu, cy0 = oy - DRAW.cy * ppu;  /* where that box is centred on the screen */
    const zEnd = 1 / (fit * k);                                /* room zoom at which the page fills the screen */
    const e = smooth(p);
    const z = Math.exp(Math.log(zEnd) * e);
    /* screen position of the drawing's centre: from its place in the room to where it was drawn */
    const a = (z - 1) / (zEnd - 1);
    const px = lerp(W / 2 + scx * k, cx0, a), py = lerp(H / 2 - scy * k, cy0, a);
    const s = k * z;
    const xf = { s: s * dpr, ox: (px - scx * s) * dpr, oy: (py + scy * s) * dpr };
    paintPaper(ctx, cv.width, cv.height);
    room.forEach(st => { if (!st.front) paintStroke(ctx, st, 0, st.len, xf); });
    const X = x => xf.ox + x * xf.s, Y = y => xf.oy - y * xf.s;
    /* the page's edges, in room units: as on the desk at first, the whole screen at the end */
    const full = [scx - cx0 * fit, scx + (W - cx0) * fit, scy + cy0 * fit, scy - (H - cy0) * fit];
    const m = smooth(clamp((p - .3) / .65, 0, 1));
    const edge = [scx - deskW / 2, scx + deskW / 2, scy + deskH / 2, scy - deskH / 2].map((v, i) => lerp(v, full[i], m));
    const rx = X(edge[0]), ry = Y(edge[2]), rw = X(edge[1]) - rx, rh = Y(edge[3]) - ry;
    ctx.save();
    ctx.shadowColor = "rgba(47,42,51,.25)"; ctx.shadowBlur = 14 * dpr; ctx.shadowOffsetY = 4 * dpr;
    ctx.fillStyle = CR.paper;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip();
    ctx.drawImage(sheetImg, X(full[0]), Y(full[2]), (full[1] - full[0]) * xf.s, (full[2] - full[3]) * xf.s);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = wax(ctx, CR.black);
    ctx.lineWidth = Math.min(.045 * xf.s, 3 * dpr);
    ctx.globalAlpha = 1 - sstep(.75, .98, p);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.restore();
    const armA = 1 - sstep(.4, .75, p);
    if (armA > 0) {
      ctx.save();
      ctx.globalAlpha = armA;
      room.forEach(st => { if (st.front) paintStroke(ctx, st, 0, st.len, xf); });
      ctx.restore();
    }
  }

  const ease3 = t => { t = clamp(t, 0, 1); return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

  return {
    cv, strokes, layout, redraw, advance, restart, finish, isDone, cutout, groundSheet, eyeFrame, roomFrame, groupBounds, invalidateCaches,
    grainUrl: () => paperSpeck.toDataURL("image/png"),
    get ppu() { return ppu; },
    toScreen: (x, y) => ({ x: ox + x * ppu, y: oy - y * ppu }),
  };
})();
