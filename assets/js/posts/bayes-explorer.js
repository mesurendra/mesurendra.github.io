// Interactive figures for the "Visual Explanation of Bayes Rule" post.
//   <div class="pw" data-pw="bayes-quiz"></div>      guess-the-answer quiz
//   <div class="pw" data-pw="bayes-explorer"></div>  1,000-person icon array with sliders
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const fmtPct = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`;
  const fmtInt = (x) => x.toLocaleString("en-US");

  function posterior(prior, sens, fpr) {
    const tp = sens * prior;
    const fp = fpr * (1 - prior);
    return tp / (tp + fp);
  }

  function el(tag, attrs = {}, html) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  // ---------------------------------------------------------------- quiz

  function mountQuiz(root) {
    const answer = posterior(0.01, 0.8, 0.096);
    root.classList.add("pw-quiz");
    root.innerHTML = `
      <p class="pw-title">Before reading on, make a guess</p>
      <p class="pw-sub">A woman's mammogram comes back positive. How likely is it that she has breast cancer?</p>
      <div class="pw-choices" role="group" aria-label="Your guess"></div>
      <p class="pw-verdict" aria-live="polite"></p>`;
    const choices = root.querySelector(".pw-choices");
    const verdict = root.querySelector(".pw-verdict");
    const options = [
      ["About 90%", false],
      ["About 80%", false],
      ["About 50%", false],
      ["About 8%", true],
      ["About 1%", false],
    ];
    for (const [label, right] of options) {
      const b = el("button", { type: "button", class: "pw-btn pw-choice", "aria-pressed": "false", "data-right": String(right) }, label);
      b.addEventListener("click", () => {
        choices.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", "true");
        verdict.innerHTML = right
          ? `<strong>Spot on.</strong> The answer is <strong>${fmtPct(answer)}</strong>. Most people, including many doctors, guess far higher. The pictures below show why.`
          : `<strong>Not quite.</strong> The answer is only <strong>${fmtPct(answer)}</strong>. ` +
            `If you guessed around 80%, you answered a different question: how often the test catches cancer, P(+ | cancer), ` +
            `not how often a positive test means cancer, P(cancer | +).`;
      });
      choices.appendChild(b);
    }
  }

  // ------------------------------------------------------- icon array

  const N = 1000;
  const COLS = 40;
  const CELL = 10;
  const ROWS = N / COLS;
  const MIN_FOCUS_COLS = 16;

  const CATS = {
    tp: { label: "Has cancer, test positive", fill: "var(--pw-accent)", stroke: "none" },
    fn: { label: "Has cancer, test missed it", fill: "transparent", stroke: "var(--pw-accent)" },
    fp: { label: "Healthy, test positive (false alarm)", fill: "var(--pw-warm)", stroke: "none" },
    tn: { label: "Healthy, test negative", fill: "var(--pw-line)", stroke: "none" },
  };

  function counts(prior, sens, fpr) {
    const sick = Math.round(N * prior);
    const tp = Math.round(sick * sens);
    const fp = Math.round((N - sick) * fpr);
    return { sick, tp, fn: sick - tp, fp, tn: N - sick - fp };
  }

  function mountExplorer(root) {
    const state = { prior: 0.01, sens: 0.8, fpr: 0.096, focus: false };

    root.innerHTML = `
      <p class="pw-title">1,000 women take the test</p>
      <p class="pw-sub">Each dot is one woman. Move the sliders, then show only the positive tests.</p>
      <svg viewBox="-2 -2 ${COLS * CELL + 4} ${ROWS * CELL + 4}" role="img" aria-label="Icon array of 1,000 women grouped by cancer status and test result"></svg>
      <ul class="pw-legend"></ul>
      <div class="pw-controls">
        <div class="pw-slider">
          <label for="pw-prior">Women who have cancer <output data-k="prior"></output></label>
          <input id="pw-prior" type="range" min="0.5" max="20" step="0.5" value="1" data-k="prior" data-scale="100">
        </div>
        <div class="pw-slider">
          <label for="pw-sens">Test catches cancer <output data-k="sens"></output></label>
          <input id="pw-sens" type="range" min="50" max="100" step="1" value="80" data-k="sens" data-scale="100">
        </div>
        <div class="pw-slider">
          <label for="pw-fpr">False alarm rate <output data-k="fpr"></output></label>
          <input id="pw-fpr" type="range" min="0.5" max="30" step="0.1" value="9.6" data-k="fpr" data-scale="100">
        </div>
      </div>
      <div class="pw-controls">
        <button type="button" class="pw-btn" data-act="focus" aria-pressed="false">Show only positive tests</button>
        <button type="button" class="pw-btn" data-act="reset">Reset to the example</button>
      </div>
      <div class="pw-readout" aria-live="polite"></div>`;

    const svg = root.querySelector("svg");
    const legend = root.querySelector(".pw-legend");
    const readout = root.querySelector(".pw-readout");
    const focusBtn = root.querySelector('[data-act="focus"]');

    for (const key of ["tp", "fn", "fp", "tn"]) {
      const c = CATS[key];
      legend.appendChild(
        el(
          "li",
          {},
          `<span class="pw-swatch" style="background:${c.fill};box-shadow:inset 0 0 0 1.5px ${c.stroke === "none" ? c.fill : c.stroke}"></span>${c.label}`
        )
      );
    }

    const dots = [];
    for (let i = 0; i < N; i++) {
      const d = document.createElementNS(SVG_NS, "circle");
      d.setAttribute("r", "3.4");
      d.setAttribute("class", "pw-dot");
      d.style.strokeWidth = "1.4";
      svg.appendChild(d);
      dots.push(d);
    }

    function place(d, col, row) {
      d.style.transform = `translate(${col * CELL + CELL / 2}px, ${row * CELL + CELL / 2}px)`;
    }

    function render() {
      const c = counts(state.prior, state.sens, state.fpr);
      const order = [...Array(c.tp).fill("tp"), ...Array(c.fn).fill("fn"), ...Array(c.fp).fill("fp"), ...Array(c.tn).fill("tn")];
      const positives = c.tp + c.fp;
      const focusCols = Math.max(MIN_FOCUS_COLS, Math.ceil(positives / ROWS));
      const focusRows = Math.ceil(positives / focusCols);
      const x0 = Math.floor((COLS - focusCols) / 2);
      const y0 = Math.max(0, (ROWS - focusRows) / 2);
      let p = 0;

      order.forEach((cat, i) => {
        const d = dots[i];
        const style = CATS[cat];
        d.style.fill = style.fill;
        d.style.stroke = style.stroke;
        const isPos = cat === "tp" || cat === "fp";
        if (state.focus && isPos) {
          place(d, x0 + (p % focusCols), y0 + Math.floor(p / focusCols));
          p++;
          d.style.opacity = "1";
        } else {
          place(d, i % COLS, Math.floor(i / COLS));
          d.style.opacity = state.focus ? "0.06" : "1";
        }
      });

      const post = posterior(state.prior, state.sens, state.fpr);
      readout.innerHTML = `
        Out of ${fmtInt(N)} women, <strong>${c.sick}</strong> have cancer and the test catches <strong>${c.tp}</strong> of them.
        But <strong>${c.fp}</strong> healthy women also test positive.
        So of the <strong>${positives}</strong> positive tests, only <strong>${c.tp}</strong> are cancer.
        <div class="pw-bar" aria-hidden="true">
          <span style="width:${positives ? (100 * c.tp) / positives : 0}%;background:var(--pw-accent)"></span>
          <span style="width:${positives ? (100 * c.fp) / positives : 0}%;background:var(--pw-warm)"></span>
        </div>
        P(cancer | positive test) = <span class="pw-big">${fmtPct(post)}</span>`;

      root.querySelectorAll("output").forEach((o) => {
        o.textContent = fmtPct(state[o.dataset.k], o.dataset.k === "sens" ? 0 : 1);
      });
    }

    root.querySelectorAll('input[type="range"]').forEach((input) => {
      input.addEventListener("input", () => {
        state[input.dataset.k] = Number(input.value) / Number(input.dataset.scale);
        render();
      });
    });

    focusBtn.addEventListener("click", () => {
      state.focus = !state.focus;
      focusBtn.setAttribute("aria-pressed", String(state.focus));
      focusBtn.textContent = state.focus ? "Show everyone" : "Show only positive tests";
      render();
    });

    root.querySelector('[data-act="reset"]').addEventListener("click", () => {
      Object.assign(state, { prior: 0.01, sens: 0.8, fpr: 0.096 });
      root.querySelector("#pw-prior").value = "1";
      root.querySelector("#pw-sens").value = "80";
      root.querySelector("#pw-fpr").value = "9.6";
      render();
    });

    render();
  }

  function init() {
    document.querySelectorAll('[data-pw="bayes-quiz"]').forEach(mountQuiz);
    document.querySelectorAll('[data-pw="bayes-explorer"]').forEach(mountExplorer);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
