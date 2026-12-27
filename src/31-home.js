/* ---------- the house, the tree, the car ---------- */
function placed(kind) {
  const outer = new THREE.Group(), inner = new THREE.Group();
  outer.add(inner);
  outer.userData.kind = kind;
  Planet.group.add(outer);
  return { outer, inner };
}

const House = (() => {
  const { outer, inner } = placed("house");
  part(slab([[-2.05, 0], [2.05, 0], [2.05, 3.2], [-2.05, 3.2]], 2.8, .12), "#fac48a", { to: inner });
  part(slab([[-2.68, 3.02], [2.68, 3.02], [0, 5.55]], 3.34, .12), "#e2483d", { to: inner });
  [3.62, 4.22, 4.82].forEach(y => {
    const half = 2.68 * (5.55 - y) / 2.53 - .16;
    [1.69, -1.69].forEach(z => part(box(half * 2, .07, .02), "#b83329", { p: [0, y, z], ink: 0, to: inner }));
  });
  part(box(.66, 1.6, .66), "#9a6434", { p: [-1.34, 4.62, -.55], to: inner });
  part(box(.84, .2, .84), "#6f4422", { p: [-1.34, 5.45, -.55], to: inner });

  /* doorway, door, and whoever lives here */
  const inside = toonOwn("#5b3b28", { emissive: new THREE.Color("#ffb347"), emissiveIntensity: 0 });
  part(box(1.04, 1.74, .04), "#000", { mat: inside, p: [0, .93, 1.41], ink: 0, to: inner });
  const friend = new THREE.Group();
  part(ball(.27), "#ffd2ac", { p: [0, 1.12, 0], ink: .03, to: friend });
  part(new THREE.SphereGeometry(.29, 14, 8, 0, TAU, 0, Math.PI * .42), "#6a3f22", { p: [0, 1.16, -.02], ink: 0, to: friend });
  [-.09, .09].forEach(x => part(ball(.035, 8, 6), "#000", { mat: new THREE.MeshBasicMaterial({ color: CR.black }), p: [x, 1.14, .26], ink: 0, to: friend }));
  part(new THREE.TorusGeometry(.09, .018, 6, 14, Math.PI), "#000", { mat: new THREE.MeshBasicMaterial({ color: "#b0453a" }), p: [0, 1.04, .26], r: [0, 0, Math.PI], ink: 0, to: friend });
  part(tube(.16, .3, .66), "#2f7fd8", { p: [0, .5, 0], ink: .03, to: friend });
  const arm = new THREE.Group(); arm.position.set(.2, .74, .06);
  part(tube(.06, .06, .46, 8), "#ffd2ac", { p: [0, .23, 0], ink: .02, to: arm });
  part(ball(.085, 8, 6), "#ffd2ac", { p: [0, .48, 0], ink: .02, to: arm });
  friend.add(arm);
  friend.position.set(0, 0, 1.47);
  friend.visible = false;
  inner.add(friend);
  const door = new THREE.Group(); door.position.set(-.52, 0, 1.5);
  part(box(1.04, 1.74, .1), "#9a6434", { p: [.52, .93, 0], to: door });
  part(box(.72, .52, .03), "#84542a", { p: [.52, 1.33, .06], ink: 0, to: door });
  part(box(.72, .52, .03), "#84542a", { p: [.52, .55, .06], ink: 0, to: door });
  part(ball(.085, 10, 8), "#ffc71f", { p: [.83, .93, .1], ink: .025, to: door });
  inner.add(door);
  part(box(1.55, .16, .55), "#c9c3b8", { p: [0, .08, 1.68], to: inner });

  /* windows light up at night */
  const glass = toonOwn("#8fd0f8", { emissive: new THREE.Color("#ffc24a"), emissiveIntensity: 0 });
  function windowAt(x, y, z, ry, boxes) {
    const w = new THREE.Group();
    w.position.set(x, y, z); w.rotation.y = ry;
    part(box(1.06, 1.08, .1), "#fffdf6", { p: [0, 0, 0], ink: .035, to: w });
    part(box(.84, .86, .06), "#000", { mat: glass, p: [0, 0, .05], ink: 0, to: w });
    part(box(.07, .86, .03), "#fffdf6", { p: [0, 0, .09], ink: 0, to: w });
    part(box(.84, .07, .03), "#fffdf6", { p: [0, 0, .09], ink: 0, to: w });
    part(box(1.22, .11, .22), "#fffdf6", { p: [0, -.58, .06], ink: .025, to: w });
    if (boxes) {
      part(box(1.02, .2, .22), "#9a6434", { p: [0, -.73, .14], ink: .025, to: w });
      for (let i = 0; i < 5; i++) part(ball(.09, 8, 6), ["#ff6b8a", "#ffd54a", "#c79bff"][i % 3], { p: [-.4 + i * .2, -.58, .2], ink: .02, to: w });
    }
    inner.add(w);
  }
  windowAt(-1.27, 1.86, 1.43, 0, true);
  windowAt(1.27, 1.86, 1.43, 0, true);
  windowAt(2.08, 1.86, 0, Math.PI / 2);
  windowAt(-2.08, 1.86, 0, -Math.PI / 2);
  part(ring(.4, .09), "#fffdf6", { p: [0, 4.02, 1.72], ink: .03, to: inner });
  part(new THREE.CircleGeometry(.36, 24), "#000", { mat: glass, p: [0, 4.02, 1.72], ink: 0, to: inner });
  part(box(.06, .72, .03), "#fffdf6", { p: [0, 4.02, 1.75], ink: 0, to: inner });
  part(box(.72, .06, .03), "#fffdf6", { p: [0, 4.02, 1.75], ink: 0, to: inner });

  /* snow on the roof and lights along the eaves, for winter */
  const snowGeo = slab([[-2.84, 2.98], [-2.55, 2.98], [0, 5.38], [2.55, 2.98], [2.84, 2.98], [0, 5.74]], 3.5, .08);
  snowGeo.translate(0, -4.3, 0);
  const snow = part(snowGeo, "#fbfdff", { p: [0, 4.3, 0], to: inner });
  snow.visible = false;
  const lights = new THREE.Group();
  const bulbColors = ["#ff5a5a", "#ffd23c", "#52d273", "#5aa8ff", "#ff8fd0"];
  const bulbs = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, x = lerp(-2.62, 2.62, t), y = 3.02 + (1 - Math.abs(x) / 2.68) * 2.46 - .14 - (i % 2) * .08;
    const b = new THREE.Mesh(ball(.085, 8, 6), new THREE.MeshBasicMaterial({ color: bulbColors[i % 5] }));
    b.position.set(x, y, 1.84);
    lights.add(b); bulbs.push(b);
  }
  lights.visible = false;
  inner.add(lights);

  let snowK = 0, openT = 0, wantOpen = 0;
  const chimney = V(-1.34, 5.75, -.55);
  return {
    outer, inner, chimney,
    top: () => inner.localToWorld(chimney.clone()),
    tap() { openT = 4.2; },
    update(dt) {
      openT = Math.max(0, openT - dt);
      wantOpen += ((openT > .35 ? 1 : 0) - wantOpen) * (1 - Math.exp(-dt * 7));
      door.rotation.y = -wantOpen * 2.0;
      friend.visible = wantOpen > .15;
      friend.scale.setScalar(Math.max(.001, smooth((wantOpen - .15) / .7)));
      arm.rotation.z = -.45 + Math.sin(S.time * 9) * .35;
      inside.emissiveIntensity = .12 + S.night * .65;
      glass.emissiveIntensity = S.night * .95;
      snowK += ((S.season === "winter" ? 1 : 0) - snowK) * (1 - Math.exp(-dt * 2.2));
      snow.visible = snowK > .02;
      snow.scale.setScalar(lerp(.6, 1, snowK));
      snow.position.y = 4.3 + (1 - snowK) * .5;
      lights.visible = S.season === "winter" && S.wrap > .99;
      if (lights.visible) bulbs.forEach((b, i) => b.scale.setScalar(.75 + .45 * Math.max(0, Math.sin(S.time * 3 + i * 2.1))));
    },
  };
})();

const Tree = (() => {
  const { outer, inner } = placed("tree");
  const bark = "#9a6434";
  part(tube(.27, .46, 2.75), bark, { p: [0, 1.37, 0], to: inner });
  [[.42, .1, 0, -.9], [-.4, .1, .12, .9], [0, .1, -.42, 0]].forEach(([x, y, z, rz]) =>
    part(cone(.2, .62, 7), bark, { p: [x * .8, y + .08, z * .8], r: [z ? (z < 0 ? -.9 : .5) : 0, 0, rz], ink: .03, to: inner }));
  function limb(from, to, r0, r1, group) {
    const d = to.clone().sub(from);
    const m = part(tube(r1, r0, d.length(), 8), bark, { ink: .035, to: group });
    m.position.copy(from).addScaledVector(d, .5);
    m.quaternion.setFromUnitVectors(Y_AXIS, d.normalize());
    return m;
  }
  limb(V(0, 1.9, 0), V(-.95, 2.85, .1), .17, .1, inner);
  limb(V(0, 2.1, 0), V(1.0, 3.0, -.05), .16, .09, inner);

  const crown = new THREE.Group();
  crown.position.set(0, 2.45, 0);
  inner.add(crown);
  const leafA = toonOwn(SEASON.summer.leaf), leafB = toonOwn(SEASON.summer.leaf2);
  const leaves = new THREE.Group();
  crown.add(leaves);
  const blobs = [[0, .95, 0, 1.22], [-1.0, .62, 0, .9], [1.02, .68, .08, .9], [-.55, 1.68, -.05, .86], [.62, 1.72, -.1, .88], [.04, 2.15, .05, .72], [0, .42, .68, .74], [.08, 1.1, -.85, .86], [-.68, 1.08, .66, .66], [.74, 1.16, .62, .68]];
  blobs.forEach(([x, y, z, r], i) => part(new THREE.IcosahedronGeometry(r, 2), "#000", { mat: i % 3 === 1 ? leafB : leafA, p: [x, y, z], ink: .065, to: leaves }));

  const blossomGeo = [];
  for (let i = 0; i < 90; i++) {
    const [x, y, z, r] = blobs[i % blobs.length];
    const d = V(rr(-1, 1), rr(-.5, 1), rr(-.2, 1)).normalize().multiplyScalar(r * 1.02);
    const g = new THREE.SphereGeometry(rr(.07, .11), 7, 5);
    g.translate(x + d.x, y + d.y, z + d.z);
    blossomGeo.push(g);
  }
  const blossoms = new THREE.Mesh(mergeGeos(blossomGeo), toon("#ffd3e4"));
  blossoms.visible = false;
  leaves.add(blossoms);

  const apples = [[-.75, 1.5, .93], [.68, 1.86, .76], [-.02, .48, 1.42], [-.95, .34, .78], [1.15, .55, .82], [.1, 1.55, 1.18], [1.55, 1.15, .42], [-1.55, .95, .4]].map(([x, y, z]) => {
    const a = new THREE.Group();
    part(ball(.19, 12, 10), "#e2483d", { ink: .035, to: a });
    part(tube(.02, .02, .16, 5), bark, { p: [0, .22, 0], ink: 0, to: a });
    a.position.set(x, y, z);
    crown.add(a);
    return { g: a, home: a.position.clone(), fall: 0, vy: 0, t: 0 };
  });

  /* bare winter branches, snow and lights */
  const bare = new THREE.Group();
  [[V(-.95, .4, .1), V(-1.55, 1.3, .3)], [V(-.95, .4, .1), V(-1.0, 1.55, -.2)], [V(1.0, .55, -.05), V(1.6, 1.4, .2)], [V(1.0, .55, -.05), V(.85, 1.75, -.3)], [V(0, .25, 0), V(.15, 2.3, 0)], [V(.1, 1.2, 0), V(-.6, 2.0, .35)], [V(.1, 1.4, 0), V(.75, 2.2, .3)]].forEach(([a, b]) => {
    limb(a, b, .1, .05, bare);
    part(ball(.2, 10, 8), "#fbfdff", { p: [b.x, b.y + .08, b.z], ink: .03, to: bare }).scale.set(1.25, .65, 1.25);
  });
  bare.visible = false;
  crown.add(bare);
  const lights = new THREE.Group(), bulbs = [];
  const colors = ["#ffd23c", "#ff5a5a", "#5aa8ff", "#52d273"];
  for (let i = 0; i < 46; i++) {
    const t = i / 45, a = t * TAU * 4.2, rad = 1.7 * (1 - t * .78) + .12;
    const b = new THREE.Mesh(ball(.075, 8, 6), new THREE.MeshBasicMaterial({ color: colors[i % 4] }));
    b.position.set(Math.cos(a) * rad, .2 + t * 2.3, Math.sin(a) * rad * .8);
    lights.add(b); bulbs.push(b);
  }
  const star = part(new THREE.OctahedronGeometry(.3, 0), "#000", { mat: new THREE.MeshBasicMaterial({ color: "#ffe066" }), p: [0, 2.85, 0], ink: .045, to: lights });
  lights.visible = false;
  crown.add(lights);

  let leafK = 1, shakeT = 0, appleK = 1;
  const ca = new THREE.Color(), cb = new THREE.Color();
  return {
    outer, inner, crown, apples,
    centre: () => crown.localToWorld(V(0, 1.2, 0)),
    tap() {
      shakeT = 1.3;
      const free = apples.filter(a => !a.fall && a.g.visible);
      for (let i = 0; i < 3 && free.length; i++) {
        const a = free.splice(Math.floor(Math.random() * free.length), 1)[0];
        a.fall = 1; a.vy = 0; a.t = -i * .18;
      }
    },
    update(dt) {
      shakeT = Math.max(0, shakeT - dt);
      crown.rotation.z = Math.sin(S.time * 22) * .07 * shakeT + Math.sin(S.time * 1.3) * .012 * (1 + S.rain * 3);
      crown.rotation.x = Math.cos(S.time * 17) * .04 * shakeT;
      const k = 1 - Math.exp(-dt * 2.6), season = SEASON[S.season];
      const bareNow = S.season === "winter";
      leafK += ((bareNow ? 0 : 1) - leafK) * (1 - Math.exp(-dt * 3));
      leaves.visible = leafK > .03;
      leaves.scale.setScalar(Math.max(.001, leafK));
      leaves.position.y = (1 - leafK) * 1.1;
      if (!bareNow) { leafA.color.lerp(ca.set(season.leaf), k); leafB.color.lerp(cb.set(season.leaf2), k); }
      blossoms.visible = S.season === "spring";
      bare.visible = leafK < .9;
      bare.scale.setScalar(Math.max(.001, 1 - leafK * .7));
      lights.visible = bareNow && leafK < .25;
      if (lights.visible) {
        bulbs.forEach((b, i) => b.scale.setScalar(.7 + .6 * Math.max(0, Math.sin(S.time * 2.6 + i * 1.7))));
        star.rotation.y = S.time * 1.4;
      }
      appleK += ((S.season === "summer" || S.season === "autumn" ? 1 : 0) - appleK) * (1 - Math.exp(-dt * 3));
      apples.forEach(a => {
        if (a.fall) {
          a.t += dt;
          if (a.t > 0 && a.g.position.y > -2.25) {
            a.vy -= 9 * dt;
            a.g.position.y += a.vy * dt;
            if (a.g.position.y <= -2.25) {
              a.g.position.y = -2.25;
              if (a.vy < -2.5) { a.vy *= -.38; a.g.position.y += .001; Sound.thud(); }
              else a.vy = 0;
            }
          }
          if (a.t > 5) { a.fall = 0; a.g.position.copy(a.home); a.t = -.6; }
        } else if (a.t < 0) a.t = Math.min(0, a.t + dt);
        const grow = a.fall ? 1 : clamp(1 + a.t / .6, 0, 1);
        a.g.visible = appleK > .05;
        a.g.scale.setScalar(Math.max(.001, appleK * grow));
      });
    },
  };
})();

const Car = (() => {
  const { outer, inner } = placed("car");
  const bounce = new THREE.Group();
  inner.add(bounce);
  part(slab([[-1.93, .45], [-2.02, 1.02], [-1.8, 1.3], [-1.05, 1.36], [1.3, 1.36], [1.9, 1.22], [2.0, .78], [1.92, .45]], 1.9, .18), "#2f7fd8", { to: bounce });
  part(slab([[-1.14, 1.26], [-.66, 2.1], [.74, 2.1], [1.36, 1.26]], 1.7, .14), "#2f7fd8", { to: bounce });
  [.86, -.86].forEach(z => {
    part(slab([[-.52, 1.9], [0, 1.9], [0, 1.45], [-.8, 1.45]], .05, 0), "#c9ecff", { p: [0, 0, z], ink: .03, to: bounce });
    part(slab([[.17, 1.9], [.62, 1.9], [.98, 1.45], [.17, 1.45]], .05, 0), "#c9ecff", { p: [0, 0, z], ink: .03, to: bounce });
  });
  part(box(.05, .8, 1.3), "#c9ecff", { p: [1.08, 1.72, 0], r: [0, 0, .64], ink: .03, to: bounce });
  part(box(.05, .74, 1.3), "#c9ecff", { p: [-.92, 1.72, 0], r: [0, 0, -.5], ink: .03, to: bounce });
  [2.0, -2.02].forEach(x => part(box(.16, .2, 1.94), "#d9d6df", { p: [x, .58, 0], ink: .03, to: bounce }));
  const lamp = toonOwn("#ffe27a", { emissive: new THREE.Color("#ffd24a"), emissiveIntensity: .1 });
  [.56, -.56].forEach(z => {
    part(ball(.17, 12, 10), "#000", { mat: lamp, p: [1.96, .99, z], ink: .03, to: bounce });
    part(box(.1, .2, .26), "#e2483d", { p: [-2.01, .98, z], ink: .025, to: bounce });
  });
  const beamMat = new THREE.MeshBasicMaterial({ color: "#ffe9a0", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beams = [.56, -.56].map(z => {
    const g = new THREE.ConeGeometry(.75, 3.6, 18, 1, true);
    g.translate(0, -1.8, 0); g.rotateZ(Math.PI / 2);
    const m = new THREE.Mesh(g, beamMat);
    m.position.set(2.05, .95, z); m.rotation.z = -.09;
    m.raycast = () => {};
    bounce.add(m);
    return m;
  });
  const wheels = [];
  [-1.08, 1.04].forEach(x => [.99, -.99].forEach(z => {
    const w = new THREE.Group();
    part(tube(.47, .47, .34, 20), "#3a3440", { r: [Math.PI / 2, 0, 0], to: w });
    part(tube(.2, .2, .37, 14), "#d9d6df", { r: [Math.PI / 2, 0, 0], ink: .02, to: w });
    part(box(.3, .07, .39), "#8a8592", { ink: 0, to: w });
    part(box(.07, .3, .39), "#8a8592", { ink: 0, to: w });
    w.position.set(x, .47, z);
    inner.add(w);
    wheels.push(w);
  }));

  /* driving on a ball: a position direction and a heading tangent to it */
  const PHI = 70 * DEG;
  const p = dirAt(ROAD_S, PHI);
  const f = V(Math.sin(PHI), 0, -Math.cos(PHI));
  const home = { p: p.clone(), f: f.clone() };
  let v = 0, hop = 0, hopV = 0, roll = 0, idle = 14.6, bumpCool = 0; /* starts with a short rest */
  const m4 = new THREE.Matrix4(), right = V(), axis = V(), want = V();
  const input = { steer: 0, gas: 0 };

  function pose() {
    right.crossVectors(f, p).normalize();
    m4.makeBasis(f, p, right);
    outer.quaternion.setFromRotationMatrix(m4);
    outer.position.copy(p).multiplyScalar(R + .06);
  }
  function step(dt) {
    if (Math.abs(v) < .001) return;
    axis.crossVectors(p, f);
    if (axis.lengthSq() < 1e-10) return;
    axis.normalize();
    const a = v * dt / R;
    p.applyAxisAngle(axis, a).normalize();
    f.applyAxisAngle(axis, a);
    f.addScaledVector(p, -f.dot(p));
    if (f.lengthSq() > 1e-10) f.normalize();
    roll += v * dt / .47;
  }
  function collide(things) {
    for (const o of things) {
      const d = p.angleTo(o.dir) * R, min = o.r * .8 + 1.05;
      if (d >= min || d < 1e-4) continue;
      axis.crossVectors(o.dir, p);
      if (axis.lengthSq() < 1e-10) continue;
      axis.normalize();
      p.applyAxisAngle(axis, (min - d) / R).normalize();
      f.addScaledVector(p, -f.dot(p));
      if (f.lengthSq() > 1e-10) f.normalize();
      if (!S.drive) f.applyAxisAngle(p, .08); /* the self-driving car steers round */
      else if (Math.abs(v) > 1.4 && bumpCool <= 0) { v *= -.35; hopV = 3.2; bumpCool = .5; Sound.thud(); if (o.onBump) o.onBump(); }
    }
  }
  return {
    outer, inner, input, p, f,
    get speed() { return v; },
    honk() { hopV = 4.5; Sound.honk(); },
    stop() { v = 0; input.gas = input.steer = 0; },
    reset() { p.copy(home.p); f.copy(home.f); v = 0; idle = 14.6; pose(); },
    update(dt, others) {
      bumpCool -= dt;
      if (S.wrap > .999 && S.mode === "world") {
        if (S.drive) {
          v += input.gas * 9 * dt;
          v *= Math.exp(-dt * (input.gas ? .5 : 2.2));
          v = clamp(v, -3.5, 7.5);
          const turn = input.steer * 2.3 * dt * clamp(Math.abs(v) / 2.2 + .35, 0, 1) * (v < -.1 ? -1 : 1);
          f.applyAxisAngle(p, -turn).normalize();
        } else {
          /* pottering along the road on its own, with the odd stop to look around */
          idle += dt;
          const stopped = (idle % 17) > 12.5;
          v += ((stopped ? 0 : 1.7) - v) * (1 - Math.exp(-dt * 1.5));
          const phi = phiOf(p) - .2;
          want.copy(dirAt(ROAD_S, phi)).sub(p);
          want.addScaledVector(p, -want.dot(p));
          if (want.lengthSq() > 1e-8) {
            want.normalize();
            if (f.dot(want) < -.98) f.applyAxisAngle(p, .25);
            f.lerp(want, 1 - Math.exp(-dt * 2.4)).addScaledVector(p, -f.dot(p));
            if (f.lengthSq() > 1e-8) f.normalize(); else f.copy(want);
          }
        }
        step(dt);
        collide(others);
        pose();
      }
      hopV -= 16 * dt; hop = Math.max(0, hop + hopV * dt); if (hop === 0 && hopV < 0) hopV = 0;
      bounce.position.y = hop * .35 + (Math.abs(v) > .2 ? Math.sin(S.time * 17) * .018 : 0);
      bounce.rotation.x = -input.steer * clamp(v / 7, -1, 1) * .09;
      wheels.forEach(w => (w.rotation.z = -roll));
      const lit = sstep(.25, .8, S.night);
      lamp.emissiveIntensity = .1 + lit * .9;
      beamMat.opacity = lit * .17;
      beams.forEach(b => (b.visible = lit > .02));
    },
  };
})();
