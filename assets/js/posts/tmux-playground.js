// A tiny tmux simulator for the tmux cheatsheet post.
//   <div class="pw" data-pw="tmux"></div>
// Click the buttons, or focus the screen and press the real keys (Ctrl+b, then %).
(function () {
  "use strict";

  const SESSION = "work";

  function mount(root) {
    root.innerHTML = `
      <p class="pw-title">Try it: a pretend tmux session</p>
      <p class="pw-sub">Click a shortcut, or click the screen and press the real keys: <kbd>Ctrl</kbd>+<kbd>b</kbd>, then the command key.</p>
      <div class="pw-tmux-screen" tabindex="0" role="application" aria-label="tmux simulator. Press Control b then a command key.">
        <div class="pw-tmux-panes"></div>
        <div class="pw-tmux-status"></div>
      </div>
      <div class="pw-tmux-keys"></div>
      <p class="pw-tmux-hint" aria-live="polite"></p>`;

    const screen = root.querySelector(".pw-tmux-screen");
    const panesEl = root.querySelector(".pw-tmux-panes");
    const statusEl = root.querySelector(".pw-tmux-status");
    const keysEl = root.querySelector(".pw-tmux-keys");
    const hintEl = root.querySelector(".pw-tmux-hint");

    let nextPaneId;
    let state;
    let prefix = false;

    function newPane() {
      return { id: nextPaneId++ };
    }

    function reset() {
      nextPaneId = 0;
      const p = newPane();
      state = { windows: [{ root: p, active: p.id }], current: 0, mode: "attached" };
    }

    const win = () => state.windows[state.current];

    // ---- layout: pane tree -> rectangles in percent
    function layout(node, r, out) {
      if (node.split === undefined) {
        out.push({ id: node.id, ...r });
        return out;
      }
      if (node.split === "lr") {
        layout(node.a, { x: r.x, y: r.y, w: r.w / 2, h: r.h }, out);
        layout(node.b, { x: r.x + r.w / 2, y: r.y, w: r.w / 2, h: r.h }, out);
      } else {
        layout(node.a, { x: r.x, y: r.y, w: r.w, h: r.h / 2 }, out);
        layout(node.b, { x: r.x, y: r.y + r.h / 2, w: r.w, h: r.h / 2 }, out);
      }
      return out;
    }

    function replaceLeaf(node, id, fn) {
      if (node.split === undefined) return node.id === id ? fn(node) : node;
      return { ...node, a: replaceLeaf(node.a, id, fn), b: replaceLeaf(node.b, id, fn) };
    }

    function removeLeaf(node, id) {
      if (node.split === undefined) return node.id === id ? null : node;
      const a = removeLeaf(node.a, id);
      const b = removeLeaf(node.b, id);
      if (!a) return b;
      if (!b) return a;
      return { ...node, a, b };
    }

    // ---- actions
    const ACTIONS = {
      splitLR: { keys: ["%"], label: "split left | right", run: () => split("lr") },
      splitTB: { keys: ['"'], label: "split top / bottom", run: () => split("tb") },
      left: { keys: ["←"], code: "ArrowLeft", label: "pane left", run: () => move(-1, 0) },
      right: { keys: ["→"], code: "ArrowRight", label: "pane right", run: () => move(1, 0) },
      up: { keys: ["↑"], code: "ArrowUp", label: "pane up", run: () => move(0, -1) },
      down: { keys: ["↓"], code: "ArrowDown", label: "pane down", run: () => move(0, 1) },
      newWin: { keys: ["c"], label: "new window", run: newWindow },
      next: { keys: ["n"], label: "next window", run: () => switchWindow(1) },
      prev: { keys: ["p"], label: "previous window", run: () => switchWindow(-1) },
      zoom: { keys: ["z"], label: "zoom pane", run: zoom },
      detach: { keys: ["d"], label: "detach", run: detach },
      exit: { keys: ["Ctrl", "d"], noPrefix: true, label: "close pane (exit)", run: closePane },
    };

    function zoom() {
      const w = win();
      if (w.root.split === undefined) return "Only one pane, nothing to zoom.";
      w.zoomed = !w.zoomed;
      return w.zoomed ? "Zoomed: the pane fills the window. C-b z again to restore." : "Back to the split layout.";
    }

    function split(dir) {
      const w = win();
      w.zoomed = false;
      let created;
      w.root = replaceLeaf(w.root, w.active, (leaf) => {
        created = newPane();
        return { split: dir, a: leaf, b: created };
      });
      w.active = created.id;
      return `New pane ${created.id} ${dir === "lr" ? "to the right" : "below"}.`;
    }

    function move(dx, dy) {
      if (win().zoomed) return "Unzoom first (C-b z).";
      const rects = layout(win().root, { x: 0, y: 0, w: 100, h: 100 }, []);
      const cur = rects.find((r) => r.id === win().active);
      const cx = cur.x + cur.w / 2;
      const cy = cur.y + cur.h / 2;
      let best = null;
      for (const r of rects) {
        if (r.id === cur.id) continue;
        const ok =
          (dx > 0 && r.x >= cur.x + cur.w - 0.01) ||
          (dx < 0 && r.x + r.w <= cur.x + 0.01) ||
          (dy > 0 && r.y >= cur.y + cur.h - 0.01) ||
          (dy < 0 && r.y + r.h <= cur.y + 0.01);
        const overlap = dx ? r.y < cur.y + cur.h && r.y + r.h > cur.y : r.x < cur.x + cur.w && r.x + r.w > cur.x;
        if (!ok || !overlap) continue;
        const d = Math.hypot(r.x + r.w / 2 - cx, r.y + r.h / 2 - cy);
        if (!best || d < best.d) best = { id: r.id, d };
      }
      if (!best) return "No pane in that direction.";
      win().active = best.id;
      return `Moved to pane ${best.id}.`;
    }

    function newWindow() {
      const p = newPane();
      state.windows.push({ root: p, active: p.id });
      state.current = state.windows.length - 1;
      return `Window ${state.current} created. The status bar marks the current window with *.`;
    }

    function switchWindow(step) {
      const n = state.windows.length;
      if (n === 1) return "Only one window. Make another with C-b c.";
      state.current = (state.current + step + n) % n;
      return `Switched to window ${state.current}.`;
    }

    function detach() {
      state.mode = "detached";
      return "Detached. The session keeps running in the background.";
    }

    function closePane() {
      const w = win();
      w.zoomed = false;
      w.root = removeLeaf(w.root, w.active);
      if (w.root) {
        w.active = layout(w.root, { x: 0, y: 0, w: 100, h: 100 }, [])[0].id;
        return "Pane closed.";
      }
      state.windows.splice(state.current, 1);
      if (state.windows.length) {
        state.current = Math.min(state.current, state.windows.length - 1);
        return "Last pane closed, so the window closed too.";
      }
      state.mode = "exited";
      return "Last window closed, so the session ended.";
    }

    function run(name) {
      if (state.mode !== "attached") return;
      hintEl.textContent = ACTIONS[name].run();
      render();
    }

    // ---- rendering
    function render() {
      panesEl.innerHTML = "";
      if (state.mode !== "attached") {
        const msg =
          state.mode === "detached"
            ? `<div>[detached (from session ${SESSION})]</div><div>$ <button type="button" class="pw-btn" data-reattach>tmux attach -t ${SESSION}</button></div>`
            : `<div>[exited]</div><div>$ <button type="button" class="pw-btn" data-reattach>tmux new -s ${SESSION}</button></div>`;
        panesEl.innerHTML = `<div class="pw-tmux-overlay">${msg}</div>`;
        panesEl.querySelector("[data-reattach]").addEventListener("click", () => {
          if (state.mode === "exited") reset();
          state.mode = "attached";
          hintEl.textContent = "Attached again. Everything is where you left it.";
          render();
          screen.focus();
        });
        statusEl.innerHTML = "&nbsp;";
        return;
      }
      const rects = win().zoomed ? [{ id: win().active, x: 0, y: 0, w: 100, h: 100 }] : layout(win().root, { x: 0, y: 0, w: 100, h: 100 }, []);
      for (const r of rects) {
        const pane = document.createElement("div");
        pane.className = "pw-tmux-pane" + (r.id === win().active ? " is-active" : "");
        Object.assign(pane.style, { left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` });
        pane.innerHTML = `<span class="t-prompt">~/work</span> $ <span style="opacity:.55"># pane ${r.id}</span>`;
        pane.addEventListener("click", () => {
          win().active = r.id;
          render();
        });
        panesEl.appendChild(pane);
      }
      const tabs = state.windows
        .map(
          (w, i) => `<span class="${i === state.current ? "is-current" : ""}">${i}:bash${i === state.current ? "*" : ""}${w.zoomed ? "Z" : ""}</span>`
        )
        .join("");
      statusEl.innerHTML = `<span class="pw-tmux-session">[${SESSION}]</span>${tabs}<span style="margin-left:auto" class="${prefix ? "pw-tmux-prefix" : ""}">${prefix ? "PREFIX" : ""}</span>`;
    }

    // ---- buttons
    for (const [name, a] of Object.entries(ACTIONS)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pw-btn";
      const keys = (a.noPrefix ? [] : ["C-b"])
        .concat(a.keys)
        .map((k) => `<kbd>${k}</kbd>`)
        .join(" ");
      b.innerHTML = `${keys} ${a.label}`;
      b.addEventListener("click", () => run(name));
      keysEl.appendChild(b);
    }

    // ---- real keyboard
    screen.addEventListener("keydown", (ev) => {
      if (state.mode !== "attached") return;
      if (ev.ctrlKey && ev.key.toLowerCase() === "b") {
        prefix = true;
        ev.preventDefault();
        render();
        return;
      }
      if (ev.ctrlKey && ev.key.toLowerCase() === "d") {
        ev.preventDefault();
        run("exit");
        return;
      }
      if (!prefix || ["Shift", "Control", "Alt", "Meta"].includes(ev.key)) return;
      prefix = false;
      ev.preventDefault();
      const hit = Object.entries(ACTIONS).find(([, a]) => !a.noPrefix && (a.code === ev.key || a.keys[0] === ev.key));
      if (hit) run(hit[0]);
      else if (/^[0-9]$/.test(ev.key) && Number(ev.key) < state.windows.length) {
        state.current = Number(ev.key);
        hintEl.textContent = `Switched to window ${ev.key}.`;
        render();
      } else {
        hintEl.textContent = `C-b ${ev.key} is not in this cheatsheet.`;
        render();
      }
    });

    reset();
    render();
  }

  function init() {
    document.querySelectorAll('[data-pw="tmux"]').forEach(mount);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
