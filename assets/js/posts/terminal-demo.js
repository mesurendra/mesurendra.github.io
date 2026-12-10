// Typing terminal that replays a few tricks from the "Command Line Tips and Tricks" post.
//   <div class="pw pw-term" data-pw="terminal"></div>
(function () {
  "use strict";

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const PROMPT = '<span class="t-prompt">surendra@mac</span> <span class="t-dir">~/work</span> $ ';

  const shuffled = (n) => {
    const a = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.join("\n");
  };

  // Each scene: a comment, then commands with their output. `out` may be a function (re-run each loop).
  const SCENES = [
    {
      note: "# brace expansion builds a whole tree in one command",
      steps: [
        { cmd: "mkdir -p work/{d1,d2}/{src,bin,bak}" },
        {
          cmd: "tree work",
          out: `<span class="t-dir">work</span>\n├── <span class="t-dir">d1</span>\n│   ├── <span class="t-dir">bak</span>\n│   ├── <span class="t-dir">bin</span>\n│   └── <span class="t-dir">src</span>\n└── <span class="t-dir">d2</span>\n    ├── <span class="t-dir">bak</span>\n    ├── <span class="t-dir">bin</span>\n    └── <span class="t-dir">src</span>\n\n8 directories, 0 files`,
        },
      ],
    },
    {
      note: "# the same trick renames a file without typing the path twice",
      steps: [
        { cmd: "echo mv notes.{txt,md}", out: "mv notes.txt notes.md" },
        { cmd: "mv notes.{txt,md} && ls notes.*", out: "notes.md" },
      ],
    },
    {
      note: "# wildcards: names starting with k or s, then second letter u or i",
      steps: [
        { cmd: "ls", out: "build.sh  kafka.log  notes.md  readme.txt  script.sh  summary.pdf" },
        { cmd: "ls [ks]*", out: "kafka.log  script.sh  summary.pdf" },
        { cmd: "ls ?[ui]*", out: "build.sh  summary.pdf" },
      ],
    },
    {
      note: "# forgot sudo? re-run the last command as root",
      steps: [
        { cmd: "apt install htop", out: "E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)" },
        { cmd: "sudo !!", out: '<span class="t-dim">sudo apt install htop</span>\n<span class="t-ok">htop is already the newest version.</span>' },
      ],
    },
    {
      note: "# a random presentation order for 6 speakers",
      steps: [{ cmd: "seq 6 | shuf", out: () => shuffled(6) }],
    },
  ];

  function mount(root) {
    root.innerHTML = `
      <div class="pw-term-bar" aria-hidden="true"><i></i><i></i><i></i><span>bash — command line tricks</span></div>
      <pre aria-label="Terminal demo replaying commands from this post"></pre>`;
    const pre = root.querySelector("pre");
    let html = "";
    let running = false;
    let timer = null;
    let scene = 0;

    const paint = (cursor = true) => {
      pre.innerHTML = html + (cursor ? '<span class="t-cursor"></span>' : "");
    };
    const wait = (ms) => new Promise((r) => (timer = setTimeout(r, ms)));

    async function type(text) {
      for (const ch of text) {
        if (!running) return;
        html += esc(ch);
        paint();
        await wait(ch === " " ? 55 : 28 + Math.random() * 40);
      }
    }

    async function playScene(sc) {
      html = `<span class="t-dim">${esc(sc.note)}</span>\n`;
      paint();
      await wait(500);
      for (const step of sc.steps) {
        html += PROMPT;
        paint();
        await wait(350);
        await type(step.cmd);
        await wait(300);
        html += "\n";
        const out = typeof step.out === "function" ? step.out() : step.out;
        if (out) html += out + "\n";
        paint();
        await wait(900);
      }
      html += PROMPT;
      paint();
      await wait(2200);
    }

    async function loop() {
      while (running) {
        await playScene(SCENES[scene]);
        scene = (scene + 1) % SCENES.length;
      }
    }

    if (reduceMotion || !("IntersectionObserver" in window)) {
      // Static transcript of every scene.
      html = SCENES.map(
        (sc) =>
          `<span class="t-dim">${esc(sc.note)}</span>\n` +
          sc.steps
            .map((st) => {
              const out = typeof st.out === "function" ? st.out() : st.out;
              return PROMPT + esc(st.cmd) + "\n" + (out ? out + "\n" : "");
            })
            .join("")
      ).join("\n");
      paint(false);
      return;
    }

    new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible && !running) {
          running = true;
          loop();
        } else if (!visible && running) {
          running = false;
          clearTimeout(timer);
        }
      },
      { threshold: 0.2 }
    ).observe(root);
  }

  function init() {
    document.querySelectorAll('[data-pw="terminal"]').forEach(mount);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
