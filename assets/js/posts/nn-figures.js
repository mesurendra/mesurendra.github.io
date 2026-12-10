// Static diagrams for the backprop post, drawn as inline SVG so they follow the light/dark theme.
//   <div data-fig="detail"></div>  the 2-2-1 network split into ×, Σ and f units; click a weight to see its gradient path
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const MUL = "#2a9d8f";
  const SUM = "#e76f51";
  const ACT = "#8e5bd0";
  const PINK = "#d63bcf";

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

  function base(el, viewBox, label) {
    const svg = svgEl("svg", { viewBox, role: "img", "aria-label": label, class: "pw-graph" });
    const id = "pw-arrow-" + Math.random().toString(36).slice(2, 8);
    const marker = svgEl(
      "marker",
      { id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 10, markerHeight: 10, markerUnits: "userSpaceOnUse", orient: "auto" },
      svgEl("defs", {}, svg)
    );
    svgEl("path", { d: "M0,0 L10,5 L0,10 z", fill: "var(--global-text-color-light)" }, marker);
    const scroller = document.createElement("div");
    scroller.className = "pw-scroll";
    scroller.style.margin = "0";
    scroller.appendChild(svg);
    el.appendChild(scroller);
    const arrow = (x1, y1, x2, y2) =>
      svgEl("line", { x1, y1, x2, y2, stroke: "var(--global-text-color-light)", "stroke-width": 1.6, "marker-end": `url(#${id})` }, svg);
    return { svg, arrow };
  }

  // Unit vector from a to b, to stop arrows at a node's edge.
  function trim(x1, y1, x2, y2, r1, r2) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    return [x1 + ux * r1, y1 + uy * r1, x2 - ux * r2, y2 - uy * r2];
  }

  function detail(el) {
    const { svg, arrow } = base(el, "0 0 720 340", "Toy network drawn as multiplier, summation and non-linearity units");
    const Y1 = 60;
    const Y2 = 260;
    const YO = 160;
    const nodes = {
      x1: [30, Y1],
      x2: [30, Y2],
      m1: [120, Y1],
      m2: [120, 115],
      m3: [120, 205],
      m4: [120, Y2],
      s1: [220, Y1],
      s2: [220, Y2],
      f1: [320, Y1],
      f2: [320, Y2],
      m5: [430, Y1],
      m6: [430, Y2],
      s3: [540, YO],
      f3: [635, YO],
    };
    const r = { m: 18, s: 20, f: 20, x: 14 };
    const rings = {};
    const rad = (id) => r[id[0]];
    const lines = {};
    const link = (a, b, label, ldx = 0, ldy = -8) => {
      const [x1, y1, x2, y2] = trim(...nodes[a], ...nodes[b], rad(a) + 2, rad(b) + 3);
      lines[`${a}-${b}`] = arrow(x1, y1, x2, y2);
      if (label) text(svg, (x1 + x2) / 2 + ldx, (y1 + y2) / 2 + ldy, label, { "font-size": 14 });
    };
    link("x1", "m1");
    link("x1", "m2");
    link("x2", "m3");
    link("x2", "m4");
    link("m1", "s1");
    link("m3", "s1");
    link("m2", "s2");
    link("m4", "s2");
    link("s1", "f1", "z₁⁽²⁾");
    link("s2", "f2", "z₂⁽²⁾");
    link("f1", "m5", "a₁⁽²⁾");
    link("f2", "m6", "a₂⁽²⁾");
    link("m5", "s3");
    link("m6", "s3");
    link("s3", "f3", "z₁⁽³⁾", 0, -10);
    lines.out = arrow(nodes.f3[0] + 22, YO, 690, YO);
    text(svg, 706, YO + 7, "ŷ", { "font-size": 22, fill: PINK, "font-weight": 600 });
    text(svg, 668, YO - 10, "a₁⁽³⁾", { "font-size": 14 });

    for (const [id, [x, y]] of Object.entries(nodes)) {
      const k = id[0];
      if (k === "x") text(svg, x, y + 7, id === "x1" ? "x₁" : "x₂", { "font-size": 20, fill: PINK, "font-weight": 600 });
      if (k === "m") {
        const ring = svgEl("circle", { cx: x, cy: y, r: r.m + 5, fill: "none", stroke: PINK, "stroke-width": 2.5, opacity: 0 }, svg);
        const c = svgEl(
          "circle",
          { cx: x, cy: y, r: r.m, fill: MUL, tabindex: 0, role: "button", "aria-label": `Show the gradient path for w${id[1]}` },
          svg
        );
        c.style.cursor = "pointer";
        c.addEventListener("click", () => select(id));
        c.addEventListener("keydown", (ev) => (ev.key === "Enter" || ev.key === " ") && (ev.preventDefault(), select(id)));
        rings[id] = ring;
        text(svg, x, y + 6, "×", { "font-size": 20, fill: "#fff", stroke: "none" }).style.pointerEvents = "none";
        text(svg, x, y - 25, "w" + "₁₂₃₄₅₆"[Number(id[1]) - 1], { "font-size": 14 });
      }
      if (k === "s") {
        svgEl("rect", { x: x - r.s, y: y - r.s, width: 2 * r.s, height: 2 * r.s, rx: 5, fill: SUM }, svg);
        text(svg, x, y + 7, "Σ", { "font-size": 20, fill: "#fff", stroke: "none" });
      }
      if (k === "f") {
        svgEl("rect", { x: x - r.f, y: y - r.f, width: 2 * r.f, height: 2 * r.f, rx: 5, fill: ACT }, svg);
        text(svg, x, y + 6, "f", { "font-size": 20, fill: "#fff", stroke: "none", "font-style": "italic" });
      }
    }
    // Click a weight: highlight the path its gradient takes back from the output.
    const PATHS = {
      m1: ["x1-m1", ["m1-s1", "s1-f1", "f1-m5", "m5-s3", "s3-f3", "out"], "δ₁⁽³⁾ · w₅ · f′(z₁⁽²⁾) · x₁ = δ₁⁽²⁾ · x₁"],
      m3: ["x2-m3", ["m3-s1", "s1-f1", "f1-m5", "m5-s3", "s3-f3", "out"], "δ₁⁽³⁾ · w₅ · f′(z₁⁽²⁾) · x₂ = δ₁⁽²⁾ · x₂"],
      m2: ["x1-m2", ["m2-s2", "s2-f2", "f2-m6", "m6-s3", "s3-f3", "out"], "δ₁⁽³⁾ · w₆ · f′(z₂⁽²⁾) · x₁ = δ₂⁽²⁾ · x₁"],
      m4: ["x2-m4", ["m4-s2", "s2-f2", "f2-m6", "m6-s3", "s3-f3", "out"], "δ₁⁽³⁾ · w₆ · f′(z₂⁽²⁾) · x₂ = δ₂⁽²⁾ · x₂"],
      m5: ["f1-m5", ["m5-s3", "s3-f3", "out"], "(ŷ − y) · f′(z₁⁽³⁾) · a₁⁽²⁾ = δ₁⁽³⁾ · a₁⁽²⁾"],
      m6: ["f2-m6", ["m6-s3", "s3-f3", "out"], "(ŷ − y) · f′(z₁⁽³⁾) · a₂⁽²⁾ = δ₁⁽³⁾ · a₂⁽²⁾"],
    };
    function select(id) {
      const [input, path, formula] = PATHS[id];
      for (const [key, line] of Object.entries(lines)) {
        const onPath = path.includes(key);
        const isInput = key === input;
        line.style.stroke = onPath ? PINK : isInput ? "#e8890c" : "";
        line.style.strokeWidth = onPath || isInput ? "3.2" : "";
        line.style.opacity = onPath || isInput ? "1" : "0.3";
      }
      for (const [k, ring] of Object.entries(rings)) ring.setAttribute("opacity", k === id ? 1 : 0);
      caption.innerHTML = `<strong>∂E/∂w${"₁₂₃₄₅₆"[Number(id[1]) - 1]}</strong> = ${formula}<br><span class="pw-sub">Pink: the path back from the output, one local slope per step. Orange: the value flowing into the weight. Click another weight.</span>`;
    }

    const legend = [
      [MUL, "multiply by a weight"],
      [SUM, "sum"],
      [ACT, "non-linearity f"],
    ];
    let lx = 150;
    for (const [color, label] of legend) {
      svgEl("rect", { x: lx, y: 318, width: 12, height: 12, rx: 3, fill: color }, svg);
      text(svg, lx + 18, 329, label, { "font-size": 14, "text-anchor": "start", fill: "var(--global-text-color-light)" });
      lx += 30 + label.length * 7.5;
    }
    const caption = document.createElement("p");
    caption.className = "pw-fig-caption";
    caption.setAttribute("aria-live", "polite");
    el.appendChild(caption);
    select("m1");
  }

  function init() {
    document.querySelectorAll('[data-fig="detail"]').forEach(detail);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
