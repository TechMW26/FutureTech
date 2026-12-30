// Orchestrator page · loader. The one script a host page includes:
//
//   <div id="orchestrator-page"></div>
//   <script src="https://<where src/ is hosted>/orchestrator-page.js" defer></script>
//
// It finds its own folder from its URL, then loads, in order: promo.css,
// config.js, story.js and the promo.js module (which imports the visualizer,
// three.js, GSAP and the markup). Everything is loaded relative to this
// file, so src/ can be hosted anywhere as one folder.
(() => {
  "use strict";

  // Bump on every deploy that reuses the same folder, so browsers fetch the
  // new files (the ES modules promo.js imports are not versioned: deploy to a
  // new folder when they change, see HANDOFF.md).
  const VERSION = "13";

  const script = document.currentScript;
  if (!script || !script.src) {
    console.error("[orchestrator-page] load orchestrator-page.js with <script src=...>, not inline.");
    return;
  }
  const base = new URL(".", script.src).href;
  const url = (path) => `${base}${path}?v=${VERSION}`;
  const mountSelector = (window.ORCHESTRATOR_PAGE_CONFIG && window.ORCHESTRATOR_PAGE_CONFIG.mount) || "#orchestrator-page";

  // Paint the container dark at once, so the host page's background never
  // flashes before the stylesheet arrives. promo.css sets the same values.
  // The intro loader (Iteration 21) starts in the same moment.
  const paintEarly = () => {
    const root = document.querySelector(mountSelector);
    if (!root) return;
    Object.assign(root.style, { position: "fixed", inset: "0", background: "#181210" });
    startIntro(root);
  };

  // ---------------------------------------------------------- intro loader
  //
  // Iteration 21, "Grid assembles": on every fresh page load a small floor
  // grid (5×5 lines) draws out from the centre, the Orchestrator rises as a
  // wireframe and lights up the way the hero shows it on a heartbeat (Pink
  // 400 outline, soft pink faces; no glow or bloom). One cycle is 1.6s (floor 0–0.55s, rise 0.45–0.95s, light
  // 0.95–1.2s, hold); while the page is not ready the cube dims and lights
  // again. Drawn here, in the one script the host page includes, so it shows
  // before anything else loads (no extra requests; inline styles only, which
  // win over promo.css's isolation reset and host rules on canvas).
  //
  // The drawing uses the 3D Grid's own camera: FOV 30°, looking down 24°
  // from the same side as the hero, at the Orchestrator (3.4 × 1.65 × 3.4,
  // floor lines every 2 units). promo.js takes over through `root.opIntro`:
  // ready() resolves once a full cycle has played and the cube is lit; the
  // Grid then starts from this exact view (`view`) and eases out to the hero,
  // while leave() fades the canvas (300ms). A promo.js that does not know the
  // loader simply replaces the container's content, which stops it.
  const INTRO = {
    cycle: 1600,
    floor: [0, 550],
    rise: [450, 950],
    light: [950, 1200],
    elevation: (24 * Math.PI) / 180,
    fov: 30,
    target: [0, 0.7, 0],
    // World units from the target: the hero's camera distance × 1.25 (× 1.15
    // more on phones), so the cube reads small and the hand-over is a short,
    // steady camera move.
    distance: (mobile) => 48 * 1.25 * (mobile ? 1.15 : 1),
    reveal: 6.5, // floor radius at the end of the draw (world units)
    soft: 3,
  };
  function startIntro(root) {
    if (root.opIntro || !window.requestAnimationFrame) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      || new URLSearchParams(location.search).get("motion") === "reduce";
    const canvas = document.createElement("canvas");
    canvas.id = "op-intro";
    canvas.setAttribute("aria-hidden", "true");
    // Inline: nothing else has loaded yet, and inline styles win over both
    // promo.css's `all: revert` and host rules on canvas.
    canvas.style.cssText = "all:initial;position:absolute;inset:0;z-index:60;display:block;width:100%;height:100%;margin:0;padding:0;border:0;background:#181210;pointer-events:none;";
    root.append(canvas);
    const ctx = canvas.getContext("2d");
    const start = performance.now();
    const state = { wanted: null, relight: null, done: false, lit: 0, opacity: 1 };
    const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
    const inOut = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const span = (t, [a, b]) => (t - a) / (b - a);
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    // Brand tokens (the visualizer's PALETTE).
    const C = {
      taupe950: [24, 18, 16], taupe900: [43, 37, 35], taupe600: [105, 97, 87],
      taupe800: [58, 49, 44],
      pink900: [58, 21, 35], pink700: [122, 30, 66], pink600: [170, 30, 84], pink500: [225, 42, 113], pink400: [232, 90, 145],
    };
    let w = 0;
    let h = 0;
    let camera = null;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = root.clientWidth || window.innerWidth;
      h = root.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // The Grid's camera: from +x +z, `elevation` above the floor.
      const e = INTRO.elevation;
      const d = INTRO.distance(w < 768 && !(h <= 500 && w > h));
      const dir = [Math.cos(e) / Math.SQRT2, Math.sin(e), Math.cos(e) / Math.SQRT2];
      const t = INTRO.target;
      const eye = t.map((v, i) => v + dir[i] * d);
      const f = dir.map((v) => -v);
      const r = [-f[2], 0, f[0]]; // f × up, normalised below
      const rl = Math.hypot(r[0], r[2]);
      r[0] /= rl; r[2] /= rl;
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      camera = { eye, f, r, u, k: h / 2 / Math.tan((INTRO.fov * Math.PI) / 360), d };
    };
    const project = (x, y, z) => {
      const v = [x - camera.eye[0], y - camera.eye[1], z - camera.eye[2]];
      const zc = v[0] * camera.f[0] + v[1] * camera.f[1] + v[2] * camera.f[2];
      const xc = v[0] * camera.r[0] + v[2] * camera.r[2];
      const yc = v[0] * camera.u[0] + v[1] * camera.u[1] + v[2] * camera.u[2];
      return [w / 2 + (xc / zc) * camera.k, h / 2 - (yc / zc) * camera.k];
    };
    resize();
    window.addEventListener("resize", resize);

    // Floor: the Grid's 2-unit lines from -4 to 4 (Taupe 900 at 0.9, about
    // 1px), shown inside a radius that grows from the Orchestrator with a
    // soft edge, like the hero assembly.
    const drawFloor = (reveal) => {
      if (reveal <= 0) return;
      ctx.lineWidth = 1;
      ctx.lineCap = "butt";
      const steps = 16;
      for (let i = -2; i <= 2; i += 1) {
        for (const vertical of [false, true]) {
          for (let s = 0; s < steps; s += 1) {
            const a = -4 + (8 * s) / steps;
            const b = -4 + (8 * (s + 1)) / steps;
            const m = (a + b) / 2;
            const px = vertical ? i * 2 : m;
            const pz = vertical ? m : i * 2;
            const alpha = 0.9 * smooth((reveal - Math.hypot(px, pz)) / INTRO.soft);
            if (alpha <= 0.004) continue;
            const p = vertical ? project(i * 2, 0, a) : project(a, 0, i * 2);
            const q = vertical ? project(i * 2, 0, b) : project(b, 0, i * 2);
            ctx.strokeStyle = rgb(C.taupe900, alpha);
            ctx.beginPath();
            ctx.moveTo(p[0], p[1]);
            ctx.lineTo(q[0], q[1]);
            ctx.stroke();
          }
        }
      }
    };
    // The Orchestrator: rises out of the floor (height × rise), then lights
    // up with exactly the hero's look for it at a heartbeat's peak (the
    // visualizer's `promoGlow` 1), so the hand-over continues into the
    // heartbeat without a step. Like the 3D Grid, colours mix in linear
    // light: an idle outline (Taupe 600 at 0.32 over the floor, 1.4px, every
    // edge drawn, back ones too) turning Pink 400; faces at half opacity,
    // half the matte body (Taupe 800) and half the visited fade (Pink 500 →
    // 600 → 700 → 900 across the silhouette).
    const S = 1.7;
    const H = 1.65;
    const lin = (c) => c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
    const srgb = (c) => c.map((x) => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)));
    const mixLin = (a, b, t) => srgb(lin(a).map((v, i) => v + (lin(b)[i] - v) * t));
    const IDLE_EDGE = mixLin(C.taupe950, C.taupe600, 0.32);
    // One gradient stop: over the floor at half opacity, matte and fade 50/50.
    const face = (fade) => srgb(lin(C.taupe950).map((bg, i) => 0.5 * bg + 0.25 * lin(C.taupe800)[i] * 0.92 + 0.25 * lin(fade)[i]));
    const FACE = [[0, face(C.pink500)], [0.3, face(mixLin(C.pink500, C.pink600, 0.75))], [0.55, face(mixLin(C.pink600, C.pink700, 0.4))], [0.85, face(C.pink700)], [1, face(mixLin(C.pink700, C.pink900, 0.6))]];
    const drawCube = (rise, lit) => {
      if (rise <= 0) return;
      const top = H * (0.04 + 0.96 * rise);
      const corners = [[-S, -S], [S, -S], [S, S], [-S, S]];
      const b = corners.map(([x, z]) => project(x, 0, z));
      const t = corners.map(([x, z]) => project(x, top, z));
      const edges = [[b[0], b[1]], [b[1], b[2]], [b[2], b[3]], [b[3], b[0]], [b[0], t[0]], [b[1], t[1]], [b[2], t[2]], [b[3], t[3]], [t[0], t[1]], [t[1], t[2]], [t[2], t[3]], [t[3], t[0]]];
      if (lit > 0) {
        // Silhouette: b1 b2 b3 t3 t0 t1 (the six outer corners).
        const centre = project(0, 1.65 * 0.7 * (top / H), 0);
        const radius = 1.98 * camera.k / camera.d;
        const fill = ctx.createRadialGradient(centre[0], centre[1], 0, centre[0], centre[1], radius);
        for (const [at, c] of FACE) fill.addColorStop(at, rgb(c));
        ctx.globalAlpha = lit;
        ctx.fillStyle = fill;
        ctx.beginPath();
        [b[1], b[2], b[3], t[3], t[0], t[1]].forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = rgb(mixLin(IDLE_EDGE, C.pink400, lit), Math.min(1, rise * 1.6));
      ctx.lineWidth = 1.4;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const [p, q] of edges) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
      ctx.stroke();
    };

    // Lit level after the first cycle: dims to 0.3 and lights again every
    // cycle (ease-in-out), back at 1 on each cycle boundary.
    const loopLit = (t) => {
      const p = ((t - INTRO.cycle) % INTRO.cycle) / INTRO.cycle;
      return 1 - 0.7 * Math.sin(Math.PI * p) ** 2;
    };
    const frame = (now) => {
      if (state.done || !canvas.isConnected) return;
      const elapsed = now - start;
      // Reduced motion: the end state (floor drawn, cube lit), still.
      const t = reduced ? INTRO.cycle : elapsed;
      let lit;
      if (t < INTRO.cycle) lit = inOut(span(t, INTRO.light));
      else if (state.relight) {
        // Ready mid-loop: back to fully lit (250ms), then hand over.
        const k = Math.min(1, (now - state.relight.at) / 250);
        lit = state.relight.from + (1 - state.relight.from) * inOut(k);
        if (k >= 1 && state.relight.resolve) {
          const resolve = state.relight.resolve;
          state.relight.resolve = null;
          resolve();
        }
      } else lit = loopLit(t);
      if (state.wanted && !state.relight && elapsed >= (reduced ? 600 : INTRO.cycle)) {
        const resolve = state.wanted;
        state.wanted = null;
        state.relight = { at: now, from: lit, resolve };
        if (lit > 0.995 || reduced) {
          Object.assign(state.relight, { from: 1, resolve: null });
          resolve();
        }
      }
      ctx.clearRect(0, 0, w, h);
      drawFloor(INTRO.reveal * inOut(span(t, INTRO.floor)));
      drawCube(inOut(span(t, INTRO.rise)), lit);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    root.opIntro = {
      reduced,
      // The 3D Grid's pose at the hand-over (world units, degrees).
      view: () => ({ target: INTRO.target.slice(), distance: camera.d, elevation: INTRO.elevation, reveal: INTRO.reveal, soft: INTRO.soft }),
      // Resolves once a full cycle has played (0.6s under reduced motion)
      // and the cube is lit.
      ready: () => new Promise((resolve) => {
        if (state.done) resolve();
        else state.wanted = resolve;
      }),
      // Fades the canvas out, then removes it.
      leave: (ms = 300) => {
        const t0 = performance.now();
        const fade = (now) => {
          const k = Math.min(1, (now - t0) / ms);
          canvas.style.opacity = String(1 - (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
          if (k < 1) requestAnimationFrame(fade);
          else {
            state.done = true;
            window.removeEventListener("resize", resize);
            canvas.remove();
            delete root.opIntro;
          }
        };
        requestAnimationFrame(fade);
      },
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paintEarly, { once: true });
  else paintEarly();

  const head = document.head;
  // Fonts the first frame needs (the rest load from promo.css on demand).
  for (const file of ["STKBureauSans-Book.woff2", "STKBureauSans-Medium.woff2"]) {
    const link = document.createElement("link");
    Object.assign(link, { rel: "preload", as: "font", type: "font/woff2", crossOrigin: "anonymous", href: `${base}fonts/${file}` });
    head.append(link);
  }

  const stylesheet = () => new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url("promo.css");
    link.onload = resolve;
    link.onerror = () => reject(new Error("promo.css failed to load"));
    head.append(link);
  });
  const classic = (path) => new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = url(path);
    tag.async = false;
    tag.onload = resolve;
    tag.onerror = () => reject(new Error(`${path} failed to load`));
    head.append(tag);
  });
  const domReady = () => new Promise((resolve) => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", resolve, { once: true });
    else resolve();
  });

  Promise.all([stylesheet(), classic("config.js").then(() => classic("story.js")), domReady()])
    // promo.js reads CSS variables and measures the layout as it starts, so
    // it runs only once the stylesheet has applied.
    .then(() => import(url("promo.js")))
    .catch((error) => console.error("[orchestrator-page]", error));
})();
