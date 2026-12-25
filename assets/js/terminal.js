// Terminal pop-up that comes out of Tux: opened by clicking him, the Backquote key, "/" or Ctrl+K. Shared by the home page and the blog
(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const SITE_LINKS = {
    home: window.I18N_EN ? "/en/" : "/",
    blog: "/blog/",
    now: window.I18N_EN ? "/en/now/" : "/now/",
    uses: window.I18N_EN ? "/en/uses/" : "/uses/",
    colophon: window.I18N_EN ? "/en/colophon/" : "/colophon/",
    rss: "/blog/rss.xml",
    github: "https://github.com/rouri404",
    linkedin: "https://linkedin.com/in/gabricouto",
  };

  const PROJECTS = [
    ["devdeck", "https://devdeck.cotoo.dev", "seu GitHub em carta, com lutas de cartas ao vivo"],
    ["Sorteco", "https://sorteco.cotoo.dev", "bot de Discord que divide em times quem está na call"],
    ["Protech The Future", "https://gs2025.cotoo.dev", "telemetria e detecção de enchentes em tempo real, 1º lugar FIAP GS 2025"],
    ["Moskitto Radar", "https://gs2026.cotoo.dev", "risco de roubo por lugar e horário na Grande São Paulo, com app e modelo de IA"],
    ["CRMed", "https://crmed.cotoo.dev", "gestão clínica com Redis e GraphQL, Hospital São Rafael"],
    ["Grabtext", "https://github.com/rouri404/grabtext", "OCR local de baixa latência no clipboard GNU/Linux"],
    ["OEDLA (Unicamp)", "/blog/oedla-plataforma-editorial/", "portal de notícias de custo zero, com cache na borda (~93% de hit ratio)"],
    ["PremiumUUID", "https://premiumuuid.cotoo.dev", "plugin Paper que aplica o UUID premium da Mojang em servidores offline-mode"],
    ["Dorsal", "https://dorsal.cotoo.dev", "configurador do teclado Attack Shark X85 Pro no Linux, via WebHID"],
    ["cotoo.dev", "https://github.com/rouri404/cotoo.dev", "esse portfólio :P"],
  ].map(([name, url, desc]) => [name, url, tr(desc)]);

  const STACK = [
    ["sistemas", "Java, QuickFIX/J, Linux Internals, HID/WebHID, Engenharia Reversa, Concorrência"],
    ["redes", "Sockets (TCP/UDP), Protocolo FIX, MQTT, Docker, Kubernetes, AWS, Cloudflare"],
    ["back-end", "Redis, PostgreSQL, Python, scikit-learn, Node.js, TypeScript, GraphQL, Prisma"],
    ["automação", "GitHub Actions, Shell Scripting"],
    ["front-end", "React, Tailwind CSS, Expo, Canvas Puro"],
  ].map(([area, items]) => [tr(area), tr(items)]);

  const FORTUNES = [
    "funciona na minha máquina. então a gente manda a minha máquina pro cliente.",
    "não existe código sem bug, existe bug que ainda não te encontrou.",
    "cache é o melhor amigo do back-end, até a hora de invalidar.",
    "deploy na sexta-feira é esporte radical.",
    "compilou de primeira? desconfie.",
    "todo sistema legado já foi o projeto novo de alguém.",
    "latência não é um número, é uma distribuição. olhe o p99.",
    "ler a mensagem de erro inteira resolve metade dos bugs.",
    "documentação boa é a que você escreve pro você do mês que vem.",
    "rm -rf é rápido. o restore, nem tanto.",
    "são dois os problemas difíceis: invalidar cache, dar nome às coisas e erro de off-by-one.",
    "a melhor linha de código é a que você não precisou escrever.",
    "pausa pro café também é otimização de performance.",
    "o Tux aprova o seu uptime.",
  ].map((text) => tr(text));

  const TUX = [
    "    .--.   ",
    "   |o_o |  ",
    "   |:_/ |  ",
    "  //   \\ \\ ",
    " (|     | )",
    "/'\\_   _/`\\",
    "\\___)=(___/",
  ];

  // The classic Linux logo of neofetch
  const TUX_LOGO = [
    "        #####",
    "       #######",
    "       ##O#O##",
    "       #VVVVV#",
    "     ##  VVV  ##",
    "    #          ##",
    "   #            ##",
    "   #            ###",
    "  QQ#           ##Q",
    "QQQQQQ#       #QQQQQQ",
    "QQQQQQQ#     #QQQQQQQ",
    "  QQQQQ#######QQQQQ",
  ];

  // Nerd Font glyphs (Agave Nerd Font Mono, loaded on first open). They stay hidden until the font is ready (see terminal.css)
  const NF = {
    linux: "\uf17c", terminal: "\uf120", folder: "\uf07b", github: "\uf09b", linkedin: "\uf08c", mail: "\uf0e0", rss: "\uf09e",
    file: "\uf0f6", user: "\uf007", clock: "\uf017", moon: "\uf186", sun: "\uf185", warn: "\uf071", lock: "\uf023", rocket: "\uf135",
    chart: "\uf080", book: "\uf02d", cubes: "\uf1b3", help: "\uf059", adjust: "\uf042", link: "\uf08e", eraser: "\uf12d",
    signout: "\uf08b", code: "\uf121", desktop: "\uf108", prompt: "\u276f", folderOpen: "\uf07c", sitemap: "\uf0e8",
    gamepad: "\uf11b", search: "\uf002", quote: "\uf10d", music: "\uf001",
  };

  const term = document.createElement("section");
  term.className = "term";
  term.id = "term";
  term.setAttribute("role", "dialog");
  term.setAttribute("aria-label", "Terminal");
  term.setAttribute("aria-hidden", "true");
  term.innerHTML =
    '<div class="term-bar" title="' + tr("Arraste para mover. Duplo clique para voltar ao Tux") + '"><span class="term-title"><span class="ico">' + NF.linux + '</span>tux@cotoo.dev: <span class="term-cwd">~</span></span>' +
    '<button class="term-close" type="button" aria-label="' + tr("Fechar terminal") + '" title="' + tr("Fechar (Esc)") + '">x</button></div>' +
    '<div class="term-body" role="log" aria-live="polite"></div>' +
    '<form class="term-form" autocomplete="off"><span class="term-prompt"><span class="nf-off">$</span><span class="ico">' + NF.prompt + '</span></span>' +
    '<span class="term-field"><span class="term-ghost" aria-hidden="true"></span>' +
    '<input class="term-input" type="text" aria-label="' + tr("Comando") + '" spellcheck="false" autocapitalize="off" autocorrect="off" enterkeyhint="send" /></span></form>';
  const waveCanvas = document.createElement("canvas");
  waveCanvas.className = "term-wave";
  term.appendChild(waveCanvas);
  document.body.appendChild(term);

  // Same values as terminal.css: --term-alpha, the 40% border and --term-radius
  const TERM_ALPHA = 0.84;
  const TERM_BORDER_ALPHA = 0.4;
  const TERM_RADIUS = 12;
  // The 22% lines under the title bar and over the prompt (--term-line)
  const TERM_LINE_ALPHA = 0.22;
  // Off-screen layers for the wave: the swept cells, and the window in the new colours
  const waveCells = document.createElement("canvas");
  const waveNew = document.createElement("canvas");
  const sized = (cv, w, h) => {
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    return cv.getContext("2d");
  };

  // Called by the theme transition every frame: paints the whole window, in the old colours and, wherever the wave
  // has reached, the new ones, in step with the page canvas (offsetY is the grid shift the blog uses)
  window.paintTermWave = ({ size: step, cols: stepCols, ditherBand: band, waveR: waveSteps, offsetY = 0, bg, fg }) => {
    if (!term.classList.contains("is-open")) return;
    // Cells of 3 px, too small to be seen as squares, whatever the grid of the page
    const size = 3;
    const cols = (stepCols * step) / size;
    const waveR = ((waveSteps - band / 2) * step) / size;
    const w = term.offsetWidth;
    const h = term.offsetHeight;
    sized(waveCanvas, w, h);
    const r = term.getBoundingClientRect();
    const gx0 = Math.floor(r.left / size);
    const gx1 = Math.floor(r.right / size);
    const gy0 = Math.floor((r.top - offsetY) / size);
    const gy1 = Math.floor((r.bottom - offsetY) / size);

    // The cells the wave has swept so far
    const cells = sized(waveCells, w, h);
    cells.clearRect(0, 0, w, h);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gy = gy0; gy <= gy1; gy++) {
        if ((cols - gx) ** 2 + gy ** 2 > waveR * waveR || waveR < 0) continue;
        cells.fillRect(gx * size - r.left - 0.5, gy * size + offsetY - r.top - 0.5, size + 1, size + 1);
      }
    }

    // The whole window in the old colours, and the new window cut to the swept cells on top. Both are opaque here; the
    // window's alpha and rounded corners are applied once at the end, so the old colours never show through the new ones
    const paintWindow = (cx, background, border) => {
      cx.globalCompositeOperation = "source-over";
      cx.clearRect(0, 0, w, h);
      cx.fillStyle = background;
      cx.fillRect(0, 0, w, h);
      cx.globalAlpha = TERM_BORDER_ALPHA;
      cx.strokeStyle = border;
      cx.lineWidth = 1;
      cx.beginPath();
      cx.roundRect(0.5, 0.5, w - 1, h - 1, TERM_RADIUS);
      cx.stroke();
      cx.globalAlpha = TERM_LINE_ALPHA;
      cx.beginPath();
      for (const y of lines) {
        cx.moveTo(1, y);
        cx.lineTo(w - 1, y);
      }
      cx.stroke();
      cx.globalAlpha = 1;
    };
    // Canvas coordinates include the 1px border; the lines sit at the bar's bottom edge and the form's top edge
    const bar = term.querySelector(".term-bar");
    const formEl = term.querySelector(".term-form");
    const lines = [1 + bar.offsetTop + bar.offsetHeight - 0.5, 1 + formEl.offsetTop + 0.5];
    const root = getComputedStyle(document.documentElement);
    const c = waveCanvas.getContext("2d");
    paintWindow(c, root.getPropertyValue("--tr-old-term-bg").trim() || bg, root.getPropertyValue("--tr-old-fg").trim() || fg);
    const fresh = sized(waveNew, w, h);
    paintWindow(fresh, bg, fg);
    fresh.globalCompositeOperation = "destination-in";
    fresh.drawImage(waveCells, 0, 0);
    fresh.globalCompositeOperation = "source-over";
    c.drawImage(waveNew, 0, 0);
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = `rgba(0, 0, 0, ${TERM_ALPHA})`;
    c.beginPath();
    c.roundRect(0, 0, w, h, TERM_RADIUS);
    c.fill();
    c.globalCompositeOperation = "source-over";
  };

  const body = term.querySelector(".term-body");
  const form = term.querySelector(".term-form");
  const input = term.querySelector(".term-input");
  const ghost = term.querySelector(".term-ghost");

  // The page underneath must not react to what happens inside the terminal (the home page changes stage on click and wheel)
  for (const type of ["click", "wheel", "touchstart", "pointerdown"]) {
    term.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
  }

  let isOpen = false;
  let booted = false;
  const history = [];
  let historyAt = 0;

  let burst = 0;
  let burstTimer = 0;

  function line(content, className = "") {
    const el = document.createElement("div");
    el.className = "term-line" + (className ? " " + className : "");
    el.style.setProperty("--d", Math.min(burst++, 14) * 24 + "ms");
    if (!burstTimer) {
      burstTimer = setTimeout(() => {
        burst = 0;
        burstTimer = 0;
      }, 0);
    }
    if (typeof content === "string") el.textContent = content;
    else if (content) el.append(...[].concat(content));
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }

  const span = (text, className) => {
    const el = document.createElement("span");
    el.textContent = text;
    if (className) el.className = className;
    return el;
  };

  const ico = (glyph, className = "") => span(glyph, "ico" + (className ? " " + className : ""));
  const blankIco = () => ico("\u00a0");

  function link(href, label) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    if (/^https?:\/\//.test(href) && new URL(href).origin !== location.origin) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    return a;
  }

  function row(label, rest, width = 11) {
    const left = typeof label === "string" ? span(label.padEnd(width), "term-key") : label;
    return line([left, typeof rest === "string" ? span(rest, "term-dim") : rest]);
  }

  function iconRow(glyph, name, rest, width = 11) {
    const label = document.createElement("span");
    label.append(ico(glyph), span(name.padEnd(width), "term-key"));
    return row(label, rest, width);
  }

  function scrollToStart(el) {
    body.scrollTop = Math.max(0, el.offsetTop - body.offsetTop - 4);
  }

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function go(href) {
    setTimeout(() => (location.href = href), reduceMotion.matches ? 0 : 350);
  }

  // A small make-believe file system: ~ holds projects/ and blog/ plus a few text files
  let cwd = []; // path segments below ~
  let posts = null;

  const slugify = (name) =>
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  // Lower case without accents, so "seguranca" finds "Segurança". Each character keeps its position
  const fold = (text) => text.split("").map((c) => c.normalize("NFD")[0].toLowerCase()).join("");
  const projectFiles = PROJECTS.map(([name, url, desc]) => ({ name: slugify(name) + ".md", title: name, url, desc }));
  const HOME_FILES = ["about.txt", "stack.txt", "contact.txt", "now.md", "uses.md"];

  async function loadPosts() {
    if (posts) return posts;
    try {
      const res = await fetch("/blog/?format=json", { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error();
      posts = (await res.json()).posts;
    } catch (_) {
      posts = [];
    }
    return posts;
  }

  // JSON from the site's own endpoints, kept for a minute so repeated commands do not refetch
  const fetched = new Map();
  function getJson(url) {
    const hit = fetched.get(url);
    if (hit && Date.now() - hit.at < 60000) return hit.promise;
    const promise = fetch(url, { headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
    promise.catch(() => fetched.delete(url));
    fetched.set(url, { at: Date.now(), promise });
    return promise;
  }

  const ago = (iso) => {
    const min = Math.floor((Date.now() - new Date(iso)) / 60000);
    if (min < 1) return tr("agora mesmo");
    if (min < 60) return tr("{n}m atrás", { n: min });
    if (min < 1440) return tr("{n}h atrás", { n: Math.floor(min / 60) });
    return tr("{n}d atrás", { n: Math.floor(min / 1440) });
  };

  async function printNow() {
    const wait = line(tr("buscando /now..."), "term-dim");
    try {
      const data = await getJson(SITE_LINKS.now + "?format=json");
      wait.remove();
      for (const { title, text } of data.sections) {
        line([ico(NF.clock), span(title.toLowerCase(), "term-accent")]);
        line("  " + text, "term-dim");
      }
      line([span(tr("atualizado em {date}", { date: data.date }) + "  ", "term-dim"), link(SITE_LINKS.now, SITE_LINKS.now)]);
    } catch (_) {
      wait.textContent = "";
      wait.append(span(tr("não consegui buscar agora. veja em "), "term-dim"), link(SITE_LINKS.now, SITE_LINKS.now));
    }
  }

  async function printUses() {
    const wait = line(tr("buscando /uses..."), "term-dim");
    try {
      const data = await getJson(SITE_LINKS.uses + "?format=json");
      wait.remove();
      for (const { title, text } of data.sections) {
        line([ico(NF.desktop), span(title.toLowerCase(), "term-accent")]);
        line("  " + text, "term-dim");
      }
      line([span(tr("atualizado em {date}", { date: data.date }) + "  ", "term-dim"), link(SITE_LINKS.uses, SITE_LINKS.uses)]);
    } catch (_) {
      wait.textContent = "";
      wait.append(span(tr("não consegui buscar agora. veja em "), "term-dim"), link(SITE_LINKS.uses, SITE_LINKS.uses));
    }
  }

  // Entries of a directory, as [{ name, dir }]; the blog list is whatever has been fetched so far
  function entriesOf(segs) {
    if (!segs.length) return [{ name: "projects", dir: true }, { name: "blog", dir: true }, ...HOME_FILES.map((name) => ({ name, dir: false }))];
    if (segs[0] === "projects" && segs.length === 1) return projectFiles.map((f) => ({ name: f.name, dir: false }));
    if (segs[0] === "blog" && segs.length === 1) return (posts || []).map((p) => ({ name: p.slug + ".md", dir: false }));
    return null;
  }

  function resolvePath(arg) {
    let rest = (arg || "").trim();
    let segs = cwd.slice();
    if (rest === "" || rest === "~") return [];
    if (rest.startsWith("~/")) {
      segs = [];
      rest = rest.slice(2);
    } else if (rest.startsWith("/")) {
      segs = [];
    }
    for (const part of rest.split("/").filter(Boolean)) {
      if (part === "..") segs.pop();
      else if (part !== ".") segs.push(part);
    }
    return segs;
  }

  function statPath(segs) {
    if (!segs.length || (segs.length === 1 && (segs[0] === "projects" || segs[0] === "blog"))) return { kind: "dir" };
    const [first, second] = segs;
    const bare = (n) => (n || "").replace(/\.md$/, "");
    if (segs.length === 1 && HOME_FILES.includes(first)) return { kind: "file", home: first };
    if (first === "projects" && segs.length === 2) {
      const file = projectFiles.find((f) => f.name === second || bare(f.name) === second);
      return file ? { kind: "file", project: file } : null;
    }
    if (first === "blog" && segs.length === 2) {
      const post = (posts || []).find((p) => p.slug === bare(second));
      return post ? { kind: "file", post } : null;
    }
    return null;
  }

  const showPath = (segs) => (segs.length ? "~/" + segs.join("/") : "~");

  function setCwd(segs) {
    cwd = segs;
    term.querySelector(".term-cwd").textContent = showPath(segs);
    if (segs[0] === "blog") loadPosts();
  }

  const entryNodes = (entries) =>
    entries.flatMap((e, i) => [i ? span("  ") : "", e.dir ? span(e.name + "/", "term-accent") : span(e.name)]);

  // Snake, drawn as text in one terminal line. Each cell is two characters wide so it comes out square.
  // Its keys are taken in the capture phase (see the keydown listener below), so the page and the Konami code never see them
  // The skins mascot.js knows, plus the two ways to take them off or leave it to the calendar
  const SKIN_NAMES = ["natal", "halloween", "pascoa", "junina", "formatura", "fone", "coroa", "festa", "sono", "rainbow", "nenhuma", "auto"];

  let game = null;
  const SNAKE_BEST = "snake-best";
  const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  const isTouch = window.matchMedia("(pointer: coarse)");

  function readBest() {
    try {
      return parseInt(localStorage.getItem(SNAKE_BEST), 10) || 0;
    } catch (_) {
      return 0;
    }
  }

  function startSnake() {
    const probe = span("MMMMMMMMMM");
    probe.style.visibility = "hidden";
    body.appendChild(probe);
    const charW = probe.getBoundingClientRect().width / 10 || 8;
    probe.remove();
    const lineH = parseFloat(getComputedStyle(term).fontSize) * 1.05;
    const padding = parseFloat(getComputedStyle(body).paddingLeft) * 2;
    const cols = Math.max(8, Math.min(22, Math.floor(((body.clientWidth - padding) / charW - 1) / 2)));
    const rows = Math.max(6, Math.min(14, Math.floor(body.clientHeight / lineH) - 4));

    // The frame is a CSS border in the text colour, so it flips with the line during a theme change
    const field = span("", "term-game-field");
    const board = line(field, "term-art term-game");
    // The board redraws every tick inside the log's live region, so screen readers only get the status line
    board.setAttribute("aria-hidden", "true");
    const status = line("", "term-dim");
    const mid = Math.floor(rows / 2);
    const g = {
      board, status, cols, rows,
      snake: [[3, mid], [2, mid], [1, mid]],
      dir: [1, 0],
      queue: [],
      food: null,
      score: 0,
      best: readBest(),
      state: "playing",
      timer: 0,
    };
    game = g;

    function placeFood() {
      const free = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!g.snake.some(([sx, sy]) => sx === x && sy === y)) free.push([x, y]);
      g.food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
    }

    function draw() {
      const cells = Array.from({ length: rows }, () => new Array(cols).fill("  "));
      g.snake.forEach(([x, y], i) => (cells[y][x] = i ? "\u2593\u2593" : "\u2588\u2588"));
      const nodes = [];
      for (let y = 0; y < rows; y++) {
        let text = "";
        for (let x = 0; x < cols; x++) {
          if (g.food && g.food[0] === x && g.food[1] === y) {
            nodes.push(text, span("()", "term-accent"));
            text = "";
          } else text += cells[y][x];
        }
        nodes.push(text + (y < rows - 1 ? "\n" : ""));
      }
      field.replaceChildren(...nodes);
      const touch = isTouch.matches;
      const hint = touch ? tr("deslize para virar, toque pausa, o prompt sai") : tr("setas ou WASD, espaço pausa, Esc sai");
      const state = g.state === "over" ? tr("fim de jogo! ") + (touch ? tr("toque no jogo para jogar de novo") : tr("Enter joga de novo, Esc sai")) : g.state === "paused" ? tr("pausado") : hint;
      const text = tr("pontos: {score}  recorde: {best}", { score: g.score, best: Math.max(g.best, g.score) }) + "  " + state;
      if (status.textContent !== text) status.textContent = text;
    }

    function step() {
      if (game !== g || g.state !== "playing") return;
      g.timer = setTimeout(step, Math.max(70, 140 - g.score * 3));
      if (document.hidden) return;
      const next = g.queue.shift();
      if (next) g.dir = next;
      const [hx, hy] = g.snake[0];
      const head = [hx + g.dir[0], hy + g.dir[1]];
      const ate = g.food && head[0] === g.food[0] && head[1] === g.food[1];
      const rest = ate ? g.snake : g.snake.slice(0, -1);
      if (head[0] < 0 || head[1] < 0 || head[0] >= cols || head[1] >= rows || rest.some(([x, y]) => x === head[0] && y === head[1])) {
        g.state = "over";
        if (g.score > g.best) {
          g.best = g.score;
          try {
            localStorage.setItem(SNAKE_BEST, String(g.best));
          } catch (_) {}
        }
        draw();
        return;
      }
      g.snake = [head, ...rest];
      if (ate) {
        g.score++;
        placeFood();
      }
      draw();
    }

    g.turn = (dir) => {
      const last = g.queue[g.queue.length - 1] || g.dir;
      // No turning back onto itself, and at most two turns waiting
      if ((dir[0] === -last[0] && dir[1] === -last[1]) || (dir[0] === last[0] && dir[1] === last[1]) || g.queue.length > 1) return;
      g.queue.push(dir);
    };
    g.pause = () => {
      if (g.state === "playing") {
        g.state = "paused";
        clearTimeout(g.timer);
      } else if (g.state === "paused") {
        g.state = "playing";
        step();
      }
      draw();
    };
    g.restart = () => {
      g.snake = [[3, mid], [2, mid], [1, mid]];
      g.dir = [1, 0];
      g.queue = [];
      g.score = 0;
      g.state = "playing";
      placeFood();
      draw();
      g.timer = setTimeout(step, 300);
    };

    // Swipes on the board steer, a tap pauses or starts again; the board alone takes the touch, the rest still scrolls
    let swipe = null;
    board.addEventListener("pointerdown", (e) => {
      if (game !== g) return;
      swipe = { x: e.clientX, y: e.clientY, turned: false };
    });
    board.addEventListener("pointermove", (e) => {
      if (!swipe || swipe.turned || game !== g) return;
      const dx = e.clientX - swipe.x;
      const dy = e.clientY - swipe.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      swipe.turned = true;
      if (g.state === "playing") g.turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
    });
    board.addEventListener("pointerup", () => {
      if (swipe && !swipe.turned && game === g) g.state === "over" ? g.restart() : g.pause();
      swipe = null;
    });
    board.addEventListener("pointercancel", () => (swipe = null));

    // The phone keyboard would cover the board
    if (isTouch.matches) input.blur();
    placeFood();
    draw();
    scrollToStart(board);
    g.timer = setTimeout(step, 400);
  }

  function stopSnake() {
    if (!game) return;
    clearTimeout(game.timer);
    // The status line must not keep promising "Enter joga de novo" once the game is gone
    game.status.textContent =
      game.state === "over" ? tr("pontos: {score}  recorde: {best}", { score: game.score, best: Math.max(game.best, game.score) }) + "  " + tr("fim de jogo!") : tr("pontos: {score}  (saiu do jogo)", { score: game.score });
    game = null;
    if (isOpen) input.focus({ preventScroll: true });
  }

  // Returns true when the game took the key
  function snakeKey(e) {
    if (!game || e.ctrlKey || e.metaKey || e.altKey) return false;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === "Escape") {
      stopSnake();
      return true;
    }
    if (game.state === "over") {
      if (key === "Enter" || key === " ") {
        game.restart();
        return true;
      }
      // The arrow keys a player was mashing when the snake died must not throw them out of the game
      if (DIRS[key]) return true;
      // Any other key leaves the game and goes on to the prompt
      stopSnake();
      return false;
    }
    if (DIRS[key]) {
      if (game.state === "playing") game.turn(DIRS[key]);
      return true;
    }
    if (key === " " || key === "p") {
      game.pause();
      return true;
    }
    // Everything else typed while playing is swallowed, so it does not pile up in the prompt
    return key.length === 1 || key === "Enter" || key === "Tab" || key === "Backspace";
  }

  const commands = {
    help: {
      icon: NF.help,
      desc: tr("mostra esta lista"),
      run() {
        line(tr("comandos disponíveis:"));
        for (const [name, cmd] of Object.entries(commands)) {
          if (cmd.hidden) continue;
          const label = document.createElement("span");
          label.append(span("  "), ico(cmd.icon), span((name + (cmd.args ? " " + cmd.args : "")).padEnd(16), "term-key"));
          row(label, cmd.desc);
        }
        line(tr("dica: Tab completa, ↑ e ↓ navegam no histórico."), "term-dim");
      },
    },
    whoami: {
      icon: NF.user,
      desc: tr("quem sou eu"),
      run() {
        line("Gabriel Couto");
        line(tr("estudante de Engenharia de Software na FIAP e estagiário de Arquitetura e Tecnologia na Ideal CTVM."), "term-dim");
        line(tr("gosto de back-end, sistemas e baixa latência."), "term-dim");
      },
    },
    projects: {
      icon: NF.folder,
      desc: tr("projetos em destaque"),
      run() {
        for (const [name, url, desc] of PROJECTS) {
          line([ico(url.includes("github.com") ? NF.github : NF.folder), link(url, name)]);
          line("  " + desc, "term-dim");
        }
      },
    },
    stack: {
      icon: NF.cubes,
      desc: tr("stack técnica"),
      run() {
        for (const [area, items] of STACK) iconRow(NF.code, area, items, 16);
      },
    },
    blog: {
      icon: NF.book,
      desc: tr("últimos posts"),
      async run() {
        const wait = line(tr("buscando posts..."), "term-dim");
        try {
          const res = await fetch("/blog/?format=json", { headers: { Accept: "application/json" } });
          if (!res.ok) throw new Error();
          const data = await res.json();
          wait.remove();
          for (const { slug, meta } of data.posts) {
            line([ico(NF.file), span(meta.date + "  ", "term-dim"), link(`/blog/${slug}/`, meta.title)]);
          }
          line([ico(NF.rss), span("rss: ", "term-dim"), link("/blog/rss.xml", "/blog/rss.xml"), span(tr("  todos os posts: "), "term-dim"), link("/blog/", "/blog/")]);
        } catch (_) {
          wait.textContent = tr("não consegui buscar os posts agora. tente em /blog/.");
        }
      },
    },
    activity: {
      icon: NF.chart,
      desc: tr("atividade no GitHub"),
      async run() {
        const wait = line(tr("buscando atividade..."), "term-dim");
        try {
          const res = await fetch("/api/contributions");
          if (!res.ok) throw new Error();
          const data = await res.json();
          wait.remove();

          const probe = span("MMMMMMMMMM");
          probe.style.visibility = "hidden";
          body.appendChild(probe);
          const charW = probe.getBoundingClientRect().width / 10 || 8;
          probe.remove();
          const padding = parseFloat(getComputedStyle(body).paddingLeft) * 2;
          // Each square is one character plus the chart's letter-spacing (0.22ch), and four columns go to the day names
          const fit = Math.max(8, Math.min(data.weeks.length, Math.floor((body.clientWidth - padding) / (charW * 1.22)) - 5));
          const weeks = data.weeks.slice(-fit);

          const glyph = term.classList.contains("term-nf") ? "\u25a0" : "#";
          const opacity = [0.14, 0.38, 0.6, 0.8, 1];
          const square = (level) => {
            const el = span(glyph);
            el.style.opacity = opacity[level] ?? opacity[0];
            return el;
          };

          const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"].map((m) => tr(m));
          const header = new Array(fit).fill(" ");
          let lastMonth = -1;
          let freeFrom = 0;
          weeks.forEach((week, w) => {
            const month = new Date(week[week.length - 1][0] + "T12:00:00").getMonth();
            if (month === lastMonth) return;
            lastMonth = month;
            if (w < freeFrom || w + 3 > fit) return;
            months[month].split("").forEach((ch, k) => (header[w + k] = ch));
            freeFrom = w + 4;
          });

          const labels = ["   ", tr("seg"), "   ", tr("qua"), "   ", tr("sex"), "   "];
          const nodes = [span("    " + header.join(""), "term-dim"), "\n"];
          for (let day = 0; day < 7; day++) {
            nodes.push(span(labels[day] + " ", "term-dim"));
            for (const week of weeks) {
              const cell = week.find(([date]) => new Date(date + "T12:00:00").getDay() === day);
              nodes.push(cell ? square(cell[2]) : span(" "));
            }
            nodes.push("\n");
          }
          nodes.push(span(tr("    menos "), "term-dim"), ...[0, 1, 2, 3, 4].map(square), span(tr(" mais"), "term-dim"));
          const chart = line(nodes, "term-art term-chart");
          line(tr("{n} contribuições no último ano", { n: data.total }), "term-dim");
          scrollToStart(chart);
        } catch (_) {
          wait.textContent = tr("não consegui buscar a atividade agora.");
        }
      },
    },
    now: {
      icon: NF.clock,
      desc: tr("o que estou fazendo agora"),
      run: printNow,
    },
    uses: {
      icon: NF.desktop,
      desc: tr("o que eu uso no dia a dia"),
      run: printUses,
    },
    contact: {
      icon: NF.mail,
      desc: tr("como falar comigo"),
      run() {
        iconRow(NF.mail, "email", link("mailto:gabriel@cotoo.dev", "gabriel@cotoo.dev"), 9);
        iconRow(NF.github, "github", link(SITE_LINKS.github, "github.com/rouri404"), 9);
        iconRow(NF.linkedin, "linkedin", link(SITE_LINKS.linkedin, "linkedin.com/in/gabricouto"), 9);
      },
    },
    open: {
      icon: NF.link,
      desc: tr("abre uma página ou um post"),
      args: tr("<destino>"),
      async run(args) {
        const target = (args[0] || "").toLowerCase().replace(/\.md$/, "");
        if (!SITE_LINKS[target]) {
          const post = target && (await loadPosts()).find((p) => p.slug === target);
          if (post) {
            line([span(tr("abrindo "), "term-dim"), link(`/blog/${post.slug}/`, post.meta.title)]);
            go(`/blog/${post.slug}/`);
            return;
          }
          line(tr("uso: open <") + Object.keys(SITE_LINKS).join(" | ") + " | post>");
          if (posts && posts.length) line("posts: " + posts.map((p) => p.slug).join("  "), "term-dim");
          return;
        }
        line([span(tr("abrindo "), "term-dim"), span(target)]);
        if (/^https?:\/\//.test(SITE_LINKS[target])) window.open(SITE_LINKS[target], "_blank", "noopener,noreferrer");
        else go(SITE_LINKS[target]);
      },
    },
    theme: {
      icon: NF.adjust,
      desc: tr("troca o tema"),
      args: "[dark|light]",
      run(args) {
        const want = (args[0] || "").toLowerCase();
        if (want && want !== "dark" && want !== "light") {
          line(tr("uso: theme [dark | light]"));
          return;
        }
        const next = want || (currentTheme() === "dark" ? "light" : "dark");
        const toggle = document.getElementById("themeToggle");
        if (next === currentTheme() || !toggle) {
          line(tr("tema já é {theme}.", { theme: currentTheme() }), "term-dim");
          return;
        }
        // The line goes in first, so it is already in the page when the dither wave starts flipping elements
        line([ico(next === "dark" ? NF.moon : NF.sun), span(tr("tema: ") + next)]);
        toggle.click();
      },
    },
    neofetch: {
      icon: NF.terminal,
      desc: tr("informações do sistema"),
      run() {
        // Live values start as "..." and are filled in when the site's APIs answer
        const live = (promise, format) => {
          const el = span("...", "term-dim");
          promise.then((data) => {
            const text = format(data);
            el.textContent = text || tr("indispon\u00edvel");
            if (text) el.className = "";
          }, () => (el.textContent = tr("indispon\u00edvel")));
          return el;
        };
        const spotify = live(fetch("/api/spotify").then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))), (d) => (d.is_playing ? d.title + ", " + d.artist : tr("nada no momento :c")));
        spotify.addEventListener("mouseenter", () => (spotify.title = spotify.textContent));

        const user = "tux@cotoo.dev";
        const info = [
          [tr("nome"), "Gabriel Couto"],
          [tr("cargo"), "Architecture and Software Developer"],
          [tr("forma\u00e7\u00e3o"), tr("Engenharia de Software, FIAP")],
          ["stack", "Java, TypeScript, Python, Redis"],
          [tr("contato"), link("mailto:gabriel@cotoo.dev", "gabriel@cotoo.dev")],
          [tr("sistema"), "Fedora Silverblue 43, GNOME 49"],
          ["site", tr("HTML, CSS e JS, sem framework")],
          [tr("projetos"), String(PROJECTS.length)],
          ["posts", live(loadPosts(), (list) => (list.length ? String(list.length) : ""))],
          [tr("atividade"), live(getJson("/api/github"), (d) => (d.found ? dayAgo(d.date) : ""))],
          [tr("visitas"), live(getJson("/api/visits"), (d) => (typeof d.visits === "number" && d.visits > 0 ? d.visits.toLocaleString(LOCALE) : ""))],
          [tr("ouvindo"), spotify, "is-clipped"],
        ];

        // Every row is its own .term-line, so the theme wave flips them one by one
        const block = (className, rows) => {
          const el = document.createElement("div");
          el.className = className;
          el.append(...rows);
          return el;
        };
        const logo = (className, art) => {
          const el = block("term-fetch-logo " + className, art.map((nodes) => line(nodes)));
          el.setAttribute("aria-hidden", "true");
          return el;
        };
        // The V and Q cells are the beak and the feet; the feet are drawn as # like the body, only in the accent
        const large = TUX_LOGO.map((text) => text.split(/([VQ]+)/).map((part) => (/[VQ]/.test(part) ? span(part.replace(/Q/g, "#"), "term-accent") : part)));

        const swatches = line([0.15, 0.35, 0.55, 0.75, 1, "accent"].map((tone) => {
          const el = span("", tone === "accent" ? "term-swatch term-accent" : "term-swatch");
          if (tone !== "accent") el.style.opacity = tone;
          return el;
        }), "term-swatches");
        swatches.setAttribute("aria-hidden", "true");
        const rule = line("-".repeat(user.length), "term-dim");
        rule.setAttribute("aria-hidden", "true");

        const fetchBlock = block("term-fetch", [
          logo("is-large", large),
          logo("is-small", TUX.map((text) => [text])),
          block("term-fetch-info", [
            line(span(user, "term-accent")),
            rule,
            ...info.map(([key, value, className = ""]) => line([span(key, "term-accent"), " ", typeof value === "string" ? span(value) : value], "term-fetch-row " + className)),
            swatches,
          ]),
        ]);
        // Both columns come in from the top; line() counted the rows in creation order, hidden logo included
        for (const column of fetchBlock.children) [...column.children].forEach((el, i) => el.style.setProperty("--d", i * 24 + "ms"));
        body.appendChild(fetchBlock);
        scrollToStart(fetchBlock);
      },
    },
    party: {
      icon: NF.rocket,
      desc: tr("chama o Tux pra festa"),
      run() {
        line(tr("bora comemorar!"), "term-dim");
        window.dispatchEvent(new Event("mascot:party"));
      },
    },
    tux: {
      icon: NF.linux,
      desc: tr("o mascote"),
      args: "[reset | skin]",
      run(args) {
        const sub = (args[0] || "").toLowerCase();
        if (sub === "reset") {
          const detail = {};
          window.dispatchEvent(new CustomEvent("mascot:reset", { detail }));
          line(detail.moved ? tr("o Tux voltou pro lugar dele.") : tr("o Tux já está no lugar dele."), "term-dim");
          return;
        }
        if (sub === "skin") {
          const want = (args[1] || "").toLowerCase();
          if (!SKIN_NAMES.includes(want)) return line(tr("uso: tux skin <") + SKIN_NAMES.join(" | ") + ">");
          const detail = { skin: want === "nenhuma" ? "none" : want };
          window.dispatchEvent(new CustomEvent("mascot:skin", { detail }));
          line(tr("skin do Tux: ") + (detail.skin === "none" || !detail.skin ? tr("nenhuma") : detail.skin) + (want === "auto" ? tr(" (pela data)") : ""), "term-dim");
          return;
        }
        if (sub) return line(tr("uso: tux [reset | skin <nome>]"));
        line(tr("o Tux é o mascote do Linux, desenhado em ASCII a partir de um modelo 3D."));
        line(tr("no início da home dá pra arrastá-lo; tux reset (ou um duplo clique nele) o devolve ao lugar."), "term-dim");
      },
    },
    snake: {
      icon: NF.gamepad,
      desc: tr("joga a cobrinha (Esc sai)"),
      run() {
        stopSnake();
        startSnake();
      },
    },
    grep: {
      icon: NF.search,
      desc: tr("busca nos projetos e posts"),
      args: tr("<termo>"),
      async run(args) {
        const query = fold(args.join(" ").trim());
        if (!query) return line(tr("uso: grep <termo>"));
        const sources = [
          ...projectFiles.map((f) => ({ path: "projects/" + f.name, href: f.url, texts: [f.title, f.desc] })),
          ...(await loadPosts()).map((p) => ({ path: "blog/" + p.slug + ".md", href: `/blog/${p.slug}/`, texts: [p.meta.title, p.meta.description || "", (p.meta.tags || []).join(", ")] })),
          ...STACK.map(([area, items]) => ({ path: "stack.txt", texts: [area + ": " + items] })),
        ];
        let hits = 0;
        for (const src of sources) {
          for (const text of src.texts) {
            const at = fold(text).indexOf(query);
            if (at < 0) continue;
            hits++;
            const path = src.href ? link(src.href, src.path) : span(src.path, "term-key");
            line([path, span(": ", "term-dim"), span(text.slice(0, at), "term-dim"), span(text.slice(at, at + query.length), "term-accent"), span(text.slice(at + query.length), "term-dim")]);
          }
        }
        line(hits ? tr(hits === 1 ? "{n} ocorrência" : "{n} ocorrências", { n: hits }) : tr("nada encontrado para \"{query}\"", { query: args.join(" ") }), "term-dim");
      },
    },
    music: {
      icon: NF.music,
      desc: tr("o que está tocando agora"),
      async run() {
        const wait = line(tr("sintonizando..."), "term-dim");
        try {
          const res = await fetch("/api/spotify");
          if (!res.ok) throw new Error();
          const data = await res.json();
          wait.remove();
          if (!data.is_playing) return line([ico(NF.music), span(tr("nada tocando agora :c"), "term-dim")]);
          line([ico(NF.music), data.songUrl ? link(data.songUrl, data.title) : span(data.title, "term-accent")]);
          line([blankIco(), span(data.artist, "term-dim")]);
          if (data.duration_ms) {
            const nf = term.classList.contains("term-nf");
            const width = 20;
            const filled = Math.round((Math.min(data.progress_ms || 0, data.duration_ms) / data.duration_ms) * width);
            const time = (ms) => Math.floor(ms / 60000) + ":" + String(Math.floor((ms % 60000) / 1000)).padStart(2, "0");
            line([blankIco(), span((nf ? "\u2588" : "#").repeat(filled), "term-accent"), span((nf ? "\u2591" : "-").repeat(width - filled), "term-dim"), span("  " + time(data.progress_ms || 0) + " / " + time(data.duration_ms), "term-dim")]);
          }
        } catch (_) {
          wait.textContent = tr("não consegui ver o que está tocando agora.");
        }
      },
    },
    fortune: {
      icon: NF.quote,
      desc: tr("o Tux diz uma frase"),
      run() {
        const text = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
        // Word wrap at 34 columns, then a cowsay-style balloon above the penguin
        const rows = [];
        for (const word of text.split(" ")) {
          const last = rows[rows.length - 1];
          if (last !== undefined && (last + " " + word).length <= 34) rows[rows.length - 1] = last + " " + word;
          else rows.push(word);
        }
        const w = Math.max(...rows.map((r) => r.length));
        const edges = rows.length === 1 ? [["<", ">"]] : rows.map((_, i) => (i === 0 ? ["/", "\\"] : i === rows.length - 1 ? ["\\", "/"] : ["|", "|"]));
        const balloon = [" " + "_".repeat(w + 2), ...rows.map((r, i) => edges[i][0] + " " + r.padEnd(w) + " " + edges[i][1]), " " + "-".repeat(w + 2)];
        const art = [...balloon, "      \\", "       \\", ...TUX.map((t) => "        " + t)];
        line(art.join("\n"), "term-art");
      },
    },
    clear: {
      icon: NF.eraser,
      desc: tr("limpa a tela"),
      run() {
        body.textContent = "";
      },
    },
    exit: {
      icon: NF.signout,
      desc: tr("fecha o terminal"),
      run() {
        close();
      },
    },
    ls: {
      icon: NF.folder,
      desc: tr("lista os arquivos"),
      args: tr("[pasta]"),
      async run(args) {
        const target = args.filter((x) => !x.startsWith("-"))[0];
        const segs = target ? resolvePath(target) : cwd.slice();
        if (segs[0] === "blog") await loadPosts();
        const found = statPath(segs);
        if (!found) return line([ico(NF.warn), span("ls: " + target + tr(": arquivo ou diretório inexistente"))]);
        if (found.kind === "file") return line(segs[segs.length - 1]);
        const entries = entriesOf(segs);
        line(entries.length ? entryNodes(entries) : span(tr("(vazio)"), "term-dim"));
      },
    },
    cd: {
      icon: NF.folderOpen,
      desc: tr("entra numa pasta"),
      args: tr("<pasta>"),
      async run(args) {
        const segs = resolvePath(args[0]);
        if (segs[0] === "blog") await loadPosts();
        const found = statPath(segs);
        if (!found) return line([ico(NF.warn), span("cd: " + args[0] + tr(": arquivo ou diretório inexistente"))]);
        if (found.kind === "file") return line([ico(NF.warn), span("cd: " + args[0] + tr(": não é um diretório"))]);
        setCwd(segs);
      },
    },
    cat: {
      icon: NF.file,
      desc: tr("mostra um arquivo"),
      args: tr("<arquivo>"),
      async run(args) {
        if (!args[0]) return line(tr("uso: cat <arquivo>"));
        const segs = resolvePath(args[0]);
        if (segs[0] === "blog") await loadPosts();
        const found = statPath(segs);
        if (!found) return line([ico(NF.warn), span("cat: " + args[0] + tr(": arquivo ou diretório inexistente"))]);
        if (found.kind === "dir") return line([ico(NF.warn), span("cat: " + args[0] + tr(": é um diretório"))]);
        if (found.home === "about.txt") return commands.whoami.run();
        if (found.home === "stack.txt") return commands.stack.run();
        if (found.home === "contact.txt") return commands.contact.run();
        if (found.home === "now.md") return printNow();
        if (found.home === "uses.md") return printUses();
        if (found.project) {
          line([ico(found.project.url.includes("github.com") ? NF.github : NF.folder), link(found.project.url, found.project.title)]);
          return line(found.project.desc, "term-dim");
        }
        const { slug, meta, readingMinutes } = found.post;
        line(link(`/blog/${slug}/`, meta.title));
        line(meta.date + (readingMinutes ? " · " + tr("{n} min de leitura", { n: readingMinutes }) : ""), "term-dim");
        line(meta.description);
      },
    },
    tree: {
      icon: NF.sitemap,
      desc: tr("mostra todas as pastas"),
      async run() {
        await loadPosts();
        const lines = ["~"];
        const root = entriesOf([]);
        root.forEach((entry, i) => {
          const last = i === root.length - 1;
          lines.push((last ? "\u2514\u2500\u2500 " : "\u251c\u2500\u2500 ") + entry.name + (entry.dir ? "/" : ""));
          if (!entry.dir) return;
          const kids = entriesOf([entry.name]);
          kids.forEach((kid, k) => lines.push((last ? "    " : "\u2502   ") + (k === kids.length - 1 ? "\u2514\u2500\u2500 " : "\u251c\u2500\u2500 ") + kid.name));
        });
        line(lines.join("\n"), "term-art");
      },
    },
    pwd: {
      hidden: true,
      run() {
        line("/home/tux" + (cwd.length ? "/" + cwd.join("/") : ""));
      },
    },
    sudo: {
      hidden: true,
      run() {
        line([ico(NF.lock), span(tr("tux não está no arquivo sudoers. Este incidente será reportado."))]);
      },
    },
    rm: {
      hidden: true,
      run() {
        line(tr("boa tentativa :)"));
      },
    },
  };

  function run(raw) {
    const text = raw.trim();
    const echo = line([span("$ ", "nf-off term-dim"), ico(NF.prompt, "term-dim"), span(text)]);
    echo.classList.add("term-echo");
    if (!text) return;
    if (history[history.length - 1] !== text) history.push(text);
    historyAt = history.length;

    const [name, ...args] = text.split(/\s+/);
    const cmd = commands[name.toLowerCase()];
    if (!cmd) {
      line([ico(NF.warn), span(tr("comando não encontrado: {name}. Digite help.", { name }))]);
      return;
    }
    return cmd.run(args);
  }

  // Tab completion and the grey suggestion shown after the cursor (accepted with Tab or the right arrow)
  const visibleCommands = () => Object.keys(commands).filter((name) => !commands[name].hidden);

  function candidates() {
    const parts = input.value.trimStart().split(/\s+/);
    const word = parts[parts.length - 1].toLowerCase();
    let pool = visibleCommands();
    if (parts.length > 1) {
      const first = parts[0].toLowerCase();
      if (first === "open") pool = [...Object.keys(SITE_LINKS), ...(posts || []).map((p) => p.slug)];
      else if (first === "theme") pool = ["dark", "light"];
      else if (first === "tux") pool = parts.length > 2 ? (parts[1] === "skin" ? SKIN_NAMES : []) : ["reset", "skin"];
      else if (["cd", "ls", "cat"].includes(first)) {
        const here = entriesOf(cwd) || [];
        const names = here.filter((e) => first !== "cd" || e.dir).map((e) => e.name + (e.dir ? "/" : ""));
        pool = first === "cd" ? [...names, ".."] : names;
      } else pool = [];
    }
    return { parts, word, pool: pool.filter((c) => c.startsWith(word)) };
  }

  function historySuggestion() {
    const value = input.value;
    if (!value) return "";
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].startsWith(value) && history[i] !== value) return history[i].slice(value.length);
    }
    return "";
  }

  function suggestion() {
    if (!input.value || input.selectionStart !== input.value.length) return "";
    const fromHistory = historySuggestion();
    if (fromHistory) return fromHistory;
    const { word, pool } = candidates();
    const match = word && pool.find((c) => c !== word);
    return match ? match.slice(word.length) : "";
  }

  function renderGhost() {
    ghost.textContent = "";
    const rest = suggestion();
    if (!rest) return;
    const typed = span(input.value);
    typed.style.visibility = "hidden";
    ghost.append(typed, span(rest));
  }

  function acceptSuggestion() {
    const rest = suggestion();
    if (!rest) return false;
    input.value += rest;
    renderGhost();
    return true;
  }

  function complete() {
    if (historySuggestion() && acceptSuggestion()) return;
    const { parts, word, pool } = candidates();
    if (!pool.length) return;
    if (pool.length === 1) {
      parts[parts.length - 1] = pool[0];
      input.value = parts.join(" ") + (pool[0].endsWith("/") ? "" : " ");
    } else {
      let prefix = pool[0];
      for (const c of pool) while (!c.startsWith(prefix)) prefix = prefix.slice(0, -1);
      if (prefix.length > word.length) {
        parts[parts.length - 1] = prefix;
        input.value = parts.join(" ");
      } else {
        line(pool.join("  "), "term-dim");
      }
    }
    renderGhost();
  }

  const GAP = 10;
  let placing = false;
  let closedAt = 0;
  // Where the window sits once it is dragged by the title bar; null means it follows Tux
  let manual = null;
  // Where it stays once it has come out of Tux: he walks around the page, the window does not follow him
  let settled = null;
  let openedAt = 0;
  let current = { x: 0, y: 0 };

  function place() {
    const w = term.offsetWidth;
    const h = term.offsetHeight;
    const vv = window.visualViewport;
    const vx = vv ? vv.offsetLeft : 0;
    const vy = vv ? vv.offsetTop : 0;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;
    const hit = document.querySelector(".mascot-hit");
    const r = hit && hit.getBoundingClientRect();
    // Without a mascot (the blog 404) it comes out of the bottom center
    const ax = r && r.width ? r.left + r.width / 2 : vx + vw / 2;
    const ay = r && r.width ? r.top + r.height * 0.1 : vy + vh - 8;
    const fit = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
    const x = fit((manual || settled) ? (manual || settled).x : ax - w / 2, vx + 8, vx + vw - w - 8);
    const y = fit((manual || settled) ? (manual || settled).y : ay - h - GAP, vy + 8, vy + vh - h - 8);
    current = { x, y };
    // The translate property (not transform) comes before the pop-in's scale, so the scale grows around Tux
    term.style.translate = `${x}px ${y}px`;
    term.style.setProperty("--ox", ax - x + "px");
    term.style.setProperty("--oy", ay - y + "px");
  }

  // The party belongs to Tux: the window disappears while it runs and grows back out of him afterwards
  window.addEventListener("party:start", () => {
    stopSnake();
    term.classList.add("is-party-hidden");
  });
  window.addEventListener("party:end", () => {
    term.classList.remove("is-party-hidden");
    if (!isOpen) return;
    // Restart the pop-in animation
    term.style.animation = "none";
    void term.offsetWidth;
    term.style.animation = "";
    input.focus({ preventScroll: true });
  });

  function track() {
    place();
    if (isOpen && !manual && !settled && performance.now() - openedAt > 700) settled = { x: current.x, y: current.y };
    if (isOpen || performance.now() - closedAt < 400) requestAnimationFrame(track);
    else placing = false;
  }

  function loadNerdFont() {
    if (!document.fonts || !document.fonts.load) return;
    document.fonts
      .load('1em "Agave NF"', NF.linux)
      .then((faces) => {
        if (faces.length) term.classList.add("term-nf");
      })
      .catch(() => {});
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    openedAt = performance.now();
    settled = null;
    place();
    if (!placing) {
      placing = true;
      requestAnimationFrame(track);
    }
    term.setAttribute("aria-hidden", "false");
    term.classList.add("is-open");
    if (!booted) {
      booted = true;
      line(tr("cotoo.dev terminal. Digite help para ver os comandos."));
      line(tr("Esc fecha."), "term-dim");
      loadNerdFont();
      loadPosts();
    }
    // Focus after the pop-in starts, so the page does not scroll toward the input
    setTimeout(() => input.focus({ preventScroll: true }), reduceMotion.matches ? 0 : 60);
  }

  function close() {
    if (!isOpen) return;
    stopSnake();
    isOpen = false;
    closedAt = performance.now();
    term.setAttribute("aria-hidden", "true");
    term.classList.remove("is-open");
    input.blur();
  }

  const toggle = () => (isOpen ? close() : open());

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const value = input.value;
    input.value = "";
    renderGhost();
    const result = run(value);
    if (result && typeof result.then === "function") result.then(() => (body.scrollTop = body.scrollHeight));
  });

  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      close();
    } else if (e.key === "Tab" && !e.shiftKey && input.value) {
      // With nothing typed, Tab moves the focus on, so the close button can be reached
      e.preventDefault();
      complete();
    } else if (e.key === "ArrowRight" && input.selectionStart === input.value.length && suggestion()) {
      e.preventDefault();
      acceptSuggestion();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      historyAt = Math.min(history.length, Math.max(0, historyAt + (e.key === "ArrowUp" ? -1 : 1)));
      input.value = history[historyAt] || "";
      renderGhost();
    } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      commands.clear.run();
    } else if (e.ctrlKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      close();
    }
  });

  const bar = term.querySelector(".term-bar");
  let drag = null;
  bar.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".term-close")) return;
    drag = { px: e.clientX, py: e.clientY, x: current.x, y: current.y };
    bar.setPointerCapture(e.pointerId);
    bar.classList.add("is-dragging");
    // Moving the mouse over the page must not select its text
    e.preventDefault();
    document.body.style.userSelect = "none";
    window.getSelection().removeAllRanges();
  });
  bar.addEventListener("pointermove", (e) => {
    if (!drag) return;
    manual = { x: drag.x + e.clientX - drag.px, y: drag.y + e.clientY - drag.py };
    place();
  });
  const drop = () => {
    drag = null;
    bar.classList.remove("is-dragging");
    document.body.style.userSelect = "";
  };
  bar.addEventListener("pointerup", drop);
  bar.addEventListener("pointercancel", drop);
  bar.addEventListener("dblclick", (e) => {
    if (e.target.closest(".term-close")) return;
    manual = null;
    settled = null;
    openedAt = performance.now();
    place();
  });

  input.addEventListener("input", renderGhost);
  // On a phone, tapping the prompt is the way out of the game
  input.addEventListener("focus", () => {
    if (game && isTouch.matches) stopSnake();
  });

  term.querySelector(".term-close").addEventListener("click", close);
  body.addEventListener("click", () => {
    if (game && isTouch.matches) return;
    if (!window.getSelection().toString()) input.focus({ preventScroll: true });
  });

  window.addEventListener(
    "keydown",
    (e) => {
      if (isOpen && snakeKey(e)) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );

  window.addEventListener("terminal:open", open);
  window.addEventListener("terminal:toggle", toggle);
  document.addEventListener("keydown", (e) => {
    // A project modal owns the keyboard until it closes
    if (e.defaultPrevented || e.target === input || document.body.classList.contains("modal-open")) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    // Backquote is the physical key, so it also works on layouts where the backtick is a dead key
    if (e.code === "Backquote" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      toggle();
    } else if (e.key === "/" && !typing && !isOpen && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Only opens: while it is open the key belongs to the page, and typing in a field is never hijacked
      e.preventDefault();
      open();
    } else if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      toggle();
    } else if (e.key === "Escape" && isOpen) {
      // On the home page Escape also goes back to the opening
      e.preventDefault();
      close();
    }
  });
})();
