/* ---------- stickers, ladder, drawing box, steering ---------- */
const UI = (() => {
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
  const ICON = {
    car: svg('<path d="M3 16v-4l2.5-1L8 6.5h7l3 4.5 3 1v4z"/><circle cx="7.5" cy="17" r="2.2"/><circle cx="16.5" cy="17" r="2.2"/>'),
    spring: svg('<circle cx="12" cy="12" r="2"/><circle cx="12" cy="6" r="3"/><circle cx="17.7" cy="10.2" r="3"/><circle cx="15.5" cy="16.9" r="3"/><circle cx="8.5" cy="16.9" r="3"/><circle cx="6.3" cy="10.2" r="3"/>'),
    summer: svg('<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800"/>'),
    autumn: svg('<path d="M5 19C4 9 11 4 20 4c0 9-5 16-15 15zM4 21c3-6 7-9 11-11"/>'),
    winter: svg('<path d="M12 2v20M3.500 7l17 10M3.500 17l17-10M9.500 3.500L12 6l2.500-2.500M9.500 20.500L12 18l2.500 2.500"/>'),
    rain: svg('<path d="M7 14a4.500 4.500 0 1 1 .500-9A5.500 5.500 0 0 1 18 7a3.500 3.500 0 0 1-.500 7z"/><path d="M8 17l-1 3M13 17l-1 3M18 17l-1 3"/>'),
    moon: svg('<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>'),
    crayon: svg('<path d="M3 21l2-6L16 4a2.800 2.800 0 0 1 4 4L9 19zM13.500 6.500l4 4"/>'),
    out: svg('<circle cx="10.500" cy="10.500" r="7"/><path d="M16 16l5 5M7.500 10.500h6"/>'),
    into: svg('<circle cx="10.500" cy="10.500" r="7"/><path d="M16 16l5 5M7.500 10.500h6M10.500 7.500v6"/>'),
    home: svg('<path d="M3 11l9-8 9 8M6 9.500V21h12V9.500M10 21v-6h4v6"/>'),
    stop: svg('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
    horn: svg('<path d="M4 10v4h4l8 5V5l-8 5zM19.500 8.500a5 5 0 0 1 0 7"/>'),
    soundOn: svg('<path d="M4 9.500v5h4l5 4.500V5L8 9.500zM16.500 9a4.200 4.200 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'),
    soundOff: svg('<path d="M4 9.500v5h4l5 4.500V5L8 9.500zM16.500 9.500l5 5M21.500 9.500l-5 5"/>'),
    card: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.400"/>'),
    share: svg('<path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M5 12v8h14v-8"/>'),
    talk: svg('<path d="M4 5h16v11H11l-5 4v-4H4z"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>'),
    replay: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  };

  const LEVELS = [
    { u: -3, short: "The drawing", name: "The drawing", sub: "keep going, either way" },
    { u: -2, short: "Indoors", name: "Someone is drawing", sub: "look closely at the page" },
    { u: -1, short: "Home", name: "Home", sub: "knock on the door" },
    { u: 0, short: "My Little World", name: "My Little World", sub: "drag to spin it, tap things" },
    { u: 1, short: "Planet", name: "A very small planet", sub: "about fifteen steps across" },
    { u: 2, short: "Neighbourhood", name: "The neighbourhood", sub: "seven worlds around one sun" },
    { u: 3, short: "Galaxy", name: "The galaxy", sub: "billions of suns, and one is yours" },
    { u: 4, short: "Everything", name: "Everything", sub: "every speck is a galaxy" },
    { u: 5, short: "A glint", name: "And all of it", sub: "is a glint in the sun\u2019s eye" },
  ];

  /* --- toast --- */
  let toastTimer = 0, hinting = false;
  function toast(msg, secs = 4, hint = false) {
    const t = $("toast");
    hinting = hint;
    t.textContent = msg;
    t.classList.toggle("on", !!msg);
    toastTimer = msg && secs ? secs : 0;
  }

  /* --- buttons along the bottom --- */
  const bar = $("bar");
  let barMode = "", actions = null, season = null, raining = null, dark = null;
  function button(id, icon, label, on, cls) {
    const b = document.createElement("button");
    b.type = "button"; b.id = id; b.className = "sticker" + (cls ? " " + cls : "");
    b.innerHTML = icon + "<span></span>";
    b.lastChild.textContent = label;
    b.addEventListener("click", () => { Sound.start(); on(b); });
    bar.appendChild(b);
    return b;
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function fill(mode) {
    bar.textContent = "";
    const a = actions;
    if (mode === "world") {
      button("bDrive", ICON.car, "Drive", a.drive, "go");
      button("bSeason", ICON[S.season], cap(S.season), a.season);
      button("bRain", ICON.rain, S.season === "winter" ? "Snow" : "Rain", a.rain, S.raining ? "on" : "");
      button("bNight", S.night > .5 ? ICON.summer : ICON.moon, S.night > .5 ? "Day" : "Night", a.night);
      button("bDraw", ICON.crayon, "Add", a.panel);
      button("bOut", ICON.out, "Zoom out", a.tour);
    } else if (mode === "drive") {
      button("bHonk", ICON.horn, "Honk", a.honk);
      button("bSeason", ICON[S.season], cap(S.season), a.season);
      button("bStop", ICON.stop, "Stop driving", a.drive, "go");
    } else if (mode === "tour") {
      button("bEnd", ICON.stop, "Stop here", a.tour, "go");
    } else if (mode === "paper") {
      button("bEye", ICON.into, "Into the sun\u2019s eye", a.closer);
      button("bBack", ICON.home, "Step back in", a.home, "go");
    } else if (mode === "zoom") {
      button("bIn", ICON.into, "Closer", a.closer);
      button("bHome", ICON.home, "Back home", a.home, "go");
      button("bFar", ICON.out, "Farther", a.farther);
    }
    season = S.season; raining = S.raining; dark = S.night > .5;
  }
  function setBar(mode) {
    const d = S.night > .5;
    if (mode !== barMode || season !== S.season || raining !== S.raining || (mode === "world" && dark !== d)) {
      const active = document.activeElement && document.activeElement.parentNode === bar ? document.activeElement.id : "";
      barMode = mode;
      fill(mode);
      if (active) { const el = $(active); if (el) el.focus(); }
    }
    bar.classList.toggle("off", mode === "none");
  }

  /* --- ladder of distances --- */
  const ladder = $("ladder");
  const rungs = [];
  let level = null;
  function buildLadder(go) {
    LEVELS.forEach(l => {
      const li = document.createElement("li"), b = document.createElement("button"), i = document.createElement("i"), s = document.createElement("span");
      b.type = "button"; b.setAttribute("aria-label", l.short);
      s.textContent = l.short;
      b.append(s, i); li.appendChild(b); ladder.appendChild(li);
      b.addEventListener("click", () => { Sound.start(); Sound.click(); go(l.u); });
      rungs.push(b);
    });
  }
  let capTimer = 0;
  function setLevel(n) {
    if (n === level) return;
    level = n;
    const i = LEVELS.findIndex(l => l.u === n);
    rungs.forEach((b, j) => (j === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
    const c = $("caption");
    c.classList.add("off");
    clearTimeout(capTimer);
    capTimer = setTimeout(() => {
      if (level === null || i < 0) return;
      $("capName").textContent = LEVELS[i].name;
      $("capScale").textContent = LEVELS[i].sub;
      c.classList.remove("off");
    }, 260);
  }

  /* --- the "add something" box & info sheet --- */
  const panel = $("panel"), infoPanel = $("infoPanel");
  let sample = null, asking = null;
  function openPanel(open) {
    if (open && infoPanel) infoPanel.hidden = true;
    panel.hidden = !open;
    if (open) {
      if (!asking) $("askNote").textContent = sample ? "Claude draws whatever you type. It uses a little of your Claude usage." : "";
      const first = $("chips").firstChild;
      if (first && !coarse) first.focus();
    }
  }
  function openInfo(open) {
    if (!infoPanel) return;
    if (open) panel.hidden = true;
    infoPanel.hidden = !open;
    if (open) {
      const closeBtn = $("btnInfoClose");
      if (closeBtn && !coarse) closeBtn.focus();
    }
  }
  const askCopy = {
    rate_limited: "Claude is busy right now. Try again in a minute.",
    session_expired: "Sign in again, then try once more.",
    refused: "That one can\u2019t be drawn. Try something else.",
    invalid_json: "That came out as a scribble. Try describing it another way.",
    empty_completion: "That came out blank. Try describing it another way.",
  };
  const GONE = ["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"];
  const prompt = what => [
    "You design tiny toy models for a children's crayon world. Build this: " + JSON.stringify(what),
    "Reply with only one JSON object and no other text, in this form:",
    '{"name":"Red fox","height":1.6,"motion":"walk","parts":[{"shape":"ball","color":"#e2763d","pos":[0,0.7,0],"size":[0.8,0.7,1.2],"rot":[0,0,0]}]}',
    "Rules:",
    "- 10 to 34 parts. shape is one of box, ball, cylinder, cone, torus.",
    "- y is up, the ground is y = 0, the front faces +z. Keep x and z within -2..2 and y within 0..4.",
    "- pos is the centre of the part. size is [width, height, depth]. A ball's size makes an ellipsoid. A cylinder or cone stands along y before rot. A torus size is [diameter, thickness, diameter] and it lies flat before rot. rot is in degrees.",
    "- Parts must touch or overlap so that nothing floats apart. Use bright crayon colours. Give living things eyes (small dark balls, clearly on the surface).",
    "- height is how tall it should be next to a house that is 5.5 tall (0.6 to 4.5).",
    "- motion is one of none, bob, spin, hop, walk, float (hovers in the air), fly (circles the planet), swim (on the pond).",
    "- name: at most 3 words, in the language of the request.",
    '- If the request is not suitable for a children\'s drawing, reply {"name":"","parts":[]}.',
  ].join("\n");

  async function ask(text) {
    const note = $("askNote"), go = $("ask").querySelector("button");
    const ctl = new AbortController();
    asking = ctl;
    go.textContent = "Stop";
    note.textContent = "Claude is drawing \u201c" + text + "\u201d. This can take a minute.";
    try {
      const raw = await sample.json(prompt(text), { signal: ctl.signal, cache: false });
      if (ctl.signal.aborted) return;
      const made = Things.add("drawn", { spec: raw });
      if (!made) { note.textContent = askCopy.refused; return; }
      $("askText").value = "";
      openPanel(false);
      toast(made.name + " has arrived. Tap it!");
    } catch (e) {
      const code = e && e.code;
      if (code === "cancelled") note.textContent = "";
      else if (GONE.includes(code)) { sample = null; $("ask").hidden = true; note.textContent = "Typing your own isn\u2019t available here. Pick one above."; }
      else if (e && e.reason === "usage_limit") note.textContent = "You\u2019ve reached your Claude usage limit for now. The ones above still work.";
      else note.textContent = askCopy[code] || "Couldn\u2019t draw it just now. Try again.";
      if (code !== "cancelled" && panel.hidden) toast(note.textContent);
    } finally {
      if (asking === ctl) { asking = null; go.textContent = "Draw it"; }
    }
  }

  function buildPanel() {
    $("btnClose").innerHTML = ICON.close;
    $("btnClose").addEventListener("click", () => openPanel(false));
    const chips = $("chips");
    Things.CHIPS.forEach(([kind, label]) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sticker"; b.textContent = label;
      b.addEventListener("click", () => {
        Sound.start();
        const o = Things.add(kind);
        openPanel(false);
        if (o) toast(kind === "duck" ? "A duck for the pond." : "Tap it to see what it does.", 3);
      });
      chips.appendChild(b);
    });
    const rub = document.createElement("button");
    rub.type = "button"; rub.className = "sticker"; rub.textContent = "Rub mine out";
    rub.addEventListener("click", () => { Things.clear(); Sound.whoosh(.5); openPanel(false); toast("All rubbed out."); });
    chips.appendChild(rub);
    $("ask").addEventListener("submit", ev => {
      ev.preventDefault();
      Sound.start();
      if (asking) { asking.abort(); return; }
      const text = $("askText").value.trim();
      if (text && sample) ask(text);
      else if (!text) $("askText").focus();
    });
  }

  /* --- postcard (works on the 2D drawing, 3D planet, space, indoors, and the sun's eye) --- */
  let downloads = null, savingCard = false;
  function postcard(renderNow) {
    if (!downloads || savingCard) return;
    savingCard = true;
    if (S.mode !== "draw") renderNow();
    const usePaperOnly = S.mode === "draw";
    const src = usePaperOnly ? Paper.cv : E.canvas;
    const W = Math.max(1, src.width), H = Math.max(1, src.height);
    const m = Math.round(Math.min(W, H) * .04), foot = Math.round(Math.min(W, H) * .13);
    const c = canvas2d(W + m * 2, H + m + foot), g = c.getContext("2d");
    paintPaper(g, c.width, c.height);
    g.save();
    g.beginPath(); g.rect(m, m, W, H); g.clip();
    if (!usePaperOnly) {
      g.drawImage(E.canvas, m, m, W, H);
      const pOpacity = parseFloat(Paper.cv.style.opacity || "0");
      if (Paper.cv.style.visibility !== "hidden" && pOpacity > .01) {
        g.globalAlpha = clamp(pOpacity, 0, 1);
        g.drawImage(Paper.cv, m, m, W, H);
        g.globalAlpha = 1;
      }
    } else {
      g.drawImage(Paper.cv, m, m, W, H);
    }
    g.restore();
    g.strokeStyle = CR.black; g.lineWidth = Math.max(3, m * .16); g.strokeRect(m, m, W, H);
    g.fillStyle = "#6c45b5";
    g.textAlign = "center"; g.textBaseline = "middle";
    let px = foot * .46;
    const line = "Greetings from My Little World";
    g.font = px + "px Schoolbell, 'Comic Sans MS', cursive";
    const wide = g.measureText(line).width;
    if (wide > W) g.font = (px * W / wide) + "px Schoolbell, 'Comic Sans MS', cursive";
    g.fillText(line, c.width / 2, H + m + foot * .5);

    const finishSave = blob => {
      downloads.save({ filename: "my-little-world-postcard.png", data: blob })
        .then(() => toast("Postcard saved."))
        .catch(e => {
          const code = e && e.code;
          if (code === "declined") return;
          if (code !== "rate_limited") $("btnPhoto").hidden = true;
          toast(code === "rate_limited" ? "Already saving one. Try again in a moment." : "The postcard couldn\u2019t be saved here.");
        })
        .finally(() => { savingCard = false; });
    };
    if (c.toBlob) {
      c.toBlob(blob => {
        if (blob) finishSave(blob);
        else { savingCard = false; toast("The postcard couldn\u2019t be saved here."); }
      }, "image/png");
    } else {
      const bin = atob(c.toDataURL("image/png").split(",")[1]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      finishSave(new Blob([bytes], { type: "image/png" }));
    }
  }

  function shareWorld() {
    const url = window.location.href;
    const data = { title: "My Little World", text: "A crayon drawing that wakes up into a tiny 3D planet and zooms out to the whole universe.", url };
    if (navigator.share) {
      navigator.share(data).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => toast("Link copied to clipboard.")).catch(() => toast("Copy the URL from the address bar to share."));
    } else {
      toast("Copy the URL from the address bar to share.");
    }
  }

  function soundIcon() {
    const b = $("btnSound");
    b.innerHTML = Sound.muted ? ICON.soundOff : ICON.soundOn;
    b.setAttribute("aria-label", Sound.muted ? "Turn sound on" : "Turn sound off");
  }
  function toggleMute() { Sound.setMuted(!Sound.muted); soundIcon(); }

  /* --- steering stick --- */
  const stick = $("stick"), knob = stick.firstElementChild;
  const steer = { x: 0, y: 0, id: null };
  function moveStick(ev) {
    const r = stick.getBoundingClientRect(), max = r.width * .34;
    let dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
    const L = Math.hypot(dx, dy);
    if (L > max) { dx *= max / L; dy *= max / L; }
    knob.style.transform = "translate(" + dx + "px," + dy + "px)";
    steer.x = dx / max; steer.y = -dy / max;
  }
  function dropStick() { steer.id = null; steer.x = steer.y = 0; knob.style.transform = ""; }
  stick.addEventListener("pointerdown", ev => { ev.preventDefault(); steer.id = ev.pointerId; try { stick.setPointerCapture(ev.pointerId); } catch (e) {} moveStick(ev); });
  stick.addEventListener("pointermove", ev => { if (ev.pointerId === steer.id) moveStick(ev); });
  stick.addEventListener("pointerup", dropStick);
  stick.addEventListener("pointercancel", dropStick);
  stick.addEventListener("lostpointercapture", dropStick);

  let _renderNow = null;
  function init(act, renderNow) {
    actions = act;
    _renderNow = renderNow;
    buildLadder(act.go);
    buildPanel();
    soundIcon();
    $("btnSound").addEventListener("click", toggleMute);
    $("btnPhoto").innerHTML = ICON.card;
    $("btnPhoto").addEventListener("click", () => { if (downloads) postcard(renderNow); });
    if ($("btnInfo")) {
      $("btnInfo").innerHTML = ICON.info;
      $("btnInfo").addEventListener("click", () => { Sound.start(); Sound.click(); openInfo(infoPanel.hidden); });
    }
    if ($("btnInfoClose")) {
      $("btnInfoClose").innerHTML = ICON.close;
      $("btnInfoClose").addEventListener("click", () => openInfo(false));
    }
    if ($("btnReplay")) {
      $("btnReplay").innerHTML = ICON.replay + "<span>Replay drawing</span>";
      $("btnReplay").addEventListener("click", () => { Sound.start(); Sound.click(); openInfo(false); act.replay && act.replay(); });
    }
    if ($("btnShare")) {
      $("btnShare").innerHTML = ICON.share + "<span>Share</span>";
      $("btnShare").addEventListener("click", () => { Sound.start(); Sound.click(); shareWorld(); });
    }
    if ($("btnTalk")) $("btnTalk").innerHTML = ICON.talk;

    const claude = window.claude;
    if (claude && claude.use) {
      claude.use("sample").then(s => { if (s) { sample = s; $("ask").hidden = false; if (!panel.hidden) openPanel(true); } }).catch(() => {});
      claude.use("downloads").then(d => { if (d) { downloads = d; $("btnPhoto").hidden = false; } }).catch(() => {});
    } else {
      /* on an ordinary website a postcard is an ordinary download */
      downloads = { save: async ({ filename, data }) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(data); a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      } };
      $("btnPhoto").hidden = false;
    }
  }
  function update(dt) {
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $("toast").classList.remove("on"); }
  }

  function travelling(far, driving) {
    if (far && hinting) toast("");
    $("caption").classList.toggle("hush", driving);
    $("stage").classList.toggle("driving", driving);
  }

  function savePostcard() { if (downloads && _renderNow) postcard(_renderNow); }
  function resetLevel() { level = null; clearTimeout(capTimer); $("caption").classList.add("off"); }

  return {
    init, update, toast, travelling, setBar, setLevel, resetLevel, openPanel, openInfo, toggleMute, savePostcard, steer, dropStick, LEVELS,
    get panelOpen() { return !panel.hidden; },
    get infoOpen() { return !!(infoPanel && !infoPanel.hidden); },
    get canAsk() { return !!sample; },
  };
})();
