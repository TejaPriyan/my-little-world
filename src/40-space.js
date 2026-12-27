/* ---------- outward: the neighbourhood, the galaxy, everything ---------- */
const Space = (() => {
  const R3 = E.renderer;
  const th = Math.tan(19 * DEG);
  const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  const GAL_SCALE = .06, SOLAR_R = 52, MINI_R = 1.25;

  const tagEl = document.createElement("div");
  tagEl.className = "tag"; tagEl.textContent = "you are here"; tagEl.hidden = true;
  $("tags").appendChild(tagEl);

  /* one level drawn over another, fading */
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, alpha: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: "uniform sampler2D tex; uniform float alpha; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb, alpha); }",
    transparent: true, depthTest: false, depthWrite: false,
  });
  const quadScene = new THREE.Scene();
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat));
  let rt = null;
  const bufSize = new THREE.Vector2();
  function layer() {
    R3.getDrawingBufferSize(bufSize);
    const w = Math.max(1, bufSize.x), h = Math.max(1, bufSize.y);
    /* asking for a stencil buffer is how this three.js gives 24-bit depth off screen */
    const opts = { stencilBuffer: true };
    if (!rt) rt = R3.capabilities.isWebGL2 ? new THREE.WebGLMultisampleRenderTarget(w, h, opts) : new THREE.WebGLRenderTarget(w, h, opts);
    else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    return rt;
  }
  function composite(alpha) {
    quadMat.uniforms.tex.value = rt.texture;
    quadMat.uniforms.alpha.value = alpha;
    R3.setRenderTarget(null);
    R3.autoClear = false;
    R3.render(quadScene, quadCam);
    R3.autoClear = true;
  }

  function makeLevel(bg) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bg);
    return { scene, camera: new THREE.PerspectiveCamera(38, 1, .05, 4000), center: V(), focus: V(), yaw: 0 };
  }
  const softMap = softDot("rgba(255,255,255,1)", "rgba(255,255,255,0)", 64);
  function starfield(scene, n, near, far, size) {
    const p = [];
    for (let i = 0; i < n; i++) { const d = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(rr(near, far)); p.push(d.x, d.y, d.z); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#cfd6ff", size, sizeAttenuation: false, transparent: true, opacity: .8 })));
  }
  function ringLine(radius, color, opacity) {
    const p = [];
    for (let i = 0; i < 160; i++) { const a = i / 160 * TAU; p.push(Math.cos(a) * radius, 0, Math.sin(a) * radius); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  }
  function crayonSun(size) {
    const g = new THREE.Group();
    const glow = glowSprite(0xffc961, size * 2.3, .85); glow.renderOrder = 1;
    const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: Sky.tex.rays, transparent: true, depthWrite: false })); rays.renderOrder = 2; rays.scale.setScalar(size);
    const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: Sky.tex.face, transparent: true, depthWrite: false })); face.renderOrder = 3; face.scale.setScalar(size * 2.6 / 4.3);
    g.add(glow, rays, face);
    g.userData.rays = rays;
    return g;
  }

  /* --- the neighbourhood --- */
  const solar = makeLevel("#141a45");
  starfield(solar.scene, 1100, 500, 900, 1.6);
  const bigSun = crayonSun(17);
  solar.scene.add(bigSun, new THREE.PointLight(0xfff0d0, .9), new THREE.AmbientLight(0x8b96d8, .66));
  const fill = new THREE.DirectionalLight(0xe6ebff, .34);
  fill.position.set(0, 1, 1);
  solar.scene.add(fill);
  function stripes(colors) {
    const c = canvas2d(128, 128), g = c.getContext("2d");
    let y = 0, i = 0;
    while (y < 128) { const h = 9 + rand() * 17; g.fillStyle = colors[i++ % colors.length]; g.fillRect(0, y, 128, h + 1); y += h; }
    return new THREE.CanvasTexture(c);
  }
  const worlds = [];
  [
    { orbit: 9.5, r: .9, color: "#c9b59a", speed: .34, a: 2.2 },
    { orbit: 13.8, r: 1.4, color: "#f0a04b", speed: .24, a: 4.6 },
    { orbit: 19.5, home: true, speed: 0, a: 124 * DEG },
    { orbit: 25.5, r: 1.25, color: "#e2604b", speed: .14, a: 3.3 },
    { orbit: 34, r: 3.6, color: "#ffffff", map: ["#e8c084", "#cf8f5c", "#f3ddae", "#b9774e"], face: true, speed: .08, a: .25 },
    { orbit: 43.5, r: 2.7, color: "#d9b86a", ring: true, speed: .06, a: 2.9 },
    { orbit: 52, r: 1.9, color: "#7fd0e8", speed: .045, a: 5.3 },
  ].forEach(def => {
    const g = new THREE.Group();
    solar.scene.add(g);
    const path = ringLine(def.orbit, "#dfe4ff", .26);
    solar.scene.add(path);
    const w = Object.assign({ g }, def);
    if (!def.home) {
      const mat = def.map ? toonOwn(def.color, { map: stripes(def.map) }) : toon(def.color);
      part(ball(def.r, 26, 20), def.color, { mat, ink: .09, cast: false, receive: false, to: g });
      if (def.ring) {
        const rg = new THREE.TorusGeometry(def.r * 1.65, def.r * .2, 8, 48);
        rg.scale(1, 1, .18); rg.rotateX(Math.PI / 2);
        part(rg, "#f3ddae", { ink: .07, cast: false, to: g }).rotation.z = .32;
      }
      if (def.face) {
        const face = new THREE.Group();
        const ink = new THREE.MeshBasicMaterial({ color: CR.black });
        [-.9, .9].forEach(x => part(ball(.3, 10, 8), CR.black, { mat: ink, p: [x, .45, 3.62], ink: 0, to: face }));
        part(new THREE.TorusGeometry(.95, .12, 8, 24, Math.PI), CR.black, { mat: ink, p: [0, -.45, 3.62], r: [0, 0, Math.PI], ink: 0, to: face });
        [-1.75, 1.75].forEach(x => part(ball(.34, 10, 8), CR.pink, { mat: new THREE.MeshBasicMaterial({ color: CR.pink }), p: [x, -.3, 3.15], ink: 0, to: face }));
        g.add(face);
        w.faceGroup = face;
      }
    } else {
      w.moon = new THREE.Group();
      part(ball(.55, 14, 10), "#e9e4d4", { ink: .06, cast: false, to: w.moon });
      g.add(w.moon);
    }
    worlds.push(w);
  });
  const homeWorld = worlds.find(w => w.home);
  let homeCopy = null, planetScale = 1, inSpace = false;
  /* your own planet, exactly as you left it, goes into the neighbourhood */
  function prepare() {
    if (homeCopy) {
      homeWorld.g.remove(homeCopy);
      homeCopy.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    }
    homeCopy = Planet.group.clone(true);
    /* ensure instanceColor attributes survive cloning cleanly in r128 */
    const srcInst = [], dstInst = [];
    Planet.group.traverse(o => { if (o.isInstancedMesh) srcInst.push(o); });
    homeCopy.traverse(o => { if (o.isInstancedMesh) dstInst.push(o); });
    for (let i = 0; i < Math.min(srcInst.length, dstInst.length); i++) {
      if (srcInst[i].instanceColor && !dstInst[i].instanceColor) {
        dstInst[i].instanceColor = srcInst[i].instanceColor.clone();
      }
    }
    homeCopy.scale.setScalar(2.2 / R);
    homeWorld.g.add(homeCopy);
  }

  /* --- the galaxy --- */
  const galaxy = makeLevel("#070a1e");
  starfield(galaxy.scene, 700, 700, 1200, 1.3);
  const spin = new THREE.Group();
  galaxy.scene.add(spin);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() || 1e-6)) * Math.cos(TAU * rand());
  const galGeo = new THREE.BufferGeometry();
  {
    const N = coarse ? 17000 : 30000, p = new Float32Array(N * 3), c = new Float32Array(N * 3), col = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const bulge = i < N * .16;
      const r = bulge ? Math.abs(gauss()) * 5 : Math.pow(rand(), .7) * 50;
      const a = bulge ? rand() * TAU : (i % 4) / 4 * TAU + r * .13 + gauss() * (.16 + 1.5 / (r + 4));
      p[i * 3] = Math.cos(a) * r + gauss() * .6;
      p[i * 3 + 1] = gauss() * (.35 + 2.6 * Math.exp(-r / 8));
      p[i * 3 + 2] = Math.sin(a) * r + gauss() * .6;
      if (r < 9) col.set(rand() < .6 ? "#ffd98a" : "#fff0c8");
      else col.set(rand() < .07 ? "#ff8fc4" : rand() < .5 ? "#8fb6ff" : rand() < .6 ? "#dfe8ff" : "#b59bff");
      col.multiplyScalar(rr(.45, 1) * (bulge ? .7 : 1));
      c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
    }
    galGeo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    galGeo.setAttribute("color", new THREE.BufferAttribute(c, 3));
  }
  const galMat = size => new THREE.PointsMaterial({ map: softMap, size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  spin.add(new THREE.Points(galGeo, galMat(1.05)));
  spin.add(glowSprite(0xffc97a, 30, .75), glowSprite(0xfff3d6, 11, .9));
  const marker = new THREE.Group();
  {
    const r = 27, a = TAU / 4 + r * .13;
    marker.position.set(Math.cos(a) * r, .8, Math.sin(a) * r);
  }
  const mini = new THREE.Group();
  [.3, .55, .85, MINI_R].forEach(r => mini.add(ringLine(r, "#ffffff", .55)));
  mini.add(crayonSun(.55));
  [[.3, 1], [.55, 3], [.85, 5], [MINI_R, .5]].forEach(([r, a]) => {
    const d = new THREE.Mesh(ball(.035, 8, 6), new THREE.MeshBasicMaterial({ color: "#cfe0ff" }));
    d.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); mini.add(d);
  });
  const halo = ringLine(1, "#ffd23c", .9);
  marker.add(mini, halo);
  spin.add(marker);

  /* --- everything --- */
  const universe = makeLevel("#04050f");
  starfield(universe.scene, 1600, 600, 1100, 1.2);
  const verse = new THREE.Group();
  universe.scene.add(verse);
  function galaxyTexture(kind) {
    const c = canvas2d(128, 128), g = c.getContext("2d");
    const glow = (x, y, rx, ry, a) => {
      g.save(); g.translate(x, y); g.scale(rx, ry);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, "rgba(255,255,255," + a + ")"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
    };
    if (kind === "spiral") {
      glow(64, 64, 30, 24, .9);
      for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 46; i++) {
        const r = 6 + i * 1.12, a = arm * Math.PI + i * .11;
        glow(64 + Math.cos(a) * r, 64 + Math.sin(a) * r * .72, 7 - i * .08, 7 - i * .08, .5 - i * .007);
      }
    } else if (kind === "oval") { glow(64, 64, 52, 34, .7); glow(64, 64, 18, 14, .9); }
    else { glow(64, 64, 62, 9, .95); glow(64, 64, 17, 15, .9); }
    return new THREE.CanvasTexture(c);
  }
  {
    const nodes = [];
    for (let i = 0; i < 80; i++) {
      const d = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(Math.pow(rand(), .4));
      nodes.push(V(d.x * 105, d.y * 62, d.z * 105));
    }
    const edges = [];
    nodes.forEach((n, i) => {
      nodes.map((m, j) => [n.distanceTo(m), j]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([, j]) => {
        if (!edges.some(e => (e[0] === j && e[1] === i))) edges.push([i, j]);
      });
    });
    const lp = [];
    edges.forEach(([i, j]) => lp.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z));
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    verse.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#6f86e8", transparent: true, opacity: .17, depthWrite: false })));
    ["spiral", "oval", "edge"].forEach((kind, k) => {
      const n = [700, 520, 420][k], p = [], c = [], col = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const e = edges[Math.floor(rand() * edges.length)], knot = rand() < .3;
        const at = knot ? nodes[e[0]].clone() : nodes[e[0]].clone().lerp(nodes[e[1]], rand());
        const j = knot ? 4.2 : 2.2;
        at.add(V(gauss() * j, gauss() * j, gauss() * j));
        if (at.distanceTo(V(6, -3, 5)) < 9) at.multiplyScalar(1.5);
        p.push(at.x, at.y, at.z);
        col.set(pick_(["#ffffff", "#ffdca8", "#a9c8ff", "#ffb3d4", "#c6adff"])).multiplyScalar(rr(.45, 1));
        c.push(col.r, col.g, col.b);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
      verse.add(new THREE.Points(g, new THREE.PointsMaterial({ map: galaxyTexture(kind), size: [5.6, 4, 4.8][k], vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    });
    function pick_(a) { return a[Math.floor(rand() * a.length)]; }
  }
  const ourGalaxy = new THREE.Group();
  ourGalaxy.position.set(6, -3, 5);
  ourGalaxy.scale.setScalar(GAL_SCALE);
  ourGalaxy.add(new THREE.Points(galGeo, galMat(1.05 * GAL_SCALE * 1.5)), glowSprite(0xffd08a, 26, .7));
  const halo2 = ringLine(1, "#ffd23c", .9);
  halo2.position.copy(ourGalaxy.position);
  verse.add(ourGalaxy, halo2);

  /* --- cameras --- */
  const LV = { 2: solar, 3: galaxy, 4: universe };
  let aspect = 1, userYaw = 0, userPitch = 0;
  const pitchOf = k => clamp((k === 2 ? (aspect < 1 ? 60 : 37) : k === 3 ? (aspect < 1 ? 72 : 55) : 22) * DEG + userPitch, 8 * DEG, 82 * DEG);
  function drag(dx, dy) {
    userYaw -= dx * .0055;
    userPitch = clamp(userPitch + dy * .0038, -28 * DEG, 32 * DEG);
  }
  function fit(k) {
    const portrait = aspect < 1;
    const [hw, hh] = k === 2 ? [portrait ? 55 : 57, (portrait ? 55 : 57) * Math.sin(pitchOf(2)) + 5]
      : k === 3 ? [portrait ? 44 : 54, (portrait ? 44 : 54) * Math.sin(pitchOf(3)) + 4]
        : [portrait ? 42 : 80, 55];
    return Math.max(hh / th, hw / (th * aspect));
  }
  function layout(a) {
    aspect = a;
    planetScale = a < 1 ? 2.1 : 1.15;
    Object.values(LV).forEach(l => { l.camera.aspect = a; l.camera.updateProjectionMatrix(); });
    homeWorld.g.scale.setScalar(planetScale);
    worlds.forEach(w => { if (!w.home) w.g.scale.setScalar(a < 1 ? 1.7 : 1); });
  }
  function focusOf(k) {
    if (k === 2) return solar.focus.copy(homeWorld.g.position);
    if (k === 3) { galaxy.scene.updateMatrixWorld(); return marker.getWorldPosition(galaxy.focus); }
    universe.scene.updateMatrixWorld();
    return ourGalaxy.getWorldPosition(universe.focus);
  }
  function animate(dt) {
    const t = S.time;
    bigSun.userData.rays.material.rotation = -t * .08;
    worlds.forEach((w, i) => {
      w.a += w.speed * dt;
      w.g.position.set(Math.cos(w.a) * w.orbit, 0, Math.sin(w.a) * w.orbit);
      if (w.moon) w.moon.position.set(Math.cos(t * .7) * 4.2, Math.sin(t * .7) * 1.1, Math.sin(t * .7) * 3.4);
    });
    spin.rotation.y += dt * .025;
    const pulse = 2.1 + Math.sin(t * 3) * .35;
    halo.scale.setScalar(pulse);
    halo2.scale.setScalar(pulse * 1.75);
    ourGalaxy.rotation.y = spin.rotation.y;
    solar.yaw = Math.sin(t * .045) * .22;
    universe.yaw += dt * .018;
  }
  function pose(k, dist, target, yaw, pitch) {
    const L = LV[k];
    L.camera.near = Math.max(.05, dist * .03);
    L.camera.far = dist + 3000;
    L.camera.updateProjectionMatrix();
    poseCamera(L.camera, target, yaw, pitch, dist);
    L.camera.updateMatrixWorld();
    if (k === 2) worlds.forEach(w => w.faceGroup && w.faceGroup.lookAt(L.camera.position));
  }
  function draw(k, target) {
    R3.setRenderTarget(target || null);
    R3.render(LV[k].scene, LV[k].camera);
    R3.setRenderTarget(null);
  }

  const proj = V(), tgt = V();
  function tag(k, alpha, W, H) {
    tagEl.hidden = alpha <= .02;
    if (tagEl.hidden) return;
    proj.copy(focusOf(k));
    proj.y += k === 2 ? 2.6 * planetScale + .6 : k === 3 ? 1.6 : 3.4;
    proj.project(LV[k].camera);
    tagEl.style.transform = "translate(" + ((proj.x * .5 + .5) * W).toFixed(1) + "px," + ((-proj.y * .5 + .5) * H).toFixed(1) + "px) translate(-50%,-100%)";
    tagEl.style.opacity = alpha;
  }

  /* draws the view for zoom u above 1; `world` renders the planet for the hand-over */
  function render(u, dt, W, H, world) {
    if (!inSpace) { inSpace = true; prepare(); }
    animate(dt);
    const atNear = Math.round(u);
    if (Math.abs(u - atNear) > .12) {
      const decay = Math.exp(-dt * 2.4);
      userYaw *= decay; userPitch *= decay;
    }
    if (u >= 3.9995) {
      const k = sstep(4, 5.8, u);
      pose(4, fit(4) * Math.exp(k * Math.log(2.2)), universe.center, universe.yaw + userYaw, pitchOf(4));
      draw(4);
      tag(4, 1 - sstep(4.05, 4.4, u), W, H);
      return;
    }
    const out = Math.floor(u), inn = out + 1, t = clamp(u - out, 0, 1);
    const dOut = out === 1 ? world.dist : fit(out);
    const ratio = out === 1 ? 2.2 * planetScale / R : out === 2 ? MINI_R / SOLAR_R : GAL_SCALE;
    const dNear = dOut * ratio;
    const dIn = Math.exp(lerp(Math.log(dNear), Math.log(fit(inn)), t));
    const prevYaw = out === 1 ? world.yaw : LV[out].yaw + userYaw, prevPitch = out === 1 ? world.pitch : pitchOf(out);
    const mix = sstep(.25, 1, t);
    tgt.copy(focusOf(inn)).lerp(LV[inn].center, sstep(.42, 1, t));
    pose(inn, dIn, tgt, lerpAngle(prevYaw, LV[inn].yaw + userYaw, mix), lerp(prevPitch, pitchOf(inn), mix));
    const alpha = 1 - sstep(.2, .7, t), solid = alpha > .999;
    if (!solid) draw(inn);
    if (alpha > .004) {
      const zoomOut = dIn / dNear, target = solid ? null : layer();
      if (out === 1) world.draw(zoomOut, target);
      else {
        pose(out, dOut * zoomOut, LV[out].center, LV[out].yaw + userYaw, pitchOf(out));
        draw(out, target);
      }
      if (!solid) composite(alpha);
    }
    /* "you are here" sits on whichever level you are resting at */
    const at = Math.round(u);
    if (at >= 2) tag(at, 1 - sstep(.12, .35, Math.abs(u - at)), W, H);
    else tagEl.hidden = true;
  }

  /* compile the far-off scenes ahead of time, so the first trip doesn't stutter */
  function warm() { prepare(); [2, 3, 4].forEach(k => R3.compile(LV[k].scene, LV[k].camera)); }

  return { layout, render, prepare, warm, drag, leaveSpace: () => { inSpace = false; userYaw = 0; userPitch = 0; }, hideTag: () => (tagEl.hidden = true) };
})();
