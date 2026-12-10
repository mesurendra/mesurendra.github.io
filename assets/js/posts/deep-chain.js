// The smallest deep network: one neuron per layer, x -> h1 -> ... -> y_hat.
//   <div class="pw" data-pw="deep-chain"></div>
// Two views: neurons (like Figure 1) and a micrograd-style computation graph where
// every value shows "data | grad" (like Figure 2).
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const X = 1.0;
  const Y = 0.2;
  const W0 = [0.9, 1.1, 0.8, 1.2, 0.9, 1.0];
  const ACTS = {
    sigmoid: { label: "sigmoid", sym: "σ", f: (z) => 1 / (1 + Math.exp(-z)), d: (z, a) => a * (1 - a), alpha: 3, note: "f′(z) is at most 0.25" },
    tanh: { label: "tanh", sym: "tanh", f: Math.tanh, d: (z, a) => 1 - a * a, alpha: 0.5, note: "f′(z) is at most 1" },
    relu: { label: "ReLU", sym: "ReLU", f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : 0), alpha: 0.1, note: "f′(z) is exactly 1 when z > 0" },
  };
  const SUBS = "₀₁₂₃₄₅₆₇₈₉";
  const sub = (n) => String(n).replace(/\d/g, (c) => SUBS[c]);
  const f3 = (x) => (Math.abs(x) < 0.001 && x !== 0 ? x.toExponential(1) : x.toFixed(3));

  function svgEl(tag, attrs = {}, parent) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }

  function compute(w, act) {
    const A = ACTS[act];
    const L = w.length;
    const z = [];
    const a = [X];
    for (let l = 0; l < L; l++) {
      z[l] = w[l] * a[l];
      a[l + 1] = A.f(z[l]);
    }
    const E = 0.5 * (a[L] - Y) ** 2;
    // delta[l] = dE/dz[l]; computed once per layer, from the output backward
    const delta = [];
    delta[L - 1] = (a[L] - Y) * A.d(z[L - 1], a[L]);
    for (let l = L - 2; l >= 0; l--) delta[l] = delta[l + 1] * w[l + 1] * A.d(z[l], a[l + 1]);
    const gw = delta.map((d, l) => d * a[l]); // dE/dw[l] = delta[l] * a[l-1]
    const ga = a.map((_, i) => (i === L ? a[L] - Y : delta[i] * w[i])); // dE/da[i]
    return { z, a, E, delta, gw, ga };
  }

  function mount(root) {
    root.innerHTML = `
      <p class="pw-title">The smallest deep network</p>
      <p class="pw-sub">One neuron per layer, so every arrow is a single number. Run the forward pass, then watch the gradient travel back.</p>
      <div class="pw-controls" style="margin-top:0">
        <div class="pw-slider" style="flex:1 1 10rem">
          <label for="pw-depth">Layers <output data-out="depth"></output></label>
          <input id="pw-depth" type="range" min="1" max="6" step="1" value="4">
        </div>
        <div role="group" aria-label="Activation function" class="pw-seg"></div>
        <div role="group" aria-label="View" class="pw-view"></div>
      </div>
      <div class="pw-scroll"><svg class="pw-graph" role="img" aria-label="Chain network"></svg></div>
      <div class="pw-step-caption" aria-live="polite"></div>
      <div class="pw-controls">
        <button type="button" class="pw-btn pw-primary" data-act="forward">Forward ▶</button>
        <button type="button" class="pw-btn" data-act="backward">◀ Backward</button>
        <button type="button" class="pw-btn" data-act="update">Update weights</button>
        <button type="button" class="pw-btn" data-act="train">Train ×25</button>
        <button type="button" class="pw-btn" data-act="reset">Reset</button>
      </div>
      <p class="pw-title" style="margin-top:1.25rem">How big is each layer's gradient?</p>
      <p class="pw-sub" style="margin-bottom:0.5rem">|∂E/∂w| per layer, log scale. Each step back multiplies by w·f′(z).</p>
      <div class="pw-scroll"><svg class="pw-bars" viewBox="0 0 720 150" role="img" aria-label="Gradient magnitude per layer" style="min-width:480px"></svg></div>`;

    const graph = root.querySelector(".pw-graph");
    const bars = root.querySelector(".pw-bars");
    const caption = root.querySelector(".pw-step-caption");
    const depthInput = root.querySelector("#pw-depth");
    const depthOut = root.querySelector('[data-out="depth"]');

    let s;
    let timers = [];
    const stopAnim = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const later = (ms, fn) => timers.push(setTimeout(fn, reduceMotion ? 0 : ms));

    function reset(keep = {}) {
      stopAnim();
      const L = keep.L ?? s?.L ?? 4;
      const act = keep.act ?? s?.act ?? "sigmoid";
      const view = keep.view ?? s?.view ?? "neurons";
      s = { L, act, view, w: W0.slice(0, L), fwd: 0, bwd: 0, iter: 0, firstE: null };
      s.c = compute(s.w, act);
      s.firstE = s.c.E;
      depthInput.value = String(L);
      depthOut.textContent = String(L);
      draw();
    }

    // ---- segmented buttons
    function seg(container, options, key) {
      container.style.display = "flex";
      container.style.gap = "0.35rem";
      for (const [value, label] of options) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pw-btn";
        b.textContent = label;
        b.dataset.value = value;
        b.addEventListener("click", () => reset({ [key]: value }));
        container.appendChild(b);
      }
    }
    seg(
      root.querySelector(".pw-seg"),
      Object.entries(ACTS).map(([k, v]) => [k, v.label]),
      "act"
    );
    seg(
      root.querySelector(".pw-view"),
      [
        ["neurons", "Neurons"],
        ["graph", "Computation graph"],
      ],
      "view"
    );
    depthInput.addEventListener("input", () => reset({ L: Number(depthInput.value) }));

    // ---- drawing helpers
    function pulse(parent, x1, y1, x2, y2) {
      if (reduceMotion) return;
      const dot = svgEl("circle", { r: 5 }, parent);
      dot.style.fill = "var(--pw-accent)";
      const t0 = performance.now();
      (function frame(now) {
        const t = Math.min(1, (now - t0) / 380);
        dot.setAttribute("cx", x1 + (x2 - x1) * t);
        dot.setAttribute("cy", y1 + (y2 - y1) * t);
        if (t < 1) requestAnimationFrame(frame);
        else dot.remove();
      })(t0);
    }

    function text(parent, x, y, str, cls, anchor = "middle") {
      const t = svgEl("text", { x, y, "text-anchor": anchor, class: cls || "" }, parent);
      t.textContent = str;
      return t;
    }

    // forward shown for value index i (0 = x) when i <= fwd; grad shown for layer l when l >= L - bwd
    const fShown = (i) => i <= s.fwd;
    const gShown = (l) => s.bwd > 0 && l >= s.L - s.bwd;

    function drawNeurons() {
      const L = s.L;
      const W = 720;
      const H = 200;
      graph.setAttribute("viewBox", `0 0 ${W} ${H}`);
      // Keep labels legible on phones: below this width the diagram scrolls sideways.
      graph.style.minWidth = `${90 * (L + 2)}px`;
      graph.innerHTML = "";
      const cy = 52;
      const xs = Array.from({ length: L + 1 }, (_, i) => 40 + (i * (W - 160)) / L);
      const ex = W - 52;
      const gE = svgEl("g", {}, graph);
      const gP = svgEl("g", {}, graph);
      const gN = svgEl("g", {}, graph);

      for (let l = 0; l < L; l++) {
        const w = s.w[l];
        const line = svgEl("line", { x1: xs[l], y1: cy, x2: xs[l + 1], y2: cy, "stroke-linecap": "round" }, gE);
        line.style.stroke = w >= 0 ? "var(--pw-accent)" : "var(--pw-warm)";
        line.style.strokeWidth = String(2 + Math.min(Math.abs(w), 3) * 3);
        line.style.opacity = "0.6";
      }
      const lineE = svgEl("line", { x1: xs[L], y1: cy, x2: ex - 30, y2: cy }, gE);
      lineE.style.stroke = "var(--pw-line)";
      lineE.style.strokeWidth = "2";

      // Under each neuron, a column: its incoming weight, that weight's gradient, its delta.
      const rows = [
        ["w", (l) => f3(s.w[l]), () => true, false],
        ["∂E/∂w", (l) => f3(s.c.gw[l]), gShown, true],
        ["δ", (l) => f3(s.c.delta[l]), gShown, true],
      ];
      rows.forEach(([label, , , accent], r) => {
        const t = text(gN, 8, cy + 52 + r * 20, label, "pw-small", "start");
        if (accent) t.style.fill = "var(--pw-accent)";
      });

      for (let i = 0; i <= L; i++) {
        const isIn = i === 0;
        const c = svgEl("circle", { cx: xs[i], cy, r: 22 }, gN);
        c.style.fill = !isIn && gShown(i - 1) ? "var(--pw-panel)" : "var(--global-bg-color)";
        c.style.stroke = isIn ? "var(--pw-muted)" : "var(--pw-accent)";
        c.style.strokeWidth = "2";
        text(gN, xs[i], cy - 30, isIn ? "x" : i === L ? "ŷ" : `h${sub(i)}`, "pw-small");
        text(gN, xs[i], cy + 5, fShown(i) ? f3(s.c.a[i]) : "?", "pw-val-sm");
        if (isIn) continue;
        const l = i - 1;
        rows.forEach(([, value, shown, accent], r) => {
          const t = text(gN, xs[i], cy + 52 + r * 20, shown(l) ? value(l) : "·", "pw-val-sm");
          if (accent) t.style.fill = "var(--pw-accent)";
        });
        text(gN, xs[i], cy + 52 + 3 * 20, `layer ${i}`, "pw-small");
      }
      const r = svgEl("rect", { x: ex - 30, y: cy - 20, width: 60, height: 40, rx: 9 }, gN);
      r.style.fill = "var(--global-bg-color)";
      r.style.stroke = "var(--pw-accent)";
      r.style.strokeWidth = "2";
      text(gN, ex, cy - 30, `E (y = ${Y})`, "pw-small");
      text(gN, ex, cy + 5, fShown(L) ? f3(s.c.E) : "?", "pw-val-sm");
      return { gP, xs, cy, ex };
    }

    // micrograd-style: value boxes "label | data | grad", op circles in between
    function drawGraph() {
      const L = s.L;
      // box = 104 wide, op circle = 32 wide, 20px gaps: x box, then per layer [× z f a]
      const BOX = 52;
      const OP = 16;
      const GAP = 20;
      const step = 2 * (2 * BOX) + 2 * (2 * OP) + 4 * GAP;
      const first = 60 + BOX + GAP + OP;
      const W = first + (L - 1) * step + 3 * GAP + 2 * OP + 3 * BOX + 2 * GAP;
      const H = 220;
      graph.setAttribute("viewBox", `0 0 ${W} ${H}`);
      graph.style.minWidth = `${Math.max(720, W * 0.85)}px`;
      graph.innerHTML = "";
      const cy = 130;
      const gE = svgEl("g", {}, graph);
      const gP = svgEl("g", {}, graph);
      const gN = svgEl("g", {}, graph);

      function box(x, y, label, data, grad, showD, showG) {
        const g = svgEl("g", {}, gN);
        const r = svgEl("rect", { x: x - 52, y: y - 22, width: 104, height: 44, rx: 6 }, g);
        r.style.fill = showG ? "var(--pw-panel)" : "var(--global-bg-color)";
        r.style.stroke = "var(--pw-line)";
        r.style.strokeWidth = "1.5";
        text(g, x - 46, y - 6, label, "pw-small", "start");
        text(g, x + 46, y - 6, showD ? f3(data) : "?", "pw-val-sm", "end");
        const gt = text(g, x - 46, y + 13, "grad", "pw-small", "start");
        const gv = text(g, x + 46, y + 13, showG ? f3(grad) : "", "pw-val-sm", "end");
        gt.style.opacity = showG ? "1" : "0.4";
        gv.style.fill = "var(--pw-accent)";
      }
      function op(x, y, sym) {
        const c = svgEl("circle", { cx: x, cy: y, r: 16 }, gN);
        c.style.fill = "var(--global-bg-color)";
        c.style.stroke = "var(--pw-accent)";
        c.style.strokeWidth = "1.5";
        text(gN, x, y + 4, sym, "pw-small");
      }
      function arrow(x1, y1, x2, y2) {
        const l = svgEl("line", { x1, y1, x2, y2 }, gE);
        l.style.stroke = "var(--pw-line)";
        l.style.strokeWidth = "1.5";
      }

      const A = ACTS[s.act];
      const xIn = 60;
      box(xIn, cy, "x", X, s.c.ga[0], true, gShown(0));
      const pos = { a: [xIn] };
      for (let l = 0; l < L; l++) {
        const xMul = first + l * step;
        const xZ = xMul + OP + GAP + BOX;
        const xF = xZ + BOX + GAP + OP;
        const xA = xF + OP + GAP + BOX;
        const xW = xMul;
        arrow(pos.a[l] + 52, cy, xMul - 16, cy);
        arrow(xW, cy - 70 + 22, xMul, cy - 16);
        arrow(xMul + 16, cy, xZ - 52, cy);
        arrow(xZ + 52, cy, xF - 16, cy);
        arrow(xF + 16, cy, xA - 52 + 0, cy);
        box(xW, cy - 70, `w${sub(l + 1)}`, s.w[l], s.c.gw[l], true, gShown(l));
        op(xMul, cy, "×");
        box(xZ, cy + 0, `z${sub(l + 1)}`, s.c.z[l], s.c.delta[l], fShown(l + 1), gShown(l));
        op(xF, cy, A.sym);
        box(xA, cy, l === L - 1 ? "ŷ" : `a${sub(l + 1)}`, s.c.a[l + 1], s.c.ga[l + 1], fShown(l + 1), gShown(l));
        pos.a.push(xA);
      }
      return { gP, xs: pos.a, cy, ex: pos.a[L] + 110 };
    }

    function drawBars() {
      bars.innerHTML = "";
      const L = s.L;
      const W = 720;
      const H = 150;
      const top = 12;
      const bottom = H - 26;
      const minExp = -6;
      const y = (v) => {
        const e = Math.max(minExp, Math.log10(Math.max(Math.abs(v), 1e-12)));
        return bottom - ((e - minExp) / -minExp) * (bottom - top);
      };
      for (const e of [0, -2, -4, -6]) {
        const yy = bottom - ((e - minExp) / -minExp) * (bottom - top);
        const gl = svgEl("line", { x1: 46, y1: yy, x2: W - 8, y2: yy }, bars);
        gl.style.stroke = "var(--pw-line)";
        text(bars, 40, yy + 4, e === 0 ? "1" : `1e${e}`, "pw-small", "end");
      }
      const bw = Math.min(70, (W - 80) / L - 16);
      for (let l = 0; l < L; l++) {
        const x = 60 + l * ((W - 80) / L);
        const show = gShown(l);
        const yy = y(s.c.gw[l]);
        const r = svgEl("rect", { x, y: show ? yy : bottom, width: bw, height: show ? bottom - yy : 0, rx: 4 }, bars);
        r.style.fill = "var(--pw-accent)";
        r.style.opacity = String(0.45 + (0.55 * (l + 1)) / L);
        r.style.transition = "y 0.4s ease, height 0.4s ease";
        text(bars, x + bw / 2, H - 8, `w${sub(l + 1)}`, "pw-small");
        if (show) text(bars, x + bw / 2, yy - 5, f3(Math.abs(s.c.gw[l])), "pw-small");
      }
    }

    function describe() {
      const A = ACTS[s.act];
      const L = s.L;
      if (s.fwd === 0 && s.bwd === 0) {
        return `${L} layer${L > 1 ? "s" : ""}, ${A.label} activation, input \\(x = ${X}\\), target \\(y = ${Y}\\). Press <em>Forward</em>.`;
      }
      if (s.bwd === 0) {
        return `<strong>Forward.</strong> Each layer computes \\(z_l = w_l\\, a_{l-1}\\) and \\(a_l = f(z_l)\\). Output \\(\\hat y = ${f3(s.c.a[L])}\\), error \\(E = \\tfrac12(y - \\hat y)^2 = ${f3(s.c.E)}\\). Now press <em>Backward</em>.`;
      }
      if (s.bwd < L) {
        return `<strong>Backward.</strong> Start with \\(\\delta_L = (\\hat y - y) f'(z_L)\\), then each step back reuses the one before: \\(\\delta_l = \\delta_{l+1}\\, w_{l+1}\\, f'(z_l)\\).`;
      }
      const ratio = Math.abs(s.c.gw[0]) / Math.max(Math.abs(s.c.gw[L - 1]), 1e-300);
      let msg = `<strong>Done:</strong> one backward pass gave every gradient, \\(\\partial E/\\partial w_l = \\delta_l\\, a_{l-1}\\). `;
      if (L > 1) {
        msg +=
          ratio < 0.1
            ? `With ${A.label}, ${A.note}, so the first layer's gradient is <strong>${Math.round(1 / ratio).toLocaleString("en-US")}× smaller</strong> than the last layer's: the <em>vanishing gradient</em>.`
            : `With ${A.label}, ${A.note}, so the gradient keeps its size on the way back (first/last = ${ratio.toFixed(2)}).`;
      }
      if (s.iter) msg += ` After ${s.iter} update${s.iter > 1 ? "s" : ""}, error ${f3(s.firstE)} → ${f3(s.c.E)}.`;
      return msg;
    }

    function draw(anim) {
      const L = s.L;
      root.querySelectorAll(".pw-seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === s.act)));
      root.querySelectorAll(".pw-view button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === s.view)));
      const geo = s.view === "graph" ? drawGraph() : drawNeurons();
      if (anim === "f" && s.fwd >= 1) {
        const i = s.fwd;
        if (i <= L) pulse(geo.gP, geo.xs[i - 1], geo.cy, geo.xs[i], geo.cy);
      }
      if (anim === "b" && s.bwd >= 1) {
        const l = L - s.bwd;
        pulse(geo.gP, geo.xs[l + 1], geo.cy, geo.xs[l], geo.cy);
      }
      drawBars();
      caption.innerHTML = describe();
      if (window.MathJax && window.MathJax.typesetPromise) window.MathJax.typesetPromise([caption]).catch(() => {});
      root.querySelector('[data-act="backward"]').disabled = s.fwd < L;
      root.querySelector('[data-act="update"]').disabled = s.bwd < L;
    }

    function forward() {
      stopAnim();
      s.c = compute(s.w, s.act);
      s.fwd = 0;
      s.bwd = 0;
      for (let i = 1; i <= s.L; i++) {
        later(i * 380, () => {
          s.fwd = i;
          draw("f");
        });
      }
      draw();
    }

    function backward() {
      stopAnim();
      s.bwd = 0;
      for (let k = 1; k <= s.L; k++) {
        later(k * 380, () => {
          s.bwd = k;
          draw("b");
        });
      }
      draw();
    }

    function update(n = 1) {
      stopAnim();
      const alpha = ACTS[s.act].alpha;
      for (let k = 0; k < n; k++) {
        const c = compute(s.w, s.act);
        s.w = s.w.map((w, l) => w - alpha * c.gw[l]);
        s.iter++;
      }
      s.c = compute(s.w, s.act);
      s.fwd = s.L;
      s.bwd = s.L;
      draw();
    }

    root.querySelector('[data-act="forward"]').addEventListener("click", forward);
    root.querySelector('[data-act="backward"]').addEventListener("click", backward);
    root.querySelector('[data-act="update"]').addEventListener("click", () => update(1));
    root.querySelector('[data-act="train"]').addEventListener("click", () => update(25));
    root.querySelector('[data-act="reset"]').addEventListener("click", () => reset({}));

    reset({});
  }

  function init() {
    document.querySelectorAll('[data-pw="deep-chain"]').forEach(mount);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
