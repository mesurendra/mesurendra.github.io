// Interactive figures for the "Command Line Tips and Tricks" post.
//   <div class="pw" data-pw="glob"></div>  type a wildcard, see which files match
//   <div class="pw" data-pw="pipe"></div>  step through a pipeline and see each stage's output
//   <div class="pw" data-pw="cron"></div>  cron line -> plain English + next run times
(function () {
  "use strict";

  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // ---------------------------------------------------------------- glob

  const FILES = [".bashrc", "a.py", "build.sh", "data.csv", "kafka.log", "notes.md", "readme.txt", "script.sh", "summary.pdf", "sync.sh", "utils.py"];
  const GLOBS = ["*", "*.sh", "*.??", "[ks]*", "[!ks]*", "?[ui]*", ".*"];

  // Shell glob -> RegExp. Like bash, a leading dot must be matched explicitly.
  function globToRe(glob) {
    let re = "";
    for (let i = 0; i < glob.length; i++) {
      const c = glob[i];
      if (c === "*") re += "[^/]*";
      else if (c === "?") re += "[^/]";
      else if (c === "[") {
        const end = glob.indexOf("]", i + 2);
        if (end < 0) re += "\\[";
        else {
          let set = glob.slice(i + 1, end);
          if (set[0] === "!") set = "^" + set.slice(1);
          re += `[${set.replace(/\\/g, "\\\\")}]`;
          i = end;
        }
      } else re += c.replace(/[.+^${}()|\\]/g, "\\$&");
    }
    return new RegExp(`^${re}$`);
  }

  function mountGlob(root) {
    root.innerHTML = `
      <p class="pw-title">Wildcard playground</p>
      <p class="pw-sub">Type a pattern or pick one. Matching files light up, exactly as <code>ls PATTERN</code> would list them.</p>
      <div class="pw-controls" style="margin-top:0">
        <label class="pw-glob-input"><span>$ ls</span><input type="text" value="*.??" spellcheck="false" autocomplete="off" aria-label="Glob pattern"></label>
      </div>
      <div class="pw-chips pw-glob-presets" role="group" aria-label="Example patterns"></div>
      <div class="pw-files"></div>
      <p class="pw-glob-note" aria-live="polite"></p>`;
    const input = root.querySelector("input");
    const filesEl = root.querySelector(".pw-files");
    const note = root.querySelector(".pw-glob-note");
    const presets = root.querySelector(".pw-glob-presets");
    for (const g of GLOBS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pw-btn";
      b.textContent = g;
      b.addEventListener("click", () => {
        input.value = g;
        render();
      });
      presets.appendChild(b);
    }
    const chips = FILES.map((f) => {
      const s = document.createElement("span");
      s.className = "pw-file";
      s.textContent = f;
      filesEl.appendChild(s);
      return s;
    });
    function render() {
      const g = input.value.trim() || "*";
      const re = globToRe(g);
      let n = 0;
      FILES.forEach((f, i) => {
        const hit = re.test(f) && (f[0] !== "." || g[0] === ".");
        chips[i].classList.toggle("is-hit", hit);
        n += hit;
      });
      presets.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === g)));
      const tip =
        g === "*"
          ? " Notice <code>.bashrc</code> is missing: <code>*</code> never matches a leading dot."
          : g === ".*"
            ? " Hidden files need the dot spelled out."
            : "";
      note.innerHTML = `<strong>${n}</strong> of ${FILES.length} match.${tip} <span class="pw-sub"><code>*</code> any run of characters · <code>?</code> exactly one · <code>[ks]</code> one of k, s · <code>[!ks]</code> anything but</span>`;
    }
    input.addEventListener("input", render);
    render();
  }

  // ---------------------------------------------------------------- pipeline

  const PS = [
    "USER       PID  COMMAND",
    "surendra  4121  python train.py --tag mypattern",
    "surendra  4377  vim notes.md",
    "surendra  4502  python eval.py --tag mypattern",
    "surendra  4610  grep mypattern",
  ];
  const STAGES = [
    { cmd: "ps aux", why: "every running process", out: () => PS },
    { cmd: "grep mypattern", why: "keep lines containing the pattern… including grep itself", out: (l) => l.filter((x) => x.includes("mypattern")) },
    { cmd: "grep -v grep", why: "drop the grep process", out: (l) => l.filter((x) => !x.includes("grep ")) },
    { cmd: "awk '{print $2}'", why: "keep column 2, the PID", out: (l) => l.map((x) => x.split(/\s+/)[1]) },
    { cmd: "xargs kill", why: "turn the lines into arguments and run one command", out: (l) => [`kill ${l.join(" ")}`] },
  ];

  function mountPipe(root) {
    root.innerHTML = `
      <p class="pw-title">Inside a pipeline</p>
      <p class="pw-sub">Each <code>|</code> feeds one command's output into the next. Click a stage to see what flows out of it.</p>
      <div class="pw-pipe" role="group" aria-label="Pipeline stages"></div>
      <div class="pw pw-term pw-pipe-out"><pre></pre></div>`;
    const bar = root.querySelector(".pw-pipe");
    const pre = root.querySelector("pre");
    const outs = [];
    STAGES.reduce((prev, st) => {
      const o = st.out(prev);
      outs.push(o);
      return o;
    }, []);
    const btns = STAGES.map((st, i) => {
      if (i) bar.insertAdjacentHTML("beforeend", '<span class="pw-pipe-bar" aria-hidden="true">|</span>');
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pw-btn";
      b.textContent = st.cmd;
      b.addEventListener("click", () => show(i));
      bar.appendChild(b);
      return b;
    });
    function show(i) {
      btns.forEach((b, j) => {
        b.setAttribute("aria-pressed", String(j === i));
        b.classList.toggle("is-done", j < i);
      });
      const lines = outs[i];
      const label = i === STAGES.length - 1 ? "runs" : `${lines.length} line${lines.length === 1 ? "" : "s"} out`;
      pre.innerHTML =
        `<span class="t-dim"># ${esc(STAGES[i].why)} → ${label}</span>\n` +
        lines.map((l) => (i === STAGES.length - 1 ? `<span class="t-ok">${esc(l)}</span>` : esc(l))).join("\n");
    }
    show(0);
  }

  // ---------------------------------------------------------------- cron

  const FIELDS = [
    { name: "minute", min: 0, max: 59 },
    { name: "hour", min: 0, max: 23 },
    { name: "day of month", min: 1, max: 31 },
    { name: "month", min: 1, max: 12, names: ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] },
    { name: "day of week", min: 0, max: 7, names: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
  ];
  const EXAMPLES = ["*/5 * * * *", "0 5,10,15,20 * * *", "30 9 * * 1-5", "0 0 1 * *", "15 2 * * 0"];

  function parseField(spec, f) {
    const set = new Set();
    for (const part of spec.split(",")) {
      const m = part.match(/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/);
      if (!m) throw new Error(`can't read "${part}" in the ${f.name} field`);
      let lo = m[1] === "*" ? f.min : Number(m[1]);
      let hi = m[1] === "*" ? f.max : m[2] !== undefined ? Number(m[2]) : m[3] ? f.max : lo;
      const step = m[3] ? Number(m[3]) : 1;
      if (lo < f.min || hi > f.max || lo > hi || step < 1) throw new Error(`${f.name} must be ${f.min}–${f.max}`);
      for (let v = lo; v <= hi; v += step) set.add(f.name === "day of week" && v === 7 ? 0 : v);
    }
    return set;
  }

  const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const pad = (n) => String(n).padStart(2, "0");

  function describe(specs, sets) {
    const [mi, ho, dom, mon, dow] = specs;
    const plain = (s) => /^\d+(,\d+)*$/.test(s);
    let when;
    if (plain(mi) && plain(ho))
      when = `at ${list([...sets[1]].sort((a, b) => a - b).flatMap((h) => [...sets[0]].sort((a, b) => a - b).map((m) => `${pad(h)}:${pad(m)}`)))}`;
    else {
      const m = mi === "*" ? "every minute" : /^\*\/\d+$/.test(mi) ? `every ${mi.slice(2)} minutes` : `at minute ${list([...sets[0]])}`;
      const h = ho === "*" ? "" : /^\*\/\d+$/.test(ho) ? ` of every ${ho.slice(2)}th hour` : ` past hour ${list([...sets[1]])}`;
      when = m + h;
    }
    const parts = [when];
    if (dom !== "*") parts.push(`on day ${list([...sets[2]])} of the month`);
    if (mon !== "*") parts.push(`in ${list([...sets[3]].map((v) => FIELDS[3].names[v]))}`);
    if (dow !== "*") parts.push(`${dom !== "*" ? "or " : ""}on ${list([...new Set([...sets[4]].map((v) => FIELDS[4].names[v]))])}`);
    if (dom === "*" && dow === "*" && mon === "*" && when.startsWith("at")) parts.push("every day");
    const s = parts.join(", ");
    return s[0].toUpperCase() + s.slice(1) + ".";
  }

  function nextRuns(specs, sets, n) {
    const out = [];
    const t = new Date();
    t.setSeconds(0, 0);
    t.setMinutes(t.getMinutes() + 1);
    const domStar = specs[2] === "*";
    const dowStar = specs[4] === "*";
    for (let i = 0; i < 366 * 1440 && out.length < n; i++) {
      const dayOk =
        domStar && dowStar
          ? true
          : domStar
            ? sets[4].has(t.getDay())
            : dowStar
              ? sets[2].has(t.getDate())
              : sets[2].has(t.getDate()) || sets[4].has(t.getDay());
      if (!sets[3].has(t.getMonth() + 1) || !dayOk) {
        t.setHours(24, 0, 0, 0);
        continue;
      }
      if (!sets[1].has(t.getHours())) {
        t.setHours(t.getHours() + 1, 0, 0, 0);
        continue;
      }
      if (sets[0].has(t.getMinutes())) out.push(new Date(t));
      t.setMinutes(t.getMinutes() + 1);
    }
    return out;
  }

  function mountCron(root) {
    root.innerHTML = `
      <p class="pw-title">Cron translator</p>
      <p class="pw-sub">Five time fields, then the command. Edit the schedule and read it back in plain English.</p>
      <label class="pw-glob-input pw-cron-input"><input type="text" value="${EXAMPLES[1]}" spellcheck="false" autocomplete="off" aria-label="Cron schedule"><span>python ~/db_track.py</span></label>
      <div class="pw-cron-fields" aria-hidden="true"></div>
      <div class="pw-chips" role="group" aria-label="Examples"></div>
      <div class="pw-readout" aria-live="polite"></div>`;
    const input = root.querySelector("input");
    const fieldsEl = root.querySelector(".pw-cron-fields");
    const out = root.querySelector(".pw-readout");
    const chips = root.querySelector(".pw-chips");
    for (const ex of EXAMPLES) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pw-btn";
      b.innerHTML = `<code>${ex}</code>`;
      b.addEventListener("click", () => {
        input.value = ex;
        render();
      });
      chips.appendChild(b);
    }
    function render() {
      const specs = input.value.trim().split(/\s+/);
      fieldsEl.innerHTML = FIELDS.map((f, i) => `<span><code>${esc(specs[i] || "?")}</code>${f.name}</span>`).join("");
      chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === input.value.trim())));
      try {
        if (specs.length !== 5) throw new Error(`need 5 fields, got ${specs.length}`);
        const sets = specs.map((s, i) => parseField(s, FIELDS[i]));
        const runs = nextRuns(specs, sets, 5);
        const fmt = (d) =>
          d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
        out.innerHTML = `<div class="pw-big" style="font-size:1.15rem">${esc(describe(specs, sets))}</div>
          <div class="pw-sub" style="margin:0.4rem 0 0">Next runs: ${runs.map(fmt).join(" · ") || "none in the next year"}</div>`;
      } catch (e) {
        out.innerHTML = `<span style="color:var(--pw-warm)">Not valid: ${esc(e.message)}.</span>`;
      }
    }
    input.addEventListener("input", render);
    render();
  }

  function init() {
    document.querySelectorAll('[data-pw="glob"]').forEach(mountGlob);
    document.querySelectorAll('[data-pw="pipe"]').forEach(mountPipe);
    document.querySelectorAll('[data-pw="cron"]').forEach(mountCron);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
