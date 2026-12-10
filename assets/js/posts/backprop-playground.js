// Step-through backpropagation on the post's 2-2-1 toy network (sigmoid, no bias).
//   <div class="pw" data-pw="backprop"></div>
// Weight names follow the post's figure:
//   z1 = x1*w1 + x2*w3,  z2 = x1*w2 + x2*w4,  z3 = a1*w5 + a2*w6,  y_hat = f(z3)
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const START = { w1: 0.1, w2: 0.8, w3: 0.4, w4: 0.6, w5: -0.3, w6: 0.9 };
  const X1 = 0.35;
  const X2 = 0.9;
  const Y = 0.9;
  const ALPHA = 1.0;

  const SUB = { w1: "w₁", w2: "w₂", w3: "w₃", w4: "w₄", w5: "w₅", w6: "w₆" };
  const sigmoid = (z) => 1 / (1 + Math.exp(-z));
  const f4 = (x) => (Math.abs(x) < 0.0005 && x !== 0 ? x.toExponential(1) : x.toFixed(4));
  const f3 = (x) => x.toFixed(3);
  // TeX-friendly number for MathJax captions: 3.9e-4 becomes 3.9 \times 10^{-4}.
  const t4 = (x) => {
    const s = f4(x);
    const m = s.match(/^(-?[\d.]+)e([+-]\d+)$/);
    return m ? `${m[1]} \\times 10^{${Number(m[2])}}` : s;
  };

  function forward(w) {
    const z1 = X1 * w.w1 + X2 * w.w3;
    const z2 = X1 * w.w2 + X2 * w.w4;
    const a1 = sigmoid(z1);
    const a2 = sigmoid(z2);
    const z3 = a1 * w.w5 + a2 * w.w6;
    const a3 = sigmoid(z3);
    const E = 0.5 * (Y - a3) ** 2;
    return { z1, z2, a1, a2, z3, a3, E };
  }

  function backward(w, fw) {
    const d3 = (fw.a3 - Y) * fw.a3 * (1 - fw.a3);
    const g5 = d3 * fw.a1;
    const g6 = d3 * fw.a2;
    const d1 = d3 * w.w5 * fw.a1 * (1 - fw.a1);
    const d2 = d3 * w.w6 * fw.a2 * (1 - fw.a2);
    return { d3, d1, d2, g: { w1: d1 * X1, w2: d2 * X1, w3: d1 * X2, w4: d2 * X2, w5: g5, w6: g6 } };
  }

  // Layout (viewBox 0 0 720 320)
  const P = {
    x1: [70, 85],
    x2: [70, 235],
    h1: [320, 85],
    h2: [320, 235],
    o: [540, 160],
    E: [660, 160],
  };
  const EDGES = [
    { id: "w1", from: "x1", to: "h1", t: 0.5, dy: -12 },
    { id: "w2", from: "x1", to: "h2", t: 0.75, dx: -44, dy: 6 },
    { id: "w3", from: "x2", to: "h1", t: 0.75, dx: -44, dy: -2 },
    { id: "w4", from: "x2", to: "h2", t: 0.5, dy: 22 },
    { id: "w5", from: "h1", to: "o", t: 0.5, dy: -14 },
    { id: "w6", from: "h2", to: "o", t: 0.5, dy: 24 },
  ];

  function svgEl(tag, attrs = {}, parent) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }

  // Each step: which edges light up, pulse direction, and the caption.
  const STEPS = [
    {
      name: "The network",
      edges: [],
      caption: (s) =>
        `The toy network with real numbers. Inputs \\(x_1=${X1}\\), \\(x_2=${X2}\\), target \\(y=${Y}\\), sigmoid activation \\(f\\). ` +
        `Edge thickness shows \\(|w|\\); <strong>magenta</strong> weights are positive, <span style="color:var(--pw-warm)">orange</span> negative. Press <em>Next</em>.`,
    },
    {
      name: "Forward: hidden layer",
      edges: ["w1", "w2", "w3", "w4"],
      dir: 1,
      caption: (s) =>
        `<strong>Forward pass.</strong> Each hidden node multiplies, sums, then squashes: ` +
        `\\(z_1^{(2)} = x_1 w_1 + x_2 w_3 = ${t4(s.fw.z1)}\\), \\(a_1^{(2)} = f(z_1^{(2)}) = ${t4(s.fw.a1)}\\); ` +
        `\\(z_2^{(2)} = ${t4(s.fw.z2)}\\), \\(a_2^{(2)} = ${t4(s.fw.a2)}\\).`,
    },
    {
      name: "Forward: output and error",
      edges: ["w5", "w6"],
      dir: 1,
      caption: (s) =>
        `\\(z_1^{(3)} = a_1^{(2)} w_5 + a_2^{(2)} w_6 = ${t4(s.fw.z3)}\\), so \\(\\hat y = f(z_1^{(3)}) = ${t4(s.fw.a3)}\\). ` +
        `The target is \\(${Y}\\), giving error \\(E = \\tfrac12 (y-\\hat y)^2 = ${t4(s.fw.E)}\\).`,
    },
    {
      name: "Backward: output delta",
      edges: [],
      back: ["o"],
      caption: (s) =>
        `<strong>Backward pass.</strong> Start at the error and compute the output delta once: ` +
        `\\(\\delta_1^{(3)} = (\\hat y - y)\\, f'(z_1^{(3)}) = (\\hat y - y)\\,\\hat y (1-\\hat y) = ${t4(s.bw.d3)}\\).`,
    },
    {
      name: "Backward: gradients for w5, w6",
      edges: ["w5", "w6"],
      grads: ["w5", "w6"],
      caption: (s) =>
        `Reuse \\(\\delta_1^{(3)}\\): \\(\\frac{\\partial E}{\\partial w_5} = \\delta_1^{(3)} a_1^{(2)} = ${t4(s.bw.g.w5)}\\), ` +
        `\\(\\frac{\\partial E}{\\partial w_6} = \\delta_1^{(3)} a_2^{(2)} = ${t4(s.bw.g.w6)}\\).`,
    },
    {
      name: "Backward: hidden deltas",
      edges: ["w5", "w6"],
      dir: -1,
      back: ["h1", "h2"],
      caption: (s) =>
        `Pass \\(\\delta_1^{(3)}\\) back through \\(w_5, w_6\\): ` +
        `\\(\\delta_1^{(2)} = \\delta_1^{(3)} w_5 f'(z_1^{(2)}) = ${t4(s.bw.d1)}\\), ` +
        `\\(\\delta_2^{(2)} = \\delta_1^{(3)} w_6 f'(z_2^{(2)}) = ${t4(s.bw.d2)}\\). No chain rule is recomputed: that is the dynamic programming.`,
    },
    {
      name: "Backward: gradients for w1 to w4",
      edges: ["w1", "w2", "w3", "w4"],
      dir: -1,
      grads: ["w1", "w2", "w3", "w4"],
      caption: (s) =>
        `Each gradient is just <em>delta × input</em>: ` +
        `\\(\\frac{\\partial E}{\\partial w_1} = \\delta_1^{(2)} x_1 = ${t4(s.bw.g.w1)}\\), ` +
        `\\(\\frac{\\partial E}{\\partial w_3} = \\delta_1^{(2)} x_2 = ${t4(s.bw.g.w3)}\\), ` +
        `\\(\\frac{\\partial E}{\\partial w_2} = ${t4(s.bw.g.w2)}\\), \\(\\frac{\\partial E}{\\partial w_4} = ${t4(s.bw.g.w4)}\\).`,
    },
    {
      name: "Update the weights",
      edges: ["w1", "w2", "w3", "w4", "w5", "w6"],
      update: true,
      caption: (s) =>
        `<strong>Gradient step</strong> with learning rate \\(\\alpha = ${ALPHA}\\): \\(w_i := w_i - \\alpha \\frac{\\partial E}{\\partial w_i}\\). ` +
        `The error drops from \\(${t4(s.prevE)}\\) to \\(${t4(s.fw.E)}\\). Press <em>Next</em> to run another iteration, or <em>Train ×100</em>.`,
    },
  ];

  function mount(root) {
    root.classList.add("pw-net");
    root.innerHTML = `
      <p class="pw-title">Backpropagation, one step at a time</p>
      <p class="pw-sub">The network above, running on real numbers. Step through one training iteration.</p>
      <svg viewBox="0 0 720 320" role="img" aria-label="Two-input, two-hidden-node, one-output neural network"></svg>
      <div class="pw-step-caption" aria-live="polite"></div>
      <div class="pw-controls">
        <button type="button" class="pw-btn" data-act="prev" aria-label="Previous step">◀ Back</button>
        <button type="button" class="pw-btn pw-primary" data-act="next">Next ▶</button>
        <button type="button" class="pw-btn" data-act="train">Train ×100</button>
        <button type="button" class="pw-btn" data-act="reset">Reset</button>
        <div class="pw-progress" aria-hidden="true"></div>
      </div>
      <p class="pw-title" style="margin-top:1.25rem">Error over training</p>
      <svg class="pw-loss" viewBox="0 0 720 120" role="img" aria-label="Training error by iteration"></svg>
      <p class="pw-sub pw-loss-label" style="margin:0.4rem 0 0"></p>`;

    const svg = root.querySelector("svg");
    const lossSvg = root.querySelector(".pw-loss");
    const lossLabel = root.querySelector(".pw-loss-label");
    const caption = root.querySelector(".pw-step-caption");
    const progress = root.querySelector(".pw-progress");
    STEPS.forEach(() => progress.appendChild(document.createElement("i")));

    // ---- static drawing
    const gEdges = svgEl("g", {}, svg);
    const gPulses = svgEl("g", {}, svg);
    const gNodes = svgEl("g", {}, svg);
    const edgeEls = {};
    for (const e of EDGES) {
      const [x1, y1] = P[e.from];
      const [x2, y2] = P[e.to];
      const line = svgEl("line", { x1, y1, x2, y2, class: "pw-edge", "stroke-linecap": "round" }, gEdges);
      const lx = x1 + (x2 - x1) * e.t + (e.dx || 0);
      const ly = y1 + (y2 - y1) * e.t + e.dy;
      const label = svgEl("text", { x: lx, y: ly, "text-anchor": "middle", "font-size": "13" }, gEdges);
      const grad = svgEl("text", { x: lx, y: ly + 14, "text-anchor": "middle", class: "pw-small" }, gEdges);
      edgeEls[e.id] = { line, label, grad, e };
    }
    svgEl("line", { x1: P.o[0], y1: P.o[1], x2: P.E[0] - 38, y2: P.E[1], stroke: "var(--pw-line)", "stroke-width": 2 }, gEdges);

    const nodeEls = {};
    function node(id, label, kind) {
      const [x, y] = P[id];
      const g = svgEl("g", { class: "pw-node" }, gNodes);
      const shape =
        kind === "error" ? svgEl("rect", { x: x - 38, y: y - 26, width: 76, height: 52, rx: 10 }, g) : svgEl("circle", { cx: x, cy: y, r: 30 }, g);
      shape.style.fill = "var(--global-bg-color)";
      shape.style.stroke = kind === "input" ? "var(--pw-muted)" : "var(--pw-accent)";
      shape.style.strokeWidth = "2";
      svgEl("text", { x, y: y - 38, "text-anchor": "middle", class: "pw-small" }, g).textContent = label;
      const value = svgEl("text", { x, y: y + 5, "text-anchor": "middle", "font-size": "14", "font-weight": "600" }, g);
      const sub = svgEl("text", { x, y: y + 48, "text-anchor": "middle", class: "pw-small" }, g);
      const sub2 = svgEl("text", { x, y: y + 62, "text-anchor": "middle", class: "pw-small" }, g);
      nodeEls[id] = { shape, value, sub, sub2 };
    }
    node("x1", "input x₁", "input");
    node("x2", "input x₂", "input");
    node("h1", "hidden 1", "hidden");
    node("h2", "hidden 2", "hidden");
    node("o", "output ŷ", "hidden");
    node("E", `error (y = ${Y})`, "error");

    // ---- state
    let s;
    function reset() {
      s = { w: { ...START }, step: 0, iter: 0, losses: [], prevE: 0, revealed: 0 };
      s.fw = forward(s.w);
      s.bw = backward(s.w, s.fw);
      s.losses.push(s.fw.E);
    }

    function pulse(fromId, toId) {
      if (reduceMotion) return;
      const [x1, y1] = P[fromId];
      const [x2, y2] = P[toId];
      const dot = svgEl("circle", { r: 5 }, gPulses);
      dot.style.fill = "var(--pw-accent)";
      const t0 = performance.now();
      const dur = 650;
      (function frame(now) {
        const t = Math.min(1, (now - t0) / dur);
        const k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        dot.setAttribute("cx", x1 + (x2 - x1) * k);
        dot.setAttribute("cy", y1 + (y2 - y1) * k);
        dot.style.opacity = String(1 - Math.max(0, t - 0.8) * 5);
        if (t < 1) requestAnimationFrame(frame);
        else dot.remove();
      })(t0);
    }

    // `revealed` = furthest step whose numbers are shown for this iteration.
    function draw(animate) {
      const step = STEPS[s.step];
      const r = s.revealed;

      for (const { line, label, grad, e } of Object.values(edgeEls)) {
        const w = s.w[e.id];
        line.style.stroke = w >= 0 ? "var(--pw-accent)" : "var(--pw-warm)";
        line.style.strokeWidth = String(1.5 + Math.min(Math.abs(w), 3) * 4);
        line.style.opacity = step.edges.length && !step.edges.includes(e.id) ? "0.25" : "0.85";
        line.classList.toggle("is-active", step.edges.includes(e.id));
        label.textContent = `${SUB[e.id]} = ${f3(w)}`;
        const showGrad = (["w5", "w6"].includes(e.id) && r >= 4) || (["w1", "w2", "w3", "w4"].includes(e.id) && r >= 6);
        grad.textContent = showGrad && r < 7 ? `∂E/∂${e.id} = ${f4(s.bw.g[e.id])}` : "";
        grad.style.fill = "var(--pw-accent)";
      }

      nodeEls.x1.value.textContent = String(X1);
      nodeEls.x2.value.textContent = String(X2);
      nodeEls.h1.value.textContent = r >= 1 ? f3(s.fw.a1) : "?";
      nodeEls.h2.value.textContent = r >= 1 ? f3(s.fw.a2) : "?";
      nodeEls.o.value.textContent = r >= 2 ? f3(s.fw.a3) : "?";
      nodeEls.E.value.textContent = r >= 2 ? f4(s.fw.E) : "?";
      nodeEls.h1.sub.textContent = r >= 1 ? `z = ${f3(s.fw.z1)}` : "";
      nodeEls.h2.sub.textContent = r >= 1 ? `z = ${f3(s.fw.z2)}` : "";
      nodeEls.o.sub.textContent = r >= 2 ? `z = ${f3(s.fw.z3)}` : "";
      nodeEls.o.sub2.textContent = r >= 3 && r < 7 ? `δ = ${f4(s.bw.d3)}` : "";
      nodeEls.h1.sub2.textContent = r >= 5 && r < 7 ? `δ = ${f4(s.bw.d1)}` : "";
      nodeEls.h2.sub2.textContent = r >= 5 && r < 7 ? `δ = ${f4(s.bw.d2)}` : "";
      for (const id of ["o", "h1", "h2"]) nodeEls[id].sub2.style.fill = "var(--pw-accent)";
      const backIds = step.back || [];
      for (const id of ["h1", "h2", "o"]) {
        nodeEls[id].shape.style.fill = backIds.includes(id) ? "var(--pw-panel)" : "var(--global-bg-color)";
      }

      if (animate) {
        for (const id of step.edges) {
          const e = edgeEls[id].e;
          if (step.dir === 1) pulse(e.from, e.to);
          else if (step.dir === -1) pulse(e.to, e.from);
        }
        if (s.step === 3) pulse("E", "o");
      }

      caption.innerHTML = `<span class="pw-small" style="opacity:.7">Iteration ${s.iter + 1} · step ${s.step + 1}/${STEPS.length}: ${step.name}</span><br>${step.caption(s)}`;
      if (window.MathJax && window.MathJax.typesetPromise) window.MathJax.typesetPromise([caption]).catch(() => {});

      progress.querySelectorAll("i").forEach((dot, i) => dot.classList.toggle("on", i <= s.step));
      // After the update the shown activations belong to the new weights, so going back would mix iterations.
      root.querySelector('[data-act="prev"]').disabled = s.step === 0 || Boolean(step.update);
      drawLoss();
    }

    function drawLoss() {
      lossSvg.innerHTML = "";
      const L = s.losses;
      const W = 720;
      const H = 120;
      const pad = 8;
      const max = Math.max(...L);
      svgEl("line", { x1: pad, y1: H - pad, x2: W - pad, y2: H - pad, stroke: "var(--pw-line)" }, lossSvg);
      const n = Math.max(L.length - 1, 1);
      const pts = L.map((v, i) => `${pad + ((W - 2 * pad) * i) / n},${H - pad - ((H - 2 * pad) * v) / max}`).join(" ");
      const line = svgEl("polyline", { points: pts, fill: "none", "stroke-width": 2.5, "stroke-linejoin": "round" }, lossSvg);
      line.style.stroke = "var(--pw-accent)";
      const last = pts.split(" ").pop().split(",");
      const dot = svgEl("circle", { cx: last[0], cy: last[1], r: 4 }, lossSvg);
      dot.style.fill = "var(--pw-accent)";
      lossLabel.textContent =
        `${s.iter} weight update${s.iter === 1 ? "" : "s"} so far · error ${f4(L[0])} → ${f4(L[L.length - 1])}` +
        ` · prediction ŷ = ${f3(forward(s.w).a3)} (target ${Y})`;
    }

    function applyUpdate() {
      s.prevE = s.fw.E;
      for (const k of Object.keys(s.w)) s.w[k] -= ALPHA * s.bw.g[k];
      s.iter++;
      s.fw = forward(s.w);
      s.losses.push(s.fw.E);
    }

    function next() {
      if (s.step === STEPS.length - 1) {
        // Start the next iteration from the updated weights.
        s.bw = backward(s.w, s.fw);
        s.step = 1;
        s.revealed = 1;
      } else {
        s.step++;
        s.revealed = Math.max(s.revealed, s.step);
        if (STEPS[s.step].update) applyUpdate();
      }
      draw(true);
    }

    function prev() {
      if (s.step === 0 || STEPS[s.step].update) return;
      s.step--;
      draw(false);
    }

    function train(n) {
      let left = n;
      if (s.step < STEPS.length - 1) {
        // Finish the current iteration; its gradients are already computed.
        applyUpdate();
        left--;
      }
      for (let i = 0; i < left; i++) {
        s.bw = backward(s.w, s.fw);
        applyUpdate();
      }
      s.bw = backward(s.w, s.fw);
      s.step = STEPS.length - 1;
      s.revealed = STEPS.length - 1;
      s.prevE = s.losses[s.losses.length - 2];
      draw(false);
    }

    root.querySelector('[data-act="next"]').addEventListener("click", next);
    root.querySelector('[data-act="prev"]').addEventListener("click", prev);
    root.querySelector('[data-act="train"]').addEventListener("click", () => train(100));
    root.querySelector('[data-act="reset"]').addEventListener("click", () => {
      reset();
      draw(false);
    });

    reset();
    draw(false);
  }

  function init() {
    document.querySelectorAll('[data-pw="backprop"]').forEach(mount);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
