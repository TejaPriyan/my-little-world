/* ---------- everything you can add, and the stars to drive for ---------- */
const Things = (() => {
  const list = [];
  const MAX = 36;
  const KEY = "little-world.things.v1";
  const dot = (g, x, y, z, r, color = CR.black) => part(ball(r, 8, 6), color, { mat: new THREE.MeshBasicMaterial({ color }), p: [x, y, z], ink: 0, to: g });
  const egg = (sx, sy, sz, seg = 18) => { const g = ball(1, seg, 14); g.scale(sx, sy, sz); return g; };

  /* each maker builds into g (up = y, front = z) and says how it behaves */
  const MAKERS = {
    dog(g) {
      const fur = "#b9773f", dark = "#7a4a25";
      const hop = new THREE.Group(); g.add(hop);
      part(egg(.38, .34, .58), fur, { p: [0, .56, 0], to: hop });
      part(ball(.32), fur, { p: [0, .98, .5], to: hop });
      part(egg(.17, .14, .2), "#eebd87", { p: [0, .9, .78], ink: .03, to: hop });
      dot(hop, 0, .96, .99, .07);
      [-.12, .12].forEach(x => dot(hop, x, 1.09, .78, .048));
      [-1, 1].forEach(s => part(egg(.09, .24, .13), dark, { p: [s * .3, 1.02, .42], r: [0, 0, s * .35], ink: .03, to: hop }));
      const legs = [[-.2, .3], [.2, .3], [-.2, -.3], [.2, -.3]].map(([x, z]) => part(tube(.085, .095, .38, 8), fur, { p: [x, .19, z], ink: .03, to: hop }));
      const tail = new THREE.Group(); tail.position.set(0, .72, -.5); tail.rotation.x = -.8; hop.add(tail);
      part(cone(.09, .5, 8), dark, { p: [0, .22, 0], ink: .03, to: tail });
      let jump = 0;
      return {
        name: "Dog", r: .65, walk: 1.25, top: 1.5,
        tap() { jump = 1; Sound.woof(); },
        update(dt, t, o) {
          tail.rotation.z = Math.sin(t * 13) * .7;
          jump = Math.max(0, jump - dt * 1.8);
          hop.position.y = Math.sin(jump * Math.PI) * .6;
          legs.forEach((l, i) => (l.position.y = .19 + (o.moving ? Math.max(0, Math.sin(t * 11 + (i === 0 || i === 3 ? 0 : Math.PI))) * .07 : 0)));
        },
      };
    },
    cat(g) {
      const fur = "#f59a2f";
      const hop = new THREE.Group(); g.add(hop);
      part(egg(.36, .48, .36), fur, { p: [0, .47, 0], to: hop });
      part(egg(.22, .3, .12), "#ffe3bd", { p: [0, .42, .27], ink: 0, to: hop });
      part(ball(.3), fur, { p: [0, 1.08, .08], to: hop });
      [-.17, .17].forEach(x => part(cone(.13, .24, 4), fur, { p: [x, 1.37, .06], r: [0, Math.PI / 4, -x * 1.6], ink: .03, to: hop }));
      [-.11, .11].forEach(x => { dot(hop, x, 1.13, .355, .058, "#2f6b2f"); dot(hop, x, 1.13, .405, .028); });
      dot(hop, 0, 1.02, .385, .04, CR.pink);
      [-1, 1].forEach(s => [0, 1].forEach(i => part(box(.34, .014, .014), CR.black, { p: [s * .25, .99 - i * .07, .34], r: [0, -s * .35, s * (.08 - i * .18)], ink: 0, to: hop })));
      [-.15, .15].forEach(x => part(ball(.12, 10, 8), "#ffe3bd", { p: [x, .09, .32], ink: .03, to: hop }));
      const tail = new THREE.Group(); tail.position.set(0, .14, -.3); hop.add(tail);
      part(new THREE.TorusGeometry(.42, .085, 8, 18, Math.PI * 1.05), fur, { p: [.42, 0, -.08], r: [.25, 0, 0], ink: .03, to: tail });
      let jump = 0;
      return {
        name: "Cat", r: .55, top: 1.7,
        tap() { jump = 1; Sound.meow(); },
        update(dt, t) {
          tail.rotation.y = Math.sin(t * 2.3) * .5;
          jump = Math.max(0, jump - dt * 1.6);
          hop.position.y = Math.sin(jump * Math.PI) * .8;
        },
      };
    },
    duck(g) {
      const y = "#ffd23c";
      const bob = new THREE.Group(); g.add(bob);
      part(egg(.3, .24, .42), y, { p: [0, .2, 0], to: bob });
      part(cone(.14, .3, 8), y, { p: [0, .32, -.4], r: [-.9, 0, 0], ink: .03, to: bob });
      part(ball(.21), y, { p: [0, .55, .24], ink: .035, to: bob });
      part(cone(.1, .22, 8), "#f58a1f", { p: [0, .52, .49], r: [Math.PI / 2, 0, 0], ink: .025, to: bob });
      [-.095, .095].forEach(x => dot(bob, x, .61, .41, .033));
      [-1, 1].forEach(s => part(egg(.07, .13, .23), "#f4bf22", { p: [s * .29, .23, -.03], ink: .02, to: bob }));
      let dive = 0;
      return {
        name: "Duck", r: 0, place: "pond", top: 1,
        tap() { dive = 1; Sound.quack(); },
        update(dt, t, o) {
          dive = Math.max(0, dive - dt * 1.3);
          bob.position.y = Math.sin(t * 3 + o.seed * 9) * .035;
          bob.rotation.x = Math.sin(dive * Math.PI) * 1.3;
        },
      };
    },
    balloon(g) {
      const colors = ["#e2483d", "#ffd23c", "#2f7fd8", "#fff6e0"];
      for (let i = 0; i < 8; i++) {
        const seg = new THREE.SphereGeometry(1.15, 5, 16, i * TAU / 8, TAU / 8);
        seg.scale(1, 1.12, 1);
        part(seg, colors[i % 4], { p: [0, 2.55, 0], mat: toon(colors[i % 4], { side: THREE.DoubleSide }), ink: .05, to: g });
      }
      part(tube(.5, .26, .5, 14), "#c0392f", { p: [0, 1.26, 0], to: g });
      part(box(.62, .46, .62), "#9a6434", { p: [0, .23, 0], to: g });
      part(box(.7, .08, .7), "#6f4422", { p: [0, .48, 0], ink: .02, to: g });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => part(tube(.015, .015, .9, 4), "#6f4422", { p: [x * .25, .86, z * .25], ink: 0, to: g }));
      part(ball(.17), "#ffd2ac", { p: [0, .68, 0], ink: .025, to: g });
      [-.06, .06].forEach(x => dot(g, x, .7, .16, .022));
      const flame = part(cone(.13, .38, 8), "#ff9a2e", { mat: new THREE.MeshBasicMaterial({ color: "#ffa033" }), p: [0, 1.05, 0], ink: 0, to: g });
      let boost = 0, lift = 0;
      return {
        name: "Balloon", r: 0, place: "air", height: 3.4, drift: .035, top: 3.9,
        tap() { boost = 3; Sound.whoosh(.7); },
        update(dt, t, o) {
          boost = Math.max(0, boost - dt);
          lift += ((boost > 0 ? 2.2 : 0) - lift) * (1 - Math.exp(-dt * .9));
          o.lift = lift + Math.sin(t * .8 + o.seed * 7) * .3;
          flame.visible = boost > 0 || Math.sin(t * .9 + o.seed * 3) > .8;
          flame.scale.setScalar(.8 + Math.random() * .4);
        },
      };
    },
    rocket(g) {
      const ship = new THREE.Group(); g.add(ship);
      part(tube(.4, .48, 1.5, 18), "#fdfbff", { p: [0, 1.25, 0], to: ship });
      part(cone(.41, .75, 18), "#e2483d", { p: [0, 2.37, 0], to: ship });
      part(ring(.19, .05, 8, 20), "#d9d6df", { p: [0, 1.5, .44], r: [-.05, 0, 0], ink: .02, to: ship });
      part(new THREE.CircleGeometry(.18, 18), "#85c8f4", { p: [0, 1.5, .455], r: [-.05, 0, 0], ink: 0, to: ship });
      for (let i = 0; i < 3; i++) {
        const fin = new THREE.Group(); fin.rotation.y = i * TAU / 3 + TAU / 6; ship.add(fin);
        part(slab([[.36, .9], [.95, .25], [.95, .02], [.42, .35]], .13, .02), "#e2483d", { ink: .035, to: fin });
      }
      part(tube(.24, .34, .24, 14), "#97929d", { p: [0, .4, 0], ink: .03, to: ship });
      const flame = new THREE.Group(); flame.position.y = .28; ship.add(flame);
      part(cone(.3, 1.1, 12), "#ff8a1f", { mat: new THREE.MeshBasicMaterial({ color: "#ff8a1f" }), p: [0, -.55, 0], r: [Math.PI, 0, 0], ink: .03, to: flame });
      part(cone(.17, .7, 10), "#ffe14d", { mat: new THREE.MeshBasicMaterial({ color: "#ffe14d" }), p: [0, -.33, .06], r: [Math.PI, 0, 0], ink: 0, to: flame });
      flame.visible = false;
      let phase = 0, t0 = 0, auto = 2.2, smokeT = 0;
      const at = V(), up = V();
      return {
        name: "Rocket", r: .65, top: 3,
        tap() { if (phase === 0) { phase = 1; t0 = 0; Sound.rocket(); } },
        update(dt, t, o) {
          if (auto > 0) { auto -= dt; if (auto <= 0) this.tap(); }
          if (phase === 0) return;
          t0 += dt;
          smokeT -= dt;
          let y = 0;
          if (phase === 1) { ship.position.x = Math.sin(t0 * 60) * .03; if (t0 > .9) { phase = 2; t0 = 0; ship.position.x = 0; } }
          if (phase === 2) { y = t0 * t0 * 7; if (t0 > 3.2) { phase = 3; t0 = 0; } }
          if (phase === 3) { y = 90; if (t0 > 2.5) { phase = 4; t0 = 0; } }
          if (phase === 4) { const k = clamp(t0 / 4, 0, 1); y = Math.pow(1 - k, 2.4) * 30; if (k >= 1) { phase = 0; Sound.thud(); } }
          if (phase !== 1) ship.position.x = 0;
          ship.position.y = y;
          flame.visible = phase !== 0 && phase !== 3;
          flame.scale.set(1, .7 + Math.random() * .6, 1);
          if (flame.visible && smokeT <= 0 && y < 9) {
            smokeT = .07;
            up.set(0, 1, 0).transformDirection(o.obj.matrixWorld);
            at.set(0, .2 + y, 0); o.inner.localToWorld(at);
            Sky.puff(at, up.clone().multiplyScalar(-.6), 1.3);
          }
        },
      };
    },
    snowman(g) {
      const white = "#f8fbff";
      const body = new THREE.Group(); g.add(body);
      part(ball(.64), white, { p: [0, .56, 0], to: body });
      part(ball(.46), white, { p: [0, 1.4, 0], to: body });
      part(ball(.33), white, { p: [0, 2.05, 0], to: body });
      [-.11, .11].forEach(x => dot(body, x, 2.12, .31, .045));
      part(cone(.07, .38, 8), "#f58a1f", { p: [0, 2.03, .48], r: [Math.PI / 2, 0, 0], ink: .025, to: body });
      [-.1, 0, .1].forEach(x => dot(body, x, 1.9 + Math.abs(x) * .25, .3, .024));
      [1.55, 1.33, 1.11].forEach(y => dot(body, 0, y, .46, .05));
      part(ring(.3, .085, 8, 22), "#e2483d", { p: [0, 1.76, 0], r: [Math.PI / 2, 0, 0], ink: .02, to: body });
      part(box(.15, .48, .07), "#e2483d", { p: [.17, 1.55, .42], r: [-.12, 0, .12], ink: .025, to: body });
      part(tube(.36, .36, .07, 18), CR.black, { p: [0, 2.33, 0], ink: .02, to: body });
      part(tube(.23, .25, .4, 18), CR.black, { p: [0, 2.56, 0], ink: .02, to: body });
      [-1, 1].forEach(s => part(tube(.028, .035, .8, 6), "#8e5b2e", { p: [s * .72, 1.58, 0], r: [0, 0, -s * 1.05], ink: .02, to: body }));
      const puddle = part(new THREE.CircleGeometry(1, 28), "#8fd0f8", { p: [0, .04, 0], r: [-Math.PI / 2, 0, 0], ink: 0, to: g, cast: false });
      let h = 1, shake = 0;
      return {
        name: "Snowman", r: .65, top: 2.9,
        tap() { shake = 1; Sound.chime(); },
        update(dt, t) {
          const want = S.season === "winter" ? 1 : S.season === "summer" ? .52 : .8;
          h += (want - h) * (1 - Math.exp(-dt * .5));
          body.scale.set(1 + (1 - h) * .45, h, 1 + (1 - h) * .45);
          shake = Math.max(0, shake - dt * 1.4);
          body.rotation.z = Math.sin(t * 20) * .09 * shake;
          puddle.visible = h < .93;
          puddle.scale.setScalar(Math.max(.01, (1 - h) * 2.3));
        },
      };
    },
    ufo(g) {
      const craft = new THREE.Group(); g.add(craft);
      part(egg(1.15, .3, 1.15, 26), "#b9b6c8", { to: craft });
      part(egg(.6, .16, .6, 20), "#8f8ba3", { p: [0, -.2, 0], ink: .03, to: craft });
      part(ball(.22), "#8be05a", { p: [0, .38, 0], ink: .02, to: craft });
      [-.08, .08].forEach(x => dot(craft, x, .43, .2, .05));
      const dome = new THREE.Mesh(new THREE.SphereGeometry(.52, 20, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#bfe9ff", transparent: true, opacity: .38, depthWrite: false }));
      dome.position.y = .2; craft.add(dome);
      const lamps = [];
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        lamps.push(part(ball(.09, 8, 6), "#000", { mat: new THREE.MeshBasicMaterial({ color: ["#ff5a5a", "#ffd23c", "#52d273", "#5aa8ff"][i % 4] }), p: [Math.cos(a) * 1.06, -.04, Math.sin(a) * 1.06], ink: .02, to: craft }));
      }
      const beamGeo = new THREE.CylinderGeometry(.3, 1, 3.3, 24, 1, true);
      const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: "#d9ff9a", transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      beam.position.y = -1.9; beam.raycast = () => {}; craft.add(beam);
      let spin = 0;
      return {
        name: "UFO", r: 0, place: "air", height: 3.3, circle: 1.6, top: .9,
        tap() { spin = 2.2; Sound.ufo(); },
        update(dt, t, o) {
          spin = Math.max(0, spin - dt);
          craft.rotation.y += dt * (.8 + spin * 7);
          craft.rotation.z = Math.sin(t * 2.2) * .09;
          o.lift = Math.sin(t * 1.7) * .22 + Math.sin(Math.min(1, spin / 2.2) * Math.PI) * 1.8;
          beam.material.opacity = (.1 + .1 * Math.max(0, Math.sin(t * 2.6))) * (1 + S.night);
          lamps.forEach((l, i) => l.scale.setScalar(.7 + .6 * Math.max(0, Math.sin(t * 6 - i * .8))));
        },
      };
    },
    windmill(g) {
      part(tube(.46, .74, 2.5, 8), "#fdf3dc", { p: [0, 1.25, 0], to: g });
      part(cone(.62, .75, 8), "#e2483d", { p: [0, 2.87, 0], to: g });
      part(box(.36, .62, .08), "#8e5b2e", { p: [0, .32, .69], r: [-.1, 0, 0], ink: .03, to: g });
      part(new THREE.CircleGeometry(.14, 14), "#85c8f4", { p: [0, 1.45, .6], r: [-.11, 0, 0], ink: 0, to: g });
      const rotor = new THREE.Group(); rotor.position.set(0, 2.35, .72); g.add(rotor);
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Group(); b.rotation.z = i * Math.PI / 2 + .3; rotor.add(b);
        part(box(.07, 1.6, .05), "#8e5b2e", { p: [0, .8, 0], ink: .02, to: b });
        part(box(.4, 1.1, .03), "#fff6e0", { p: [.22, 1.02, -.01], ink: .03, to: b });
      }
      part(ball(.13), "#ffc71f", { p: [0, 0, .07], ink: .025, to: rotor });
      let boost = 0;
      return {
        name: "Windmill", r: .75, top: 3.6,
        tap() { boost = 3; Sound.whoosh(.5); },
        update(dt) { boost = Math.max(0, boost - dt); rotor.rotation.z -= dt * (.9 + S.rain * 2.4 + boost * 2.6); },
      };
    },
    friend(g) {
      const shirt = pick(["#e2483d", "#3aa655", "#7c55c4", "#ef7aa6", "#2f7fd8"]), hair = pick(["#6a3f22", "#2f2a33", "#f2b53a", "#c4552d"]), skin = pick(["#ffd2ac", "#e8ab7c", "#b9784e", "#8a5637"]);
      const hop = new THREE.Group(); g.add(hop);
      const legs = [-.12, .12].map(x => part(tube(.075, .075, .46, 8), "#4b4a6a", { p: [x, .23, 0], ink: .03, to: hop }));
      part(tube(.18, .33, .66, 14), shirt, { p: [0, .76, 0], to: hop });
      part(ball(.3), skin, { p: [0, 1.36, 0], to: hop });
      part(new THREE.SphereGeometry(.325, 14, 8, 0, TAU, 0, Math.PI * .43), hair, { p: [0, 1.39, -.025], mat: toon(hair, { side: THREE.DoubleSide }), ink: 0, to: hop });
      [-.095, .095].forEach(x => dot(hop, x, 1.38, .285, .037));
      part(new THREE.TorusGeometry(.09, .018, 6, 12, Math.PI), "#b0453a", { mat: new THREE.MeshBasicMaterial({ color: "#a53f35" }), p: [0, 1.28, .285], r: [0, 0, Math.PI], ink: 0, to: hop });
      const arms = [-1, 1].map(s => {
        const a = new THREE.Group(); a.position.set(s * .22, 1.0, 0); hop.add(a);
        part(tube(.055, .055, .5, 8), skin, { p: [0, -.22, 0], ink: .025, to: a });
        a.rotation.z = s * .45;
        return a;
      });
      let wave = 2;
      return {
        name: "Friend", r: .5, walk: .8, top: 1.9,
        tap() { wave = 2.4; Sound.hello(); },
        update(dt, t, o) {
          wave = Math.max(0, wave - dt);
          o.pause = wave > 0;
          arms[1].rotation.z = wave > 0 ? 2.5 + Math.sin(t * 11) * .35 : .45;
          legs.forEach((l, i) => (l.rotation.x = o.moving ? Math.sin(t * 8 + i * Math.PI) * .45 : 0));
          hop.position.y = o.moving ? Math.abs(Math.sin(t * 8)) * .05 : 0;
        },
      };
    },
    whale(g) {
      const blue = "#4d8fd6";
      const swim = new THREE.Group(); g.add(swim);
      part(egg(.82, .74, 1.45, 24), blue, { to: swim });
      part(egg(.74, .48, 1.25, 20), "#d7ecfb", { p: [0, -.3, .12], ink: 0, to: swim });
      const tail = new THREE.Group(); tail.position.set(0, .05, -1.25); swim.add(tail);
      part(cone(.4, 1.1, 12), blue, { p: [0, 0, -.4], r: [-Math.PI / 2, 0, 0], to: tail });
      [-1, 1].forEach(s => part(egg(.48, .09, .25), blue, { p: [s * .36, 0, -.98], r: [0, s * .5, 0], ink: .035, to: tail }));
      [-1, 1].forEach(s => {
        part(egg(.5, .09, .24), blue, { p: [s * .86, -.34, .25], r: [0, s * .45, -s * .45], ink: .035, to: swim });
        dot(swim, s * .66, .1, .94, .085);
        dot(swim, s * .715, .135, .985, .028, "#ffffff");
      });
      const drops = [];
      for (let i = 0; i < 12; i++) drops.push(part(ball(.075, 8, 6), "#bfe4ff", { p: [0, .8, .4], ink: .02, to: swim, cast: false }));
      let spout = 0, auto = 3;
      return {
        name: "Sky whale", r: 0, place: "orbit", height: 5.2, speed: .11, top: 1.5,
        tap() { spout = 1.6; Sound.whale(); },
        update(dt, t) {
          auto -= dt;
          if (auto < 0) { auto = 6 + Math.random() * 6; spout = 1.3; }
          spout = Math.max(0, spout - dt);
          tail.rotation.x = Math.sin(t * 2) * .28;
          swim.position.y = Math.sin(t * 1.1) * .25;
          swim.rotation.x = Math.sin(t * 1.1 + 1.2) * .08;
          drops.forEach((d, i) => {
            const k = (t * 1.5 + i / 12) % 1, a = i * 2.4;
            d.visible = spout > 0;
            d.position.set(Math.cos(a) * k * .55, .72 + Math.sin(k * Math.PI) * .9, .45 + Math.sin(a) * k * .55);
            d.scale.setScalar(1 - k * .5);
          });
        },
      };
    },
    castle(g) {
      const stone = "#cfc9dd";
      part(box(1.7, 1.5, 1.2), stone, { p: [0, .75, 0], to: g });
      for (let i = 0; i < 5; i++) [-.56, .56].forEach(z => part(box(.2, .22, .14), stone, { p: [-.68 + i * .34, 1.6, z], ink: .025, to: g }));
      const flags = [];
      [[-.95, .55], [.95, .55], [-.95, -.55], [.95, -.55]].forEach(([x, z], i) => {
        const h = z > 0 ? 2 : 2.45;
        part(tube(.32, .36, h, 14), stone, { p: [x, h / 2, z], to: g });
        part(cone(.44, .8, 14), "#7c55c4", { p: [x, h + .4, z], to: g });
        part(tube(.015, .015, .42, 4), CR.black, { p: [x, h + 1, z], ink: 0, to: g });
        const f = new THREE.Group(); f.position.set(x, h + 1.14, z); g.add(f);
        part(slab([[0, .1], [.44, 0], [0, -.12]], .03, 0), ["#e2483d", "#ffc71f"][i % 2], { ink: .02, to: f });
        flags.push(f);
        part(new THREE.CircleGeometry(.08, 10), CR.black, { p: [x, h * .7, z + .36], ink: 0, to: g });
      });
      part(box(.48, .56, .08), "#6f4422", { p: [0, .28, .62], ink: .03, to: g });
      part(new THREE.CircleGeometry(.24, 18, 0, Math.PI), "#6f4422", { p: [0, .56, .665], ink: 0, to: g });
      const at = V(), up = V();
      let shots = 0, wait = 0;
      return {
        name: "Castle", r: 1.35, top: 3.9,
        tap() { shots = 4; wait = 0; },
        update(dt, t, o) {
          flags.forEach((f, i) => (f.rotation.y = Math.sin(t * 5 + i) * .35));
          if (shots > 0) {
            wait -= dt;
            if (wait <= 0) {
              wait = .35; shots--;
              up.set(0, 1, 0).transformDirection(o.obj.matrixWorld);
              at.copy(o.obj.position).addScaledVector(up, mr(4.5, 6.5)).add(V(mr(-2, 2), mr(-1, 1), mr(-2, 2)));
              Sky.firework(at); Sound.boom();
            }
          }
        },
      };
    },
    dino(g) {
      const green = "#5cb85c";
      const all = new THREE.Group(); g.add(all);
      part(egg(.6, .56, .9), green, { p: [0, 1.0, 0], to: all });
      const neck = new THREE.Group(); neck.position.set(0, 1.15, .6); all.add(neck);
      [[0, .12, .24, .34], [0, .42, .42, .28], [0, .74, .54, .24], [0, 1.05, .6, .22]].forEach(([x, y, z, r]) => part(ball(r, 14, 10), green, { p: [x, y, z], ink: .035, to: neck }));
      part(egg(.27, .23, .38), green, { p: [0, 1.32, .78], to: neck });
      [-.17, .17].forEach(x => { dot(neck, x, 1.44, .96, .065, "#ffffff"); dot(neck, x * 1.06, 1.45, 1.015, .035); });
      const legs = [[-.34, .42], [.34, .42], [-.34, -.42], [.34, -.42]].map(([x, z]) => part(tube(.17, .2, .72, 10), green, { p: [x, .36, z], ink: .035, to: all }));
      [[0, .95, -.92, .32], [0, .8, -1.28, .23], [0, .7, -1.55, .15], [0, .66, -1.75, .09]].forEach(([x, y, z, r]) => part(ball(r, 12, 9), green, { p: [x, y, z], ink: .035, to: all }));
      [[1.6, .25], [1.68, -.12], [1.56, -.5], [1.2, -.95]].forEach(([y, z]) => part(cone(.14, .3, 6), "#f58a1f", { p: [0, y, z], ink: .03, to: all }));
      let roar = 0;
      return {
        name: "Dinosaur", r: .95, walk: .55, top: 2.9,
        tap() { roar = 1.2; Sound.roar(); },
        update(dt, t, o) {
          roar = Math.max(0, roar - dt);
          o.pause = roar > 0;
          neck.rotation.x = Math.sin(t * 1.4) * .08 - Math.sin(clamp(roar / 1.2, 0, 1) * Math.PI) * .45;
          legs.forEach((l, i) => (l.position.y = .36 + (o.moving ? Math.max(0, Math.sin(t * 5 + (i === 0 || i === 3 ? 0 : Math.PI))) * .1 : 0)));
        },
      };
    },
  };
  const CHIPS = [["dog", "Dog"], ["cat", "Cat"], ["duck", "Duck"], ["balloon", "Balloon"], ["rocket", "Rocket"], ["snowman", "Snowman"], ["ufo", "UFO"], ["windmill", "Windmill"], ["friend", "Friend"], ["whale", "Sky whale"], ["castle", "Castle"], ["dino", "Dinosaur"]];

  /* ---- drawings by Claude: a list of simple solids ---- */
  const SHAPES = ["box", "ball", "cylinder", "cone", "torus"];
  const MOTIONS = ["none", "bob", "spin", "hop", "walk", "float", "fly", "swim"];
  const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? clamp(n, lo, hi) : d; };
  const trio = (a, lo, hi, d) => [0, 1, 2].map(i => num(Array.isArray(a) ? a[i] : undefined, lo, hi, d));
  function clean(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.parts)) return null;
    const parts = raw.parts.slice(0, 40).filter(p => p && typeof p === "object").map(p => ({
      shape: SHAPES.includes(p.shape) ? p.shape : "box",
      color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#97929d",
      pos: trio(p.pos, -6, 8, 0), size: trio(p.size, .04, 6, .5), rot: trio(p.rot, -360, 360, 0),
    }));
    if (!parts.length) return null;
    return { name: String(raw.name || "Something").slice(0, 28), height: num(raw.height, .6, 4.5, 2), motion: MOTIONS.includes(raw.motion) ? raw.motion : "bob", parts };
  }
  function drawn(g, spec) {
    const model = new THREE.Group();
    spec.parts.forEach(p => {
      const [w, h, d] = p.size;
      let geo;
      if (p.shape === "ball") geo = egg(w / 2, h / 2, d / 2);
      else if (p.shape === "cylinder") { geo = tube(.5, .5, 1, 16); geo.scale(w, h, d); }
      else if (p.shape === "cone") { geo = cone(.5, 1, 16); geo.scale(w, h, d); }
      else if (p.shape === "torus") {
        const thick = Math.min(h, w * .45);
        geo = new THREE.TorusGeometry(Math.max(.02, (w - thick) / 2), thick / 2, 10, 28);
        geo.rotateX(Math.PI / 2); geo.scale(1, 1, d / w);
      } else geo = box(w, h, d);
      part(geo, p.color, { p: p.pos, r: p.rot.map(a => a * DEG), ink: .035, to: model });
    });
    model.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(model), size = bb.getSize(V()), mid = bb.getCenter(V());
    const k = spec.height / Math.max(size.y, size.x * .7, size.z * .7, .1);
    model.scale.setScalar(k);
    model.position.set(-mid.x * k, -bb.min.y * k, -mid.z * k);
    const wrap = new THREE.Group(); wrap.add(model); g.add(wrap);
    const m = spec.motion, radius = clamp(Math.max(size.x, size.z) * k / 2, .4, 1.6);
    let poke = 0;
    return {
      name: spec.name, top: spec.height + .5,
      r: m === "float" || m === "fly" || m === "swim" ? 0 : radius,
      walk: m === "walk" ? .8 : 0,
      place: m === "float" ? "air" : m === "fly" ? "orbit" : m === "swim" ? "pond" : "ground",
      height: m === "fly" ? 5 : 2.6, speed: .16, drift: .02,
      tap() { poke = 1; Sound.magic(); },
      update(dt, t, o) {
        poke = Math.max(0, poke - dt * 1.3);
        let y = Math.sin(poke * Math.PI) * .9;
        if (m === "bob" || m === "float" || m === "fly" || m === "swim") y += Math.sin(t * 2 + o.seed * 6) * .1;
        if (m === "hop") y += Math.pow(Math.max(0, Math.sin(t * 3.2 + o.seed * 6)), 2) * .7;
        wrap.position.y = y;
        if (m === "spin") wrap.rotation.y += dt * (1.1 + poke * 8);
        else wrap.rotation.y = poke * TAU;
      },
    };
  }

  /* ---- placing ---- */
  const m4 = new THREE.Matrix4(), side = V();
  function orient(obj, d, f, h) {
    f.addScaledVector(d, -f.dot(d)).normalize();
    side.crossVectors(d, f);
    m4.makeBasis(side, d, f);
    obj.quaternion.setFromRotationMatrix(m4);
    obj.position.copy(d).multiplyScalar(R + h);
  }
  /* a new arrival should be somewhere you can see it: this side of the world, not behind the house or the tree */
  const inWay = [[Planet.houseDir, 2.7, 2.7], [Planet.treeDir, 3.3, 1.9]];
  function inView(cam, d) {
    p.copy(d).multiplyScalar(R + .9);
    if (hidden(cam, p)) return false;
    side.copy(p).project(cam);
    if (Math.abs(side.x) > .72 || Math.abs(side.y) > .7) return false;
    ray.copy(p).sub(cam.position);
    const len = ray.length(); ray.divideScalar(len);
    const clear = (dir, h, r) => {
      side.copy(dir).multiplyScalar(R + h).sub(cam.position);
      const t = side.dot(ray);
      return t < 0 || t > len || side.lengthSq() - t * t > r * r;
    };
    return inWay.every(w => clear(...w)) && list.every(o => o.place !== "ground" || clear(o.d, o.top * .5, Math.max(o.r, .6)));
  }
  /* of many possible spots, take one that shows the newcomer well: three quarters on, toward the top */
  function findSpot(radius, camPos) {
    const toEye = camPos.clone().normalize(), up = V().setFromMatrixColumn(E.camera.matrixWorld, 1);
    let best = null, top = -1e9;
    for (let i = 0; i < 320; i++) {
      const d = V(mr(-1, 1), mr(-1, 1), mr(-1, 1)), L = d.length();
      if (L > 1 || L < .2) continue;
      d.divideScalar(L);
      if (!Planet.clearAt(d, radius * .8) || Planet.onRoad(d, radius * .7)) continue;
      if (list.some(o => o.r > 0 && o.d.angleTo(d) * R < (o.r + radius) * .85)) continue;
      if (!inView(E.camera, d)) continue;
      const score = -Math.abs(d.angleTo(toEye) - .9) + d.dot(up) * .25 + Math.random() * .3;
      if (score > top) { top = score; best = d; }
    }
    return best || Planet.randomSpot(radius, 10, Math.random);
  }
  const ducks = () => list.filter(o => o.place === "pond").length;

  function add(kind, opts = {}) {
    let spec = null, api;
    const outer = new THREE.Group(), inner = new THREE.Group();
    outer.add(inner);
    if (kind === "drawn") { spec = clean(opts.spec); if (!spec) return null; api = drawn(inner, spec); }
    else if (MAKERS[kind]) api = MAKERS[kind](inner);
    else return null;
    if (list.length >= MAX) remove(list[0]);
    const place = api.place || "ground";
    const camPos = E.camera.position;
    const d = opts.d ? V(opts.d[0], opts.d[1], opts.d[2]).normalize() : place === "pond" ? Planet.pondDir.clone() : findSpot(Math.max(api.r, .7), camPos);
    if (!Number.isFinite(d.x + d.y + d.z)) d.set(0, 1, 0);
    const toCam = camPos.clone().normalize().sub(d);
    const f = toCam.addScaledVector(d, -toCam.dot(d));
    if (f.lengthSq() < 1e-6) f.set(0, 0, 1);
    f.normalize();
    const o = Object.assign({ kind, spec, obj: outer, inner, d, home: d.clone(), f, place, age: -(opts.delay || 0), lift: 0, moving: false, pause: false, seed: Math.random(), tagT: 0, turn: 0, wander: 0 }, api);
    o.api = api;
    outer.userData.kind = "thing";
    outer.thing = o; /* kept off userData, which gets copied as JSON */
    const tag = document.createElement("div");
    tag.className = "tag"; tag.textContent = o.name; tag.hidden = true;
    $("tags").appendChild(tag);
    o.tag = tag;
    Planet.group.add(outer);
    inner.scale.setScalar(.001);
    list.push(o);
    step(o, 0);
    if (!opts.quiet) { o.tagT = 4; Sound.magic(); }
    if (!opts.restore) save();
    return o;
  }
  function remove(o) {
    const i = list.indexOf(o);
    if (i >= 0) list.splice(i, 1);
    Planet.group.remove(o.obj);
    disposeObject(o.obj);
    o.tag.remove();
  }
  function clearView() { while (list.length) remove(list[0]); }
  function clear() { clearView(); save(); }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(list.map(o => ({ k: o.kind, d: [o.home.x, o.home.y, o.home.z].map(v => +v.toFixed(4)), spec: o.spec || undefined }))));
    } catch (e) { /* storage can be unavailable */ }
  }
  function restore() {
    while (list.length) remove(list[0]);
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { saved = []; }
    if (!Array.isArray(saved)) return;
    saved.slice(0, MAX).forEach((s, i) => {
      if (!s || !Array.isArray(s.d)) return;
      try { add(s.k, { d: s.d, spec: s.spec, delay: .3 + i * .15, quiet: true, restore: true }); } catch (e) { /* skip a damaged entry */ }
    });
  }

  const _sv1 = V(), _sv2 = V(), _sv3 = V(), _driftAxis = V(.2, 1, .1).normalize();
  const _pondU = V(0, 1, 0).cross(Planet.pondDir).normalize(), _pondV = Planet.pondDir.clone().cross(_pondU);
  function step(o, dt) {
    const t = S.time;
    o.age += dt;
    o.inner.scale.setScalar(Math.max(.001, easeElastic(clamp(o.age / .9, 0, 1))));
    o.obj.visible = S.wrap > .99 && o.age > -.0001;
    o.api.update && o.api.update(dt, t, o);
    if (o.place === "ground") {
      o.moving = false;
      if (o.walk && !o.pause) {
        o.wander -= dt;
        if (o.wander < 0) { o.wander = mr(1.5, 4); o.turn = mr(-.9, .9); o.rest = Math.random() < .22; }
        if (!o.rest) {
          _sv1.copy(o.d).addScaledVector(o.f, o.walk * dt / R).normalize();
          const far = _sv1.angleTo(o.home) * R > 2;
          const blocked = !Planet.clearAt(_sv1, o.r * .5) || Planet.onRoad(_sv1, o.r * .6);
          if (blocked || far) {
            _sv2.copy(o.home).sub(o.d);
            _sv2.addScaledVector(o.d, -_sv2.dot(o.d));
            if (_sv2.lengthSq() > 1e-8) {
              _sv2.normalize();
              o.f.lerp(_sv2, 1 - Math.exp(-dt * 4)).normalize();
            }
            if (blocked) o.f.applyAxisAngle(o.d, dt * 3);
          } else { o.d.copy(_sv1); o.moving = true; o.f.applyAxisAngle(o.d, o.turn * dt); }
        }
      }
      orient(o.obj, o.d, o.f, terrain(o.d));
    } else if (o.place === "pond") {
      let pondCount = 0, pondIdx = 0;
      for (let j = 0; j < list.length; j++) {
        if (list[j].place === "pond") { if (list[j] === o) pondIdx = pondCount; pondCount++; }
      }
      const a = t * .45 + pondIdx * TAU / Math.max(1, pondCount);
      const rad = (.62 + (pondIdx % 2) * .4) / R;
      o.d.copy(Planet.pondDir).addScaledVector(_pondU, Math.cos(a) * rad).addScaledVector(_pondV, Math.sin(a) * rad).normalize();
      o.f.copy(_pondU).multiplyScalar(-Math.sin(a)).addScaledVector(_pondV, Math.cos(a));
      orient(o.obj, o.d, o.f, .07);
    } else if (o.place === "air") {
      if (o.circle) {
        _sv1.set(0, 0, 1).cross(o.home);
        if (_sv1.lengthSq() < 1e-6) _sv1.set(1, 0, 0);
        _sv1.normalize();
        _sv2.crossVectors(o.home, _sv1);
        const a = t * .5 + o.seed * TAU, rad = o.circle / R;
        o.d.copy(o.home).addScaledVector(_sv1, Math.cos(a) * rad).addScaledVector(_sv2, Math.sin(a) * rad).normalize();
      } else if (o.drift) {
        o.d.applyAxisAngle(_driftAxis, o.drift * dt);
      }
      orient(o.obj, o.d, o.f, o.height + o.lift);
    } else {
      _sv3.set(Math.sin(o.seed * 9) * .35, 1, Math.cos(o.seed * 7) * .35).normalize();
      o.d.applyAxisAngle(_sv3, o.speed * dt);
      o.f.crossVectors(_sv3, o.d).normalize();
      orient(o.obj, o.d, o.f, o.height + o.lift);
    }
  }

  const p = V(), ray = V();
  function hidden(cam, point) {
    /* is the planet between the eye and this point? */
    ray.copy(point).sub(cam.position);
    const len = ray.length(); ray.divideScalar(len);
    const tca = -cam.position.dot(ray);
    if (tca < 0 || tca > len) return false;
    return cam.position.lengthSq() - tca * tca < (R - .2) * (R - .2);
  }
  function update(dt) {
    for (const o of list) step(o, dt);
  }
  function tags(cam, W, H, on) {
    for (const o of list) {
      o.tagT = Math.max(0, o.tagT - S.dt);
      let show = on && o.tagT > 0 && o.obj.visible;
      if (show) {
        p.set(0, o.top, 0); o.obj.localToWorld(p);
        show = !hidden(cam, p);
        p.project(cam);
      }
      o.tag.hidden = !show;
      if (show) {
        const half = o.tag.offsetWidth / 2 + 4; /* names stay on the screen */
        o.tag.style.transform = "translate(" + clamp((p.x * .5 + .5) * W, half, Math.max(half, W - half)).toFixed(1) + "px," + ((-p.y * .5 + .5) * H).toFixed(1) + "px) translate(-50%,-100%)";
        o.tag.style.opacity = Math.min(1, o.tagT * 2);
      }
    }
  }

  return { list, CHIPS, add, remove, clear, clearView, clean, restore, update, tags, hidden, has: k => !!MAKERS[k] };
})();

/* ---------- five stars to drive for ---------- */
const Quest = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = (90 + i * 36) * DEG, r = i % 2 ? .24 : .56; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const geo = slab(pts, .26, .06);
  const stars = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    part(geo, "#ffd21f", { mat: toonOwn("#ffd21f", { emissive: new THREE.Color("#7a5200") }), ink: .06, to: g });
    const glow = glowSprite(0xffe27a, 2.2, .45); g.add(glow);
    g.visible = false;
    Planet.group.add(g);
    stars.push({ g, d: V(0, 1, 0), got: true });
  }
  const arrow = new THREE.Group();
  const tip = part(cone(.32, .8, 4), "#ffd21f", { r: [0, 0, -Math.PI / 2], ink: .05, to: arrow, cast: false });
  tip.position.x = .2;
  arrow.visible = false;
  Planet.group.add(arrow);
  let count = 0, round = 0, waiting = 0;
  const m4 = new THREE.Matrix4(), to = V(), side = V();

  function deal() {
    count = 0; round++;
    const rng = makeRng(round * 977);
    stars.forEach((s, i) => {
      for (let tries = 0; tries < 60; tries++) {
        const d = Planet.randomSpot(.8, i < 2 ? 10 : Math.PI * R - 2, rng);
        if (stars.slice(0, i).every(o => o.d.angleTo(d) * R > 5) && d.angleTo(Car.p) * R > 3.5) { s.d.copy(d); break; }
        s.d.copy(d);
      }
      s.got = false;
    });
    hud();
  }
  function hud() { $("hud").textContent = "Stars " + count + " / 5"; }
  return {
    start() { if (stars.every(s => s.got) && !waiting) deal(); hud(); },
    update(dt) {
      const on = S.drive && S.wrap > .99;
      if (waiting > 0) {
        waiting -= dt;
        if (on && Math.random() < dt * 5) { Sky.firework(Car.p.clone().multiplyScalar(R + mr(4, 7)).add(V(mr(-3, 3), mr(-1, 2), mr(-3, 3)))); Sound.boom(); }
        if (waiting <= 0) { waiting = 0; if (S.drive) deal(); }
      }
      let best = null, bestA = 1e9;
      stars.forEach((s, i) => {
        s.g.visible = on && !s.got;
        if (!s.g.visible) return;
        s.g.position.copy(s.d).multiplyScalar(R + terrain(s.d) + 1.05 + Math.sin(S.time * 3 + i) * .14);
        s.g.quaternion.copy(quatOn(s.d, S.time * 2 + i));
        const a = s.d.angleTo(Car.p);
        if (a * R < 1.7) {
          s.got = true; count++; hud(); Sound.star(count);
          Sky.firework(s.d.clone().multiplyScalar(R + 1.8), "#ffd23c");
          if (count === 5) { waiting = 4; UI.toast("You found all five stars!"); }
        }
        if (a < bestA) { bestA = a; best = s; }
      });
      arrow.visible = on && !!best && bestA * R > 4;
      if (arrow.visible) {
        to.copy(best.d).sub(Car.p); to.addScaledVector(Car.p, -to.dot(Car.p)).normalize();
        side.crossVectors(to, Car.p);
        m4.makeBasis(to, Car.p, side);
        arrow.quaternion.setFromRotationMatrix(m4);
        arrow.position.copy(Car.p).multiplyScalar(R + 4.2 + Math.sin(S.time * 5) * .12);
      }
    },
  };
})();
