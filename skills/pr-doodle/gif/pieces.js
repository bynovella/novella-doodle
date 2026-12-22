// pr-doodle GIF pieces: hand-drawn SVG characters/props + moves on a virtual clock.
// Everything is global so a scene file stays short. window.setTime(t) renders time t deterministically.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  // The stage size comes from render-gif.sh (W/H env vars); 1200×620 is the pr-doodle default.
  const W = window.STAGE_W || 1200, H = window.STAGE_H || 620;
  // The default look is a hand-drawn cream sketch with comic-book sound words (burst, sfx). THEME=comic (render-gif.sh /
  // render-comic.sh) is the colorful comic book: halftone paper, 4px ink with offset shadows, colored panels.
  const COMIC = window.STAGE_THEME === "comic";
  const INK = COMIC ? "#111" : "#222", GRAY = COMIC ? "#333" : "#666", PAPER = COMIC ? "#fff6d6" : "#fffdf6";
  const YEL = COMIC ? "#ffe066" : "#ffd54a", RED = COMIC ? "#e63946" : "#d32f2f", GRN = COMIC ? "#06a77d" : "#2e7d32", BLU = COMIC ? "#1d4ed8" : "#1565c0";
  // Comic panel fills, in reading order.
  const PANEL_FILLS = ["#4cc9f0", "#ff8fab", "#80ed99", "#ffb703", "#b8a1ff", "#ffffff"];
  const INK_FILTER = COMIC ? "url(#pop)" : "url(#w)";
  const STAMP_COLORS = { BEFORE: RED, AFTER: GRN, NEW: BLU };

  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const ink = (parent, extra = {}) =>
    el("g", { filter: INK_FILTER, fill: "none", stroke: INK, "stroke-width": COMIC ? 4 : 3, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra }, parent);
  const txt = (parent, x, y, s, size = 22, o = {}) => {
    const t = el("text", { x, y, "font-size": size, "text-anchor": o.anchor || "middle", "font-weight": o.weight || 400, fill: o.color || INK }, parent);
    t.textContent = s;
    return t;
  };
  const multiline = (t, s, size) => {
    t.textContent = "";
    String(s).split("\n").forEach((line, i) => {
      const sp = el("tspan", { x: t.getAttribute("x"), dy: i === 0 ? 0 : size * 1.2 }, t);
      sp.textContent = line;
    });
  };

  // ---------- easing ----------
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const ease = {
    linear: (p) => p,
    in: (p) => p * p * p,
    out: (p) => 1 - Math.pow(1 - p, 3),
    inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    back: (p) => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
  };

  // ---------- stage ----------
  document.documentElement.style.background = PAPER;
  document.body.style.cssText = `margin:0;background:${PAPER};width:${W}px;height:${H}px;overflow:hidden`;
  const style = document.createElement("style");
  // Comic body text is bold Arial; headlines and tags use the heavier .heavy class.
  style.textContent = COMIC ? 'text{font-family:Arial,Helvetica,sans-serif;font-weight:700}.heavy{font-family:"Arial Black",Arial,sans-serif}' : "text{font-family:Arial,Helvetica,sans-serif}";
  document.head.appendChild(style);
  const svg = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, style: `display:block;background:${PAPER}` }, document.body);
  const defs = el("defs", {}, svg);
  // The wobble filter gets a fixed region: its default is relative to the shape's box, which a vertical line has none of, so it vanished.
  defs.innerHTML = `<filter id="w" filterUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
<filter id="pop" filterUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000"><feDropShadow dx="4" dy="4" stdDeviation="0" flood-color="${INK}"/></filter>
<pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.7" fill="#f2c14e"/></pattern>
<pattern id="tone" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="5.5" cy="5.5" r="2" fill="rgba(0,0,0,.13)"/></pattern>
<filter id="gray"><feColorMatrix type="saturate" values="0"/></filter>
<marker id="a" markerWidth="12" markerHeight="12" refX="9" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1,1 L10,6 L1,11" fill="none" stroke="${INK}" stroke-width="2.5"/></marker>`;
  if (COMIC) el("rect", { width: W, height: H, fill: "url(#dots)" }, svg);
  const layer = el("g", {}, svg);

  const pieces = [];
  const actions = [];
  let clipSeq = 0;
  let T = 0;

  // A piece: root (clip, stage coords) > tg (transform) > inner (drawing). draw(s, t) updates dynamic parts.
  function piece(init, build, parent) {
    const root = el("g", {}, parent ? parent.inner : layer);
    const tg = el("g", {}, root);
    const inner = el("g", {}, tg);
    const p = { root, tg, inner, base: { x: 0, y: 0, scale: 1, rot: 0, opacity: 1, ...init }, s: null, draw: () => {} };
    p.draw = build(inner, p) || (() => {});
    pieces.push(p);
    return p;
  }

  function render(p) {
    const s = p.s;
    const sx = s.scale * s.sx, sy = s.scale * s.sy;
    p.tg.setAttribute("transform", `translate(${s.x + s.dx} ${s.y + s.dy}) rotate(${s.rot + s.drot}) scale(${sx} ${sy})`);
    p.root.setAttribute("opacity", clamp(s.opacity));
    p.root.style.display = s.opacity <= 0.001 ? "none" : "";
    p.tg.setAttribute("filter", s.gray > 0 ? "url(#gray)" : "");
    if (s.clip) {
      if (!p.clipRect) {
        const id = "c" + ++clipSeq;
        p.clipRect = el("rect", { y: -2000, height: 6000 }, el("clipPath", { id, clipPathUnits: "userSpaceOnUse" }, defs));
        p.clipId = id;
      }
      p.clipRect.setAttribute("x", s.clip[0]);
      p.clipRect.setAttribute("width", Math.max(0, s.clip[1] - s.clip[0]));
      p.root.setAttribute("clip-path", `url(#${p.clipId})`);
    } else p.root.removeAttribute("clip-path");
    p.draw(s, T);
  }

  function setTime(t) {
    T = t;
    for (const p of pieces) p.s = { ...JSON.parse(JSON.stringify(p.base)), dx: 0, dy: 0, drot: 0, sx: 1, sy: 1 };
    // A future entrance hides its piece only until the piece's first entrance has started.
    const entered = new Set();
    for (const a of actions) {
      if (t < a.start) { if (a.before && !entered.has(a.target)) a.before(); continue; }
      if (a.target) entered.add(a.target);
      const local = t - a.start;
      a.run(a.dur > 0 ? clamp(local / a.dur) : 1, local);
    }
    for (const p of pieces) render(p);
  }

  // at(seconds, ...moves): schedule moves. Moves at the same start run in the order given.
  function at(sec, ...moves) {
    for (const m of moves.flat()) actions.push({ ...m, start: sec });
    actions.sort((a, b) => a.start - b.start);
  }
  const length = (sec) => { window.SCENE_SECONDS = sec; };

  // ---------- moves (each returns {dur, run(p, local), before?}) ----------
  const tween = (pc, props, dur = 0.8, e = ease.inOut) => ({
    dur,
    run(p) { const k = e(p); for (const key in props) pc.s[key] = lerp(pc.s[key], props[key], k); },
  });
  const set = (pc, props) => ({ dur: 0, run() { Object.assign(pc.s, props); } });
  const moveTo = (pc, x, y, dur = 0.8, e = ease.inOut) => tween(pc, { x, y }, dur, e);
  const moveBy = (pc, dx, dy, dur = 0.8, e = ease.inOut) => ({ dur, run(p) { const k = e(p); pc.s.x += dx * k; pc.s.y += dy * k; } });
  const walkTo = (pc, x, y, dur = 1.2) => ({
    dur,
    run(p, local) { const k = ease.inOut(p); const fx = pc.s.x, fy = pc.s.y; pc.s.x = lerp(fx, x, k); pc.s.y = lerp(fy, y, k); if (p < 1) { pc.s.walk = local * 11; pc.s.dy -= Math.abs(Math.sin(local * 11)) * 5; } },
  });
  // An entrance fades to the opacity the scene has set by then; after an exit (or a piece created
  // transparent) that is 0, so it falls back to the base opacity, else fully shown.
  const shownOpacity = (pc) => (pc.s.opacity > 0.001 ? pc.s.opacity : pc.base.opacity > 0.001 ? pc.base.opacity : 1);
  const popIn = (pc, dur = 0.45) => ({ dur, target: pc, before() { pc.s.opacity = 0; }, run(p) { const k = ease.back(p); pc.s.sx *= k; pc.s.sy *= k; pc.s.opacity = shownOpacity(pc) * clamp(p * 3); } });
  const fadeIn = (pc, dur = 0.5) => ({ dur, target: pc, before() { pc.s.opacity = 0; }, run(p) { pc.s.opacity = shownOpacity(pc) * p; } });
  const fadeOut = (pc, dur = 0.5) => tween(pc, { opacity: 0 }, dur, ease.linear);
  const hide = (pc) => set(pc, { opacity: 0 });
  const sweepOut = (pc, dir = 1, dur = 0.7) => ({
    dur,
    run(p) { const k = ease.in(p); pc.s.x += dir * 900 * k; pc.s.y -= 80 * k; pc.s.rot += dir * 50 * k; pc.s.opacity *= 1 - clamp((p - 0.6) / 0.4); },
  });
  const ghostOut = (pc, dur = 1) => ({ dur, run(p) { const k = ease.out(p); pc.s.opacity *= lerp(1, 0.3, k); pc.s.dy -= 30 * k; pc.s.gray = k; } });
  const shake = (pc, dur = 0.5, amp = 10) => ({ dur, run(p, local) { if (p < 1) pc.s.dx += Math.sin(local * 55) * amp * (1 - p); } });
  const wiggle = (pc, dur = 0.6, deg = 12) => ({ dur, run(p, local) { if (p < 1) pc.s.drot += Math.sin(local * 32) * deg * (1 - p); } });
  const stamp = (pc, dur = 0.3) => ({
    dur: dur + 0.2,
    target: pc,
    before() { pc.s.opacity = 0; },
    run(p, local) {
      const q = clamp(local / dur), k = lerp(2.6, 1, ease.in(q));
      pc.s.sx *= k; pc.s.sy *= k; pc.s.opacity *= clamp(q * 2.5);
      if (q >= 1 && local < dur + 0.2) pc.s.dy += Math.sin((local - dur) * 70) * 4 * (1 - (local - dur) / 0.2);
    },
  });
  const swapText = (pc, text, dur = 0.35, key = "text") => ({
    dur,
    run(p) { if (p >= 0.5) pc.s[key] = text; if (p < 1) pc.s.sy *= Math.max(0.05, Math.abs(Math.cos(p * Math.PI))); },
  });
  const pose = (pc, name) => set(pc, { pose: name });
  const mood = (pc, name) => set(pc, { mood: name });
  const draw = (pc, dur = 0.6) => ({ dur, before() { pc.s.drawn = 0; }, run(p) { pc.s.drawn = ease.out(p); } });
  const slideInto = (pc, slot, dur = 0.7) => ({ dur, run(p) { const k = ease.back(p); const fx = pc.s.x, fy = pc.s.y; pc.s.x = lerp(fx, slot.x, k); pc.s.y = lerp(fy, slot.y, k); } });
  const setCell = (grid, r, c, text, dur = 0.5) => ({
    dur,
    run(p) { if (p >= 0.4) grid.s.cells[r][c] = text; grid.s.hl = p < 1 ? [r, c, Math.sin(p * Math.PI)] : null; },
  });
  // A copy, so a later setCell never writes back into the caller's array (state is rebuilt every frame).
  const setCells = (grid, cells) => ({ dur: 0, run() { grid.s.cells = JSON.parse(JSON.stringify(cells)); } });
  const ring = (bell, dur = 0.8) => ({ dur, run(p, local) { if (p < 1) { bell.s.drot += Math.sin(local * 40) * 18 * (1 - p); bell.s.ringing = 1; } } });
  // wipe(before, after): a hand-drawn line sweeps left→right; left of it shows `after`, right shows `before`.
  let wiper;
  const wipe = (before, after, dur = 1, x0 = 0, x1 = W) => {
    wiper ??= piece({ opacity: 0 }, (g) => { ink(g, { stroke: BLU, "stroke-width": 4 }).innerHTML = `<path d="M0 0 Q8 ${H * 0.24} -4 ${H / 2} Q6 ${H * 0.74} 0 ${H}" />`; });
    return {
      dur,
      before() { after.s.clip = [x0, x0]; },
      run(p) {
        const X = lerp(x0, x1, ease.inOut(p));
        before.s.clip = [X, 99999]; after.s.clip = [-99999, X];
        if (p < 1) { wiper.s.x = X; wiper.s.opacity = 1; }
        if (p >= 1) { before.s.opacity = 0; after.s.clip = null; }
      },
    };
  };

  // ---------- characters ----------
  const ARMS = {
    stand: "M0 -95 L-32 -60 M0 -95 L32 -60",
    point: "M0 -95 L-30 -60 M0 -95 L52 -104",
    cheer: "M0 -95 L-50 -138 M0 -95 L50 -138",
    shrug: "M0 -95 L-28 -92 L-44 -122 M0 -95 L28 -92 L44 -122",
    stop: "M0 -95 L-32 -60 M0 -95 L40 -110 L44 -135",
  };
  const MOUTH = { happy: "M-8 -133 Q0 -125 8 -133", sad: "M-8 -128 Q0 -135 8 -128", neutral: "M-7 -131 L7 -131", shock: "" };

  // Hats, glasses and hand props that tell people apart. Add your own domain's roles here.
  const LOOKS = {
    plain: () => {},
    laptop: (b) => {
      el("circle", { cx: -9, cy: -143, r: 7 }, b); el("circle", { cx: 9, cy: -143, r: 7 }, b); el("path", { d: "M-2 -143 L2 -143" }, b);
      el("rect", { x: 22, y: -62, width: 50, height: 32, rx: 3, fill: YEL }, b);
      el("rect", { x: 16, y: -30, width: 62, height: 6, rx: 2, fill: INK }, b);
      txt(b, 47, -39, "</>", 16, { weight: 700 });
    },
    headset: (b) => {
      el("path", { d: "M-25 -140 Q-26 -172 0 -172 Q26 -172 25 -140" }, b);
      el("rect", { x: -31, y: -150, width: 10, height: 20, rx: 3, fill: YEL }, b);
      el("rect", { x: 21, y: -150, width: 10, height: 20, rx: 3, fill: YEL }, b);
      el("path", { d: "M-26 -132 Q-24 -114 -8 -116" }, b);
    },
    briefcase: (b) => {
      el("path", { d: "M0 -116 L-7 -100 L0 -78 L7 -100 Z", fill: INK }, b);
      el("rect", { x: 22, y: -50, width: 40, height: 30, rx: 3, fill: YEL }, b);
      el("path", { d: "M34 -50 L34 -58 L50 -58 L50 -50" }, b);
    },
    phone: (b) => { el("rect", { x: 26, y: -72, width: 20, height: 34, rx: 4, fill: YEL }, b); },
  };

  // person({x,y,role,look,pose,mood,facing}) origin = feet. role: the tag under the feet ("" for none).
  // look: plain|laptop|headset|briefcase|phone. pose: stand|point|cheer|shrug|stop. mood: happy|sad|neutral|shock.
  function person(o = {}) {
    return piece({ role: "", look: "plain", pose: "stand", mood: "neutral", walk: 0, facing: 1, ...o }, (g, p) => {
      const body = ink(g);
      el("circle", { cx: 0, cy: -140, r: 22, fill: "#fff" }, body);
      el("path", { d: "M0 -118 L0 -40" }, body);
      const arms = el("path", {}, body), legs = el("path", {}, body);
      const look = el("g", {}, body);
      (LOOKS[p.base.look] || LOOKS.plain)(look);
      const face = el("g", { stroke: INK, "stroke-width": 2.5, fill: "none", "stroke-linecap": "round" }, g);
      el("circle", { cx: -8, cy: -143, r: 2.2, fill: INK, stroke: "none" }, face);
      el("circle", { cx: 8, cy: -143, r: 2.2, fill: INK, stroke: "none" }, face);
      const mouth = el("path", {}, face);
      const o2 = el("circle", { cx: 0, cy: -130, r: 4 }, face);
      let label;
      if (p.base.role) {
        label = el("g", {}, g);
        const box = el("rect", { y: 24, height: 34, rx: 8, fill: PAPER, stroke: INK, "stroke-width": 2.5, filter: INK_FILTER }, label);
        const w = txt(label, 0, 48, p.base.role, 21, { weight: 700 }).getComputedTextLength() + 28;
        box.setAttribute("x", -w / 2); box.setAttribute("width", w);
      }
      return (s) => {
        arms.setAttribute("d", ARMS[s.pose] || ARMS.stand);
        const a = Math.sin(s.walk) * 22;
        legs.setAttribute("d", `M0 -40 L${-20 + a} 10 M0 -40 L${20 - a} 10`);
        mouth.setAttribute("d", MOUTH[s.mood] ?? MOUTH.neutral);
        o2.style.display = s.mood === "shock" ? "" : "none";
        g.setAttribute("transform", `scale(${s.facing} 1)`);
        if (label) label.setAttribute("transform", `scale(${s.facing} 1)`);
      };
    });
  }
  const developer = (o = {}) => person({ role: "developer", look: "laptop", ...o });
  const user = (o = {}) => person({ role: "user", look: "phone", ...o });

  // car({x,y,power}) a see-through car facing right, origin = ground center, ~600 wide.
  // power "gas": engine under the hood. "electric": battery in the floor, a dashed outline where the engine was.
  function car(o = {}) {
    return piece({ power: "gas", ...o }, (g, p) => {
      const b = ink(g);
      el("path", { d: "M-300 -50 L-300 -140 Q-298 -165 -270 -168 L-190 -172 L-120 -250 Q-112 -258 -98 -258 L50 -258 Q64 -258 74 -248 L140 -172 L270 -162 Q300 -156 302 -120 L302 -50 Q302 -38 290 -38 L-288 -38 Q-300 -38 -300 -50 Z", fill: "#fff" }, b);
      el("path", { d: "M-160 -174 L-106 -238 L-30 -238 L-30 -174 Z M-10 -174 L-10 -238 L48 -238 L110 -174 Z M-20 -172 L-20 -84 M4 -150 L28 -150", "stroke-width": 2.5 }, b);
      for (const x of [-190, 190]) { el("circle", { cx: x, cy: -36, r: 40, fill: INK }, b); el("circle", { cx: x, cy: -36, r: 18, fill: "#fff" }, b); }
      if (p.base.power === "electric") {
        el("rect", { x: -138, y: -78, width: 276, height: 32, rx: 5, fill: YEL }, b);
        el("path", { d: "M-83 -78 L-83 -46 M-28 -78 L-28 -46 M28 -78 L28 -46 M83 -78 L83 -46", "stroke-width": 2 }, b);
        el("rect", { x: 172, y: -144, width: 92, height: 56, rx: 4, stroke: RED, "stroke-dasharray": "8 7" }, b);
      } else {
        el("rect", { x: 172, y: -132, width: 92, height: 46, rx: 4, fill: YEL }, b);
        el("path", { d: "M184 -132 L184 -148 L204 -148 L204 -132 M208 -132 L208 -148 L228 -148 L228 -132 M232 -132 L232 -148 L252 -148 L252 -132 M264 -110 L280 -110" }, b);
      }
    });
  }

  // envelope({x,y,label,open}) centered; label written on the front.
  function envelope(o = {}) {
    return piece({ label: "", open: 0, ...o }, (g) => {
      const b = ink(g);
      el("rect", { x: -60, y: -40, width: 120, height: 80, rx: 4, fill: "#fff" }, b);
      const flap = el("path", { fill: "#fff" }, b);
      el("path", { d: "M-60 40 L-12 2 M60 40 L12 2", "stroke-width": 2 }, b);
      el("rect", { x: 34, y: -32, width: 18, height: 20, fill: YEL, "stroke-width": 2 }, b);
      const t = txt(g, 0, 66, "", 19, { color: GRAY });
      return (s) => {
        flap.setAttribute("d", s.open ? `M-60 -40 L0 ${-40 - 40 * s.open} L60 -40` : "M-60 -40 L0 8 L60 -40");
        t.textContent = s.label;
      };
    });
  }

  // doc({x,y,title,price,lines}) a document card, centered, 150×190.
  function doc(o = {}) {
    return piece({ title: "DOC", price: "", lines: 3, ...o }, (g) => {
      const b = ink(g);
      el("path", { d: "M-75 -95 L50 -95 L75 -70 L75 95 L-75 95 Z", fill: "#fff" }, b);
      el("path", { d: "M50 -95 L50 -70 L75 -70", "stroke-width": 2 }, b);
      const lines = el("path", { "stroke-width": 2, stroke: GRAY }, b);
      const title = txt(g, 0, -58, "", 22, { weight: 700 });
      const price = txt(g, 0, 70, "", 30, { weight: 700 });
      return (s) => {
        title.textContent = s.title; price.textContent = s.price;
        let d = ""; for (let i = 0; i < s.lines; i++) { const y = -30 + i * 22; d += `M-55 ${y} Q0 ${y - 4} ${i % 2 ? 30 : 55} ${y} `; }
        lines.setAttribute("d", d);
      };
    });
  }

  // building({x,y,name}) a columned building (a bank, a vendor, an outside system), origin = ground center.
  function building(o = {}) {
    return piece({ name: "vendor", ...o }, (g) => {
      const b = ink(g);
      el("path", { d: "M-85 -150 L0 -200 L85 -150 Z", fill: YEL }, b);
      el("rect", { x: -80, y: -150, width: 160, height: 18, fill: "#fff" }, b);
      el("path", { d: "M-60 -132 L-60 -18 M-20 -132 L-20 -18 M20 -132 L20 -18 M60 -132 L60 -18" }, b);
      el("rect", { x: -90, y: -18, width: 180, height: 18, fill: "#fff" }, b);
      const t = txt(g, 0, 32, "", 21, { weight: 700 });
      return (s) => { t.textContent = s.name; };
    });
  }

  // robot({x,y,mood,arms,badge}) origin = feet. mood: happy|grumpy|neutral. arms: down|stop|up.
  function robot(o = {}) {
    return piece({ mood: "neutral", arms: "down", badge: "", ...o }, (g) => {
      const b = ink(g);
      el("path", { d: "M0 -170 L0 -190" }, b);
      const bulb = el("circle", { cx: 0, cy: -195, r: 6, fill: YEL }, b);
      el("rect", { x: -40, y: -170, width: 80, height: 62, rx: 8, fill: "#fff" }, b);
      el("rect", { x: -32, y: -102, width: 64, height: 72, rx: 6, fill: "#fff" }, b);
      el("path", { d: "M-14 -30 L-14 0 M14 -30 L14 0 M-24 0 L-6 0 M6 0 L24 0" }, b);
      const arms = el("path", {}, b);
      const eyes = el("g", {}, b), mouth = el("path", {}, b);
      const badge = txt(g, 0, -60, "", 13, { weight: 700 });
      return (s, t) => {
        bulb.setAttribute("fill", Math.floor(t * 2) % 2 ? YEL : "#fff");
        eyes.innerHTML = s.mood === "grumpy"
          ? `<path d="M-24 -150 L-8 -142 M24 -150 L8 -142"/><circle cx="-14" cy="-136" r="4" fill="${INK}"/><circle cx="14" cy="-136" r="4" fill="${INK}"/>`
          : `<circle cx="-14" cy="-142" r="5" fill="${INK}"/><circle cx="14" cy="-142" r="5" fill="${INK}"/>`;
        mouth.setAttribute("d", s.mood === "happy" ? "M-16 -124 Q0 -110 16 -124" : s.mood === "grumpy" ? "M-16 -116 Q0 -128 16 -116" : "M-14 -120 L14 -120");
        arms.setAttribute("d", { down: "M-32 -90 L-50 -50 M32 -90 L50 -50", stop: "M-32 -90 L-50 -50 M32 -90 L62 -110 L62 -140 M54 -140 L70 -140", up: "M-32 -90 L-56 -130 M32 -90 L56 -130" }[s.arms]);
        badge.textContent = s.badge;
      };
    });
  }

  // ghost({x,y,label}) floats on its own (bobs with time). Centered.
  function ghost(o = {}) {
    return piece({ label: "", ...o }, (g) => {
      const body = ink(g, { "stroke-width": 2.5, "stroke-dasharray": "7 5" });
      el("path", { d: "M-30 30 L-30 -10 Q-30 -45 0 -45 Q30 -45 30 -10 L30 30 Q22 22 15 30 Q8 38 0 30 Q-8 22 -15 30 Q-22 38 -30 30 Z", fill: "#fff" }, body);
      el("ellipse", { cx: -10, cy: -14, rx: 4, ry: 6, fill: INK, stroke: "none" }, g);
      el("ellipse", { cx: 10, cy: -14, rx: 4, ry: 6, fill: INK, stroke: "none" }, g);
      el("ellipse", { cx: 0, cy: 6, rx: 5, ry: 6, fill: "none", stroke: INK, "stroke-width": 2 }, g);
      const t = txt(g, 0, 60, "", 16, { color: GRAY, weight: 700 });
      return (s, time) => { g.setAttribute("transform", `translate(0 ${Math.sin(time * 5) * 5})`); t.textContent = s.label; };
    });
  }

  // ---------- props ----------
  // grid({x,y,cells:[[..]], colW:140, rowH:44, header:true}) top-left origin. Animate with setCell().
  function grid(o = {}) {
    return piece({ cells: [["", ""]], colW: 140, rowH: 44, header: true, hl: null, ...o }, (g) => {
      const hl = el("rect", { fill: YEL, stroke: "none" }, g);
      const lines = ink(g, { "stroke-width": 2.5 });
      const path = el("path", {}, lines);
      const texts = el("g", {}, g);
      return (s) => {
        const R = s.cells.length, C = s.cells[0].length, w = s.colW, h = s.rowH;
        let d = `M0 0 L${C * w} 0 L${C * w} ${R * h} L0 ${R * h} Z`;
        for (let r = 1; r < R; r++) d += ` M0 ${r * h} L${C * w} ${r * h}`;
        for (let c = 1; c < C; c++) d += ` M${c * w} 0 L${c * w} ${R * h}`;
        path.setAttribute("d", d);
        texts.textContent = "";
        s.cells.forEach((row, r) => row.forEach((v, c) => txt(texts, c * w + w / 2, r * h + h / 2 + 7, v, 19, { weight: s.header && r === 0 ? 700 : 400 })));
        if (s.hl) { hl.setAttribute("x", s.hl[1] * w + 3); hl.setAttribute("y", s.hl[0] * h + 3); hl.setAttribute("width", w - 6); hl.setAttribute("height", h - 6); hl.setAttribute("opacity", s.hl[2]); }
        else hl.setAttribute("opacity", 0);
      };
    });
  }

  // shelf({x,y,slots:3,slotW:170,slotH:200,label}) origin = shelf plank left. shelf.slot(i) → {x,y} center of slot i (stage coords).
  function shelf(o = {}) {
    const p = piece({ slots: 3, slotW: 170, slotH: 200, label: "", ...o }, (g) => {
      const b = ink(g);
      const s0 = { slots: 3, slotW: 170, slotH: 200, ...o };
      el("path", { d: `M-10 0 L${s0.slots * s0.slotW + 10} 0 M0 0 L0 20 M${s0.slots * s0.slotW} 0 L${s0.slots * s0.slotW} 20`, "stroke-width": 4 }, b);
      for (let i = 0; i < s0.slots; i++) el("rect", { x: i * s0.slotW + 10, y: -s0.slotH - 6, width: s0.slotW - 20, height: s0.slotH, rx: 6, "stroke-dasharray": "8 7", stroke: GRAY, "stroke-width": 2 }, b);
      const t = txt(g, (s0.slots * s0.slotW) / 2, 48, "", 20, { color: GRAY });
      return (s) => { t.textContent = s.label; };
    });
    p.slot = (i) => ({ x: p.base.x + (i * p.base.slotW + p.base.slotW / 2) * p.base.scale, y: p.base.y - (p.base.slotH / 2 + 6) * p.base.scale });
    return p;
  }

  // bell({x,y}) warning bell; ring(bell) swings it with sound lines.
  function bell(o = {}) {
    return piece({ ringing: 0, ...o }, (g) => {
      const b = ink(g);
      el("path", { d: "M-34 20 Q-30 -40 0 -42 Q30 -40 34 20 L42 28 L-42 28 Z", fill: YEL }, b);
      el("circle", { cx: 0, cy: 36, r: 7, fill: "#fff" }, b);
      el("path", { d: "M0 -42 L0 -52" }, b);
      const lines = ink(g, { "stroke-width": 2.5 });
      lines.innerHTML = `<path d="M-52 -30 L-66 -40 M-56 0 L-74 0 M52 -30 L66 -40 M56 0 L74 0"/>`;
      return (s) => { lines.style.display = s.ringing ? "" : "none"; };
    });
  }

  // badge({x,y,n}) red alert circle with a count. swapText(badge, "3", .3, "n").
  function badge(o = {}) {
    return piece({ n: "!", ...o }, (g) => {
      el("circle", { cx: 0, cy: 0, r: 20, fill: RED, stroke: INK, "stroke-width": 2.5, filter: INK_FILTER }, g);
      const t = txt(g, 0, 8, "", 22, { weight: 700, color: "#fff" });
      return (s) => { t.textContent = s.n; };
    });
  }

  // inbox({x,y,label,count}) a tray; origin = tray bottom center. inbox.slot() → where a letter lands.
  function inbox(o = {}) {
    const p = piece({ label: "INBOX", count: "", ...o }, (g) => {
      const b = ink(g);
      el("path", { d: "M-100 -60 L-80 0 L80 0 L100 -60", fill: "#fff" }, b);
      el("path", { d: "M-80 -20 L-40 -20 L-30 -35 L30 -35 L40 -20 L80 -20", "stroke-width": 2 }, b);
      const t = txt(g, 0, 32, "", 20, { weight: 700 });
      const c = txt(g, 0, -45, "", 18, { color: GRAY });
      return (s) => { t.textContent = s.label; c.textContent = s.count; };
    });
    p.slot = () => ({ x: p.base.x, y: p.base.y - 40 * p.base.scale });
    return p;
  }

  // mark({x,y,kind:"x"|"check",size}) big red X or green check. Animate with draw() or popIn().
  function mark(o = {}) {
    return piece({ kind: "x", size: 70, drawn: 1, ...o }, (g, p) => {
      const b = ink(g, { "stroke-width": 9, stroke: p.base.kind === "x" ? RED : GRN });
      const r = p.base.size;
      const d = p.base.kind === "x" ? [`M${-r} ${-r} L${r} ${r}`, `M${r} ${-r} L${-r} ${r}`] : [`M${-r} 0 L${-r * 0.3} ${r * 0.7} L${r} ${-r * 0.8}`];
      const paths = d.map((dd) => el("path", { d: dd, pathLength: 1, "stroke-dasharray": 1 }, b));
      return (s) => paths.forEach((pa, i) => { const n = paths.length, q = clamp(s.drawn * n - i); pa.setAttribute("stroke-dashoffset", 1 - q); });
    });
  }

  // bubble({x,y,text,w,tail:"left"|"right"|"down"}) speech bubble centered on x,y; "\n" for lines; tail points to the speaker.
  function bubble(o = {}) {
    return piece({ text: "", w: 220, h: 0, tail: "down", ...o }, (g) => {
      const b = ink(g, { "stroke-width": 2.5 });
      const shape = el("path", { fill: "#fff" }, b);
      const t = txt(g, 0, 0, "", 21);
      return (s) => {
        const n = String(s.text).split("\n").length, w = s.w, h = s.h || 26 * n + 24, x = -w / 2, y = -h / 2;
        const tail = { down: `L-4 ${h / 2} L-24 ${h / 2 + 30} L-26 ${h / 2}`, left: "", right: "" }[s.tail];
        let d = `M${x + 14} ${y} L${-x - 14} ${y} Q${-x} ${y} ${-x} ${y + 14} L${-x} ${-y - 14} Q${-x} ${-y} ${-x - 14} ${-y} ${tail} L${x + 14} ${-y} Q${x} ${-y} ${x} ${-y - 14} L${x} ${y + 14} Q${x} ${y} ${x + 14} ${y} Z`;
        if (s.tail === "left") d = `M${x + 14} ${y} L${-x - 14} ${y} Q${-x} ${y} ${-x} ${y + 14} L${-x} ${-y - 14} Q${-x} ${-y} ${-x - 14} ${-y} L${x + 14} ${-y} Q${x} ${-y} ${x} ${-y - 14} L${x} 8 L${x - 30} 16 L${x} -6 L${x} ${y + 14} Q${x} ${y} ${x + 14} ${y} Z`;
        if (s.tail === "right") d = `M${x + 14} ${y} L${-x - 14} ${y} Q${-x} ${y} ${-x} ${y + 14} L${-x} -6 L${-x + 30} 16 L${-x} 8 L${-x} ${-y - 14} Q${-x} ${-y} ${-x - 14} ${-y} L${x + 14} ${-y} Q${x} ${-y} ${x} ${-y - 14} L${x} ${y + 14} Q${x} ${y} ${x + 14} ${y} Z`;
        shape.setAttribute("d", d);
        t.setAttribute("y", -(n - 1) * 13 + 7);
        multiline(t, s.text, 21);
      };
    });
  }

  // arrow({from:[x,y],to:[x,y],bend:-40,label}) curved hand-drawn arrow in stage coords. Animate with draw().
  function arrow(o = {}) {
    return piece({ from: [0, 0], to: [100, 0], bend: -40, label: "", drawn: 1, ...o }, (g, p) => {
      const b = ink(g);
      const [x1, y1] = p.base.from, [x2, y2] = p.base.to, mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + p.base.bend;
      const path = el("path", { d: `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`, pathLength: 1, "stroke-dasharray": 1 }, b);
      const t = txt(g, mx, my + (p.base.bend < 0 ? 4 : 30), p.base.label, 19, { color: GRAY });
      return (s) => {
        path.setAttribute("stroke-dashoffset", 1 - s.drawn);
        if (s.drawn >= 0.98) path.setAttribute("marker-end", "url(#a)"); else path.removeAttribute("marker-end");
        t.setAttribute("opacity", s.drawn >= 0.98 ? 1 : 0);
      };
    });
  }

  // tag({x,y,text,color}) rounded label tag centered on x,y; sizes itself to the text.
  function tag(o = {}) {
    return piece({ text: "", color: INK, ...o }, (g) => {
      const r = el("rect", { height: 34, y: -17, rx: 8, fill: PAPER, "stroke-width": 2.5, filter: INK_FILTER }, g);
      const t = txt(g, 0, 7, "", 20, { weight: 700 });
      if (COMIC) t.setAttribute("class", "heavy");
      // Yellow text vanishes on cream paper, so a yellow tag is a yellow chip with ink text instead.
      return (s) => {
        const yellow = s.color === "yellow" || s.color === YEL;
        const ink = yellow ? INK : s.color;
        t.textContent = s.text; t.setAttribute("fill", ink);
        r.setAttribute("stroke", ink); r.setAttribute("fill", yellow ? YEL : PAPER);
        const w = t.getComputedTextLength() + 28; r.setAttribute("x", -w / 2); r.setAttribute("width", w);
      };
    });
  }

  // stampLabel({x,y,text:"BEFORE"|"AFTER"|"NEW"|any,color,tilt}) rubber stamp; animate with stamp().
  function stampLabel(o = {}) {
    return piece({ text: "NEW", tilt: -6, ...o }, (g, p) => {
      const color = p.base.color || STAMP_COLORS[p.base.text] || RED;
      const r = el("rect", { y: -24, height: 48, rx: 6, fill: PAPER, stroke: color, "stroke-width": 4, filter: INK_FILTER }, g);
      const t = txt(g, 0, 11, "", 30, { weight: 700, color });
      t.setAttribute("letter-spacing", 3);
      return (s) => { t.textContent = s.text; g.setAttribute("transform", `rotate(${s.tilt})`); const w = t.getComputedTextLength() + 30; r.setAttribute("x", -w / 2); r.setAttribute("width", w); };
    });
  }

  // text({x,y,text,size,weight,color,anchor}) plain printed caption; "\n" for lines. swapText() works.
  function text(o = {}) {
    return piece({ text: "", size: 24, weight: 400, color: INK, anchor: "middle", ...o }, (g, p) => {
      const t = txt(g, 0, 0, "", p.base.size, { weight: p.base.weight, color: p.base.color, anchor: p.base.anchor });
      return (s) => multiline(t, s.text, s.size);
    });
  }
  // Conventional-commit text ("feat(scope): subject") gets a colored type and scope; anything else stays ink.
  function commitHeadline(t, headline) {
    t.textContent = "";
    const m = /^(feat|fix|docs|refactor|perf|chore|style|test|ci|build|revert)(\(([^)]+)\))?(!?:\s*)(.*)$/.exec(headline);
    const parts = m ? [[m[1], RED], ...(m[2] ? [["(", INK], [m[3], COMIC ? "#1d3557" : BLU], [")", INK]] : []), [m[4] + m[5], INK]] : [[headline, INK]];
    for (const [str, fill] of parts) { const sp = el("tspan", { fill }, t); sp.textContent = str; }
  }
  function fitText(t, maxWidth, size, min) {
    t.setAttribute("font-size", size);
    while (t.getComputedTextLength() > maxWidth && size > min) t.setAttribute("font-size", --size);
  }
  // title(str): sketch → bold printed line; comic → a red masthead banner with yellow outlined lettering.
  const title = (s, o = {}) => {
    if (!COMIC) return piece({ text: s, x: W / 2, y: 62, size: 40, ...o }, (g) => {
      const t = txt(g, 0, 0, "", o.size ?? 40, { weight: 700 });
      return (st) => { commitHeadline(t, st.text); fitText(t, W - 60, st.size, 14); };
    });
    const y = o.y ?? 62, size = o.size ?? 40;
    return piece({ text: s, x: W / 2, y, size }, (g) => {
      const bar = el("rect", { x: -(W / 2 - 20), y: -size * 0.95, width: W - 40, height: size * 1.55, fill: RED, stroke: INK, "stroke-width": 5, filter: INK_FILTER, transform: "rotate(-0.5)" }, g);
      const t = txt(g, 0, size * 0.32, "", size, { color: YEL });
      t.setAttribute("style", `font-family:Impact,"Arial Black",sans-serif;letter-spacing:1.5px;paint-order:stroke;stroke:${INK};stroke-width:${size / 9}px`);
      // Shrink long titles to fit the banner (outline and side padding included) instead of clipping at the canvas.
      return (st) => {
        t.textContent = String(st.text).toUpperCase();
        let fs = st.size;
        const fit = () => { t.setAttribute("font-size", fs); t.style.strokeWidth = `${fs / 9}px`; };
        fit();
        while (t.getComputedTextLength() + fs / 4.5 > W - 100 && fs > 14) { fs--; fit(); }
        bar.setAttribute("height", st.size * 1.55);
      };
    });
  };

  // burst({x,y,text,color,size}) starburst with a word in it ("NEW!", "BOOM"); centered. Works in both themes.
  function burst(o = {}) {
    return piece({ text: "NEW!", color: YEL, size: 50, rot: -10, ...o }, (g, p) => {
      const r = p.base.size, pts = [];
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, k = i % 2 ? 0.55 : 1; pts.push(`${(Math.cos(a) * r * k).toFixed(1)},${(Math.sin(a) * r * k).toFixed(1)}`); }
      el("polygon", { points: pts.join(" "), fill: p.base.color, stroke: INK, "stroke-width": COMIC ? 4 : 3, filter: INK_FILTER }, g);
      const t = txt(g, 0, r * 0.18, "", r * 0.44, { color: RED, weight: 700 });
      t.setAttribute("style", 'font-family:Impact,"Arial Black",sans-serif');
      return (s) => { t.textContent = s.text; };
    });
  }

  // sfx({x,y,text,size,color}) a comic sound effect ("ZIP!", "BAM!"): tilted outlined lettering, centered.
  function sfx(o = {}) {
    return piece({ text: "BAM!", size: 30, color: COMIC ? "#fff" : YEL, rot: 10, ...o }, (g, p) => {
      const t = txt(g, 0, p.base.size * 0.35, "", p.base.size, { color: p.base.color });
      t.setAttribute("style", `font-family:Impact,"Arial Black",sans-serif;paint-order:stroke;stroke:${INK};stroke-width:${p.base.size / 10}px`);
      return (s) => { t.textContent = s.text; };
    });
  }

  // broom({x,y}) origin = bristle bottom center; pair with moveBy + wiggle to sweep.
  function broom(o = {}) {
    return piece(o, (g) => {
      const b = ink(g);
      el("path", { d: "M0 -40 L40 -190", "stroke-width": 5 }, b);
      el("path", { d: "M-34 0 L-14 -44 L18 -36 L30 6 Z", fill: YEL }, b);
      el("path", { d: "M-22 2 L-6 -38 M-6 4 L4 -38 M10 4 L14 -36", "stroke-width": 2 }, b);
    });
  }

  // panel({x,y,w,h,headline,foot,lit}) a newspaper panel, top-left origin: wobbly frame, bold headline on top,
  // small gray footer line (PR numbers · who). lit 0..1 rings it in yellow: tween(p, {lit: 1}) while its beat plays.
  // Comic panels get the next fill from PANEL_FILLS (or `fill`), a halftone tone, a yellow caption box for the
  // headline and a white footer box. In both themes a "feat(scope): subject" headline colors its type and scope.
  let panelSeq = 0;
  function comicPanel(g, p) {
    const { w, h } = p.base, fill = p.base.fill || PANEL_FILLS[panelSeq++ % PANEL_FILLS.length];
    const glow = el("rect", { x: -9, y: -9, width: w + 18, height: h + 18, fill: "none", stroke: RED, "stroke-width": 10 }, g);
    el("rect", { x: 7, y: 7, width: w, height: h, fill: INK }, g);
    el("rect", { x: 0, y: 0, width: w, height: h, fill }, g);
    el("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#tone)" }, g);
    el("rect", { x: 0, y: 0, width: w, height: h, fill: "none", stroke: INK, "stroke-width": 5 }, g);
    const capBox = el("rect", { x: -2, y: -2, height: 40, fill: YEL, stroke: INK, "stroke-width": 5 }, g);
    const head = txt(g, 12, 26, "", 19, { anchor: "start" });
    head.setAttribute("class", "heavy");
    // A bare number (a comic strip's panel number) is a black badge in the top-right corner; other text is a white footer box.
    const footBox = el("rect", { x: 10, y: h - 34, width: w - 20, height: 24, fill: "#fff", stroke: INK, "stroke-width": 3 }, g);
    const foot = txt(g, w / 2, h - 17, "", 13, { weight: 700 });
    foot.setAttribute("style", "font-family:Arial,Helvetica,sans-serif");
    const numBadge = el("circle", { cx: w - 24, cy: 24, r: 16, fill: INK }, g);
    const num = txt(g, w - 24, 30, "", 17, { color: "#fff" });
    return (s) => {
      glow.setAttribute("opacity", clamp(s.lit));
      commitHeadline(head, s.headline);
      fitText(head, w - 40, 19, 12);
      capBox.setAttribute("width", head.getComputedTextLength() + 26);
      capBox.style.display = head.style.display = s.headline ? "" : "none";
      const isNum = /^\d+$/.test(String(s.foot));
      foot.textContent = isNum ? "" : s.foot;
      num.textContent = isNum ? s.foot : "";
      footBox.style.display = foot.style.display = s.foot && !isNum ? "" : "none";
      numBadge.style.display = num.style.display = isNum ? "" : "none";
    };
  }
  function panel(o = {}) {
    return piece({ w: 420, h: 280, headline: "", foot: "", lit: 0, ...o }, (g, p) => {
      if (COMIC) return comicPanel(g, p);
      const { w, h } = p.base;
      const glow = el("rect", { x: -4, y: -4, width: w + 8, height: h + 8, rx: 14, fill: "none", stroke: YEL, "stroke-width": 12, filter: INK_FILTER }, g);
      ink(g, { "stroke-width": 3 }).innerHTML = `<rect x="0" y="0" width="${w}" height="${h}" rx="10" fill="${PAPER}"/>`;
      const head = txt(g, w / 2, 36, "", 25, { weight: 700 });
      const foot = txt(g, w / 2, h - 14, "", 16, { color: GRAY });
      return (s) => { glow.setAttribute("opacity", clamp(s.lit)); commitHeadline(head, s.headline); fitText(head, w - 30, 25, 12); foot.textContent = s.foot; };
    });
  }

  // group([pieces], {x,y}) moves pieces into one unit (their coords become relative to the group). Good for wipe().
  function group(children = [], o = {}) {
    const p = piece(o, () => {});
    for (const c of children) p.inner.appendChild(c.root);
    return p;
  }

  Object.assign(window, {
    W, H, ease, at, length, setTime,
    person, developer, user, car, envelope, doc, building, robot, ghost,
    grid, shelf, bell, badge, inbox, mark, bubble, arrow, tag, stampLabel, text, title, burst, sfx, broom, panel, group,
    tween, set, moveTo, moveBy, walkTo, popIn, fadeIn, fadeOut, hide, sweepOut, ghostOut, shake, wiggle, stamp, swapText, pose, mood, draw, slideInto, setCell, setCells, ring, wipe,
  });
})();
