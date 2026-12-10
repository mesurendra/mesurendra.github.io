// Central limit theorem sampler: draw n values from a lopsided shape, average them, and stack the averages.
//   <div class="pw" data-pw="clt"></div>
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const gauss = () => {
    let u = 0;
    while (!u) u = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
  };
  // Every shape lives on 0..6 so the top and bottom charts share one axis.
  const SHAPES = {
    flat: { label: "Flat", draw: () => 6 * Math.random(), mean: 3, sd: 6 / Math.sqrt(12) },
    wait: {
      label: "Wait time",
      draw: () => Math.min(6, -Math.log(1 - Math.random())),
      mean: 1 - Math.exp(-6),
      sd: Math.sqrt(2 - 14 * Math.exp(-6) - (1 - Math.exp(-6)) ** 2),
    },
    humps: { label: "Two humps", draw: () => Math.min(6, Math.max(0, (Math.random() < 0.5 ? 1 : 5) + 0.4 * gauss())), mean: 3, sd: 2.04 },
    rare: {
      label: "Rare big values",
      draw: () => (Math.random() < 0.9 ? 0.5 + Math.random() : 5 + Math.random()),
      mean: 1.45,
      sd: Math.sqrt(0.9 * (1 + 1 / 12) + 0.1 * (30.25 + 1 / 12) - 1.45 ** 2),
    },
  };
  const NS = [1, 2, 4, 10, 30];
  const BINS = 60;
  const BW = 6 / BINS;

  const X0 = 40;
  const X1 = 700;
  const sx = (v) => X0 + (v / 6) * (X1 - X0);
  const TOP = [20, 120];
  const BOT = [190, 380];

  function svgEl(tag, attrs = {}, parent) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }

  function mount(root) {
    root.innerHTML = `
      <p class="pw-title">Average anything, get a bell</p>
      <p class="pw-sub">Top: the shape we draw from. Each sample takes <strong data-out="n"></strong> values from it and drops their average into the bottom chart.</p>
      <div role="group" aria-label="Starting shape" class="pw-seg" style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.5rem"></div>
      <div class="pw-scroll" style="margin:0"><svg class="pw-graph" viewBox="0 0 720 405" role="img" aria-label="Source distribution and histogram of sample averages" style="min-width:520px"></svg></div>
      <div class="pw-controls">
        <div class="pw-slider">
          <label for="pw-clt-n">Values per average <output data-out="n2"></output></label>
          <input id="pw-clt-n" type="range" min="0" max="${NS.length - 1}" step="1" value="2">
        </div>
        <button type="button" class="pw-btn pw-primary" data-act="1">Draw 1</button>
        <button type="button" class="pw-btn" data-act="100">Draw 100</button>
        <button type="button" class="pw-btn" data-act="1000">Draw 1,000</button>
      </div>
      <div class="pw-readout" aria-live="polite"></div>`;

    const svg = root.querySelector("svg");
    const seg = root.querySelector(".pw-seg");
    const nInput = root.querySelector("input");
    const readout = root.querySelector(".pw-readout");
    const st = { shape: "wait", n: NS[2], counts: new Array(BINS).fill(0), sum: 0, sum2: 0, total: 0, busy: false };

    for (const [k, s] of Object.entries(SHAPES)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pw-btn";
      b.dataset.k = k;
      b.textContent = s.label;
      b.addEventListener("click", () => {
        st.shape = k;
        reset();
      });
      seg.appendChild(b);
    }

    // static frame
    for (const y of [TOP[1], BOT[1]]) svgEl("line", { x1: X0, y1: y, x2: X1, y2: y, stroke: "var(--pw-line)" }, svg);
    for (let v = 0; v <= 6; v++) svgEl("text", { x: sx(v), y: BOT[1] + 18, "text-anchor": "middle", class: "pw-small" }, svg).textContent = v;
    svgEl("text", { x: X0, y: TOP[0] - 4, "text-anchor": "start", class: "pw-small" }, svg).textContent = "shape we draw from";
    const botLabel = svgEl("text", { x: X0, y: BOT[0] - 8, "text-anchor": "start", class: "pw-small" }, svg);
    const srcG = svgEl("g", {}, svg);
    const histG = svgEl("g", {}, svg);
    const curve = svgEl("path", { fill: "none", stroke: "var(--pw-warm)", "stroke-width": 2.5 }, svg);
    const fxG = svgEl("g", {}, svg);
    const bars = Array.from({ length: BINS }, (_, i) =>
      svgEl("rect", { x: sx(i * BW) + 0.5, width: sx(BW) - X0 - 1, y: BOT[1], height: 0, fill: "var(--global-theme-color)", opacity: 0.85 }, histG)
    );

    function drawSource() {
      srcG.innerHTML = "";
      const s = SHAPES[st.shape];
      const c = new Array(BINS).fill(0);
      for (let i = 0; i < 40000; i++) c[Math.min(BINS - 1, Math.floor(s.draw() / BW))]++;
      const max = Math.max(...c);
      c.forEach((v, i) => {
        const h = (v / max) * (TOP[1] - TOP[0]);
        if (h > 0.3)
          svgEl("rect", { x: sx(i * BW) + 0.5, width: sx(BW) - X0 - 1, y: TOP[1] - h, height: h, fill: "var(--pw-muted)", opacity: 0.6 }, srcG);
      });
    }

    function normalPath() {
      const s = SHAPES[st.shape];
      const sd = s.sd / Math.sqrt(st.n);
      const pts = [];
      for (let i = 0; i <= 240; i++) {
        const v = (6 * i) / 240;
        pts.push([v, Math.exp(-0.5 * ((v - s.mean) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI))]);
      }
      return { pts, peak: 1 / (sd * Math.sqrt(2 * Math.PI)) };
    }

    function renderHist() {
      const { pts, peak } = normalPath();
      const expectedPeak = peak * BW * Math.max(st.total, 1);
      const maxC = Math.max(...st.counts, st.total ? expectedPeak : 1);
      const H = BOT[1] - BOT[0];
      bars.forEach((b, i) => {
        const h = (st.counts[i] / maxC) * H;
        b.setAttribute("y", BOT[1] - h);
        b.setAttribute("height", h);
      });
      curve.setAttribute(
        "d",
        st.total >= 30
          ? pts.map(([v, d], i) => `${i ? "L" : "M"}${sx(v).toFixed(1)},${(BOT[1] - ((d * BW * st.total) / maxC) * H).toFixed(1)}`).join("")
          : ""
      );
      const s = SHAPES[st.shape];
      const mean = st.total ? st.sum / st.total : 0;
      const sd = st.total > 1 ? Math.sqrt(Math.max(0, st.sum2 / st.total - mean ** 2)) : 0;
      botLabel.textContent = `${st.total.toLocaleString("en-US")} averages of ${st.n} value${st.n > 1 ? "s" : ""}`;
      readout.innerHTML = st.total
        ? `Averages center on <strong>${mean.toFixed(2)}</strong> (the shape's own average is ${s.mean.toFixed(2)}). ` +
          `Their spread is <strong>${sd.toFixed(2)}</strong>; the rule "spread ÷ √n" predicts ${(s.sd / Math.sqrt(st.n)).toFixed(2)}. ` +
          (st.total >= 30 ? `<span style="color:var(--pw-warm)">Orange</span>: the bell curve those two numbers predict.` : "")
        : `Press <em>Draw 1</em> to watch one sample, then <em>Draw 1,000</em>.`;
    }

    function add(avg) {
      st.counts[Math.min(BINS - 1, Math.floor(avg / BW))]++;
      st.sum += avg;
      st.sum2 += avg * avg;
      st.total++;
    }

    function sample() {
      const s = SHAPES[st.shape];
      const vals = Array.from({ length: st.n }, s.draw);
      return { vals, avg: vals.reduce((a, b) => a + b, 0) / st.n };
    }

    function drawOne() {
      const { vals, avg } = sample();
      if (reduceMotion) {
        add(avg);
        return renderHist();
      }
      st.busy = true;
      fxG.innerHTML = "";
      const marks = vals.map((v) => svgEl("circle", { cx: sx(v), cy: TOP[1] - 6, r: 5, fill: "var(--global-theme-color)", opacity: 0 }, fxG));
      const tick = svgEl(
        "line",
        { x1: sx(avg), x2: sx(avg), y1: TOP[0], y2: TOP[1], stroke: "var(--global-text-color)", "stroke-width": 2, opacity: 0 },
        fxG
      );
      const ball = svgEl("circle", { cx: sx(avg), cy: TOP[1], r: 6, fill: "var(--global-theme-color)", opacity: 0 }, fxG);
      const t0 = performance.now();
      const step = Math.min(120, 900 / st.n);
      const showAt = vals.length * step;
      (function frame(now) {
        const t = now - t0;
        marks.forEach((m, i) => m.setAttribute("opacity", t > i * step ? 0.8 : 0));
        if (t > showAt) tick.setAttribute("opacity", 1);
        const fall = Math.min(1, Math.max(0, (t - showAt - 250) / 550));
        if (fall > 0) {
          ball.setAttribute("opacity", 1);
          ball.setAttribute("cy", TOP[1] + fall * fall * (BOT[1] - 6 - TOP[1]));
        }
        if (fall < 1) requestAnimationFrame(frame);
        else {
          fxG.innerHTML = "";
          add(avg);
          renderHist();
          st.busy = false;
        }
      })(t0);
    }

    function drawMany(k) {
      st.busy = true;
      fxG.innerHTML = "";
      let left = k;
      const batch = Math.max(5, Math.ceil(k / 40));
      (function tick() {
        for (let i = 0; i < batch && left > 0; i++, left--) add(sample().avg);
        renderHist();
        if (left > 0 && !reduceMotion) requestAnimationFrame(tick);
        else if (left > 0) tick();
        else st.busy = false;
      })();
    }

    function reset() {
      Object.assign(st, { counts: new Array(BINS).fill(0), sum: 0, sum2: 0, total: 0, busy: false });
      fxG.innerHTML = "";
      seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === st.shape)));
      root.querySelector('[data-out="n"]').textContent = st.n;
      root.querySelector('[data-out="n2"]').textContent = st.n;
      drawSource();
      renderHist();
    }

    nInput.addEventListener("input", () => {
      st.n = NS[Number(nInput.value)];
      reset();
    });
    root.querySelectorAll("[data-act]").forEach((b) =>
      b.addEventListener("click", () => {
        if (st.busy) return;
        const k = Number(b.dataset.act);
        if (k === 1) drawOne();
        else drawMany(k);
      })
    );
    reset();
  }

  function init() {
    document.querySelectorAll('[data-pw="clt"]').forEach(mount);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
