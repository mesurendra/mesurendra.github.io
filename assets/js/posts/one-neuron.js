// One neuron, one weight: what a derivative means, and why the chain rule gives the same number.
//   <div class="pw" data-pw="nudge"></div>
// Drag w and watch the error curve, its slope, a "nudge" estimate and the chain-rule product.
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const X = 1.5;
  const Y = 0.2;
  const W0 = 1.5;
  const ALPHA = 5;
  const H = 0.001;
  const W_MIN = -3;
  const W_MAX = 3;
  const E_MAX = 0.35;

  const sigmoid = (z) => 1 / (1 + Math.exp(-z));
  const f3 = (x) => x.toFixed(3);
  const f4 = (x) => (Math.abs(x) < 0.001 && x !== 0 ? x.toExponential(1) : x.toFixed(4));

  function forward(w) {
    const z = w * X;
    const yHat = sigmoid(z);
    const E = 0.5 * (yHat - Y) ** 2;
    const dE = yHat - Y; // dE/dy_hat
    const dS = yHat * (1 - yHat); // dy_hat/dz
    return { z, yHat, E, dE, dS, grad: dE * dS * X };
  }

  function svgEl(tag, attrs = {}, parent) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }

  function text(parent, x, y, str, attrs = {}) {
    // fill/stroke go in style: the stylesheet's text rules would beat plain SVG attributes.
    const { fill, stroke, ...rest } = attrs;
    const style = (fill ? `fill:${fill};` : "") + (stroke ? `stroke:${stroke};` : "");
    const t = svgEl("text", { x, y, "text-anchor": "middle", ...rest, ...(style && { style }) }, parent);
    t.textContent = str;
    return t;
  }

  function mount(root) {
    root.innerHTML = `
      <p class="pw-title">One neuron, one weight</p>
      <p class="pw-sub">Input x = ${X}, target y = ${Y}. Drag w and watch the error. The slope of the curve at the dot is ∂E/∂w.</p>
      <div class="pw-scroll" style="margin:0"><svg class="pw-graph" viewBox="0 0 720 330" role="img" aria-label="Single neuron and its error as a function of the weight" style="min-width:520px"></svg></div>
      <div class="pw-controls">
        <div class="pw-slider">
          <label for="pw-nudge-w">Weight w <output data-out="w"></output></label>
          <input id="pw-nudge-w" type="range" min="${W_MIN}" max="${W_MAX}" step="0.01" value="${W0}">
        </div>
        <button type="button" class="pw-btn pw-primary" data-act="step">Step downhill</button>
        <button type="button" class="pw-btn" data-act="reset">Reset</button>
      </div>
      <div class="pw-readout" aria-live="polite"></div>`;

    const svg = root.querySelector("svg");
    const input = root.querySelector("input");
    const wOut = root.querySelector('[data-out="w"]');
    const readout = root.querySelector(".pw-readout");

    // ---- top: the neuron as a row of small operations
    const ROW = 46;
    const nodes = [
      { x: 50, label: "x" },
      { x: 175, label: "× w", op: true },
      { x: 300, label: "z" },
      { x: 425, label: "σ", op: true },
      { x: 550, label: "ŷ" },
      { x: 670, label: "E" },
    ];
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      svgEl(
        "line",
        { x1: a.x + 24, y1: ROW, x2: b.x - 26, y2: ROW, stroke: "var(--pw-line)", "stroke-width": 2, "marker-end": "url(#pw-nudge-arrow)" },
        svg
      );
    }
    const defs = svgEl("defs", {}, svg);
    const marker = svgEl(
      "marker",
      { id: "pw-nudge-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" },
      defs
    );
    svgEl("path", { d: "M0,0 L10,5 L0,10 z", fill: "var(--pw-muted)" }, marker);
    const vals = nodes.map((n) => {
      if (n.op) {
        svgEl("circle", { cx: n.x, cy: ROW, r: 22, fill: "var(--pw-panel)", stroke: "var(--pw-accent)", "stroke-width": 2 }, svg);
        text(svg, n.x, ROW + 5, n.label, { class: "pw-val" });
      } else {
        svgEl("rect", { x: n.x - 24, y: ROW - 18, width: 48, height: 36, rx: 8, fill: "var(--pw-panel)", stroke: "var(--pw-line)" }, svg);
        text(svg, n.x, ROW + 5, n.label, { class: "pw-val" });
      }
      return text(svg, n.x, ROW + 40, "", { class: "pw-val-sm" });
    });

    // ---- bottom: E as a function of w
    const PX0 = 60;
    const PX1 = 700;
    const PY0 = 120;
    const PY1 = 310;
    const sx = (w) => PX0 + ((w - W_MIN) / (W_MAX - W_MIN)) * (PX1 - PX0);
    const sy = (e) => PY1 - (e / E_MAX) * (PY1 - PY0);
    svgEl("line", { x1: PX0, y1: PY1, x2: PX1, y2: PY1, stroke: "var(--pw-line)" }, svg);
    svgEl("line", { x1: PX0, y1: PY0, x2: PX0, y2: PY1, stroke: "var(--pw-line)" }, svg);
    for (const w of [-3, -2, -1, 0, 1, 2, 3]) text(svg, sx(w), PY1 + 16, String(w), { class: "pw-small" });
    text(svg, PX1, PY1 - 6, "w", { class: "pw-small", "text-anchor": "end" });
    text(svg, PX0 + 6, PY0 + 4, "error E", { class: "pw-small", "text-anchor": "start" });

    let d = "";
    for (let i = 0; i <= 240; i++) {
      const w = W_MIN + ((W_MAX - W_MIN) * i) / 240;
      d += `${i ? "L" : "M"}${sx(w).toFixed(1)},${sy(forward(w).E).toFixed(1)}`;
    }
    svgEl("path", { d, fill: "none", stroke: "var(--pw-muted)", "stroke-width": 2 }, svg);
    const trail = svgEl("g", {}, svg);
    const tangent = svgEl("line", { stroke: "var(--pw-warm)", "stroke-width": 2.5, "stroke-linecap": "round" }, svg);
    const dot = svgEl("circle", { r: 7, fill: "var(--pw-accent)", stroke: "var(--global-bg-color)", "stroke-width": 2 }, svg);
    const slopeLabel = text(svg, 0, 0, "", { class: "pw-val-sm" });

    let w = W0;
    let busy = false;

    function render() {
      const s = forward(w);
      input.value = String(w);
      wOut.textContent = f3(w);
      const shown = [String(X), "", f3(s.z), "", f3(s.yHat), f4(s.E)];
      vals.forEach((t, i) => (t.textContent = shown[i]));
      vals[1].textContent = `w = ${f3(w)}`;

      dot.setAttribute("cx", sx(w));
      dot.setAttribute("cy", sy(s.E));
      const span = 0.7;
      tangent.setAttribute("x1", sx(w - span));
      tangent.setAttribute("y1", sy(s.E - span * s.grad));
      tangent.setAttribute("x2", sx(w + span));
      tangent.setAttribute("y2", sy(s.E + span * s.grad));
      slopeLabel.setAttribute("x", sx(w));
      slopeLabel.setAttribute("y", sy(s.E) - 16);
      slopeLabel.textContent = `slope ${f4(s.grad)}`;

      const nudge = (forward(w + H).E - s.E) / H;
      const dir = s.grad > 0 ? "decrease w" : s.grad < 0 ? "increase w" : "stay put";
      readout.innerHTML = `
        <div><strong>Nudge test:</strong> move w by ${H} and see how much E moves, per unit of nudge:
          (E(w + ${H}) − E(w)) / ${H} ≈ <strong>${f4(nudge)}</strong></div>
        <div><strong>Chain rule:</strong> multiply the local slopes along the path,
          (ŷ − y) × σ′(z) × x = ${f3(s.dE)} × ${f3(s.dS)} × ${X} = <strong>${f4(s.grad)}</strong></div>
        <div class="pw-sub" style="margin:0.35rem 0 0">Same number. The slope is ${s.grad >= 0 ? "positive" : "negative"}, so to lower the error, ${dir}.
          A step moves w by −α × slope with α = ${ALPHA}.</div>`;
    }

    function animateTo(target) {
      if (reduceMotion) {
        w = target;
        render();
        return;
      }
      busy = true;
      const from = w;
      const t0 = performance.now();
      (function frame(now) {
        const t = Math.min(1, (now - t0) / 450);
        w = from + (target - from) * (1 - (1 - t) ** 3);
        render();
        if (t < 1) requestAnimationFrame(frame);
        else busy = false;
      })(t0);
    }

    input.addEventListener("input", () => {
      if (busy) return;
      trail.innerHTML = "";
      w = Number(input.value);
      render();
    });
    root.querySelector('[data-act="step"]').addEventListener("click", () => {
      if (busy) return;
      svgEl("circle", { cx: sx(w), cy: sy(forward(w).E), r: 4, fill: "var(--pw-accent)", opacity: 0.35 }, trail);
      animateTo(Math.max(W_MIN, Math.min(W_MAX, w - ALPHA * forward(w).grad)));
    });
    root.querySelector('[data-act="reset"]').addEventListener("click", () => {
      if (busy) return;
      trail.innerHTML = "";
      w = W0;
      render();
    });

    render();
  }

  function init() {
    document.querySelectorAll('[data-pw="nudge"]').forEach(mount);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
