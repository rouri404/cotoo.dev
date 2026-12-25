// The home page ends at the south pole: the ice Tux lives on, and something to throw for him to fetch. He slides after it,
// goes round the world and comes back with something else, which leads somewhere (see FINDS). Tux himself is mascot.js,
// which calls this file with where he is; from here he only hears that something was thrown, and what to say about it
(function () {
  const floor = document.getElementById("iceFloor");
  if (!floor) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const REPO = "https://github.com/rouri404/cotoo.dev";
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lines = (art) => art.raw[0].split("\n").slice(1, -1);

  // The rule is in short pieces, so the wave of a theme change runs along it
  floor.querySelector(".ice-line").append(...Array.from({ length: 24 }, () => document.createElement("i")));

  const FISH = lines`
,   _.-=-._
|\.'     o '.
|/'._ (( _.-'
'    '~~'
`;
  const STAR = lines`
      /\
.___./  \.___.
 '._  ..  _.'
   /  __  \
  /.-'  '-.\
`;
  const DISK = lines`
 _________
| |   []| |
| '-----' |
| .-----. |
| |=====| |
|_|=====|_|
`;
  const BOTTLE = lines`
  __________
 /  ______  '.___
(  (_~~~~_)   ___[]
 \__________.'
`;
  const BOOT = lines`
  ______
 (______)
  |   =|
  |   =\___
  |        '.
  |_.-._____)
`;
  const ANCHOR = lines`
      _
     (_)
   o--+--o
      |
 |\   |   /|
   '._|_.'
`;

  // What he comes back with, in this order. The first one is there when he arrives
  const post = (n) => {
    const li = document.querySelectorAll("#blogList li")[n];
    return { title: li.querySelector(".name").textContent.trim(), href: li.dataset.url };
  };
  // The part of what he says that is the link comes after the "|"
  const FINDS = [
    { name: tr("o peixe"), art: FISH, low: 0.38, hops: true, text: () => tr("304, é o mesmo peixe :p") },
    { name: tr("a estrela-do-mar"), art: STAR, text: () => tr("uma estrela. |o repo também quer uma :p"), href: () => REPO },
    { name: tr("o disquete"), art: DISK, text: () => tr("200 ok. tem um post dentro: |{title}", { title: post(0).title }), href: () => post(0).href },
    { name: tr("a garrafa"), art: BOTTLE, text: () => tr("tem um bilhete dentro. |manda um também?"), href: () => "#contactForm", act: write },
    { name: tr("a bota"), art: BOOT, text: () => tr("fui buscar e dei boot :p |o setup tá aqui"), href: () => document.querySelector('.blog-all-btn[href$="/uses/"]').getAttribute("href") },
    { name: tr("a âncora"), art: ANCHOR, text: () => tr("achei uma âncora. |essa leva pro topo"), href: () => "#", act: rise },
  ];
  let at = 0;
  const find = () => FINDS[at % FINDS.length];

  function write(e) {
    e.preventDefault();
    const btn = document.getElementById("contactExpandBtn");
    if (btn.getAttribute("aria-expanded") !== "true") btn.click();
    // The form lets itself be focused only after this, and on a phone the keyboard waits for a tap on it
    if (matchMedia("(hover: hover)").matches) queueMicrotask(() => document.getElementById("contactName").focus({ preventScroll: true }));
    document.getElementById("contactExpandable").scrollIntoView({ block: "center", behavior: calm.matches ? "instant" : "smooth" });
  }
  function rise(e) {
    e.preventDefault();
    pass(false);
  }

  const toy = document.createElement("button");
  toy.type = "button";
  toy.className = "toy";
  // The drawing, and what the ice gives back of it
  toy.innerHTML = '<span class="toy-art" aria-hidden="true"></span><span class="toy-glass" aria-hidden="true"></span>';
  const [art, glass] = toy.children;
  const news = document.createElement("p");
  news.className = "sr-only";
  news.setAttribute("role", "status");
  floor.append(toy, news);

  function dress() {
    const { name, art: rows, low = 0 } = find();
    art.textContent = glass.textContent = rows.join("\n");
    // How much of its last row is under what is drawn there
    toy.style.setProperty("--low", low + "em");
    toy.setAttribute("aria-label", tr("Jogar {thing} para o Tux buscar", { thing: name }));
  }

  // "away", "coming" with him, at "rest" beside him, "held", or "gone": thrown, on its way out
  let state = "away";
  let tux = { x: 0, w: 0, h: 0 };
  // The middle of the toy when it rests: just past his beak when he lies on his belly, which is how it gets there, or as
  // far as a narrow screen lets it be
  const REACH = 0.64;
  const wide = () => toy.offsetWidth;
  const restX = () => Math.min(tux.x + tux.w * REACH + wide() / 2, window.innerWidth - wide() / 2 - 4);
  const look = (x, y) => ({ translate: `${(x - wide() / 2).toFixed(2)}px ${(-y).toFixed(2)}px` });
  // It goes down in the ice as much as it goes up over it, and is soon too far to be seen
  const DEPTH = 34;
  const below = (y, a) => ({ translate: `0 ${(2 * y).toFixed(2)}px`, rotate: `${(-a).toFixed(1)}deg`, opacity: Math.max(0, 1 - y / DEPTH).toFixed(3) });
  let moves = [];
  function stop() {
    moves.forEach((move) => move.cancel());
    moves = [];
  }
  // Plays a path of { x, y, a }, one point per "tick" ms, from "start" on. The browser moves it, not the script
  function play(points, tick, start) {
    stop();
    const time = { duration: (points.length - 1) * tick, fill: "both" };
    moves = [toy.animate(points.map((p) => look(p.x, p.y)), time), art.animate(points.map((p) => ({ rotate: `${p.a.toFixed(1)}deg` })), time), glass.animate(points.map((p) => below(p.y, p.a)), time)];
    if (start) for (const move of moves) move.startTime = start;
    return moves[0];
  }
  function put(x, y = 0, a = 0) {
    toy.style.translate = look(x, y).translate;
    art.style.rotate = a ? `${a.toFixed(1)}deg` : "";
    Object.assign(glass.style, y || a ? below(y, a) : { translate: "", rotate: "", opacity: "" });
  }
  function turn(to) {
    state = to;
    toy.classList.toggle("is-here", to !== "away");
    toy.classList.toggle("is-held", to === "held");
    if (to === "rest" || to === "held") toy.removeAttribute("aria-disabled");
    else toy.setAttribute("aria-disabled", "true");
  }

  // He is on his way in, and it goes ahead of him: "xs" is the middle of him at each tick
  function come(xs, tick, start, w, h) {
    tux = { x: xs[xs.length - 1], w, h };
    turn("coming");
    const { hops } = find();
    const ahead = restX() - tux.x;
    // The fish leaps out of his reach three times, each lower, and slides the rest like anything else
    const leaps = hops ? [[60, 330, 0.44], [390, 300, 0.32], [690, 230, 0.16]] : [];
    play(xs.map((x, i) => {
      const ms = i * tick;
      const leap = leaps.find(([from, long]) => ms >= from && ms < from + long);
      const p = leap ? (ms - leap[0]) / leap[1] : 0;
      return { x: x + ahead, y: leap ? 4 * p * (1 - p) * h * leap[2] : 0, a: leap ? (p - 0.5) * 60 * (leap[2] / 0.44) : 0 };
    }), tick, start);
  }

  // He explains the game until it has been played once
  const PLAYED = "mascot-fetched";
  let greeted = false;
  try {
    greeted = !!sessionStorage.getItem(PLAYED);
  } catch (_) {}
  function rest(x, w, h) {
    if (state === "rest" || state === "held" || state === "gone") {
      if (x === tux.x && w === tux.w) return;
      tux = { x, w, h };
      if (state === "rest") put(restX());
      return;
    }
    tux = { x, w, h };
    put(restX());
    stop();
    turn("rest");
    if (at) news.textContent = find().text().replace("|", "");
    else if (!greeted) {
      window.dispatchEvent(new CustomEvent("mascot:say", { detail: { text: tr("polo sul do site. joga o peixe que eu busco :p"), ms: 7000 } }));
      setTimeout(flop, 2300);
    }
    greeted = true;
  }

  // Two flops on the ice, as he talks about it
  function flop() {
    if (state !== "rest" || at || calm.matches) return;
    const points = [];
    for (let ms = 0; ms <= 600; ms += 15) {
      const [high, a, p] = ms < 340 ? [19, -14, ms / 340] : [9, 9, (ms - 340) / 260];
      points.push({ x: restX(), y: 4 * p * (1 - p) * high, a: Math.sin(Math.PI * p) * a });
    }
    play(points, 15).onfinish = stop;
  }

  // Out of the screen, along with him. "spent": the next thing he comes with is another one
  function hide(spent) {
    if (state !== "away") {
      stop();
      turn("away");
    }
    if (!spent) return;
    at++;
    dress();
    const { text, href, act } = find();
    window.dispatchEvent(new CustomEvent("mascot:own", { detail: { text: text(), href: href ? href() : "", act } }));
  }

  // It always ends up going out on the right, for him to go round: over the ice, off his belly if it was thrown at him,
  // and never slowly, for the ice is slippery
  const G = 2600;
  function launch(x, y, vx, vy) {
    const points = [];
    const least = Math.max(620, window.innerWidth * 0.62);
    const wall = tux.x + tux.w * 0.36 + wide() / 2;
    const out = window.innerWidth + wide() / 2 + 4;
    const step = 1 / 240;
    let a = 0;
    for (let i = 0; x < out && i < 480; i++) {
      if (i % 4 === 0) points.push({ x, y, a });
      vy -= G * step;
      y += vy * step;
      x += vx * step;
      if (x < wall && vx < 0) {
        x = wall;
        vx *= -0.55;
      }
      if (y <= 0) {
        y = 0;
        vy = vy < -160 ? vy * -0.42 : 0;
      }
      if (vx < least) vx += (least - vx) * (1 - Math.exp(-step / (y > 0 ? 0.25 : 0.06)));
      a += ((y > 0 ? clamp(-vy * 0.03, -24, 24) : 0) - a) * (1 - Math.exp(-step / 0.05));
    }
    points.push({ x: out, y, a });
    turn("gone");
    const ms = (points.length - 1) * (4000 * step);
    play(points, 4000 * step);
    // He lets it get away first, and is at the edge just after it
    window.dispatchEvent(new CustomEvent("mascot:fetch", { detail: { wait: Math.max(140, ms - 400) } }));
  }

  function toss(x, y, vx, vy) {
    if (state !== "rest" && state !== "held") return;
    try {
      sessionStorage.setItem(PLAYED, "1");
    } catch (_) {}
    if (!calm.matches) return launch(x, y, vx, vy);
    // The next one is there at once, before the keyboard loses its place
    hide(true);
    rest(tux.x, tux.w, tux.h);
  }

  // The hand: a tap or a key kicks it, and a drag takes it anywhere on his right, to be thrown or let go
  const GRIP = { mouse: 5, touch: 9 };
  let grip = null;
  let muteUntil = 0;
  toy.addEventListener("pointerdown", (e) => {
    if (state !== "rest" || calm.matches || (e.pointerType === "mouse" && e.button !== 0)) return;
    grip = { id: e.pointerId, far: e.pointerType === "mouse" ? GRIP.mouse : GRIP.touch, sx: e.clientX, sy: e.clientY, x: restX(), y: 0, a: 0, trail: [], moved: false };
    try {
      toy.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  toy.addEventListener("pointermove", (e) => {
    if (!grip || e.pointerId !== grip.id) return;
    const dx = e.clientX - grip.sx;
    const dy = grip.sy - e.clientY;
    if (!grip.moved) {
      if (Math.hypot(dx, dy) < grip.far) return;
      // A finger that goes up or down is scrolling the page
      if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) {
        grip = null;
        return;
      }
      grip.moved = true;
      stop();
      turn("held");
      requestAnimationFrame(hold);
    }
    // He is in the way on the left, and the hand meets some resistance there and up high
    const soft = (v, max) => (v <= max ? v : max + (v - max) / (1 + (v - max) / 60));
    const near = tux.x + tux.w * 0.42 + wide() / 2;
    grip.x = Math.min(window.innerWidth - wide() / 2, -soft(-(restX() + dx), -near));
    grip.y = soft(Math.max(0, dy), floor.offsetHeight * 0.8);
    grip.trail.push({ t: e.timeStamp, x: grip.x, y: grip.y });
    while (grip.trail.length > 2 && e.timeStamp - grip.trail[0].t > 90) grip.trail.shift();
  });
  const pace = () => {
    const { trail } = grip;
    const a = trail[0], b = trail[trail.length - 1];
    const s = Math.max(0.016, (b.t - a.t) / 1000);
    return performance.now() - b.t > 90 ? { vx: 0, vy: 0 } : { vx: (b.x - a.x) / s, vy: (b.y - a.y) / s };
  };
  function hold(now) {
    if (!grip || !grip.moved) return;
    requestAnimationFrame(hold);
    // It hangs back a little from the hand, and the fish will not keep still
    const lean = clamp(pace().vx * 0.02, -26, 26) + (find().hops ? Math.sin(now / 45) * 6 : 0);
    grip.a += (lean - grip.a) * 0.25;
    put(grip.x, grip.y, grip.a);
  }
  function release(e) {
    if (!grip || e.pointerId !== grip.id) return;
    const { moved, x, y, a } = grip;
    const { vx, vy } = moved ? pace() : {};
    grip = null;
    if (!moved) return;
    muteUntil = performance.now() + 60;
    if (e.type === "pointerup") return toss(x, y, clamp(vx, -2400, 2600), clamp(vy, -1800, 1500));
    // Taken from the hand by the browser: back to its place
    turn("rest");
    put(restX());
    play([{ x, y, a }, { x: restX(), y: 0, a: 0 }], 220).onfinish = stop;
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) toy.addEventListener(type, release);

  toy.addEventListener("click", (e) => {
    e.stopPropagation();
    if (performance.now() < muteUntil || state !== "rest") return;
    toss(restX(), 0, Math.max(780, window.innerWidth * 0.85), 430);
  });
  // The page listens to these keys too
  toy.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") e.stopPropagation();
  });

  dress();
  window.iceToy = {
    come,
    rest,
    hide,
    get held() {
      return state === "held";
    },
  };
})();
