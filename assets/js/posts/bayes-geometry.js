// Geometry and odds views for the "Visual Explanation of Bayes Rule" post.
//   <div class="pw" data-pw="bayes-square"></div>  probability as area; conditioning = zooming into the positive tests
//   <div class="pw" data-pw="bayes-update"></div>  repeated tests: prior odds x likelihood ratio
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const lerp = (a, b, t) => a + (b - a) * t;

  const PRIOR = 0.01;
  const SENS = 0.8;
  const FPR = 0.096;

  function svgEl(tag, attrs = {}, parent) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }

  function slider(id, label, min, max, step, value) {
    return `<div class="pw-slider">
        <label for="${id}">${label} <output></output></label>
        <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">
      </div>`;
  }

  // ------------------------------------------------------------ area square

  const CATS = {
    tp: { fill: "var(--pw-accent)", label: "cancer, test +" },
    fn: { fill: "var(--pw-accent)", opacity: 0.22, label: "cancer, missed" },
    fp: { fill: "var(--pw-warm)", label: "false alarm" },
    tn: { fill: "var(--pw-line)", label: "healthy, test −" },
  };

  function mountSquare(root) {
    const S = { x: 4, y: 34, w: 592, h: 300 };
    root.innerHTML = `
      <p class="pw-title">Probability as area</p>
      <p class="pw-sub">The square is everyone, drawn to scale. Column widths are how common cancer is; heights inside each column are how the test behaves.</p>
      <svg class="pw-graph" viewBox="0 0 600 340" role="img" aria-label="Unit square split by cancer status and test result"></svg>
      <ul class="pw-legend"></ul>
      <div class="pw-controls">
        ${slider("pw-sq-prior", "Women who have cancer", 0.5, 50, 0.5, PRIOR * 100)}
        ${slider("pw-sq-sens", "Test catches cancer", 50, 100, 1, SENS * 100)}
        ${slider("pw-sq-fpr", "False alarm rate", 0.5, 30, 0.1, FPR * 100)}
      </div>
      <div class="pw-controls">
        <button type="button" class="pw-btn pw-primary" data-act="condition">A test comes back positive</button>
        <button type="button" class="pw-btn" data-act="reset">Reset to the example</button>
      </div>
      <div class="pw-readout" aria-live="polite"></div>`;

    const svg = root.querySelector("svg");
    const readout = root.querySelector(".pw-readout");
    const btn = root.querySelector('[data-act="condition"]');
    const inputs = [...root.querySelectorAll('input[type="range"]')];
    const keys = ["prior", "sens", "fpr"];
    const st = { prior: PRIOR, sens: SENS, fpr: FPR, cond: false };

    const legend = root.querySelector(".pw-legend");
    for (const c of Object.values(CATS)) {
      const li = document.createElement("li");
      li.innerHTML = `<span class="pw-swatch" style="border-radius:3px;background:${c.fill};opacity:${c.opacity || 1}"></span>${c.label}`;
      legend.appendChild(li);
    }

    svgEl("rect", { x: S.x, y: S.y, width: S.w, height: S.h, fill: "none", stroke: "var(--pw-line)", "stroke-width": 1 }, svg);
    const rects = {};
    for (const [k, c] of Object.entries(CATS)) {
      rects[k] = svgEl("rect", { fill: c.fill, stroke: "var(--global-bg-color)", "stroke-width": 1 }, svg);
      rects[k].style.fill = c.fill;
    }
    const inner = {};
    for (const k of Object.keys(CATS)) inner[k] = svgEl("text", { "text-anchor": "middle", class: "pw-val-sm", style: "font-size:17px" }, svg);
    const headL = svgEl("text", { y: S.y - 14, "text-anchor": "start", class: "pw-val-sm", style: "font-size:17px" }, svg);
    const headR = svgEl("text", { x: S.x + S.w, y: S.y - 14, "text-anchor": "end", class: "pw-val-sm", style: "font-size:17px" }, svg);
    const tick = svgEl("line", { y1: S.y - 10, y2: S.y - 1, stroke: "var(--global-text-color)", "stroke-width": 1.5 }, svg);

    // Geometry for both states. Positive tests sit at the bottom of each column.
    function layout(cond) {
      const { prior: p, sens: s, fpr: f } = st;
      if (!cond) {
        const cw = p * S.w;
        return {
          tp: [S.x, S.y + S.h * (1 - s), cw, S.h * s, 1],
          fn: [S.x, S.y, cw, S.h * (1 - s), CATS.fn.opacity],
          fp: [S.x + cw, S.y + S.h * (1 - f), S.w - cw, S.h * f, 1],
          tn: [S.x + cw, S.y, S.w - cw, S.h * (1 - f), 1],
        };
      }
      const post = (p * s) / (p * s + (1 - p) * f);
      const cw = post * S.w;
      return {
        tp: [S.x, S.y, cw, S.h, 1],
        fn: [S.x, S.y, cw, 0, 0],
        fp: [S.x + cw, S.y, S.w - cw, S.h, 1],
        tn: [S.x + cw, S.y, S.w - cw, 0, 0],
      };
    }

    function paint(g, t) {
      for (const k of Object.keys(CATS)) {
        const [x, y, w, h, o] = g[k];
        Object.entries({ x, y, width: Math.max(0, w), height: Math.max(0, h) }).forEach(([a, v]) => rects[k].setAttribute(a, v));
        rects[k].style.opacity = o;
        const fits = w > 130 && h > 26 && o > 0.15;
        inner[k].setAttribute("x", x + w / 2);
        inner[k].setAttribute("y", y + h / 2 + 6);
        inner[k].textContent = fits ? CATS[k].label : "";
      }
      const colW = g.tp[2];
      tick.setAttribute("x1", S.x + colW / 2);
      tick.setAttribute("x2", S.x + colW / 2);
      headL.setAttribute("x", S.x);
      if (t === 1 && st.cond) {
        const post = colW / S.w;
        headL.textContent = `cancer: ${pct(post)} of positives`;
        headR.textContent = `false alarms: ${pct(1 - post)}`;
      } else if (!st.cond) {
        headL.textContent = `cancer ${pct(st.prior)}`;
        headR.textContent = `healthy ${pct(1 - st.prior)}`;
      } else {
        headL.textContent = "";
        headR.textContent = "";
      }
    }

    let anim = null;
    function animate(from, to) {
      if (anim) cancelAnimationFrame(anim);
      if (reduceMotion) return paint(to, 1);
      const t0 = performance.now();
      const frame = (now) => {
        const t = Math.min(1, (now - t0) / 1100);
        const e = ease(t);
        const g = {};
        for (const k of Object.keys(to)) g[k] = to[k].map((v, i) => lerp(from[k][i], v, e));
        paint(g, t);
        if (t < 1) anim = requestAnimationFrame(frame);
      };
      anim = requestAnimationFrame(frame);
    }

    function describe() {
      const { prior: p, sens: s, fpr: f } = st;
      const tp = p * s;
      const fp = (1 - p) * f;
      const post = tp / (tp + fp);
      readout.innerHTML = st.cond
        ? `We know the test was positive, so everything else is gone and the positive areas are stretched to fill the square: <strong>they are the new everyone</strong>.
           Cancer's share of it is
           <div style="margin:.35rem 0">${tp.toFixed(4)} / (${tp.toFixed(4)} + ${fp.toFixed(4)}) = <span class="pw-big">${pct(post)}</span></div>
           That is all conditioning is: throw away what the evidence rules out, then re-measure.`
        : `Pink area (cancer <em>and</em> positive): ${pct(p)} × ${pct(s, 0)} = <strong>${tp.toFixed(4)}</strong>.
           Orange area (healthy <em>and</em> positive): ${pct(1 - p)} × ${pct(f)} = <strong>${fp.toFixed(4)}</strong>.
           The orange area is <strong>${(fp / tp).toFixed(1)}×</strong> the pink one. Now press the button.`;
      btn.textContent = st.cond ? "Show everyone again" : "A test comes back positive";
      btn.setAttribute("aria-pressed", String(st.cond));
      inputs.forEach((inp, i) => {
        inp.previousElementSibling.querySelector("output").textContent = pct(st[keys[i]], keys[i] === "sens" ? 0 : 1);
      });
    }

    inputs.forEach((inp, i) =>
      inp.addEventListener("input", () => {
        st[keys[i]] = Number(inp.value) / 100;
        if (anim) cancelAnimationFrame(anim);
        paint(layout(st.cond), 1);
        describe();
      })
    );
    btn.addEventListener("click", () => {
      const from = layout(st.cond);
      st.cond = !st.cond;
      describe();
      animate(from, layout(st.cond));
    });
    root.querySelector('[data-act="reset"]').addEventListener("click", () => {
      Object.assign(st, { prior: PRIOR, sens: SENS, fpr: FPR, cond: false });
      inputs.forEach((inp, i) => (inp.value = String(st[keys[i]] * 100)));
      if (anim) cancelAnimationFrame(anim);
      paint(layout(false), 1);
      describe();
    });

    paint(layout(false), 1);
    describe();
  }

  // ------------------------------------------------------------ repeated tests

  function odds(p) {
    if (p <= 0) return "0";
    if (p >= 1) return "∞";
    return p < 0.5 ? `1 : ${((1 - p) / p).toFixed(1)}` : `${(p / (1 - p)).toFixed(1)} : 1`;
  }

  function mountUpdate(root) {
    const LR_POS = SENS / FPR;
    const LR_NEG = (1 - SENS) / (1 - FPR);
    const MAX = 6;
    root.innerHTML = `
      <p class="pw-title">Updating, one test at a time</p>
      <p class="pw-sub">Each result multiplies the odds by a fixed number: ×${LR_POS.toFixed(2)} for a positive test, ×${LR_NEG.toFixed(3)} for a negative one. Yesterday's posterior is today's prior.</p>
      <div class="pw-upd-rows"></div>
      <div class="pw-controls">
        <button type="button" class="pw-btn pw-primary" data-act="pos">Test positive</button>
        <button type="button" class="pw-btn" data-act="neg">Test negative</button>
        <button type="button" class="pw-btn" data-act="reset">Start over</button>
      </div>
      <div class="pw-step-caption" aria-live="polite"></div>`;

    const rowsEl = root.querySelector(".pw-upd-rows");
    const caption = root.querySelector(".pw-step-caption");
    const btnPos = root.querySelector('[data-act="pos"]');
    const btnNeg = root.querySelector('[data-act="neg"]');
    let history;

    function reset() {
      history = [{ label: "Before any test", p: PRIOR }];
      render();
    }

    function add(positive) {
      if (history.length > MAX) return;
      const prev = history[history.length - 1].p;
      const lr = positive ? LR_POS : LR_NEG;
      const o = (prev / (1 - prev)) * lr;
      history.push({ label: `Test ${history.length}: ${positive ? "positive" : "negative"}`, p: o / (1 + o), lr, prev, positive });
      render();
    }

    function render() {
      rowsEl.innerHTML = history
        .map(
          (h, i) => `
        <div class="pw-upd-row${i === history.length - 1 ? " is-new" : ""}">
          <span class="pw-upd-label">${h.label}</span>
          <span class="pw-upd-track"><span class="pw-upd-fill" style="width:${Math.max(0.6, h.p * 100)}%"></span></span>
          <span class="pw-upd-val"><strong>${pct(h.p)}</strong> <span class="pw-upd-odds">odds ${odds(h.p)}</span></span>
        </div>`
        )
        .join("");
      // Let the newest bar grow from the previous value.
      const last = history[history.length - 1];
      const fill = rowsEl.querySelector(".is-new .pw-upd-fill");
      if (history.length > 1 && fill && !reduceMotion) {
        fill.style.width = `${Math.max(0.6, last.prev * 100)}%`;
        requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = `${Math.max(0.6, last.p * 100)}%`)));
      }
      caption.innerHTML =
        history.length === 1
          ? `Start at the base rate: 1 woman in 100 has cancer, odds <strong>1 : 99</strong>. Press <em>Test positive</em>.`
          : `Odds ${odds(last.prev)} × <strong>${last.lr.toFixed(last.positive ? 2 : 3)}</strong> = odds ${odds(last.p)}, which is <strong>${pct(last.p)}</strong>. ` +
            (last.positive
              ? "A positive result is 8.33 times more likely from a woman with cancer than from a healthy one, so it multiplies the odds by 8.33."
              : "A negative result is about 4.5 times more likely from a healthy woman, so it divides the odds by about 4.5.");
      btnPos.disabled = btnNeg.disabled = history.length > MAX;
    }

    btnPos.addEventListener("click", () => add(true));
    btnNeg.addEventListener("click", () => add(false));
    root.querySelector('[data-act="reset"]').addEventListener("click", reset);
    reset();
  }

  function init() {
    document.querySelectorAll('[data-pw="bayes-square"]').forEach(mountSquare);
    document.querySelectorAll('[data-pw="bayes-update"]').forEach(mountUpdate);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
