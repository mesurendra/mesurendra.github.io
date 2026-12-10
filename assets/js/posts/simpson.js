// Simpson's paradox as a seesaw: each treatment's overall success rate is the balance point of its two groups.
//   <div class="pw" data-pw="simpson"></div>
// Data: kidney stone treatments, Charig et al. (1986).
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const TOTAL = 350;
  const T = {
    A: { name: "Treatment A", small: 81 / 87, large: 192 / 263, mix: 263 / 350 },
    B: { name: "Treatment B", small: 234 / 270, large: 55 / 80, mix: 80 / 350 },
  };
  const LO = 0.6;
  const HI = 1.0;
  const X0 = 70;
  const X1 = 690;
  const sx = (r) => X0 + ((r - LO) / (HI - LO)) * (X1 - X0);
  const pct = (r) => `${Math.round(r * 100)}%`;

  function svgEl(tag, attrs = {}, parent) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }

  function mount(root) {
    const st = { A: T.A.mix, B: T.B.mix };
    root.innerHTML = `
      <p class="pw-title">Each overall rate is a balance point</p>
      <p class="pw-sub">Dot size = number of patients in that group. The overall success rate (◆) sits where the two dots balance.</p>
      <div class="pw-scroll" style="margin:0"><svg class="pw-graph" viewBox="0 0 720 320" role="img" aria-label="Success rates by stone size for two treatments" style="min-width:520px"></svg></div>
      <div class="pw-controls">
        <div class="pw-slider">
          <label for="pw-simp-a">A's patients with large stones <output data-k="A"></output></label>
          <input id="pw-simp-a" type="range" min="0" max="100" step="1" data-k="A">
        </div>
        <div class="pw-slider">
          <label for="pw-simp-b">B's patients with large stones <output data-k="B"></output></label>
          <input id="pw-simp-b" type="range" min="0" max="100" step="1" data-k="B">
        </div>
      </div>
      <div class="pw-controls">
        <button type="button" class="pw-btn pw-primary" data-act="fair">Give both the same mix</button>
        <button type="button" class="pw-btn" data-act="reset">Back to the real data</button>
      </div>
      <div class="pw-readout" aria-live="polite"></div>`;

    const svg = root.querySelector("svg");
    const readout = root.querySelector(".pw-readout");
    const inputs = [...root.querySelectorAll("input")];

    // axis
    svgEl("line", { x1: X0, y1: 292, x2: X1, y2: 292, stroke: "var(--pw-line)" }, svg);
    for (let r = 0.6; r <= 1.001; r += 0.1) {
      svgEl("line", { x1: sx(r), y1: 30, x2: sx(r), y2: 292, stroke: "var(--pw-line)", "stroke-dasharray": "2 4" }, svg);
      svgEl("text", { x: sx(r), y: 310, "text-anchor": "middle", class: "pw-small" }, svg).textContent = pct(r);
    }

    const rows = {};
    [
      ["A", 100],
      ["B", 228],
    ].forEach(([k, y]) => {
      const g = svgEl("g", {}, svg);
      svgEl("text", { x: X0 - 8, y: y - 52, "text-anchor": "start", class: "pw-val-sm" }, g).textContent = T[k].name;
      svgEl("line", { x1: sx(T[k].large), y1: y, x2: sx(T[k].small), y2: y, stroke: "var(--pw-muted)", "stroke-width": 3 }, g);
      const large = svgEl("circle", { cx: sx(T[k].large), cy: y, fill: "var(--pw-warm)", opacity: 0.85 }, g);
      const small = svgEl("circle", { cx: sx(T[k].small), cy: y, fill: "var(--global-theme-color)", opacity: 0.85 }, g);
      svgEl("text", { x: sx(T[k].large), y: y + 42, "text-anchor": "middle", class: "pw-small" }, g).textContent = `large stones ${pct(T[k].large)}`;
      svgEl("text", { x: sx(T[k].small), y: y + 42, "text-anchor": "middle", class: "pw-small" }, g).textContent = `small stones ${pct(T[k].small)}`;
      const diamond = svgEl(
        "path",
        { d: "M0,-11 L11,0 L0,11 L-11,0 Z", fill: "var(--global-text-color)", stroke: "var(--global-bg-color)", "stroke-width": 2 },
        g
      );
      diamond.style.transition = "transform 0.35s ease";
      const overall = svgEl("text", { y: y - 30, "text-anchor": "middle", class: "pw-val-sm" }, g);
      overall.style.transition = "x 0.35s ease";
      rows[k] = { y, large, small, diamond, overall };
    });

    function render() {
      const all = {};
      for (const k of ["A", "B"]) {
        const m = st[k];
        const r = rows[k];
        all[k] = m * T[k].large + (1 - m) * T[k].small;
        // circle area proportional to patient count (350 per treatment)
        r.large.setAttribute("r", Math.max(2, 26 * Math.sqrt(m)));
        r.small.setAttribute("r", Math.max(2, 26 * Math.sqrt(1 - m)));
        r.diamond.setAttribute("transform", `translate(${sx(all[k])},${r.y})`);
        r.overall.setAttribute("x", sx(all[k]));
        r.overall.textContent = `overall ${pct(all[k])}`;
      }
      inputs.forEach((inp) => {
        inp.value = String(Math.round(st[inp.dataset.k] * 100));
        root.querySelector(`output[data-k="${inp.dataset.k}"]`).textContent = `${Math.round(st[inp.dataset.k] * TOTAL)} of ${TOTAL}`;
      });
      const winner = all.A > all.B + 0.0005 ? "A" : all.B > all.A + 0.0005 ? "B" : null;
      readout.innerHTML =
        `Overall: A <strong>${pct(all.A)}</strong> vs B <strong>${pct(all.B)}</strong>. ` +
        (winner === "B"
          ? `<strong style="color:var(--pw-warm)">B looks better</strong>, even though A wins for small stones <em>and</em> for large stones. A's diamond is dragged left because A got most of the hard cases.`
          : winner === "A"
            ? `<strong style="color:var(--global-theme-color)">A looks better</strong>, which matches both groups. With a fair mix, the paradox disappears.`
            : `A tie.`);
    }

    inputs.forEach((inp) =>
      inp.addEventListener("input", () => {
        st[inp.dataset.k] = Number(inp.value) / 100;
        render();
      })
    );
    root.querySelector('[data-act="fair"]').addEventListener("click", () => {
      const m = (st.A + st.B) / 2;
      st.A = st.B = m;
      render();
    });
    root.querySelector('[data-act="reset"]').addEventListener("click", () => {
      st.A = T.A.mix;
      st.B = T.B.mix;
      render();
    });
    render();
  }

  // ---------------------------------------------------------------- trend version (made-up data)

  function fit(pts) {
    const n = pts.length;
    const mx = pts.reduce((a, p) => a + p[0], 0) / n;
    const my = pts.reduce((a, p) => a + p[1], 0) / n;
    let sxy = 0;
    let sxx = 0;
    for (const [x, y] of pts) {
      sxy += (x - mx) * (y - my);
      sxx += (x - mx) ** 2;
    }
    const b = sxy / sxx;
    return { b, a: my - b * mx, lo: Math.min(...pts.map((p) => p[0])), hi: Math.max(...pts.map((p) => p[0])) };
  }

  function mountTrend(root) {
    const AGES = ["20s", "30s", "40s", "50s", "60s"];
    const COLORS = ["#3a86ff", "#2a9d8f", "#8e5bd0", "#e8890c", "#e63946"];
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    const groups = AGES.map((_, g) => {
      const cx = 1.5 + g * 1.4;
      const cy = 160 + g * 22;
      return Array.from({ length: 18 }, () => {
        const x = cx + rand() * 1.1;
        return [x, cy - 9 * (x - cx) + rand() * 7];
      });
    });
    const all = groups.flat();
    const X = [0, 9];
    const Y = [120, 280];
    const px = (x) => 50 + ((x - X[0]) / (X[1] - X[0])) * 640;
    const py = (y) => 260 - ((y - Y[0]) / (Y[1] - Y[0])) * 240;

    root.innerHTML = `
      <p class="pw-title">The same flip, as a trend</p>
      <p class="pw-sub">Made-up data: weekly exercise vs cholesterol. The dashed line (everyone together) says more exercise goes with <em>higher</em> cholesterol. Now split by age.</p>
      <div class="pw-scroll" style="margin:0"><svg class="pw-graph" viewBox="0 0 720 300" role="img" aria-label="Scatter plot of exercise against cholesterol" style="min-width:520px"></svg></div>
      <div class="pw-controls"><button type="button" class="pw-btn pw-primary" data-act="split" aria-pressed="false">Color by age group</button></div>
      <ul class="pw-legend" style="visibility:hidden">${AGES.map((a, i) => `<li><span class="pw-swatch" style="background:${COLORS[i]}"></span>age ${a}</li>`).join("")}</ul>`;
    const svg = root.querySelector("svg");
    const btn = root.querySelector("button");
    const legend = root.querySelector(".pw-legend");
    svgEl("line", { x1: 50, y1: 260, x2: 690, y2: 260, stroke: "var(--pw-line)" }, svg);
    svgEl("line", { x1: 50, y1: 20, x2: 50, y2: 260, stroke: "var(--pw-line)" }, svg);
    svgEl("text", { x: 690, y: 284, "text-anchor": "end", class: "pw-small" }, svg).textContent = "hours of exercise per week →";
    svgEl("text", { x: 58, y: 30, "text-anchor": "start", class: "pw-small" }, svg).textContent = "↑ cholesterol";

    const dots = [];
    groups.forEach((pts, g) =>
      pts.forEach(([x, y]) => {
        const c = svgEl("circle", { cx: px(x), cy: py(y), r: 4.5, fill: "var(--pw-muted)", opacity: 0.75 }, svg);
        c.style.transition = "fill 0.5s ease";
        dots.push([c, g]);
      })
    );
    const line = (f, color, w) =>
      svgEl(
        "line",
        {
          x1: px(f.lo),
          y1: py(f.a + f.b * f.lo),
          x2: px(f.hi),
          y2: py(f.a + f.b * f.hi),
          stroke: color,
          "stroke-width": w,
          "stroke-linecap": "round",
        },
        svg
      );
    const overall = line(fit(all), "var(--global-text-color)", 3);
    overall.setAttribute("stroke-dasharray", "8 6");
    const groupLines = groups.map((pts, g) => {
      const l = line(fit(pts), COLORS[g], 3.5);
      l.style.transition = "opacity 0.5s ease 0.3s";
      l.style.opacity = 0;
      return l;
    });

    btn.addEventListener("click", () => {
      const on = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = on ? "Show everyone together" : "Color by age group";
      dots.forEach(([c, g]) => (c.style.fill = on ? COLORS[g] : ""));
      groupLines.forEach((l) => (l.style.opacity = on ? 1 : 0));
      legend.style.visibility = on ? "visible" : "hidden";
    });
  }

  function init() {
    document.querySelectorAll('[data-pw="simpson-trend"]').forEach(mountTrend);
    document.querySelectorAll('[data-pw="simpson"]').forEach(mount);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
