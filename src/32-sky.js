/* ---------- the sky: sun, moon, stars, clouds, weather and small living things ---------- */
const Sky = (() => {
  const root = new THREE.Group();
  E.scene.add(root);

  function crayonCanvas(size, half, cx, cy, draw) {
    const c = canvas2d(size, size), g = c.getContext("2d");
    const res = size / (half * 2);
    draw(g, { s: res, ox: size / 2 - cx * res, oy: size / 2 + cy * res }, res);
    return c;
  }
  const tex = c => new THREE.CanvasTexture(c);
  const spriteOf = (map, order, extra) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial(Object.assign({ map, transparent: true, depthWrite: false }, extra || {})));
    s.renderOrder = order;
    return s;
  };

  /* the sun is the very one from the drawing */
  const sunStrokes = Paper.strokes.filter(s => s.group === "sun");
  const isRay = s => s.color === CR.orange && Math.hypot(s.pts[0][0] - SUN.x, s.pts[0][1] - SUN.y) > SUN.r + .18;
  const isEye = s => (s.color === CR.black && s.pts.length === 41) || s.color === CR.paper;
  function sunFace(blink) {
    return crayonCanvas(512, 1.3, SUN.x, SUN.y, (g, xf, res) => {
      g.beginPath(); g.arc(256, 256, (SUN.r + .02) * res, 0, TAU); g.fillStyle = "#ffd540"; g.fill();
      sunStrokes.forEach(s => { if (!isRay(s) && !(blink && isEye(s))) paintStroke(g, s, 0, s.len, xf); });
      if (blink) [EYE.x, 2 * SUN.x - EYE.x].forEach(x => paintStroke(g, makeStroke("sun", CR.black, .09, arcPts(x, EYE.y + .07, .17, 205, 130, 12)), 0, 99, xf));
    });
  }
  const faceOpen = tex(sunFace(false)), faceShut = tex(sunFace(true));
  const raysTex = tex(crayonCanvas(512, 2.15, SUN.x, SUN.y, (g, xf) => sunStrokes.forEach(s => { if (isRay(s)) paintStroke(g, s, 0, s.len, xf); })));
  const sun = new THREE.Group();
  const sunGlow = glowSprite(0xffd873, 1.9, .75); sunGlow.renderOrder = 1;
  const sunRays = spriteOf(raysTex, 2), sunDisk = spriteOf(faceOpen, 3);
  sunDisk.scale.setScalar(2.6 / 4.3);
  sun.add(sunGlow, sunRays, sunDisk);
  sun.userData.kind = "sun";
  root.add(sun);

  const moonTex = tex(crayonCanvas(512, 1.45, 0, 0, (g, xf) => {
    const poly = arcPts(0, 0, 1.1, 85.8, 250.4, 40).concat(arcPts(.5, .3, .9, 304.3, -186.6, 30));
    const X = x => xf.ox + x * xf.s, Y = y => xf.oy - y * xf.s;
    g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath();
    g.fillStyle = "#fff3bd"; g.fill();
    const draw = (color, w, pts) => { const s = makeStroke("moon", color, w, pts); paintStroke(g, s, 0, s.len, xf); };
    draw("#ffe066", .17, hatch(poly, 35, .17, .06));
    draw("#4b5aa8", .09, wobble(poly.concat([poly[0]]), .012));
    draw(CR.black, .07, arcPts(-.62, .12, .15, 205, 130, 12));
    draw(CR.black, .06, arcPts(-.42, -.4, .2, 215, 100, 12));
    draw(CR.pink, .13, [[-.78, -.22], [-.7, -.2]]);
  }));
  const moon = new THREE.Group();
  const moonGlow = glowSprite(0x9fb4ff, 2.2, .5); moonGlow.renderOrder = 1;
  const moonDisk = spriteOf(moonTex, 3);
  moon.add(moonGlow, moonDisk);
  moon.userData.kind = "moon";
  root.add(moon);

  /* stars: a field of pinpricks and a few crayon ones */
  const starGeo = new THREE.BufferGeometry();
  {
    const p = [], c = [], col = new THREE.Color();
    const tints = ["#ffffff", "#ffe9b0", "#bcd8ff", "#ffd0e0"];
    for (let i = 0; i < 900; i++) {
      const d = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(rr(180, 320));
      p.push(d.x, d.y, d.z);
      col.set(tints[i % 4]).multiplyScalar(rr(.5, 1));
      c.push(col.r, col.g, col.b);
    }
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    starGeo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  }
  const starMat = new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.raycast = () => {};
  root.add(stars);
  const starPts = [];
  for (let i = 0; i <= 10; i++) { const a = (90 + i * 36) * DEG, r = i % 2 ? .42 : 1; starPts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const starTex = tex(crayonCanvas(256, 1.2, 0, 0, (g, xf) => {
    const X = x => xf.ox + x * xf.s, Y = y => xf.oy - y * xf.s;
    g.beginPath(); starPts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.fillStyle = "#ffe58a"; g.fill();
    paintStroke(g, makeStroke("s", CR.yellow, .2, hatch(starPts, 30, .17, .02)), 0, 99, xf);
    paintStroke(g, makeStroke("s", CR.orange, .12, starPts), 0, 99, xf);
  }));
  const bigStars = [], starShell = new THREE.Group();
  root.add(starShell);
  for (let i = 0; i < 26; i++) {
    const s = spriteOf(starTex, 0, { opacity: 0 });
    const d = V(rr(-1, 1), rr(-.35, 1), rr(-1, 1)).normalize();
    s.position.copy(d).multiplyScalar(rr(85, 110));
    s.userData.size = rr(1.5, 3.2);
    s.userData.ph = rr(0, TAU);
    s.raycast = () => {};
    starShell.add(s); bigStars.push(s);
  }
  const shootGeo = new THREE.BufferGeometry();
  shootGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
  const shootMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const shoot = new THREE.Line(shootGeo, shootMat);
  shoot.frustumCulled = false; shoot.raycast = () => {};
  root.add(shoot);
  let shootT = 4, shootFrom = V(), shootDir = V();

  /* clouds */
  const cloudMat = toonOwn("#ffffff", { emissive: new THREE.Color("#3a4252") });
  const clouds = [];
  const cloudShape = [[0, 0, 0, 1], [1.05, -.18, 0, .74], [-1.08, -.2, .08, .72], [.45, .52, 0, .72], [-.45, .44, -.1, .66], [.05, -.22, .5, .68]];
  [[55, -10, 5.2, .045], [68, 150, 6.0, .035], [42, 265, 4.7, .05], [80, 62, 5.6, .03], [100, 210, 5.0, .04]].forEach(([lat, lon, h, sp], i) => {
    const g = new THREE.Group(), body = new THREE.Group();
    cloudShape.forEach(([x, y, z, r]) => part(ball(r, 16, 12), "#fff", { mat: cloudMat, p: [x, y, z], ink: .06, to: body, cast: false, receive: false }));
    g.add(body);
    g.userData.kind = "cloud";
    root.add(g);
    const base = dirAt(lat * DEG * R, lon * DEG);
    const axis = V(Math.sin(i * 2.1) * .35, 1, Math.cos(i * 1.7) * .35).normalize();
    clouds.push({ g, body, base, axis, h, sp, a: 0, size: .62 + (i % 3) * .1 });
  });

  /* rain and snow fall toward the middle of the planet */
  const RAIN = 800, rainPos = new Float32Array(RAIN * 6), drops = [];
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: "#4f9fee", transparent: true, opacity: 0, depthWrite: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false; rain.raycast = () => {};
  root.add(rain);
  const skyDir = out => { const y = mr(-.45, 1), a = mr(0, TAU), q = Math.sqrt(1 - y * y); return (out || V()).set(q * Math.cos(a), y, q * Math.sin(a)); };
  for (let i = 0; i < RAIN; i++) drops.push({ d: skyDir(), r: R + mr(0, 8), sp: mr(9, 13) });
  const SNOW = 900, snowPos = new Float32Array(SNOW * 3), flakes = [];
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({ map: softDot("rgba(255,255,255,1)", "rgba(255,255,255,0)", 64), size: .34, transparent: true, opacity: 0, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat);
  snow.frustumCulled = false; snow.raycast = () => {};
  root.add(snow);
  for (let i = 0; i < SNOW; i++) flakes.push({ d: skyDir(), r: R + mr(0, 8), sp: mr(.8, 1.7), ph: mr(0, TAU) });

  /* chimney smoke */
  const puffMap = softDot("rgba(255,255,255,1)", "rgba(255,255,255,0)", 64);
  const puffs = [];
  for (let i = 0; i < 18; i++) {
    const s = spriteOf(puffMap, 4, { opacity: 0 });
    s.raycast = () => {};
    root.add(s);
    puffs.push({ s, t: 99, p: V(), v: V() });
  }
  let puffT = 0, puffI = 0;
  const _puffJitter = V();
  function puff(at, up, size = 1, color = "#e9e7ee") {
    const q = puffs[puffI = (puffI + 1) % puffs.length];
    q.t = 0; q.p.copy(at); q.size = size; q.s.material.color.set(color);
    _puffJitter.set(mr(-.25, .25) + .2, mr(-.1, .2), mr(-.25, .25));
    q.v.copy(up).multiplyScalar(1.15).add(_puffJitter);
  }

  /* fireflies */
  const flies = [];
  for (let i = 0; i < 30; i++) {
    const s = glowSprite(0xe6ff70, .42, 0);
    root.add(s);
    const centre = i % 2 ? Planet.treeDir : Planet.pondDir;
    const d = centre.clone().add(V(rr(-.3, .3), rr(-.2, .2), rr(-.3, .3))).normalize();
    flies.push({ s, d, h: rr(.5, 2.6), ph: rr(0, TAU) });
  }

  /* butterflies */
  const butterflies = [];
  {
    const shape = new THREE.Shape();
    shape.moveTo(0, .02);
    shape.bezierCurveTo(.08, .34, .46, .36, .34, .06);
    shape.bezierCurveTo(.44, -.18, .12, -.3, 0, -.04);
    const geo = new THREE.ShapeGeometry(shape, 8);
    geo.rotateX(-Math.PI / 2);
    ["#ff8fb8", "#ffb000", "#7c9bff", "#ffffff", "#ff7a4d"].forEach((c, i) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
      const wl = new THREE.Mesh(geo, mat), wr = new THREE.Mesh(geo, mat);
      wr.scale.x = -1;
      part(box(.05, .05, .3), CR.black, { ink: 0, to: g, cast: false });
      g.add(wl, wr);
      g.traverse(o => (o.raycast = () => {}));
      root.add(g);
      const d = dirAt(rr(2, 6), (40 + i * 75) * DEG);
      butterflies.push({ g, wl, wr, d, goal: d.clone(), ph: rr(0, TAU) });
    });
  }

  /* birds: the little crayon "m"s out of the drawing */
  const birdTex = tex(crayonCanvas(128, .5, 0, 0, (g, xf) => {
    const pts = [[-.42, -.08], [-.3, .08], [-.18, .12], [-.08, .05], [0, -.08], [.08, .05], [.18, .12], [.3, .08], [.42, -.08]];
    paintStroke(g, makeStroke("b", CR.black, .085, pts), 0, 99, xf);
  }));
  const birds = [];
  for (let i = 0; i < 4; i++) {
    const s = spriteOf(birdTex, 4);
    s.raycast = () => {};
    root.add(s);
    birds.push({ s, off: [-(i % 2) * .7 - i * .25, (i % 3) * .35, (i - 1.5) * .9], ph: i * 1.3, size: .9 - i * .07 });
  }

  /* rainbow */
  const rainbow = new THREE.Group();
  ["#e2483d", "#f58a1f", "#ffd23c", "#3aa655", "#2f9fd8", "#3f63c9", "#7c55c4"].forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(R + 4.9 - i * .34, .18, 6, 90, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false }));
    m.raycast = () => {};
    rainbow.add(m);
  });
  rainbow.visible = false;
  root.add(rainbow);
  let rainbowT = 0, rainedFor = 0;

  /* fireworks */
  const bursts = [];
  const sparkMap = softDot("rgba(255,255,255,1)", "rgba(255,255,255,0)", 64);
  for (let i = 0; i < 6; i++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
    const m = new THREE.PointsMaterial({ map: sparkMap, size: .8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false; pts.raycast = () => {};
    root.add(pts);
    bursts.push({ pts, vel: [], t: 99, centre: V() });
  }
  let burstI = 0;
  function firework(at, color) {
    const b = bursts[burstI = (burstI + 1) % bursts.length];
    b.t = 0; b.centre.copy(at); b.pts.material.color.set(color || pick(["#ff6b6b", "#ffd23c", "#6bd3ff", "#8dff8a", "#ff8fe0"]));
    const p = b.pts.geometry.attributes.position;
    b.vel.length = 0;
    for (let i = 0; i < 90; i++) {
      p.setXYZ(i, at.x, at.y, at.z);
      b.vel.push(V(mr(-1, 1), mr(-1, 1), mr(-1, 1)).normalize().multiplyScalar(mr(3.4, 6)));
    }
    p.needsUpdate = true;
  }

  /* leaves and petals drifting off the tree */
  const LEAVES = 34;
  const leafGeo = new THREE.CircleGeometry(.11, 6); leafGeo.scale(1, .65, 1);
  const leafFall = new THREE.InstancedMesh(leafGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), LEAVES);
  leafFall.frustumCulled = false; leafFall.raycast = () => {};
  leafFall.instanceColor = new THREE.BufferAttribute(new Float32Array(LEAVES * 3).fill(1), 3);
  Tree.inner.add(leafFall);
  const leaves = [];
  for (let i = 0; i < LEAVES; i++) leaves.push({ t: mr(0, 7), x: 0, y: 0, z: 0, ph: mr(0, TAU) });
  let leafSeason = "";

  /* where the sun and moon hang, relative to whoever is looking */
  const right = V(), up = V(), fwd = V();
  function celestial(cam, angle, out) {
    cam.matrixWorld.extractBasis(right, up, fwd);
    fwd.negate();
    const D = cam.position.length() + 19;
    const halfH = D * Math.tan(cam.fov * DEG / 2), halfW = halfH * cam.aspect;
    const a = angle * DEG;
    const ax = Math.min(halfW * .72, halfH * 1.05), ay = halfH * .6;
    out.pos.copy(cam.position).addScaledVector(fwd, D).addScaledVector(right, Math.cos(a) * ax).addScaledVector(up, Math.sin(a) * ay);
    out.size = Math.min(halfH * .37, halfW * .52);
    out.ax = ax / halfW; out.ay = ay / halfH;
    return out;
  }
  const sunAt = { pos: V(), size: 1, ax: .5, ay: .5 }, moonAt = { pos: V(), size: 1 };
  function angleFromScreen(x, y, W, H) {
    const nx = x / W * 2 - 1, ny = 1 - y / H * 2;
    return (Math.atan2(ny / sunAt.ay, nx / sunAt.ax) / DEG + 360) % 360;
  }

  const cTop = new THREE.Color(), cBot = new THREE.Color(), cTmp = new THREE.Color();
  const paperC = new THREE.Color(CR.paper), white = new THREE.Color("#ffffff");
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1);
  const lightDir = V(), proj = V(), _v1 = V(), _v2 = V(), _v3 = V(), _v4 = V(), _birdAxis = V(.25, 1, .18).normalize();
  let blinkT = 2.5, giggle = 0;

  const state = { reveal: 1, sunUp: true };

  function update(dt, cam, focus) {
    const t = S.time;
    cam.updateMatrixWorld();
    const h = Math.sin(S.tod * DEG);
    S.night = sstep(.14, -.3, h);
    const dusk = Math.max(0, 1 - Math.abs(h - .02) / .4) * (1 - S.night * .5);
    const rv = state.reveal;

    /* rain eases in and out; a rainbow follows a good shower */
    S.rain += ((S.raining ? 1 : 0) - S.rain) * (1 - Math.exp(-dt * 1.3));
    if (S.raining) rainedFor += dt;
    else if (rainedFor > 2.5 && S.night < .5 && S.season !== "winter") {
      rainedFor = 0; rainbowT = 24;
      lightDir.copy(cam.position).setY(0).normalize();
      rainbow.rotation.y = Math.atan2(lightDir.x, lightDir.z);
      rainbow.position.copy(lightDir).multiplyScalar(-3);
    } else if (!S.raining) rainedFor = 0;
    if (S.raining) rainbowT = Math.min(rainbowT, 1);
    rainbowT = Math.max(0, rainbowT - dt);
    rainbow.visible = rainbowT > 0 && rv > .5;
    if (rainbow.visible) {
      const a = Math.min(1, (24 - rainbowT) / 2.5, rainbowT / 4) * .82 * (1 - S.night);
      rainbow.children.forEach(m => (m.material.opacity = a));
    }

    /* colours of the air */
    cTop.set(SEASON[S.season].sky);
    cBot.copy(cTop).lerp(white, .62);
    cTop.lerp(cTmp.set("#7784cf"), dusk); cBot.lerp(cTmp.set("#ffb27f"), dusk);
    cTop.lerp(cTmp.set("#10163f"), S.night); cBot.lerp(cTmp.set("#3b4083"), S.night);
    const space = S.space || 0;
    cTop.lerp(cTmp.set("#7f8ea6").multiplyScalar(1 - S.night * .7), S.rain * .8);
    cBot.lerp(cTmp.set("#bcc5d3").multiplyScalar(1 - S.night * .65), S.rain * .8);
    cTop.lerp(cTmp.set("#141a45"), space); cBot.lerp(cTmp.set("#1c2458"), space);
    E.skyU.uTop.value.copy(paperC).lerp(cTop, rv);
    E.skyU.uBot.value.copy(paperC).lerp(cBot, rv);
    E.skyU.uAspect.value = cam.aspect;

    /* sun and moon */
    celestial(cam, S.tod, sunAt);
    sun.position.copy(sunAt.pos);
    sun.scale.setScalar(sunAt.size * (1 + giggle * .12 * Math.sin(t * 30)));
    const sunA = (1 - sstep(.2, .6, S.night) * (1 - space)) * (1 - S.rain * .65);
    sunRays.material.opacity = sunDisk.material.opacity = sunA;
    sunGlow.material.opacity = sunA * .6;
    sun.visible = state.sunUp && sunA > .02;
    sunRays.material.rotation = -t * .12;
    giggle = Math.max(0, giggle - dt);
    blinkT -= dt;
    if (blinkT < -.14) blinkT = mr(2, 5.5);
    sunDisk.material.map = blinkT < 0 || giggle > 0 || (dusk > .6 && h < .1) ? faceShut : faceOpen;
    celestial(cam, (S.tod + 180) % 360, moonAt);
    moon.position.copy(moonAt.pos);
    moon.scale.setScalar(moonAt.size * .62);
    const moonA = Math.max(sstep(.25, .8, S.night), space) * rv;
    moonDisk.material.opacity = moonA; moonGlow.material.opacity = moonA * .45;
    moon.visible = moonA > .02;

    proj.copy(sun.position).project(cam);
    E.skyU.uGlowPos.value.set(proj.x * .5 + .5, proj.y * .5 + .5);
    E.skyU.uGlow.value.set(dusk > .3 ? "#ff9a55" : "#fff0b0");
    E.skyU.uGlowAmt.value = (.22 + dusk * .4) * sunA * rv * (1 - space * .6);

    /* light */
    cam.matrixWorld.extractBasis(right, up, fwd);
    lightDir.set(0, 0, 0)
      .addScaledVector(right, Math.cos(S.tod * DEG) * .7)
      .addScaledVector(up, lerp(.18 + Math.max(h, 0) * .36, .55, S.night))
      .addScaledVector(fwd, .84).normalize();
    E.sun.position.copy(focus).addScaledVector(lightDir, 32);
    E.sun.target.position.copy(focus);
    E.sun.color.set("#fff0d8").lerp(cTmp.set("#ff9d5c"), dusk * .8).lerp(cTmp.set("#8ea2ff"), S.night);
    E.sun.intensity = lerp(.62, .3, S.night) * (1 - S.rain * .35);
    E.hemi.color.set("#dcefff").lerp(cTmp.set("#5566b8"), S.night);
    E.hemi.groundColor.set("#b8a896").lerp(cTmp.set("#232346"), S.night);
    E.hemi.intensity = lerp(.58, .5, S.night) * (1 - S.rain * .12);

    /* stars */
    const starA = Math.max(sstep(.2, .9, S.night) * (1 - S.rain * .8), space) * rv;
    starMat.opacity = starA; stars.visible = starA > .02;
    /* the stars stay all around, however far back you stand */
    const out = Math.max(1, cam.position.length() / 60);
    stars.scale.setScalar(out); starShell.scale.setScalar(out);
    bigStars.forEach((s, i) => {
      s.material.opacity = starA * (i < 22 ? 1 : .8);
      s.visible = starA > .02;
      s.scale.setScalar(s.userData.size * (.82 + .18 * Math.sin(t * 2.2 + s.userData.ph)));
    });
    shootT -= dt;
    if (shootT < 0 && starA > .6) {
      shootT = mr(4, 9);
      cam.matrixWorld.extractBasis(right, up, fwd); fwd.negate();
      shootFrom.copy(cam.position).addScaledVector(fwd, 120).addScaledVector(right, mr(-50, 50)).addScaledVector(up, mr(12, 38));
      shootDir.copy(right).multiplyScalar(mr(-1, 1) > 0 ? 38 : -38).addScaledVector(up, -14);
      shoot.userData.t = 0;
    }
    if (shoot.userData.t !== undefined && shoot.userData.t < .9) {
      shoot.userData.t += dt;
      const k = shoot.userData.t / .9, p = shootGeo.attributes.position;
      p.setXYZ(0, shootFrom.x + shootDir.x * k, shootFrom.y + shootDir.y * k, shootFrom.z + shootDir.z * k);
      const k0 = Math.max(0, k - .2);
      p.setXYZ(1, shootFrom.x + shootDir.x * k0, shootFrom.y + shootDir.y * k0, shootFrom.z + shootDir.z * k0);
      p.needsUpdate = true;
      shootMat.opacity = Math.sin(Math.min(1, k) * Math.PI) * starA;
    } else shootMat.opacity = 0;

    /* clouds drift, and shrink politely when they pass in front of you */
    lightDir.copy(cam.position).normalize();
    cloudMat.color.set("#ffffff").lerp(cTmp.set("#8b93a6"), S.rain).lerp(cTmp.set("#7d85c0"), S.night * .7);
    cloudMat.emissive.set("#3a4252").multiplyScalar(1 - S.night * .8);
    clouds.forEach((c, i) => {
      c.a += dt * c.sp * (1 + S.rain * .6);
      proj.copy(c.base).applyAxisAngle(c.axis, c.a);
      sit(c.g, proj, c.h);
      const near = sstep(.55, .93, proj.dot(lightDir));
      c.g.scale.setScalar(Math.max(.001, c.size * (1 - near * .72) * (1 + S.rain * .28) * easeBack(clamp(rv * 1.6 - i * .12, 0, 1))));
      c.body.position.y = Math.sin(t * .7 + i * 2) * .18;
      c.g.visible = rv > .02;
    });

    /* rain, or snow in winter */
    const winter = S.season === "winter";
    const rainA = winter ? 0 : S.rain * rv;
    rainMat.opacity = rainA * .85; rain.visible = rainA > .02;
    if (rain.visible) {
      for (let i = 0; i < RAIN; i++) {
        const d = drops[i];
        d.r -= d.sp * dt;
        if (d.r < R + .1) { skyDir(d.d); d.r = R + mr(5, 8); }
        const a = d.r, b = d.r + .55, o = i * 6;
        rainPos[o] = d.d.x * a; rainPos[o + 1] = d.d.y * a; rainPos[o + 2] = d.d.z * a;
        rainPos[o + 3] = d.d.x * b; rainPos[o + 4] = d.d.y * b; rainPos[o + 5] = d.d.z * b;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    const snowA = winter ? (.75 + .25 * S.rain) * rv : 0;
    snowMat.opacity += (snowA - snowMat.opacity) * (1 - Math.exp(-dt * 1.5));
    snow.visible = snowMat.opacity > .02;
    if (snow.visible) {
      const n = Math.round(lerp(420, SNOW, S.rain));
      snowGeo.setDrawRange(0, n);
      for (let i = 0; i < n; i++) {
        const f = flakes[i];
        f.r -= f.sp * dt * (1 + S.rain * .8);
        if (f.r < R + .1) { skyDir(f.d); f.r = R + mr(4, 8); }
        const w = Math.sin(t * 1.3 + f.ph) * .25;
        snowPos[i * 3] = f.d.x * f.r + w; snowPos[i * 3 + 1] = f.d.y * f.r; snowPos[i * 3 + 2] = f.d.z * f.r + w * .6;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }

    /* smoke from the chimney */
    puffT -= dt;
    if (puffT < 0 && S.wrap > .99 && rv > .9 && S.u > -1.3 && S.u < 1.3) {
      puffT = winter ? .42 : .7;
      proj.copy(House.chimney); House.inner.localToWorld(proj);
      _v1.set(0, 1, 0).transformDirection(House.outer.matrixWorld);
      puff(proj, _v1, 1);
    }
    puffs.forEach(p => {
      p.t += dt;
      const k = p.t / 4.2;
      if (k >= 1) { p.s.visible = false; return; }
      p.s.visible = true;
      p.p.addScaledVector(p.v, dt);
      p.v.multiplyScalar(Math.exp(-dt * .25));
      p.s.position.copy(p.p);
      p.s.scale.setScalar(p.size * (.45 + k * 1.7));
      p.s.material.opacity = Math.min(1, k * 8) * (1 - k) * .9;
    });

    /* fireflies at night, butterflies by day */
    const flyA = sstep(.55, .95, S.night) * (winter ? 0 : 1) * (1 - S.rain) * rv;
    flies.forEach((f, i) => {
      f.s.visible = flyA > .02;
      if (!f.s.visible) return;
      f.s.position.copy(f.d).multiplyScalar(R + f.h + Math.sin(t * .9 + f.ph) * .4);
      f.s.position.x += Math.sin(t * .6 + f.ph * 2) * .6;
      f.s.position.z += Math.cos(t * .5 + f.ph) * .6;
      f.s.material.opacity = flyA * Math.max(0, Math.sin(t * 2.1 + f.ph * 3 + i));
    });
    const flutter = (S.season === "summer" || S.season === "spring") && S.night < .4 && S.rain < .3 && rv > .99;
    butterflies.forEach((b, i) => {
      b.g.visible = flutter;
      if (!flutter) return;
      if (b.d.angleTo(b.goal) < .06) b.goal.add(_v1.set(mr(-.5, .5), mr(-.3, .3), mr(-.5, .5))).normalize();
      if (b.goal.y < .35) {
        const rs = mr(1.5, 6) / R, rp = mr(0, TAU);
        b.goal.set(Math.sin(rs) * Math.cos(rp), Math.cos(rs), Math.sin(rs) * Math.sin(rp));
      }
      _v1.copy(b.d);
      _v2.copy(b.goal).sub(b.d);
      if (_v2.lengthSq() > 1e-10) b.d.addScaledVector(_v2.normalize(), dt * .13).normalize();
      _v2.copy(b.d).sub(_v1).projectOnPlane(b.d);
      sit(b.g, b.d, 1.0 + Math.sin(t * 2.4 + b.ph) * .35 + (i % 3) * .2);
      if (_v2.lengthSq() > 1e-12) {
        _v2.normalize();
        _v3.set(0, 0, 1).applyQuaternion(b.g.quaternion);
        _v4.crossVectors(_v3, _v2);
        b.g.rotateY(Math.atan2(_v4.dot(b.d), _v3.dot(_v2)));
      }
      const flap = Math.sin(t * 17 + b.ph) * .95;
      b.wl.rotation.z = flap; b.wr.rotation.z = -flap;
    });

    /* birds circle high up */
    const flock = S.night < .6 && S.rain < .5;
    _v1.set(1, .9, 0).normalize().applyAxisAngle(_birdAxis, t * .09);
    _v2.crossVectors(_birdAxis, _v1).normalize();
    _v3.crossVectors(_v2, _v1).normalize();
    birds.forEach(b => {
      b.s.visible = flock && rv > .9;
      if (!b.s.visible) return;
      b.s.position.copy(_v1).multiplyScalar(R + 7.2 + b.off[1])
        .addScaledVector(_v2, b.off[0]).addScaledVector(_v3, b.off[2]);
      b.s.scale.set(b.size, b.size * (.55 + .45 * Math.sin(t * 7 + b.ph)), 1);
    });

    /* fireworks */
    bursts.forEach(b => {
      if (b.t > 1.9) { b.pts.visible = false; return; }
      b.t += dt;
      b.pts.visible = true;
      const p = b.pts.geometry.attributes.position;
      _v1.copy(b.centre).normalize().multiplyScalar(-3.4 * dt);
      for (let i = 0; i < b.vel.length; i++) {
        const v = b.vel[i];
        v.add(_v1).multiplyScalar(Math.exp(-dt * 1.6));
        p.setXYZ(i, p.getX(i) + v.x * dt, p.getY(i) + v.y * dt, p.getZ(i) + v.z * dt);
      }
      p.needsUpdate = true;
      b.pts.material.opacity = 1 - sstep(.7, 1.9, b.t);
      b.pts.material.size = .9 * (1 - b.t * .3);
    });

    /* things that come off the tree */
    const shedding = (S.season === "autumn" || S.season === "spring") && rv > .99;
    leafFall.visible = shedding;
    if (shedding) {
      if (leafSeason !== S.season) {
        leafSeason = S.season;
        const pal = S.season === "autumn" ? ["#f0902b", "#d94b2e", "#f4c13d"] : ["#ffc3da", "#ffffff", "#ff9fc4"];
        leaves.forEach((l, i) => leafFall.setColorAt(i, cTmp.set(pal[i % 3])));
        leafFall.instanceColor.needsUpdate = true;
        leaves.forEach(l => (l.t = mr(0, 7)));
      }
      leaves.forEach((l, i) => {
        l.t += dt;
        if (l.t > 7 || !l.x) { l.t = l.x ? 0 : l.t; l.x = mr(-1.7, 1.7) || .1; l.z = mr(-1.1, 1.3); l.y = mr(2.9, 4.6); }
        const y = Math.max(.06, l.y - l.t * .85);
        const sway = y > .07 ? Math.sin(l.t * 2.4 + l.ph) * .35 : 0;
        e.set(y > .07 ? l.t * 2 + l.ph : -Math.PI / 2, y > .07 ? l.t + l.ph : 0, l.ph);
        q.setFromEuler(e);
        _v1.set(l.x + sway + l.t * .1, y, l.z);
        m4.compose(_v1, q, one);
        leafFall.setMatrixAt(i, m4);
      });
      leafFall.instanceMatrix.needsUpdate = true;
    }
  }

  return {
    root, sun, moon, clouds, state, sunAt, update, celestial, angleFromScreen, firework, puff,
    tex: { face: faceOpen, rays: raysTex },
    poke() { giggle = 1.1; },
    cloudSpot: i => V().copy(clouds[i].base).applyAxisAngle(clouds[i].axis, clouds[i].a).multiplyScalar(R + clouds[i].h),
    reset() { rainbowT = 0; rainedFor = 0; puffs.forEach(p => (p.t = 99)); },
  };
})();
