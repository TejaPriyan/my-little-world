/* ---------- putting it together ---------- */
(() => {
  const stage = $("stage"), glc = E.canvas, cam = E.camera, R3 = E.renderer;
  const th = Math.tan(19 * DEG);
  const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  const wrapU = x => (((x + 3) % 9) + 9) % 9 - 3;
  let W = 0, H = 0, aspect = 1;
  const view = { yaw: 0, pitch: 23 * DEG, yawGoal: null, pitchGoal: null, sunDrag: false };
  let uRaw = -3, uGoal = -3, rest = -3, wheelIdle = 0, tour = null, driveK = 0, wake = null;
  let paperKey = "", eye = null;
  S.u = -3;

  /* ---- size ---- */
  function layout(force) {
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    if (!force && w === W && h === H) return;
    W = w; H = h; aspect = w / h;
    R3.setSize(W, H, false);
    cam.aspect = aspect; cam.updateProjectionMatrix();
    Paper.layout(); paperKey = "";
    if (S.mode !== "world") Paper.redraw();
    if (wake) { wake.flatDist = H / (2 * Paper.ppu * th); }
    Space.layout(aspect);
  }

  /* ---- cameras ---- */
  const homeDist = () => Math.max((H < 500 ? 13.6 : 12.1) / th, 8.3 / (th * aspect));
  const closeDist = () => Math.max(4.6 / th, 3.7 / (th * aspect));
  const T0 = V(), house = V(), win = V(), front = V(), upH = V(), dirA = V(), tgt = V();
  const homeTarget = () => T0.set(0, aspect < 1 ? .6 : H < 500 ? 1.3 : 2.6, 0);
  const houseYaw = () => { front.set(0, 0, 1).transformDirection(House.inner.matrixWorld); return Math.atan2(front.x, front.z) * .5; };

  function worldPose(u, factor = 1) {
    homeTarget();
    const d0 = homeDist();
    if (u >= 0) {
      const a = smooth(clamp(u, 0, 1));
      tgt.copy(T0).multiplyScalar(1 - a);
      poseCamera(cam, tgt, view.yaw, view.pitch + a * 6 * DEG, d0 * Math.pow(2.1, a) * factor);
    } else {
      const a = smooth(clamp(u + 1, 0, 1));
      House.outer.updateWorldMatrix(true, true);
      house.set(0, 2.5, 0); House.inner.localToWorld(house);
      tgt.copy(house).lerp(T0, a);
      poseCamera(cam, tgt, view.yaw, lerp(Math.min(view.pitch, 15 * DEG), view.pitch, a), Math.exp(lerp(Math.log(closeDist()), Math.log(d0), a)));
      if (u < -1) {
        /* on toward the lit window */
        const b = smooth(clamp(-1 - u, 0, 1));
        win.set(1.27, 1.86, 1.55); House.inner.localToWorld(win);
        front.set(0, 0, 1).transformDirection(House.inner.matrixWorld);
        upH.set(0, 1, 0).transformDirection(House.inner.matrixWorld);
        dirA.copy(cam.position).sub(win);
        const from = dirA.length();
        dirA.normalize().lerp(front, smooth(b * 1.3)).normalize();
        cam.position.copy(win).addScaledVector(dirA, Math.exp(lerp(Math.log(from), Math.log(1.15), b)));
        cam.up.lerp(upH, b).normalize();
        cam.lookAt(tgt.lerp(win, smooth(b * 1.5)));
      }
    }
    cam.updateMatrixWorld();
  }

  const chase = { pos: V(), look: V(), up: V(), ready: false, cam: new THREE.PerspectiveCamera() };
  const cPos = V(), cLook = V();
  const CHASE = { up: 10.5, back: 9, ahead: 3 };
  function chaseStep(dt) {
    const far = clamp(.74 / aspect, 1, 1.55), p = Car.p, f = Car.f, r = R + terrain(p); /* narrow screens stand farther back */
    cPos.copy(p).multiplyScalar(r + CHASE.up * far).addScaledVector(f, -CHASE.back * far);
    cLook.copy(p).multiplyScalar(r).addScaledVector(f, CHASE.ahead);
    const k = chase.ready ? 1 - Math.exp(-dt * 5) : 1;
    chase.ready = true;
    chase.pos.lerp(cPos, k); chase.look.lerp(cLook, k); chase.up.lerp(p, k).normalize();
    chase.cam.position.copy(chase.pos); chase.cam.up.copy(chase.up); chase.cam.lookAt(chase.look);
  }
  function chaseBlend() {
    const k = smooth(driveK);
    cam.position.lerp(chase.pos, k);
    if (cam.position.length() < R + 6) cam.position.setLength(R + 6);
    cam.quaternion.slerp(chase.cam.quaternion, k);
    cam.updateMatrixWorld();
  }

  /* ---- travel ---- */
  function go(level, quiet) {
    if (S.mode !== "world") return;
    if (S.drive) stopDrive();
    UI.openPanel(false);
    let d = level - wrapU(uRaw);
    if (d > 4.5) d -= 9; else if (d < -4.5) d += 9;
    uGoal = uRaw + d;
    tour = null; wheelIdle = 0;
    if (level === -1) { view.yawGoal = houseYaw(); view.pitchGoal = 13 * DEG; }
    if (level === 0 && (view.pitch < 14 * DEG)) view.pitchGoal = 23 * DEG;
    if (!quiet && Math.abs(d) > .2) Sound.whoosh(Math.min(2.2, .45 + Math.abs(d) * .25));
  }
  function stepBy(n) {
    if (S.mode !== "world") return;
    const level = wrapU(Math.round(uGoal) + n);
    if (S.drive) stopDrive();
    UI.openPanel(false);
    uGoal = Math.round(uGoal) + n;
    tour = null;
    if (level === -1) { view.yawGoal = houseYaw(); view.pitchGoal = 13 * DEG; }
    Sound.whoosh(.7);
  }
  function toggleTour() {
    if (tour) { tour = null; uGoal = Math.round(uRaw); return; }
    if (S.drive) stopDrive();
    UI.openPanel(false);
    const from = Math.round(uRaw);
    tour = { next: from + 1, last: from + 9, wait: 0 };
    uGoal = tour.next;
    view.yawGoal = 0; view.pitchGoal = 23 * DEG;
    UI.toast("All the way out, and back again.", 4);
    Sound.whoosh(1.6);
  }
  function snap() {
    const d = uGoal - rest;
    uGoal = d > .15 ? Math.ceil(uGoal - .001) : d < -.15 ? Math.floor(uGoal + .001) : rest;
  }
  function travel(dt) {
    if (wheelIdle > 0) { wheelIdle -= dt; if (wheelIdle <= 0) snap(); }
    const diff = uGoal - uRaw, most = tour ? .5 : 1.4;
    uRaw = Math.abs(diff) < .002 ? uGoal : uRaw + clamp(diff * 3.2, -most, most) * dt;
    if (Math.abs(uRaw - Math.round(uRaw)) < .004) rest = Math.round(uRaw);
    if (tour && Math.abs(uGoal - uRaw) < .006) {
      tour.wait += dt;
      const here = wrapU(tour.next);
      if (tour.wait > (here === 5 || here === -3 || here === -2 ? 2.8 : 1.7)) {
        if (tour.next >= tour.last) { tour = null; UI.toast("And you\u2019re home.", 3); }
        else { tour.next++; tour.wait = 0; uGoal = tour.next; Sound.whoosh(1.4); }
      }
    }
    S.u = wrapU(uRaw);
  }

  /* ---- driving ---- */
  const keys = new Set();
  function startDrive() {
    if (S.mode !== "world" || S.drive) return;
    let d = -wrapU(uRaw);
    if (d > 4.5) d -= 9; else if (d < -4.5) d += 9;
    uGoal = uRaw + d;
    tour = null;
    S.drive = true; chase.ready = false;
    UI.openPanel(false);
    Quest.start();
    $("stick").hidden = false; $("hud").hidden = false;
    UI.toast(coarse ? "Push the red stick. Drive into the gold stars." : "Arrow keys or WASD. Space honks. Drive into the gold stars.", 5, true);
    Sound.honk();
  }
  function stopDrive() {
    if (!S.drive) return;
    S.drive = false;
    Car.input.gas = Car.input.steer = 0;
    keys.clear(); UI.dropStick();
    view.yaw = Math.atan2(Car.p.x, Car.p.z);
    view.pitch = clamp(Math.asin(clamp(Car.p.y, -1, 1)) - .3, 8 * DEG, 52 * DEG);
    view.yawGoal = view.pitchGoal = null;
    $("stick").hidden = true; $("hud").hidden = true;
    UI.travelling(true, false);
  }

  /* ---- world actions ---- */
  function toggleRain() {
    S.raining = !S.raining;
    Sound.plip();
    UI.toast(S.raining ? (S.season === "winter" ? "Let it snow." : "Rain. Stop it and see what comes after.") : "", 4);
  }
  const YEAR = ["summer", "autumn", "winter", "spring"];
  function nextSeason() {
    S.season = YEAR[(YEAR.indexOf(S.season) + 1) % 4];
    Sound.chime();
    UI.toast({ autumn: "Autumn. The leaves are letting go.", winter: "Winter. Look at the tree, the roof and the snowman.", spring: "Spring. Blossom everywhere.", summer: "Summer again." }[S.season], 3.5);
  }
  function dayNight() { S.todTarget = S.night > .5 ? 58 : 285; Sound.chime(); }
  function plant(point) {
    const d = point.clone().normalize();
    if (Planet.onRoad(d, .1)) return;
    for (let i = 0; i < 6; i++) {
      const at = d.clone().add(V(mr(-.09, .09), mr(-.09, .09), mr(-.09, .09))).normalize();
      if (!Planet.onRoad(at, .1) && at.angleTo(Planet.pondDir) * R > 1.8) Planet.addFlower(i ? at : d, i * .07);
    }
    Sound.pluck();
  }

  /* ---- touching things ---- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  Planet.group.traverse(o => { if (o.isInstancedMesh) o.raycast = () => {}; });
  function pick3d(x, y) {
    if (S.u > 1.3 || S.u < -1.4) return null;
    ndc.set(x / W * 2 - 1, 1 - y / H * 2);
    ray.setFromCamera(ndc, cam);
    const hits = ray.intersectObjects([Planet.group, Sky.sun, Sky.moon].concat(Sky.clouds.map(c => c.g)), true);
    for (const h of hits) {
      let o = h.object, visible = true, kind = null, thing = null;
      while (o) {
        if (!o.visible) visible = false;
        if (!kind && o.userData.kind) { kind = o.userData.kind; thing = o.thing; }
        o = o.parent;
      }
      if (visible && kind) return { kind, thing, point: h.point };
    }
    return null;
  }
  let toldSun = false;
  function tap(x, y) {
    const h = pick3d(x, y);
    if (!h) return;
    if (h.kind === "house") { House.tap(); Sound.knock(); later(.55, Sound.hello); }
    else if (h.kind === "tree") { Tree.tap(); Sound.whoosh(.35); }
    else if (h.kind === "car") Car.honk();
    else if (h.kind === "thing" && h.thing) { if (h.thing.tap) h.thing.tap(); h.thing.tagT = 3.5; }
    else if (h.kind === "cloud") toggleRain();
    else if (h.kind === "sun") { Sky.poke(); Sound.giggle(); if (!toldSun) { toldSun = true; UI.toast("Drag the sun around to change the time.", 4); } }
    else if (h.kind === "moon") { S.todTarget = 58; Sound.yawn(); UI.toast("Good morning.", 2.5); }
    else if (h.kind === "water") Sound.plip();
    else if (h.kind === "ground") plant(h.point);
  }

  const pointers = new Map();
  let drag = null, pinch = null;
  glc.addEventListener("pointerdown", ev => {
    Sound.start();
    if (UI.panelOpen || UI.infoOpen) { UI.openPanel(false); UI.openInfo(false); return; }
    if (S.mode === "draw") { Paper.finish(); return; }
    if (S.mode === "wake") { wake.fast = true; return; }
    try { glc.setPointerCapture(ev.pointerId); } catch (e) { /* not every pointer can be captured */ }
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, u: uRaw };
      drag = null; view.sunDrag = false;
      return;
    }
    const box = stage.getBoundingClientRect();
    const x = ev.clientX - box.left, y = ev.clientY - box.top;
    drag = { x, y, x0: x, y0: y, moved: 0, t: performance.now(), sun: false };
    const h = S.u > -.6 && S.u < .6 && pick3d(x, y);
    if (h && h.kind === "sun") { drag.sun = true; view.sunDrag = true; S.todTarget = null; }
  });
  glc.addEventListener("pointermove", ev => {
    const p = pointers.get(ev.pointerId);
    if (!p) return;
    p.x = ev.clientX; p.y = ev.clientY;
    if (pinch) {
      if (pointers.size >= 2 && !S.drive) {
        const [a, b] = [...pointers.values()];
        uGoal = clamp(pinch.u - Math.log2((Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.d) * 1.5, pinch.u - 1.4, pinch.u + 1.4);
        tour = null;
      }
      return;
    }
    if (!drag) return;
    const box = stage.getBoundingClientRect();
    const x = ev.clientX - box.left, y = ev.clientY - box.top;
    const dx = x - drag.x, dy = y - drag.y;
    drag.x = x; drag.y = y;
    drag.moved = Math.max(drag.moved, Math.hypot(x - drag.x0, y - drag.y0));
    if (drag.moved < 7) return;
    if (drag.sun) S.tod = Sky.angleFromScreen(x, y, W, H);
    else if (!S.drive && S.u > -1.3 && S.u < 1.3) {
      view.yaw -= dx * .0065;
      view.pitch = clamp(view.pitch + dy * .0042, -4 * DEG, 70 * DEG);
      view.yawGoal = view.pitchGoal = null;
    } else if (!S.drive && S.u >= 1.3 && S.u < 4.5) {
      Space.drag(dx, dy);
    }
  });
  function release(ev) {
    if (!pointers.delete(ev.pointerId)) return;
    if (pinch) {
      if (pointers.size < 2) { pinch = null; if (!S.drive) snap(); }
      return;
    }
    if (drag && ev.type === "pointerup" && drag.moved < 9 && performance.now() - drag.t < 700) tap(drag.x, drag.y);
    drag = null; view.sunDrag = false;
  }
  glc.addEventListener("pointerup", release);
  glc.addEventListener("pointercancel", release);
  glc.addEventListener("wheel", ev => {
    ev.preventDefault();
    if (S.mode !== "world" || S.drive) return;
    const d = ev.deltaY * (ev.deltaMode === 1 ? 16 : 1);
    tour = null;
    uGoal = clamp(uGoal + d * (ev.ctrlKey ? .012 : .0019), uRaw - 1.1, uRaw + 1.1);
    wheelIdle = .3;
  }, { passive: false });

  const DRIVE_KEYS = ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"];
  window.addEventListener("keydown", ev => {
    const k = ev.key.toLowerCase(), tag = ev.target && ev.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") { if (k === "escape") UI.openPanel(false); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (k === "m") { UI.toggleMute(); return; }
    if (k === "p") { UI.savePostcard(); return; }
    if (k === "?" || (k === "/" && ev.shiftKey)) { Sound.start(); UI.openInfo(!UI.infoOpen); return; }
    if (k === "escape") {
      if (UI.infoOpen) { UI.openInfo(false); return; }
      if (UI.panelOpen) { UI.openPanel(false); return; }
    }
    if (S.mode === "draw") {
      if (k === " " || k === "enter") {
        if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
        ev.preventDefault();
        if (!Paper.isDone()) Paper.finish();
        else startWake();
      }
      return;
    }
    if (S.mode !== "world") return;
    if (DRIVE_KEYS.includes(k)) { ev.preventDefault(); keys.add(k); startDrive(); }
    else if (k === " " && S.drive) { ev.preventDefault(); if (!ev.repeat) Car.honk(); }
    else if (k === "escape") { if (S.drive) stopDrive(); else if (tour) toggleTour(); }
    else if (k === "-" || k === "_") stepBy(1);
    else if (k === "=" || k === "+") stepBy(-1);
    else if (!S.drive && k === "r") toggleRain();
    else if (!S.drive && k === "n") dayNight();
    else if (!S.drive && k === "e") nextSeason();
    else if (!S.drive && k === "h") go(0);
    else if (!S.drive && k === "t") toggleTour();
  });
  window.addEventListener("keyup", ev => keys.delete(ev.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  function steerCar() {
    if (!S.drive) return;
    const on = (...k) => (k.some(x => keys.has(x)) ? 1 : 0);
    let gas = on("arrowup", "w") - on("arrowdown", "s"), turn = on("arrowright", "d") - on("arrowleft", "a");
    if (UI.steer.id !== null) { gas = UI.steer.y; turn = UI.steer.x; }
    Car.input.gas = gas; Car.input.steer = turn;
  }

  /* ---- the drawing draws itself ---- */
  const crayon = $("crayon");
  crayon.innerHTML = '<svg viewBox="0 0 90 90" aria-hidden="true"><path d="M3 87L11 66L24 79Z" fill="currentColor" stroke="#2f2a33" stroke-width="2.5" stroke-linejoin="round"/><path d="M11 66L63 14Q69 9 75 15L77 17Q82 23 76 28L24 79Z" fill="currentColor" stroke="#2f2a33" stroke-width="2.5" stroke-linejoin="round"/><path d="M28 49L54 23L68 36L41 62Z" fill="#fdfbf4" stroke="#2f2a33" stroke-width="2.5" stroke-linejoin="round"/></svg>';
  let wakeShown = false;
  function drawStep(dt) {
    const tip = Paper.advance(dt);
    crayon.hidden = !tip;
    if (tip) {
      crayon.style.transform = "translate(" + tip.x.toFixed(1) + "px," + tip.y.toFixed(1) + "px)";
      crayon.style.color = tip.color;
    }
    if (!wakeShown && Paper.isDone()) { wakeShown = true; $("wake").hidden = false; }
  }

  /* ---- waking it up ---- */
  const models = [
    { name: "house", m: House, flat: [-3.1, 2.55], dir: () => Planet.houseDir, axis: V(0, 0, 1), face: () => V(.14, 0, 1), up: .2, pop: 1.35, lift: 0 },
    { name: "tree", m: Tree, flat: [1.57, 2.6], dir: () => Planet.treeDir, axis: V(0, 0, 1), face: () => V(-.08, 0, 1), up: .42, pop: 1.62, lift: 0 },
    { name: "car", m: Car, flat: [4.97, 2.6], dir: () => Car.p.clone(), axis: V(1, 0, 0), face: () => Car.f.clone(), up: .64, pop: 1.89, lift: .06 },
  ];
  models.forEach(o => {
    const d = o.dir().clone();
    const q = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, d);
    const have = o.axis.clone().applyQuaternion(q);
    const want = o.face().projectOnPlane(d).normalize();
    o.yaw = Math.atan2(have.clone().cross(want).dot(d), have.dot(want));
  });
  const nUp = V(), qYaw = new THREE.Quaternion();
  function placeModel(o, m) {
    const d = o.dir(), [x, z] = o.flat;
    const s = lerp(Math.hypot(x, z), sOf(d), m), phi = lerpAngle(Math.atan2(z, x), phiOf(d), m);
    surfacePoint(s, phi, o.lift * m, m, o.m.outer.position, nUp);
    o.m.outer.quaternion.setFromUnitVectors(Y_AXIS, nUp).multiply(qYaw.setFromAxisAngle(Y_AXIS, lerpAngle(0, o.yaw, m)));
  }
  function cutout(name, i, hinge) {
    const c = Paper.cutout(name), w = c.x1 - c.x0, h = c.y1 - c.y0;
    const geo = new THREE.PlaneGeometry(w, h);
    if (hinge) geo.translate(0, h / 2, 0);
    const map = new THREE.CanvasTexture(c.canvas);
    map.anisotropy = R3.capabilities.getMaxAnisotropy();
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: .03, side: THREE.DoubleSide }));
    mesh.position.set((c.x0 + c.x1) / 2, R + .035 + i * .007, hinge ? -c.y0 : -(c.y0 + c.y1) / 2);
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 2 + i * .1;
    E.scene.add(mesh);
    return { name, mesh, home: mesh.position.clone(), flatQ: mesh.quaternion.clone() };
  }
  function startWake() {
    if (S.mode !== "draw") return;
    Paper.finish();
    Sound.start();
    S.mode = "wake";
    $("wake").hidden = true; crayon.hidden = true;
    Things.clearView(); Planet.hideProps(); Planet.setRoad(0);
    S.wrap = 0; Planet.setWrap(0);
    Planet.setSheet(Paper.groundSheet(HALF, coarse || R3.capabilities.maxTextureSize < 4096 ? 2048 : 4096));
    Planet.setSheetOpacity(1);
    Sky.state.reveal = 0; Sky.state.sunUp = false;
    const cuts = {};
    ["house", "tree", "car", "sun", "cloud", "birds", "smoke"].forEach((n, i) => (cuts[n] = cutout(n, i, i < 3)));
    models.forEach(o => { o.m.outer.visible = false; o.done = false; placeModel(o, 0); });
    const ppu = Paper.ppu;
    wake = { t: 0, fast: false, cuts, popped: false, flatDist: H / (2 * ppu * th), flatTarget: V(DRAW.cx, R, -(DRAW.cy - 22 / ppu)) };
    poseCamera(cam, wake.flatTarget, 0, Math.PI / 2, wake.flatDist);
    Paper.cv.style.transition = "opacity .4s";
    Paper.cv.style.opacity = 0;
  }
  function fade(cut, a) { cut.mesh.material.opacity = clamp(a, 0, 1); cut.mesh.visible = a > .01; }
  const flyPos = V();
  function fly(cut, k, to, scale, arc) {
    const m = cut.mesh;
    m.position.copy(cut.home).lerp(to, k);
    m.position.y += Math.sin(k * Math.PI) * arc;
    m.quaternion.copy(cut.flatQ).slerp(cam.quaternion, k);
    m.scale.setScalar(lerp(1, scale, k));
  }
  function wakeStep(dt) {
    const w = wake;
    w.t += dt * (w.fast ? 3 : 1) * (reduceMotion ? 2.2 : 1);
    const T = w.t;
    homeTarget();
    tgt.copy(w.flatTarget).lerp(T0, easeInOut((T - 2.1) / 2.7));
    const dist = Math.exp(lerp(Math.log(w.flatDist), Math.log(homeDist()), easeInOut((T - .3) / 4.4)));
    poseCamera(cam, tgt, 0, lerp(Math.PI / 2, view.pitch, easeInOut(T / 2)), dist);
    cam.updateMatrixWorld();

    /* the drawings stand up like a pop-up book, then turn into the real things */
    models.forEach(o => {
      const cut = w.cuts[o.name];
      cut.mesh.rotation.x = lerp(-Math.PI / 2, 0, easeBack(clamp((T - o.up) / .85, 0, 1)));
      fade(cut, 1 - (T - o.pop) / .22);
      o.m.outer.visible = T >= o.pop;
      o.m.inner.scale.setScalar(Math.max(.001, easeElastic(clamp((T - o.pop) / 1, 0, 1))));
      if (!o.done && T >= o.pop) { o.done = true; Sound.pop(); }
    });
    const sunK = easeInOut((T - .55) / 1.55);
    fly(w.cuts.sun, sunK, Sky.sunAt.pos, Sky.sunAt.size / 4.3, 3);
    if (T >= 2.1) Sky.state.sunUp = true;
    fade(w.cuts.sun, 1 - (T - 2.1) / .3);
    fly(w.cuts.cloud, easeInOut((T - .8) / 1.7), flyPos.copy(Sky.cloudSpot(1)), 1.3, 3);
    fade(w.cuts.cloud, 1 - (T - 2.35) / .35);
    const birdK = easeInOut((T - .9) / 1.7);
    fly(w.cuts.birds, birdK, flyPos.copy(w.cuts.birds.home).add(V(9, 7, -5)), 1, 2);
    fade(w.cuts.birds, 1 - (T - 1.9) / .7);
    fade(w.cuts.smoke, 1 - (T - 1.15) / .5);

    /* the page rolls itself up into a world */
    const wrap = easeInOut((T - 2.3) / 2.4);
    if (wrap !== S.wrap) {
      S.wrap = wrap;
      Planet.setWrap(wrap);
      Planet.setSheetOpacity(1 - sstep(.08, .7, wrap));
      if (wrap < .999) models.forEach(o => placeModel(o, wrap));
      else models.forEach(o => { if (o.name !== "car") placeModel(o, 1); });
    } else if (wrap <= 0) models.forEach(o => placeModel(o, 0));
    Sky.state.reveal = sstep(2.5, 4.9, T);
    Planet.setRoad(sstep(4.25, 5.75, T));
    if (!w.popped && T >= 4.5) { w.popped = true; Planet.popIn(); Sound.magic(); }
    if (T >= 6.1) finishWake();
  }
  function finishWake() {
    const w = wake;
    wake = null;
    Object.values(w.cuts).forEach(c => { E.scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.map.dispose(); c.mesh.material.dispose(); });
    S.wrap = 1; Planet.setWrap(1); Planet.setSheetOpacity(0); Planet.setRoad(1);
    models.forEach(o => { o.m.outer.visible = true; o.m.inner.scale.setScalar(1); if (o.name !== "car") placeModel(o, 1); });
    Sky.state.reveal = 1; Sky.state.sunUp = true;
    S.mode = "world";
    uRaw = uGoal = rest = 0; S.u = 0;
    Paper.cv.style.transition = "none";
    paperKey = "";
    $("ladder").classList.remove("off");
    Things.restore();
    later(1.2, () => Space.warm());
    hints();
  }
  function replayDrawing() {
    if (S.drive) stopDrive();
    tour = null;
    if (wake) {
      Object.values(wake.cuts).forEach(c => { E.scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.map.dispose(); c.mesh.material.dispose(); });
      wake = null;
    }
    UI.openPanel(false); UI.openInfo(false);
    UI.setBar("none"); UI.resetLevel(); UI.toast("");
    $("ladder").classList.add("off");
    Space.hideTag(); Space.leaveSpace();
    Things.tags(cam, W, H, false);
    Car.reset(); Sky.reset();
    S.raining = false; S.rain = 0; S.tod = 58; S.todTarget = null; S.season = "summer"; S.space = 0;
    view.yaw = 0; view.pitch = 23 * DEG; view.yawGoal = view.pitchGoal = null;
    S.mode = "draw"; S.u = -3; uRaw = uGoal = rest = -3;
    glc.style.transform = "";
    Paper.cv.style.transition = "none";
    Paper.cv.style.visibility = "visible";
    Paper.cv.style.opacity = "1";
    paperKey = "";
    wakeShown = false;
    $("wake").hidden = true;
    Paper.restart();
  }
  function hints() {
    const calm = () => S.mode === "world" && !S.drive && !tour && Math.abs(S.u) < .2 && !UI.panelOpen;
    const now = new Date(), xmas = now.getMonth() === 11 && now.getDate() >= 24 && now.getDate() <= 26;
    later(.6, () => calm() && UI.toast("Tap the house, the tree, the car or a cloud.", 5, true));
    later(8, () => calm() && UI.toast(xmas ? (now.getDate() === 25 ? "Merry Christmas. " : "") + "Press the season button twice for snow." : "Drag the sun around to change the time.", 5.5, true));
    later(17, () => calm() && UI.toast("Scroll or pinch to travel. It goes further than you think.", 5.5, true));
  }

  /* ---- the pages in front of the world: indoors, and the sun's eye ---- */
  function paperLayer() {
    const u = S.u, cv = Paper.cv;
    let show = 0, key = "";
    if (u < -1.4) { show = sstep(1.52, 1.86, -u); key = "r" + clamp(-2 - u, 0, 1).toFixed(4); }
    else if (u > 4.001) { show = 1; key = "e" + clamp((u - 4.12) / 1.8, 0, 1).toFixed(4); }
    if (show > 0 && key !== paperKey) {
      paperKey = key;
      if (key[0] === "r") Paper.roomFrame(+key.slice(1));
      else eye = Paper.eyeFrame(+key.slice(1));
    }
    cv.style.opacity = show.toFixed(3);
    cv.style.visibility = show > 0 ? "visible" : "hidden";
    let tf = "";
    if (u > 4.001 && eye) {
      const s = Math.min(1, 1.04 * Math.max(eye.r / Math.max(1, Math.min(eye.x, W - eye.x)), eye.r / Math.max(1, Math.min(eye.y, H - eye.y))));
      if (s < 1) tf = "translate(" + ((eye.x - W / 2) * (1 - s)).toFixed(2) + "px," + ((eye.y - H / 2) * (1 - s)).toFixed(2) + "px) scale(" + s.toFixed(5) + ")";
    }
    if (glc.style.transform !== tf) glc.style.transform = tf;
  }

  /* ---- each frame ---- */
  const focus = V();
  const farWorld = {
    get yaw() { return view.yaw; },
    get pitch() { return view.pitch + 6 * DEG; },
    get dist() { return homeDist() * 2.1; },
    draw(factor, target) {
      worldPose(1, factor);
      Sky.update(0, cam, focus);
      R3.setRenderTarget(target);
      R3.render(E.scene, cam);
      R3.setRenderTarget(null);
    },
  };
  const grainEl = $("grain");
  if (grainEl) grainEl.style.backgroundImage = "url(" + Paper.grainUrl() + ")";
  const baseOthers = [
    { dir: Planet.houseDir, r: 2.35, onBump: () => House.tap() },
    { dir: Planet.treeDir, r: .8, onBump: () => Tree.tap() },
    { dir: Planet.pondDir, r: 1.75 },
  ];
  const others = [];
  function render(dt) {
    if (E.lost) return;
    if (S.mode === "world" && S.u > 1.0005) Space.render(S.u, dt, W, H, farWorld);
    else { Space.hideTag(); Space.leaveSpace(); R3.render(E.scene, cam); }
  }
  function live(dt) {
    if (S.mode === "wake") wakeStep(dt);
    if (S.mode === "world") {
      travel(dt);
      if (view.yawGoal !== null) view.yaw = lerpAngle(view.yaw, view.yawGoal, 1 - Math.exp(-dt * 2.6));
      if (view.pitchGoal !== null) view.pitch = lerp(view.pitch, view.pitchGoal, 1 - Math.exp(-dt * 2.6));
      if (S.todTarget !== null) {
        const left = (((S.tod - S.todTarget) % 360) + 360) % 360, move = Math.max(45, left * 1.5) * dt;
        if (left <= move || left > 359) { S.tod = S.todTarget; S.todTarget = null; }
        else S.tod = (S.tod - move + 360) % 360;
      } else if (!view.sunDrag) S.tod = (S.tod - dt * (Math.sin(S.tod * DEG) < -.2 ? 2.2 : .5) + 360) % 360;
    }
    S.space = S.mode === "world" ? (S.u < 0 ? 0 : sstep(.15, .95, S.u)) : 0;
    if (grainEl) grainEl.style.opacity = (.085 * (1 - S.space)).toFixed(3);

    steerCar();
    others.length = 0;
    others.push(baseOthers[0], baseOthers[1], baseOthers[2]);
    for (let i = 0; i < Things.list.length; i++) {
      const o = Things.list[i];
      if (o.r > 0) {
        if (!o._col) o._col = { dir: o.d, r: o.r, onBump: () => { if (o.tap) o.tap(); o.tagT = 2; } };
        others.push(o._col);
      }
    }
    Car.update(dt, others);
    House.update(dt); Tree.update(dt); Planet.update(dt); Things.update(dt); Quest.update(dt);

    driveK = clamp(driveK + (S.drive ? dt : -dt) / 1.1, 0, 1);
    if (S.mode === "world") {
      worldPose(Math.min(S.u, 1));
      if (driveK > 0) { chaseStep(dt); chaseBlend(); }
    }
    if (driveK > .5) focus.copy(Car.outer.position); else focus.set(0, 3, 0);
    Sky.update(dt, cam, focus);
    render(dt);
    if (S.mode === "world") paperLayer();

    const world = S.mode === "world";
    Things.tags(cam, W, H, world && S.u > -.9 && S.u < .7);
    if (world) {
      const goal = wrapU(Math.round(uGoal));
      let level = Math.round(S.u); if (level === 6) level = -3;
      UI.setLevel(level);
      UI.travelling(Math.abs(S.u) > .3, !!S.drive);
      UI.setBar(UI.panelOpen || UI.infoOpen ? "none" : tour ? "tour" : S.drive ? "drive" : goal === 0 ? "world" : goal === -3 ? "paper" : "zoom");
    }
    Sound.update(dt, { u: S.u, speed: Car.speed, awake: S.mode === "world" });
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, .05);
    last = now;
    tick(dt);
  }
  function tick(dt) {
    S.time += dt; S.dt = dt; inkTime.value = S.time;
    runTimers(dt); runTweens(dt);
    if (S.mode === "draw") drawStep(dt);
    else live(dt);
    UI.update(dt);
  }

  layout(true);
  UI.init({
    go, drive: () => (S.drive ? stopDrive() : startDrive()), season: nextSeason, rain: toggleRain, night: dayNight,
    panel: () => { UI.openPanel(true); }, tour: toggleTour, honk: () => Car.honk(),
    closer: () => stepBy(-1), farther: () => stepBy(1), home: () => go(0), replay: replayDrawing,
  }, () => { if (E.lost) return; if (S.u > 1.0005) Space.render(S.u, 0, W, H, farWorld); else R3.render(E.scene, cam); });
  $("wake").addEventListener("click", startWake);
  if (window.ResizeObserver) new ResizeObserver(() => layout()).observe(stage);
  window.addEventListener("resize", () => layout());
  document.addEventListener("visibilitychange", () => {
    Sound.setBackgrounded(document.hidden);
    if (!document.hidden) last = performance.now();
  });
  if (document.fonts && document.fonts.load) {
    document.fonts.load("40px Schoolbell").then(() => {
      Paper.invalidateCaches();
      paperKey = "";
      if (S.mode === "draw") Paper.redraw();
    }).catch(() => {});
  }
  later(1.5, () => { if (!E.lost) R3.compile(E.scene, cam); });
  runTimers(0);
  requestAnimationFrame(frame);
})();
