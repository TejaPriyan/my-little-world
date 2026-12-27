/* ---------- the sheet of paper that rolls up into a planet ---------- */
const R = 7.5;
const HALF = 24;          // the flat sheet reaches this far, in drawing units
const ROAD_S = 6.55;      // distance of the road from the north pole, along the ground

const SEASON = {
  spring: { grass: "#93d46a", tuft: "#6dbd52", leaf: "#9bdb63", leaf2: "#f5a9c9", bush: "#74c257", petals: ["#ff8fb8", "#ffffff", "#ffd54a", "#c79bff", "#ff7a6b"], sky: "#a6dcff" },
  summer: { grass: "#78c24d", tuft: "#559f3b", leaf: "#3fa04b", leaf2: "#5dba55", bush: "#4aa545", petals: ["#ffd54a", "#ffffff", "#ff6b57", "#7fb4ff", "#ff9ac1"], sky: "#8fd0ff" },
  autumn: { grass: "#cdb056", tuft: "#a98a39", leaf: "#f0902b", leaf2: "#d94b2e", bush: "#c4772f", petals: ["#e8872b", "#c9432b", "#f4c13d", "#8e5b9e", "#f4a261"], sky: "#b9d7ee" },
  winter: { grass: "#eef4fc", tuft: "#c3d5e6", leaf: "#f4f9ff", leaf2: "#dceaf7", bush: "#d9e8f2", petals: ["#ffffff", "#cfe4ff", "#ffffff", "#e8ddff", "#ffffff"], sky: "#bcd6ee" },
};

function surfacePoint(s, phi, h, t, out, nOut) {
  const k = t / R, cp = Math.cos(phi), sp = Math.sin(phi);
  let radial = s, y = R, nx = 0, ny = 1, nz = 0;
  if (k > 1e-5) {
    const a = s * k;
    radial = Math.sin(a) / k;
    y = R - (1 - Math.cos(a)) / k;
    nx = Math.sin(a) * cp; ny = Math.cos(a); nz = Math.sin(a) * sp;
  }
  out.set(radial * cp + nx * h, y + ny * h, radial * sp + nz * h);
  if (nOut) nOut.set(nx, ny, nz);
  return out;
}
const dirAt = (s, phi) => V(Math.sin(s / R) * Math.cos(phi), Math.cos(s / R), Math.sin(s / R) * Math.sin(phi));
const sOf = d => R * Math.acos(clamp(d.y / d.length(), -1, 1));
const phiOf = d => Math.atan2(d.z, d.x);
const quatOn = (dir, yaw = 0) => new THREE.Quaternion().setFromUnitVectors(Y_AXIS, dir).multiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, yaw));

/* stand something on the round planet */
function sit(obj, dir, h = 0, yaw = 0) {
  obj.position.copy(dir).multiplyScalar(R + h);
  obj.quaternion.copy(quatOn(dir, yaw));
  return obj;
}

const noise3 = (() => {
  const r = makeRng(31), P = new Float32Array(512);
  for (let i = 0; i < 512; i++) P[i] = r();
  const h = (x, y, z) => P[(x * 73 + y * 179 + z * 283) & 511];
  return (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const u = smooth(x - xi), v = smooth(y - yi), w = smooth(z - zi);
    return lerp(
      lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), u), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
      lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
  };
})();

/* a round patch lying on the planet: ponds, stones, puddles */
function patch(dir, radius, h, segs = 28, wob = 0) {
  const u = Math.abs(dir.y) < .99 ? V(0, 1, 0).cross(dir).normalize() : V(1, 0, 0);
  const v = dir.clone().cross(u).normalize();
  const rings = 5, pos = [], idx = [], nor = [];
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j <= segs; j++) {
      const th = j / segs * TAU;
      const a = radius * (i / rings) * (1 + wob * Math.sin(th * 3 + 1) * .5 + wob * Math.sin(th * 5) * .5) / R;
      const d = dir.clone().multiplyScalar(Math.cos(a))
        .addScaledVector(u, Math.sin(a) * Math.cos(th)).addScaledVector(v, Math.sin(a) * Math.sin(th));
      pos.push(d.x * (R + h), d.y * (R + h), d.z * (R + h));
      nor.push(d.x, d.y, d.z);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = i * (segs + 1) + j, b = a + segs + 1;
    idx.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

const POND = dirAt(9.2, 122 * DEG);
function terrain(d) {
  const s = sOf(d);
  if (s <= 8.2) return 0;
  const n = noise3(d.x * 4, d.y * 4, d.z * 4 + 7) - .5;
  return n * .5 * sstep(8.2, 10.5, s) * (1 - sstep(Math.PI * R - 1, Math.PI * R, s)) * sstep(1.9, 3.2, d.angleTo(POND) * R);
}

const Planet = (() => {
  const group = new THREE.Group();
  E.scene.add(group);
  const RINGS = 90, SEG = 150, N = (RINGS + 1) * (SEG + 1);
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), uv = new Float32Array(N * 2);
  const sArr = new Float32Array(N), pArr = new Float32Array(N), bump = new Float32Array(N), idx = [];
  const tmp = V(), tn = V();
  for (let i = 0; i <= RINGS; i++) {
    for (let j = 0; j <= SEG; j++) {
      const k = i * (SEG + 1) + j;
      const s = (i / RINGS) * Math.PI * R, p = (j / SEG) * TAU;
      sArr[k] = s; pArr[k] = p;
      uv[k * 2] = .5 + (s * Math.cos(p)) / (2 * HALF);
      uv[k * 2 + 1] = .5 - (s * Math.sin(p)) / (2 * HALF);
      const d = dirAt(s, p);
      const n1 = noise3(d.x * 3.1 + 9, d.y * 3.1, d.z * 3.1), n2 = noise3(d.x * 9, d.y * 9 + 4, d.z * 9);
      const shade = .9 + (n1 > .55 ? .1 : 0) + n2 * .07;
      col[k * 3] = shade; col[k * 3 + 1] = shade * (n1 > .55 ? 1.02 : 1); col[k * 3 + 2] = shade * .98;
      bump[k] = terrain(d);
    }
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) {
    const a = i * (SEG + 1) + j, b = a + SEG + 1;
    idx.push(a, b + 1, b, a, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const groundMat = toonOwn(SEASON.summer.grass, { vertexColors: true });
  const ground = new THREE.Mesh(geo, groundMat);
  ground.receiveShadow = true;
  ground.frustumCulled = false;
  ground.userData.kind = "ground";
  const paperMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const sheet = new THREE.Mesh(geo, paperMat);
  sheet.frustumCulled = false;
  sheet.raycast = () => {};
  sheet.renderOrder = 1;
  group.add(ground, sheet);
  geo.setAttribute("smoothNormal", geo.attributes.normal);
  const rim = new THREE.Mesh(geo, inkMat(.075, CR.black, true));
  rim.frustumCulled = false;
  rim.raycast = () => {};
  rim.visible = false;
  group.add(rim);

  function setWrap(t) {
    for (let k = 0; k < N; k++) {
      surfacePoint(sArr[k], pArr[k], bump[k] * t * t, t, tmp, tn);
      pos[k * 3] = tmp.x; pos[k * 3 + 1] = tmp.y; pos[k * 3 + 2] = tmp.z;
      nor[k * 3] = tn.x; nor[k * 3 + 1] = tn.y; nor[k * 3 + 2] = tn.z;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
    geo.boundingSphere = null;
    rim.visible = t > .999;
  }
  function setSheet(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = E.renderer.capabilities.getMaxAnisotropy();
    if (paperMat.map) paperMat.map.dispose();
    paperMat.map = tex;
    paperMat.needsUpdate = true;
  }
  function setSheetOpacity(a) { paperMat.opacity = a; sheet.visible = a > .005; }

  /* road: grows around the planet like a line being drawn */
  const ROAD_PHI0 = 62 * DEG, ROAD_SEG = 220;
  function strip(s0, s1, h, on, off) {
    const p = [], n = [], ix = [];
    const across = Math.max(1, Math.round((s1 - s0) / .19)), row = across + 1;
    for (let j = 0; j <= ROAD_SEG; j++) {
      const phi = ROAD_PHI0 - (j / ROAD_SEG) * TAU;
      for (let i = 0; i <= across; i++) { const d = dirAt(lerp(s0, s1, i / across), phi); p.push(d.x * (R + h), d.y * (R + h), d.z * (R + h)); n.push(d.x, d.y, d.z); }
      if (j < ROAD_SEG && (!on || j % (on + off) < on)) {
        for (let i = 0; i < across; i++) { const a = j * row + i; ix.push(a, a + 1, a + row + 1, a, a + row + 1, a + row); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    g.setIndex(ix);
    return g;
  }
  const roadMat = toonOwn("#7d7784", { side: THREE.DoubleSide });
  const lineMat = toonOwn("#fff6d8", { side: THREE.DoubleSide });
  const edgeMat = new THREE.MeshBasicMaterial({ color: CR.black, side: THREE.DoubleSide });
  const roadParts = [
    new THREE.Mesh(strip(ROAD_S - .74, ROAD_S + .74, .035), roadMat),
    new THREE.Mesh(strip(ROAD_S - .05, ROAD_S + .05, .05, 2, 3), lineMat),
    new THREE.Mesh(strip(ROAD_S - .82, ROAD_S - .73, .045), edgeMat),
    new THREE.Mesh(strip(ROAD_S + .73, ROAD_S + .82, .045), edgeMat),
  ];
  roadParts.forEach(m => { m.receiveShadow = true; m.frustumCulled = false; m.userData.kind = "ground"; group.add(m); });
  const setRoad = f => roadParts.forEach(m => { const c = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor(c * clamp(f, 0, 1) / 48) * 48); });
  setRoad(0);

  /* the pond, the path, and the small things that pop up */
  const popups = [];   // {obj, delay}
  const pop = (obj, delay) => { obj.scale.setScalar(.001); obj.visible = false; popups.push({ obj, delay }); group.add(obj); return obj; };

  const pondDir = POND;
  const pond = new THREE.Group();
  const pondRim = new THREE.Mesh(patch(pondDir, 1.75, .02, 32, .14), toon("#b9a77c"));
  const water = new THREE.Mesh(patch(pondDir, 1.5, .05, 32, .14), toonOwn("#59b7ee"));
  pondRim.receiveShadow = water.receiveShadow = true;
  pond.add(pondRim, water);
  const ripples = [0, 1, 2].map(i => {
    const m = new THREE.Mesh(ring(.5, .022, 6, 36), new THREE.MeshBasicMaterial({ color: "#e8f8ff", transparent: true }));
    sit(m, pondDir, .09);
    m.rotateX(Math.PI / 2);
    pond.add(m);
    return m;
  });
  pond.userData.kind = "water";
  group.add(pond);
  pond.visible = false;

  const stones = new THREE.Group();
  [[3.9, 116], [4.5, 108], [5.1, 101], [5.65, 95]].forEach(([s, p], i) => {
    const d = dirAt(s + .15, (p + 4) * DEG);
    const st = new THREE.Mesh(patch(d, .34 - i * .01, .06, 14, .25), toon("#d9d2c3"));
    st.receiveShadow = true;
    stones.add(st);
  });
  group.add(stones);
  stones.visible = false;

  /* white picket fence in two arcs beside the path */
  const picket = () => {
    const g = new THREE.Group();
    part(box(.16, .62, .08), "#fffdf6", { p: [0, .31, 0], ink: .025, to: g });
    part(cone(.11, .17, 4), "#fffdf6", { p: [0, .7, 0], r: [0, Math.PI / 4, 0], ink: .025, to: g });
    return g;
  };
  const houseDir = dirAt(3.3, 150 * DEG);
  const hu = V(0, 1, 0).cross(houseDir).normalize(), hv = houseDir.clone().cross(hu).normalize();
  const around = (dist, th) => {
    const a = dist / R;
    return houseDir.clone().multiplyScalar(Math.cos(a)).addScaledVector(hu, Math.sin(a) * Math.cos(th)).addScaledVector(hv, Math.sin(a) * Math.sin(th)).normalize();
  };
  /* angle (in the house's own tangent plane) that faces the camera side */
  const frontTh = (() => { const f = V(.3, -.2, 1).projectOnPlane(houseDir).normalize(); return Math.atan2(f.dot(hv), f.dot(hu)); })();
  const fence = new THREE.Group();
  [-1, 1].forEach(side => {
    const pts = [];
    for (let i = 0; i < 6; i++) pts.push(around(2.75, frontTh + side * (.42 + i * .17)));
    pts.forEach((d, i) => {
      const p = picket();
      const next = pts[i + 1] || pts[i - 1];
      sit(p, d, 0);
      const f = next.clone().sub(d).projectOnPlane(d).normalize();
      const x = V(1, 0, 0).applyQuaternion(p.quaternion);
      p.rotateY(Math.atan2(x.clone().cross(f).dot(d), x.dot(f)));
      fence.add(p);
      if (i < pts.length - 1) {
        const mid = d.clone().add(next).normalize();
        const rail = new THREE.Group();
        part(box(d.distanceTo(next) * R, .09, .05), "#fffdf6", { p: [0, .36, 0], ink: .02, to: rail });
        sit(rail, mid, 0);
        const x2 = V(1, 0, 0).applyQuaternion(rail.quaternion);
        rail.rotateY(Math.atan2(x2.clone().cross(f).dot(mid), x2.dot(f)));
        fence.add(rail);
      }
    });
  });
  group.add(fence);
  fence.visible = false;

  const mailbox = new THREE.Group();
  part(box(.14, .8, .14), "#8e5b2e", { p: [0, .4, 0], to: mailbox });
  part(box(.62, .42, .4), "#2f7fd8", { p: [0, .98, 0], to: mailbox });
  part(tube(.2, .2, .62, 14), "#2f7fd8", { p: [0, 1.19, 0], r: [0, 0, Math.PI / 2], ink: .03, to: mailbox });
  part(box(.05, .42, .05), "#e2483d", { p: [.18, 1.35, .23], ink: .02, to: mailbox });
  part(box(.24, .17, .05), "#e2483d", { p: [.28, 1.5, .23], ink: .02, to: mailbox });
  const mbHolder = new THREE.Group(); mbHolder.add(mailbox);
  sit(mbHolder, dirAt(5.45, 80 * DEG), 0, -.3);
  group.add(mbHolder);
  mbHolder.visible = false;
  popups.push({ obj: mailbox, delay: .55 });
  mailbox.scale.setScalar(.001);

  /* bushes and rocks, mostly on the far side so there is something to drive past */
  const bushMat = toonOwn(SEASON.summer.bush);
  const bushAt = (s, p, k) => {
    const g = new THREE.Group();
    [[0, .42, 0, .55], [.45, .32, .1, .4], [-.42, .3, -.05, .42], [.05, .3, .4, .36]].forEach(([x, y, z, r]) =>
      part(ball(r, 14, 10), "#000", { mat: bushMat, p: [x, y, z], ink: .04, to: g }));
    const holder = new THREE.Group(); holder.add(g);
    const at = dirAt(s, p * DEG);
    sit(holder, at, terrain(at), rr(0, TAU));
    g.scale.setScalar(.001);
    group.add(holder);
    popups.push({ obj: g, delay: .4 + rand() * .7, full: k });
    return holder;
  };
  const bushes = [bushAt(4.6, -62, 1), bushAt(5.0, -105, .8), bushAt(12.6, 152, 1.2), bushAt(11.5, 30, 1), bushAt(9.2, -40, .9), bushAt(13.5, 205, 1.1), bushAt(16, 80, 1.3), bushAt(8.8, 250, 1), bushAt(3.7, -125, .9)];
  const rocks = [[9.4, 62], [12.3, 160], [10.2, -82], [15, -20], [8.3, 188], [18.5, 120], [4.9, -12]].map(([s, p]) => {
    const r = rr(.22, .45);
    const g = new THREE.Group();
    part(new THREE.DodecahedronGeometry(r, 0), "#aaa5b3", { p: [0, r * .55, 0], r: [rr(0, 3), rr(0, 3), 0], ink: .035, to: g });
    const holder = new THREE.Group(); holder.add(g);
    const at = dirAt(s, p * DEG);
    sit(holder, at, terrain(at));
    g.scale.setScalar(.001);
    group.add(holder);
    popups.push({ obj: g, delay: .5 + rand() * .8 });
    return holder;
  });
  bushes.concat(rocks).forEach(h => (h.visible = false));

  const treeDir = dirAt(3.5, 28 * DEG);
  /* places the car and new things should not sit on top of */
  const obstacles = [
    { dir: houseDir, r: 2.35 },
    { dir: treeDir, r: .8 },
    { dir: pondDir, r: 1.75 },
  ];
  const clearAt = (d, margin) => obstacles.every(o => d.angleTo(o.dir) * R > o.r + margin);
  const onRoad = (d, margin = 0) => Math.abs(sOf(d) - ROAD_S) < .85 + margin;
  function randomSpot(margin = .5, maxS = Math.PI * R, rng = rand) {
    for (let i = 0; i < 80; i++) {
      const y = lerp(1, Math.cos(maxS / R), rng()), p = rng() * TAU, q = Math.sqrt(1 - y * y);
      const d = V(q * Math.cos(p), y, q * Math.sin(p));
      if (clearAt(d, margin) && !onRoad(d, margin * .5)) return d;
    }
    return dirAt(10, 0);
  }

  /* flowers and grass, drawn as many copies of one shape */
  const CAP = 460;
  const head = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.SphereGeometry(.095, 8, 6);
    g.scale(1, .45, 1);
    g.translate(Math.cos(i / 5 * TAU) * .11, .36, Math.sin(i / 5 * TAU) * .11);
    head.push(g);
  }
  const heart = new THREE.SphereGeometry(.07, 8, 6); heart.translate(0, .39, 0);
  const stem = new THREE.CylinderGeometry(.022, .03, .36, 6); stem.translate(0, .18, 0);
  const inst = (g, m) => { const x = new THREE.InstancedMesh(g, m, CAP); x.count = 0; x.frustumCulled = false; x.receiveShadow = true; group.add(x); return x; };
  const stems = inst(stem, toon("#3f8f3a")), petals = inst(mergeGeos(head), toonOwn("#ffffff")), hearts = inst(heart, toon("#ffb000"));
  petals.castShadow = !coarse;
  petals.instanceColor = new THREE.BufferAttribute(new Float32Array(CAP * 3).fill(1), 3);
  const flowers = [];
  const m4 = new THREE.Matrix4(), sc = V();
  function writeFlower(i) {
    const f = flowers[i];
    sc.setScalar(Math.max(.001, f.k * f.size));
    m4.compose(f.p, f.q, sc);
    stems.setMatrixAt(i, m4); petals.setMatrixAt(i, m4); hearts.setMatrixAt(i, m4);
  }
  function addFlower(dir, delay = 0, size) {
    let i = flowers.length;
    if (i >= CAP) i = 200 + Math.floor(Math.random() * (CAP - 200));
    const f = { p: dir.clone().multiplyScalar(R + terrain(dir)), q: quatOn(dir, Math.random() * TAU), size: size || mr(.75, 1.25), k: 0, t: -delay, hue: Math.floor(Math.random() * 5), dir };
    flowers[i] = f;
    stems.count = petals.count = hearts.count = flowers.length;
    petals.setColorAt(i, new THREE.Color(SEASON[S.season].petals[f.hue]));
    petals.instanceColor.needsUpdate = true;
    writeFlower(i);
    stems.instanceMatrix.needsUpdate = petals.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = true;
  }
  const tuftGeo = (() => {
    const list = [-.5, 0, .5].map(a => {
      const g = new THREE.ConeGeometry(.05, .34, 4); g.translate(0, .17, 0); g.rotateZ(a); g.translate(-a * .12, 0, 0); return g;
    });
    return mergeGeos(list);
  })();
  const tuftMat = toonOwn(SEASON.summer.tuft);
  const TUFTS = 750;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, TUFTS);
  tufts.frustumCulled = false;
  tufts.receiveShadow = true;
  group.add(tufts);
  const tuftData = [];
  for (let i = 0; i < TUFTS; i++) {
    const d = randomSpot(.15);
    tuftData.push({ p: d.clone().multiplyScalar(R + terrain(d) - .02), q: quatOn(d, rr(0, TAU)), size: rr(.6, 1.15), delay: rr(0, 1.2) });
  }
  let tuftK = -1;
  function growTufts(t) {
    for (let i = 0; i < TUFTS; i++) {
      const f = tuftData[i];
      sc.setScalar(Math.max(.001, easeBack(clamp((t - f.delay) * 2.5, 0, 1)) * f.size));
      m4.compose(f.p, f.q, sc);
      tufts.setMatrixAt(i, m4);
    }
    tufts.instanceMatrix.needsUpdate = true;
  }
  growTufts(0);
  tufts.visible = false;

  function sowFlowers() {
    for (let i = 0; i < 70; i++) { const d = randomSpot(.35, 9.5, Math.random); addFlower(d, mr(.3, 2)); }
    for (let i = 0; i < 130; i++) addFlower(randomSpot(.35, Math.PI * R, Math.random), mr(.5, 2.4));
  }

  /* everything after the planet closes up */
  let popT = -1;
  function popIn() {
    popT = 0;
    pond.visible = stones.visible = fence.visible = mbHolder.visible = tufts.visible = true;
    bushes.concat(rocks).forEach(h => (h.visible = true));
    fence.children.forEach((c, i) => { c.userData.delay = .2 + i * .045; c.scale.setScalar(.001); });
    stones.children.forEach((c, i) => (c.userData.delay = .3 + i * .12));
    popups.forEach(p => (p.obj.visible = true));
    sowFlowers();
  }
  function hideProps() {
    popT = -1; tuftK = -1;
    pond.visible = stones.visible = fence.visible = mbHolder.visible = tufts.visible = false;
    bushes.concat(rocks).forEach(h => (h.visible = false));
    popups.forEach(p => p.obj.scale.setScalar(.001));
    flowers.length = 0; stems.count = petals.count = hearts.count = 0;
  }

  const grassNow = new THREE.Color(SEASON.summer.grass), bushNow = new THREE.Color(SEASON.summer.bush), tuftNow = new THREE.Color(SEASON.summer.tuft);
  const petalNow = new THREE.Color(), cTmp = new THREE.Color();
  let petalSeason = "summer", petalMix = 1;
  function update(dt) {
    const want = SEASON[S.season], k = 1 - Math.exp(-dt * 2.6);
    grassNow.lerp(cTmp.set(want.grass), k);
    groundMat.color.copy(grassNow);
    bushMat.color.copy(bushNow.lerp(cTmp.set(want.bush), k));
    tuftMat.color.copy(tuftNow.lerp(cTmp.set(want.tuft), k));
    water.material.color.lerp(cTmp.set(S.season === "winter" ? "#cfeeff" : "#59b7ee"), k);
    if (petalSeason !== S.season) { petalSeason = S.season; petalMix = 0; }
    if (petalMix < 1) {
      petalMix = Math.min(1, petalMix + dt * .9);
      const a = petalMix >= 1 ? 1 : 1 - Math.exp(-dt * 3);
      for (let i = 0; i < flowers.length; i++) {
        petals.getColorAt(i, petalNow);
        petals.setColorAt(i, petalNow.lerp(cTmp.set(want.petals[flowers[i].hue]), a));
      }
      petals.instanceColor.needsUpdate = true;
    }
    let dirty = false;
    for (let i = 0; i < flowers.length; i++) {
      const f = flowers[i];
      if (f.k >= 1) continue;
      f.t += dt;
      const nk = clamp(f.t / .6, 0, 1);
      if (nk > 0) { f.k = nk >= 1 ? 1 : easeBack(nk) * .999; writeFlower(i); dirty = true; }
    }
    if (dirty) stems.instanceMatrix.needsUpdate = petals.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = true;
    if (popT >= 0 && popT < 4) {
      popT += dt;
      popups.forEach(p => p.obj.scale.setScalar(Math.max(.001, easeElastic((popT - p.delay) / .8) * (p.full || 1))));
      fence.children.forEach(c => c.scale.setScalar(Math.max(.001, easeElastic((popT - c.userData.delay) / .7))));
      stones.children.forEach(c => (c.visible = popT > c.userData.delay));
      if (tuftK < 2.5) { tuftK = popT; growTufts(popT); }
    }
    ripples.forEach((r, i) => {
      const f = (S.time * .28 + i / 3) % 1;
      r.scale.setScalar(.3 + f * 1.9);
      r.material.opacity = (1 - f) * (S.season === "winter" ? 0 : .8);
    });
  }

  return {
    group, ground, water, pondDir, houseDir, treeDir, obstacles, clearAt, onRoad, randomSpot, ROAD_PHI0,
    setWrap, setSheet, setSheetOpacity, setRoad, popIn, hideProps, addFlower, update,
    get grass() { return grassNow; },
    get flowerCount() { return flowers.length; },
  };
})();
