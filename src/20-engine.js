/* ---------- 3D engine: renderer, toon paint, ink outlines, sky ---------- */
const E = (() => {
  const canvas = $("gl");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (err) { return null; }
  if (!renderer) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.6 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, .6, 3000);

  const sun = new THREE.DirectionalLight(0xfff0d8, .62);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 80 });
  sun.shadow.bias = -.0006;
  sun.shadow.normalBias = .05;
  const hemi = new THREE.HemisphereLight(0xdcefff, 0x8d9c6c, .55);
  const moon = new THREE.DirectionalLight(0x93a8ff, 0);
  scene.add(sun, sun.target, hemi, moon);

  const skyU = {
    uTop: { value: new THREE.Color(CR.paper) }, uBot: { value: new THREE.Color(CR.paper) },
    uGlowPos: { value: new THREE.Vector2(.7, .7) }, uGlow: { value: new THREE.Color("#fff2b0") },
    uGlowAmt: { value: 0 }, uAspect: { value: 1 },
  };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: skyU, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform vec3 uTop, uBot, uGlow; uniform vec2 uGlowPos; uniform float uGlowAmt, uAspect; varying vec2 vUv;
      void main(){
        vec3 c = mix(uBot, uTop, smoothstep(0.05, 1.0, vUv.y));
        float d = length((vUv - uGlowPos) * vec2(uAspect, 1.0));
        c += uGlow * uGlowAmt * exp(-d * 4.5);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  scene.add(sky);

  const engine = { canvas, renderer, scene, camera, sun, hemi, moon, sky, skyU, lost: false };
  canvas.addEventListener("webglcontextlost", ev => {
    ev.preventDefault();
    engine.lost = true;
    const t = $("toast");
    if (t) { t.textContent = "Graphics paused — restoring your little world\u2026"; t.classList.add("on"); }
  }, false);
  canvas.addEventListener("webglcontextrestored", () => {
    engine.lost = false;
    const t = $("toast");
    if (t) { t.textContent = "Back in your little world!"; setTimeout(() => t.classList.remove("on"), 2500); }
  }, false);
  return engine;
})();

/* without 3D there is still the drawing */
if (!E) {
  Paper.layout(); Paper.finish();
  $("toast").textContent = typeof THREE === "undefined" ? "The 3D library didn\u2019t load. Check your internet connection and reload." : "This browser can\u2019t show the 3D world, so here is the drawing.";
  $("toast").classList.add("on");
  $("toast").style.bottom = "20px";
  $("corner").hidden = true;
  if (document.fonts && document.fonts.load) document.fonts.load("40px Schoolbell").then(() => Paper.redraw()).catch(() => {});
  window.addEventListener("resize", () => { Paper.layout(); Paper.redraw(); });
  return;
}

const ramp = (() => {
  const v = [128, 160, 222, 255];
  const data = new Uint8Array(12);
  v.forEach((x, i) => data.set([x, x, x], i * 3));
  const t = new THREE.DataTexture(data, 4, 1, THREE.RGBFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

const matCache = new Map();
function toon(color, opts) {
  const key = color + (opts ? JSON.stringify(opts) : "");
  let m = matCache.get(key);
  if (!m) { m = toonOwn(color, opts); m.userData._cached = true; matCache.set(key, m); }
  return m;
}
function toonOwn(color, opts) {
  return new THREE.MeshToonMaterial(Object.assign({ color: new THREE.Color(color), gradientMap: ramp }, opts || {}));
}

/* ink lines that "boil" a little, like a flip-book */
const inkTime = { value: 0 };
const inkMats = new Map();
function inkMat(th, color = CR.black, even = false) {
  const key = th + color + even;
  let m = inkMats.get(key);
  if (!m) {
    /* a finely divided surface needs a wobble that changes slowly across it, or its slivers flip over and show */
    const wobble = even
      ? "0.5 + 0.5 * sin(dot(smoothNormal, vec3(11.0, 13.0, 9.0)) + t * 2.4)"
      : "fract(sin(dot(position.xyz, vec3(12.9898, 78.233, 37.719)) + t * 4.13) * 43758.5453)";
    m = new THREE.ShaderMaterial({
      uniforms: { uTime: inkTime, uTh: { value: th }, uColor: { value: new THREE.Color(color) } },
      side: THREE.BackSide,
      vertexShader: `
        attribute vec3 smoothNormal; uniform float uTh, uTime;
        void main(){
          float t = floor(uTime * 7.0);
          float n = ${wobble};
          vec3 p = position + smoothNormal * uTh * (0.7 + 0.65 * n);
          #ifdef USE_INSTANCING
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
          #else
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          #endif
        }`,
      fragmentShader: "uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.0); }",
    });
    m.userData._cached = true;
    inkMats.set(key, m);
  }
  return m;
}
/* free owned geometries & non-cached materials when removing temporary 3D things */
function disposeObject(root) {
  const geos = new Set();
  const mats = new Set();
  root.traverse(o => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) {
      const list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach(m => { if (m && !(m.userData && m.userData._cached)) mats.add(m); });
    }
    if (o.isInstancedMesh && o.dispose) o.dispose();
  });
  geos.forEach(g => g.dispose());
  mats.forEach(m => {
    if (m.map && !(m.map.userData && m.map.userData._cached)) m.map.dispose();
    m.dispose();
  });
}
function smoothNormals(geo) {
  if (geo.attributes.smoothNormal) return geo;
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const map = new Map();
  const key = i => Math.round(pos.getX(i) * 500) + "," + Math.round(pos.getY(i) * 500) + "," + Math.round(pos.getZ(i) * 500);
  const keys = new Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = (keys[i] = key(i));
    let v = map.get(k);
    if (!v) map.set(k, (v = []));
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    if (!v.some(n => n[0] * nx + n[1] * ny + n[2] * nz > .995)) v.push([nx, ny, nz]);
  }
  const arr = new Float32Array(pos.count * 3);
  const done = new Map();
  for (let i = 0; i < pos.count; i++) {
    let n = done.get(keys[i]);
    if (!n) {
      n = [0, 0, 0];
      map.get(keys[i]).forEach(v => { n[0] += v[0]; n[1] += v[1]; n[2] += v[2]; });
      const L = Math.hypot(n[0], n[1], n[2]) || 1;
      n = [n[0] / L, n[1] / L, n[2] / L];
      done.set(keys[i], n);
    }
    arr.set(n, i * 3);
  }
  geo.setAttribute("smoothNormal", new THREE.BufferAttribute(arr, 3));
  return geo;
}
function addInk(mesh, th, color) {
  smoothNormals(mesh.geometry);
  const o = new THREE.Mesh(mesh.geometry, inkMat(th, color));
  o.raycast = () => {};
  mesh.add(o);
  return mesh;
}
/* one painted, outlined shape */
function part(geo, color, o = {}) {
  const m = new THREE.Mesh(geo, o.mat || toon(color));
  if (o.p) m.position.set(o.p[0], o.p[1], o.p[2]);
  if (o.r) m.rotation.set(o.r[0], o.r[1], o.r[2]);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.receive !== false;
  if (o.ink !== 0) addInk(m, o.ink || .05);
  if (o.to) o.to.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ball = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h);
const tube = (rt, rb, h, n = 14) => new THREE.CylinderGeometry(rt, rb, h, n);
const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
const ring = (r, t, a = 10, b = 28) => new THREE.TorusGeometry(r, t, a, b);
/* a flat shape given thickness, with soft edges */
function slab(points, depth, bevel = .08) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}
function mergeGeos(list) {
  const pos = [], nor = [];
  list.forEach(g0 => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return out;
}
function softDot(inner, outer, size = 128) {
  const c = canvas2d(size, size), g = c.getContext("2d");
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}
function glowSprite(color, scale, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot("rgba(255,255,255,.95)", "rgba(255,255,255,0)"), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(scale);
  s.raycast = () => {};
  return s;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Y_AXIS = V(0, 1, 0);

/* orbiting camera; at pitch 90 degrees it looks straight down with the drawing upright */
function poseCamera(cam, target, yaw, pitch, dist) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
  cam.position.set(target.x + sy * cp * dist, target.y + sp * dist, target.z + cy * cp * dist);
  cam.up.set(-sy * sp, cp, -cy * sp);
  cam.lookAt(target);
}
