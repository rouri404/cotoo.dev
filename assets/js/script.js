console.log(
  "%c\n" +
  "   ____      __              __\n" +
  "  / __/___  / /____  ___    / /\n" +
  " / /_/ __ \\/ __/ _ \\/ _ \\  /_/ \n" +
  " \\__/\\____/\\__/\\___/\\___/ (_)\n" +
  "\n" +
  "olhando o codigo, amigao? \n" +
  "vamo lá bate um papo \n" +
  "quem sabe sou o novo linus :p \n" +
  "https://linkedin.com/in/gabricouto",
  "color: #e6e6e3; font-size: 14px; font-weight: bold; font-family: monospace;"
);

const heroStage = document.getElementById("stage-hero");
const menuStage = document.getElementById("stage-menu");

// Coming from the other language (see lang-switch.js): the stage and the widgets' last data, to resume without reloading them
const langSwap = (() => {
  try {
    const saved = JSON.parse(sessionStorage.getItem("lang_swap") || "null");
    sessionStorage.removeItem("lang_swap");
    return saved && Date.now() - saved.t < 10000 ? saved : null;
  } catch (_) {
    return null;
  }
})();
// Also filled by heatmap.js, which shares these globals
const widgetData = { github: null, visits: null, spotify: null, status: null, heatmap: null, projectsOpen: false };

// Education progress (FIAP Aug 2024 – Jul 2028)
(function initEducationProgress() {
  const start = new Date(2024, 7, 1);  // Aug 1, 2024
  const end = new Date(2028, 6, 31);   // Jul 31, 2028
  const now = new Date();
  const totalMs = end - start;
  const elapsedMs = Math.max(0, Math.min(now - start, totalMs));
  const pct = (elapsedMs / totalMs) * 100;

  const totalMonths = Math.floor(elapsedMs / (1000 * 60 * 60 * 24 * 30.44));
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  const bars = document.querySelectorAll(".education-progress-bar-fill");
  const labels = document.querySelectorAll(".education-elapsed-text");
  bars.forEach(bar => {
    if (bar) bar.style.width = pct.toFixed(1) + "%";
  });
  labels.forEach(label => {
    if (label) {
      const parts = [];
      if (years > 0) parts.push(tr(years === 1 ? "{n} ano" : "{n} anos", { n: years }));
      if (months > 0) parts.push(tr(months === 1 ? "{n} mês" : "{n} meses", { n: months }));
      label.textContent = (parts.length ? parts.join(tr(" e ")) : tr("início")) + " — " + tr("{pct}% concluído", { pct: pct.toFixed(0) });
    }
  });
})();

// The opening and the content are two screens, and one push takes the page from one to the other: a notch of the wheel, a
// swipe, a key or a click. In the content the page scrolls like any other, and going back takes a new push up from its top.
// Without scripts it is all one long page
const scroller = document.querySelector(".scroll-wrapper");
const navName = document.getElementById("navName");
const calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// How far below its place the content waits, just under the opening
let runway = 1;
// Which of the two has the screen, or is about to, and the way there while it lasts
let inside = false;
let trip = null;
let moves = [];
let landedAt = -1e9;

// How far down the page is, counted from the opening
const pageAt = (now = document.timeline.currentTime) => (trip ? trip.at(now) : inside ? runway + scroller.scrollTop : 0);

function setStage(stage) {
  if (document.body.dataset.stage === stage) return;
  document.body.dataset.stage = stage;
  // Only the resumed menu skips its entry animations
  if (!document.documentElement.classList.contains("lang-swap")) document.documentElement.classList.remove("lang-resume");
  navName.tabIndex = stage === "menu" ? 0 : -1;
}

function measureOpening() {
  runway = heroStage.offsetHeight - 88;
  scroller.style.setProperty("--runway", runway + "px");
}

// A way from one point of the page to another, which starts at a given speed (px/ms) and ends at rest
function route(from, speed, to, ms) {
  const start = document.timeline.currentTime;
  const d = to - from;
  const v = speed * ms;
  const share = (now) => Math.max(0, Math.min(1, (now - start) / ms));
  const at = (now) => {
    const t = share(now);
    return from + v * t + t * t * t * (10 * d - 6 * v + t * (8 * v - 15 * d + t * (6 * d - 3 * v)));
  };
  const speedAt = (now) => {
    const t = share(now);
    return (v + t * t * (30 * d - 18 * v + t * (32 * v - 60 * d + t * (30 * d - 15 * v)))) / ms;
  };
  // Takes an element along, moved by the browser itself: "look" is its style with the page at a given point
  const play = (el, look) => {
    const steps = Math.ceil(ms / 16);
    const move = el.animate(Array.from({ length: steps + 1 }, (_, i) => look(at(start + (ms * i) / steps))), { duration: ms, fill: "both" });
    move.startTime = start;
    return move;
  };
  return { to, at, speedAt, play };
}

// The whole passage, to the content (true) or to the opening (false), from wherever the page is: called again halfway, it
// turns round with the speed it has. The rest follows from here: the stage brings the header (style.css), and "inside"
// sends Tux off or calls him back (mascot.js). "direct" goes straight to the end
function pass(to, direct = calmMotion.matches) {
  if (to === inside && !(direct && trip)) return;
  const from = pageAt();
  const goal = to ? runway : 0;
  const far = Math.abs(goal - from) / runway;
  const whole = Math.max(760, Math.min(960, runway * 1.12));
  inside = to;
  setStage(to ? "menu" : "hero");
  if (to) settleContent(direct);
  // What goes out of the screen must not keep the focus
  if (!to && (document.activeElement === navName || scroller.contains(document.activeElement))) scroller.focus({ preventScroll: true });
  if (direct) return land();
  go(from, goal, whole * (trip ? 0.4 + 0.4 * far : Math.min(1.3, 1 + Math.log2(Math.max(1, far)) / 6)));
}

// Sets out from one point of the page to another, with the speed it has or, from rest, with that of the push. On the way it
// is not the scroll that moves the page but its blocks, so nothing else can move it at the same time
function go(from, to, ms) {
  trip = route(from, trip ? trip.speedAt(document.timeline.currentTime) : (0.55 * (to - from)) / ms, to, ms);
  scroller.classList.add("is-held");
  scroller.scrollTop = lastTop = 0;
  const before = moves;
  moves = [...scroller.children].map((el) => trip.play(el, (p) => ({ translate: `0 ${(el === heroStage ? 0 : runway) - p}px` })));
  // The stack goes down beside the projects as when they scroll
  const stack = document.getElementById("techList").closest(".menu-col");
  if (getComputedStyle(stack).position === "sticky") {
    const room = Math.max(0, stack.parentElement.getBoundingClientRect().height - stack.getBoundingClientRect().height);
    moves.push(trip.play(stack, (p) => ({ translate: `0 ${Math.max(0, Math.min(room, p - runway))}px` })));
  }
  moves[0].onfinish = land;
  before.forEach((move) => move.cancel());
  listen();
}

// The end of the way: the styles of the stage hold what the moves left there
function land() {
  const top = trip && inside ? trip.to - runway : 0;
  trip = null;
  moves.forEach((move) => move.cancel());
  moves = [];
  scroller.classList.toggle("is-held", !inside);
  scroller.scrollTop = lastTop = top;
  landedAt = performance.now();
  arrivedAt = climbedAt = -1e9;
  listen();
}

// Straight to some point of the content, or to something in it, for the keyboard and for links
function jump(to) {
  pass(true, true);
  if (typeof to === "number") scroller.scrollTop = to;
  else to.scrollIntoView({ block: "nearest", behavior: "instant" });
  settleContent(true);
}

// One gesture, one passage. What comes without a pause is the same gesture, be it a few notches or the inertia of a
// trackpad, unless it turns back or clearly gathers speed again. "level" is its size lately, over some 400 ms
const PAUSE = 180;
const gesture = { at: -1e9, dir: 0, level: 0, sum: 0, push: 0, fromTop: false, spent: false };
// Going back takes a short rest at the top of the content first: a push that comes before that is still part of the climb.
// Whoever keeps pushing up there goes back all the same, without having to stop
const REST = 300;
const INSIST = 500;
const INSIST_PX = 180;
// The content is let to arrive before a new push scrolls it
const SETTLE = 250;
let arrivedAt = -1e9;
let climbedAt = -1e9;
let lastTop = 0;
const rested = (now = performance.now()) => now - climbedAt > REST || now - arrivedAt > INSIST;
// The wheel that brings the page to the top is told before the scroll is, and it is not yet a push from there
const atTop = () => inside && !trip && scroller.scrollTop <= 0 && lastTop <= 0;
const zoomed = () => !!window.visualViewport && visualViewport.scale > 1.01;

function onWheel(e) {
  if (e.ctrlKey || zoomed() || modalIsOpen() || e.target.closest(".term")) return;
  const delta = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? scroller.clientHeight : 1);
  if (!delta || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const hold = () => blocking && e.cancelable && e.preventDefault();
  const g = gesture;
  const now = performance.now();
  const gap = now - g.at;
  const dir = Math.sign(delta);
  const size = Math.abs(delta);
  const top = atTop();
  const fresh = gap > PAUSE || dir !== g.dir || size > g.level * 1.8 + 8;
  if (fresh) Object.assign(g, { dir, level: size, sum: 0, push: 0, spent: false, fromTop: top && dir < 0 && rested(now) });
  else g.level += (size - g.level) * (1 - Math.exp(-gap / 400));
  g.at = now;
  g.sum += size;

  if (trip || !inside) {
    hold();
    if (dir > 0 === inside) g.spent = true;
    // Turning back halfway takes more than a tremor
    else if (!g.spent && g.sum >= (trip ? 12 : 4)) {
      g.spent = true;
      pass(!inside);
    }
  } else if (dir > 0 && (now - landedAt < SETTLE || g.spent) && (now - landedAt < 350 || (now - landedAt < 2500 && (size < 4 || size < g.level * 0.85)))) {
    // What is left of the push that brought the page here, or one more notch right behind it, does not take it past the
    // projects: their title is still arriving
    g.spent = true;
    hold();
  } else if (dir < 0 && top) {
    // The inertia of a trackpad fading out is no push
    if (!g.fromTop && size >= g.level * 0.85) {
      climbedAt = now;
      g.push += size;
    }
    const insists = now - arrivedAt > INSIST && g.push >= INSIST_PX;
    if (!(g.fromTop || insists) || g.spent || g.sum < 4) return;
    g.spent = true;
    hold();
    pass(false);
  } else {
    if (dir > 0) g.spent = false;
    if (!scroller.contains(e.target)) glideOn(delta);
  }
}

// One finger, one passage too. One that starts on Tux drags him, and the header is not a place to swipe from
let finger = null;
window.addEventListener("touchstart", (e) => {
  if (e.touches.length > 1 || zoomed() || modalIsOpen() || e.target.closest(".term, .top-nav, .mascot-box")) return (finger = null);
  if (trip && Math.abs(trip.to - pageAt()) < 16) land();
  finger = { x: e.touches[0].clientX, y: e.touches[0].clientY, spent: !!trip, fromTop: atTop() && rested() };
}, { passive: true });

for (const type of ["touchend", "touchcancel"]) {
  window.addEventListener(type, () => {
    if (finger && !finger.spent && !finger.fromTop && atTop()) climbedAt = performance.now();
    finger = null;
  }, { passive: true });
}

function onTouchMove(e) {
  const f = finger;
  if (!f || e.touches.length > 1) return (finger = null);
  const { clientX, clientY } = e.touches[0];
  // The finger goes up and the page down
  const up = f.y - clientY;
  const on = up > 0 === inside;
  if (!f.spent) {
    // In the content the finger scrolls the page, unless it pulls down from the very top
    if (inside && !f.fromTop) return;
    if (inside && up > 0) return (finger = null);
    if (Math.hypot(clientX - f.x, up) > 8 && Math.abs(clientX - f.x) > Math.abs(up)) return (finger = null);
  }
  // Pulling down on the opening is still the browser's, which reloads the page with it
  if (blocking && e.cancelable && (f.spent || !on)) e.preventDefault();
  // The way back is counted from as far as the finger went
  if (on) f.y = clientY;
  else if (Math.abs(up) >= (f.spent ? 28 : 8)) {
    f.spent = true;
    f.y = clientY;
    pass(!inside);
  }
}

// Only near the passage do they have to wait for the script: further down the scroll is the browser's alone
let blocking = null;
function listen() {
  const want = !inside || !!trip || scroller.scrollTop <= 0 || performance.now() - landedAt < 2500;
  if (want === blocking) return;
  blocking = want;
  for (const [type, react] of [["wheel", onWheel], ["touchmove", onTouchMove]]) {
    window.removeEventListener(type, react);
    window.addEventListener(type, react, { passive: !want });
  }
}

scroller.addEventListener("scroll", () => {
  const top = scroller.scrollTop;
  if (inside && !trip && top <= 0 && lastTop > 0) arrivedAt = climbedAt = performance.now();
  lastTop = top;
  // Something else went to the content by itself, such as the search of the browser
  if (!inside && !trip && top > 1) jump(Math.max(0, top - runway));
  listen();
}, { passive: true });

// Tab goes on to the content, below the opening
scroller.addEventListener("focusin", (e) => {
  if ((trip || !inside) && e.target !== scroller && e.target.matches(":focus-visible")) jump(e.target);
});

scroller.tabIndex = -1;
navName.addEventListener("click", () => pass(false));

window.addEventListener("click", (e) => {
  // The second click of a double one on the name in the header would turn the page round
  if (e.detail > 1) return;
  const sel = window.getSelection ? window.getSelection().toString() : "";
  if (sel && sel.trim().length > 0) return;

  if (e.target.closest("a, button, input, textarea, .top-nav, .theme-toggle, .nav-blog-btn, .modal-overlay, .custom-notification, .spotify-widget, .mascot, .mascot-bubble, .term, .activity-section")) {
    return;
  }

  // Only forward: a stray click or tap in the menu must not throw the reader back
  pass(true);
});

// Tux and the header sit over the page, so the wheel would do nothing on them. The notches of a mouse are eased, as the
// browser eases its own over the page; the small steps of a trackpad already are
let glide = null;

function glideOn(delta) {
  if (Math.abs(delta) < 50 || calmMotion.matches) {
    glide = null;
    return scroller.scrollBy({ top: delta, behavior: "instant" });
  }
  const idle = !glide;
  const at = glide ? glide.at : scroller.scrollTop;
  const to = (glide ? glide.to : at) + delta;
  glide = { at, to: Math.max(0, Math.min(scroller.scrollHeight - scroller.clientHeight, to)), last: performance.now() };
  if (idle) requestAnimationFrame(glideStep);
}

function glideStep(now) {
  const g = glide;
  // Anything else that moves the page stops it
  if (!g || trip || Math.abs(scroller.scrollTop - g.at) > 2) return (glide = null);
  g.at += (g.to - g.at) * (1 - Math.exp(-Math.max(0, Math.min(50, now - g.last)) / 55));
  g.last = now;
  if (Math.abs(g.to - g.at) < 0.5) g.at = g.to;
  scroller.scrollTop = g.at;
  if (g.at === g.to) glide = null;
  else requestAnimationFrame(glideStep);
}

for (const type of ["wheel", "pointerdown", "keydown"]) {
  window.addEventListener(type, (e) => { if (type !== "wheel" || scroller.contains(e.target)) glide = null; }, { passive: true, capture: true });
}

// The blocks of the content come in once each (see .glide in style.css): those of the first screen with the passage, the
// others as they come up past the fade at the bottom. Whoever rushes or jumps down the page finds them in place
const settleContent = (() => {
  if (calmMotion.matches || !("IntersectionObserver" in window)) return () => {};
  // From the bottom of the screen to where a block shows up, as it comes out of the fade there
  const RISE = 105;
  // A project comes in as a whole, with its text and its tags. Each block goes by its first line
  const blocks = new Map();
  for (const line of scroller.querySelectorAll(".eyebrow, .projects .name, .projects .desc, .project-proof, .project-meta, .projects-toggle, .education-card, .blog-more-wrap, .heatmap, .heatmap-info, .contact-email, .contact-expandable")) {
    line.classList.add("glide");
    const lead = line.closest("li") || line;
    if (!blocks.has(lead)) blocks.set(lead, []);
    blocks.get(lead).push(line);
  }

  // How fast the page has been going lately, in px/ms. One notch of the wheel after another stays under RUSH, a flick does not
  const RUSH = 1.6;
  let pace = 0;
  let last = { at: 0, top: 0 };
  scroller.addEventListener("scroll", () => {
    const at = performance.now();
    const top = scroller.scrollTop;
    const dt = Math.max(1, at - last.at);
    pace += (Math.abs(top - last.top) / dt - pace) * (1 - Math.exp(-dt / 120));
    last = { at, top };
  }, { passive: true });

  // When the next block of each column may start: those that come up together follow one another, from top to bottom
  const next = [0, 0];
  function bring(leads, still, after = 0) {
    const now = performance.now();
    for (const { lead, box } of leads.sort((a, b) => a.box.top - b.box.top)) {
      const col = box.left > scroller.clientWidth / 2 ? 1 : 0;
      const wait = still ? 0 : Math.max(after, Math.min(400, next[col] - now));
      next[col] = now + wait + 65;
      lead.style.setProperty("--wait", Math.round(wait) + "ms");
      for (const line of blocks.get(lead)) {
        line.classList.toggle("is-still", still);
        line.classList.add("is-in");
      }
      blocks.delete(lead);
      watcher.unobserve(lead);
    }
  }

  // The area goes far above the screen, so that a jump over many blocks counts for all of them
  const watcher = new IntersectionObserver((entries) => {
    if (!inside) return;
    const rush = pace > RUSH && !trip;
    if (rush) for (const line of scroller.querySelectorAll(".glide.is-in")) line.classList.add("is-still");
    bring(entries.filter((e) => e.isIntersecting && blocks.has(e.target)).map((e) => ({ lead: e.target, box: e.boundingClientRect })), rush);
  }, { root: scroller, rootMargin: `99999px 0px -${RISE}px 0px` });
  for (const lead of blocks.keys()) watcher.observe(lead);

  // Those that will be on the screen when the page stops, already in place when it goes "direct"
  return (direct) => {
    const rise = trip ? runway - pageAt() : 0;
    const first = [...blocks.keys()].map((lead) => ({ lead, box: lead.getBoundingClientRect() })).filter(({ box }) => box.height > 0 && box.top - rise <= scroller.clientHeight - RISE);
    bring(first, direct, 110);
  };
})();

setStage("hero");
measureOpening();
land();
window.addEventListener("resize", () => {
  const was = runway;
  measureOpening();
  if (trip && runway !== was) pass(inside, true);
});
// A link to something in the content opens it there
function followHash() {
  const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target && scroller.contains(target) && !heroStage.contains(target)) jump(target);
}
window.addEventListener("hashchange", followHash);
followHash();

let _ks = "";

window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
    _ks = "";
  } else if (e.key && e.key.length === 1) {
    _ks += e.key.toLowerCase();
    if (_ks.length > 4) _ks = _ks.slice(-4);
    if (_ks === [99,111,116,111].map(c => String.fromCharCode(c)).join("")) {
      firePixelConfetti();
      setTimeout(() => {
        const _o = document.createElement("div");
        _o.className = "modal-overlay active";
        _o.onclick = () => _o.remove();
        const _c = document.createElement("div");
        _c.className = "modal-content";
        _c.onclick = (ev) => ev.stopPropagation();
        const _b = document.createElement("button");
        _b.className = "modal-close";
        _b.title = tr("fechar");
        _b.textContent = "x";
        _b.onclick = () => _o.remove();
        _c.appendChild(_b);
        _c.insertAdjacentHTML("beforeend", decodeURIComponent(escape(atob("PHAgZGF0YS1ub3NuaXBwZXQ+PHN0cm9uZz5PIFRBTCBETyBDT1RPPC9zdHJvbmc+PGJyPjxicj5TZSB2b2PDqiB2ZWlvIHBhcmFyIGFxdWkgcGVzcXVpc2FuZG8gbWV1IG5vbWUsIGltYWdpbm8gcXVlIHF1ZWlyYSBzYWJlciBxdWVtIGV1IHNvdSBkZSB2ZXJkYWRlLCBuw6k/PGJyPjxicj5QcmEgZmFsYXIgZGUgaG9iYnksIHRlbmhvIHVtYSBmaXhhw6fDo28gbWVpbyBpbmV4cGxpY8OhdmVsIHBvciBjb2lzYXMgdmVsaGFzIGUgZ2FzdGFzIHBlbG8gdGVtcG8uIENhcmhhcnR0cyBhbnRpZ2FzLCByb3VwYSBjb20gc3VuIGZhZGVzIGJpemFycm9zLCBkZW5pbSBkZXN0cnXDrWRvIGRlIHVzbyBlIG9wZW4tc291cmNlIGF0w6kgbyB0YWxvLiBCYXNpY2FtZW50ZSwgY29pc2FzIHF1ZSB0w6ptIGhpc3TDs3JpYSwgcGVyc29uYWxpZGFkZSBlIGF0aXR1ZGUuPGJyPjxicj5FIGNsYXJvLCBjb21vIG7Do28gdml2byBzZW0gbWV1cyBmb25lcyBkZSBvdXZpZG8sIHBhc3NvIG8gdGVtcG8gb3V2aW5kbyBtYXRoLXJvY2suIFNlIG7Do28gY29uaGVjZSwgcG9lIGHDrSBubyBTcG90aWZ5IHVtIFRUTkcsIHRvZSwgdGhlIGNhYnMgb3UgQW1lcmljYW4gRm9vdGJhbGwgcHJhIGVudGVuZGVyIG8gY2xpbWEgKHNlIGN1cnRpciwgYWluZGEgdGVtIEp1c3QgTmVpZ2hib3JzLCBhcmNoaXBpw6lsYWdvcyBlIFRvdG9ycm8pLjwvcD4="))));
        _o.appendChild(_c);
        document.body.appendChild(_o);
      }, 800);
      _ks = "";
    }
  }

  if (e.key === "Escape") {
    // An enlarged screenshot closes first, leaving its project modal open
    const viewer = document.querySelector(".shot-viewer.active");
    const activeModals = viewer ? [viewer] : document.querySelectorAll(".modal-overlay.active");
    if (activeModals.length > 0) {
      activeModals.forEach((modal) => modal.classList.remove("active"));
      // The observer runs later, and an inert card would refuse the focus
      syncModalInert();
      if (document.activeElement) document.activeElement.blur();
      if (!viewer && modalOpener) modalOpener.focus({ preventScroll: true });
      return;
    }
  }
  if (modalIsOpen()) return;

  const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
  if (activeTag === "input" || activeTag === "textarea") {
    return;
  }

  // The keys that scroll, with the way they go. Enter and Space belong first to whatever has the focus
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  const free = [document.body, scroller].includes(document.activeElement);
  const way = [" ", "Enter"].includes(e.key) ? (free ? (e.shiftKey ? -1 : 1) : 0) : { ArrowDown: 1, PageDown: 1, End: 1, ArrowUp: -1, PageUp: -1, Home: -1, Escape: -1 }[e.key];
  if (!way) return;
  // They scroll whatever has the focus
  if (document.activeElement === document.body) scroller.focus({ preventScroll: true });
  if (e.key === "End" && !inside) {
    e.preventDefault();
    jump(scroller.scrollHeight);
  } else if (trip || !inside) {
    e.preventDefault();
    if (way > 0 !== inside) pass(!inside);
  } else if (e.repeat && performance.now() - landedAt < 350) e.preventDefault();
  // Going back only from the top of the content, and not with a key held down or tapped on the way up
  else if (way < 0 && atTop() && !e.repeat) {
    if (!["Escape", "Home"].includes(e.key) && !rested()) return (climbedAt = performance.now());
    e.preventDefault();
    pass(false);
  }
});

let modalOpener = null;

// Clicking a modal screenshot shows it full size, in the version of the current theme
const shotViewer = document.createElement("div");
shotViewer.className = "modal-overlay shot-viewer";
shotViewer.setAttribute("role", "dialog");
shotViewer.setAttribute("aria-label", "Imagem ampliada");
shotViewer.appendChild(document.createElement("img")).alt = "";
shotViewer.addEventListener("click", () => shotViewer.classList.remove("active"));
document.body.appendChild(shotViewer);

document.querySelectorAll(".modal-content .modal-close").forEach((close) => close.setAttribute("aria-label", close.title));

let shotOpener = null;

// While a modal is open everything behind it is inert: no clicks, focus, hover or screen reader access
const modalIsOpen = () => !!document.querySelector(".modal-overlay.active");
function syncModalInert() {
  const open = modalIsOpen();
  // An enlarged screenshot also locks the project modal it came from
  const viewing = shotViewer.classList.contains("active");
  document.body.classList.toggle("modal-open", open);
  for (const el of document.body.children) {
    el.inert = el.classList.contains("modal-overlay") ? viewing && el !== shotViewer : open;
  }
  // Only after the project modal stops being inert, or the focus would not land
  if (!viewing && shotOpener) {
    shotOpener.focus({ preventScroll: true });
    shotOpener = null;
  }
}
// Modals open and close through inline handlers too, so watch the overlays rather than every call site
const modalObserver = new MutationObserver(syncModalInert);
modalObserver.observe(document.body, { childList: true });
document.querySelectorAll(".modal-overlay").forEach((el) => modalObserver.observe(el, { attributes: true, attributeFilter: ["class"] }));

document.querySelectorAll("button.modal-shot").forEach((btn) => {
  btn.addEventListener("click", () => {
    const shown = [...btn.querySelectorAll("img")].find((img) => img.offsetWidth) || btn.querySelector("img");
    const big = shotViewer.firstChild;
    big.src = shown.currentSrc || shown.src;
    big.alt = shown.alt;
    shotOpener = btn;
    shotViewer.classList.add("active");
  });
});

// Arrows beside the screenshots of a modal, each there only while there is something on its side; the arrow keys do the same
document.querySelectorAll(".modal-gallery").forEach((strip) => {
  if (strip.children.length < 2) return;
  const frame = document.createElement("div");
  frame.className = "modal-strip";
  strip.before(frame);
  const arrow = (way, label) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `modal-arrow ${way < 0 ? "is-prev" : "is-next"}`;
    btn.setAttribute("aria-label", label);
    btn.addEventListener("click", () => turn(way));
    return btn;
  };
  const prev = arrow(-1, tr("imagem anterior"));
  const next = arrow(1, tr("próxima imagem"));
  frame.append(strip, prev, next);

  const step = () => strip.children[1].offsetLeft - strip.children[0].offsetLeft;
  const ends = () => [strip.scrollLeft < 8, strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 8];
  function turn(way) {
    const at = Math.round(strip.scrollLeft / step()) + way;
    strip.scrollTo({ left: at * step(), behavior: calmMotion.matches ? "instant" : "smooth" });
  }
  function update() {
    if (!strip.clientWidth) return;
    const [first, last] = ends();
    // The one that goes away hands the focus over
    if (first && document.activeElement === prev) next.focus({ preventScroll: true });
    if (last && document.activeElement === next) prev.focus({ preventScroll: true });
    prev.classList.toggle("is-off", first);
    next.classList.toggle("is-off", last);
    prev.tabIndex = first ? -1 : 0;
    next.tabIndex = last ? -1 : 0;
  }
  strip.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(strip);
  const modal = strip.closest(".modal-overlay");
  window.addEventListener("keydown", (e) => {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || !modal.classList.contains("active") || shotViewer.classList.contains("active")) return;
    e.preventDefault();
    turn(e.key === "ArrowLeft" ? -1 : 1);
  });
});

// A project's screenshots start loading when the pointer or the focus reaches its card, so they are there when it opens
function warmModal(modal) {
  if (modal) modal.querySelectorAll(".modal-shot img").forEach((img) => (img.loading = "eager"));
}

// Only the featured projects show at first; the button unfolds the rest. Without scripts the whole list is there
(function () {
  const list = document.getElementById("projectList");
  const btn = document.getElementById("projectsToggle");
  if (!list || !btn) return;
  const extra = list.querySelectorAll("li:not(.featured)").length;
  if (!extra) return;

  function show(open) {
    widgetData.projectsOpen = open;
    list.classList.toggle("is-collapsed", !open);
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? tr("ver menos") : tr("ver mais projetos (+{n})", { n: extra });
  }

  // The projects drop out of the folder one after the other while the page makes room for them, and go back up into it in
  // the reverse order. The room is the height of the list, so what comes below moves along
  let moves = [];
  function unfold(open) {
    const items = [...list.querySelectorAll("li:not(.featured, .folder)")];
    const from = list.offsetHeight;
    const seen = items.map((li) => (moves.length ? getComputedStyle(li).opacity : open ? 0 : 1));
    moves.forEach((move) => move.cancel());
    show(open);
    const to = list.offsetHeight;
    list.classList.remove("is-collapsed");
    const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
    const room = list.animate([{ height: from + "px" }, { height: to + "px" }], { duration: open ? 620 : 480, delay: open ? 0 : 90, easing: ease, fill: "backwards" });
    moves = [room, ...items.map((li, i) => {
      const away = { opacity: 0, transform: `translateY(${-26 - i * 10}px) scale(0.97)` };
      const there = { opacity: 1, transform: "none" };
      return open
        ? li.animate([{ ...away, opacity: seen[i] }, there], { duration: 560, delay: 90 + i * 60, easing: ease, fill: "backwards" })
        : li.animate([{ ...there, opacity: seen[i] }, away], { duration: 200, delay: (items.length - 1 - i) * 35, easing: "ease-in", fill: "both" });
    })];
    room.onfinish = () => {
      list.classList.toggle("is-collapsed", !open);
      if (!open) moves.forEach((move) => move.cancel());
      moves = [];
      // Folding shrinks the page above the button, which can leave it off screen
      if (!open) btn.scrollIntoView({ block: "nearest" });
    };
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = !widgetData.projectsOpen;
    if (!calmMotion.matches) return unfold(open);
    show(open);
    if (!open) btn.scrollIntoView({ block: "nearest" });
  });
  // Enter and Space belong to the button, not to the stage
  btn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") e.stopPropagation();
  });

  show(!!(langSwap && langSwap.projectsOpen));
  btn.hidden = false;
})();

// An <li> cannot be a button or link, so the role and the focus live on the card's label
document.querySelectorAll(".projects:not(#techList)").forEach((list) => list.setAttribute("role", "none"));
document.querySelectorAll(".projects li:not(.static)").forEach((li) => {
  const label = li.querySelector(".label");
  const opensModal = li.hasAttribute("data-modal");
  li.setAttribute("role", "none");
  li.removeAttribute("tabindex");
  label.tabIndex = 0;
  label.setAttribute("role", opensModal ? "button" : "link");
  if (opensModal) label.setAttribute("aria-haspopup", "dialog");
});

// The sheet of a project shows the same tags as its card
document.querySelectorAll(".projects li[data-modal]").forEach((li) => {
  const meta = li.querySelector(".project-meta");
  const head = document.querySelector(`#${li.dataset.modal} .modal-head`);
  if (meta && head) head.appendChild(meta.cloneNode(true));
});

document.querySelectorAll(".projects li").forEach((li) => {
  const warm = () => warmModal(document.getElementById(li.getAttribute("data-modal")));
  li.addEventListener("pointerenter", warm, { once: true });
  li.addEventListener("focusin", warm, { once: true });
  li.addEventListener("click", (e) => {
    const sel = window.getSelection ? window.getSelection().toString() : "";
    if (sel && sel.trim().length > 0) return;

    e.stopPropagation();
    const url = li.getAttribute("data-url");
    const modalId = li.getAttribute("data-modal");
    
        // Lock 3D flip hover effect
    li.classList.add("is-clicked");
    
    if (modalId) {
      const modal = document.getElementById(modalId);
      if (modal) {
        // The sheet starts at its top and grows out of the card
        const sheet = modal.querySelector(".modal-content");
        const card = li.getBoundingClientRect();
        sheet.scrollTop = 0;
        const strip = sheet.querySelector(".modal-gallery");
        if (strip) strip.scrollTo({ left: 0, behavior: "instant" });
        const width = sheet.offsetWidth;
        const height = sheet.offsetHeight;
        sheet.style.setProperty("--from-x", card.left + card.width / 2 - (window.innerWidth - width) / 2 + "px");
        sheet.style.setProperty("--from-y", card.top + card.height / 2 - (window.innerHeight - height) / 2 + "px");
        modal.classList.add("active");
        // Focus goes into the dialog and comes back to the card when Escape closes it
        modalOpener = li.querySelector(".label");
        const close = modal.querySelector(".modal-close");
        if (close) close.focus({ preventScroll: true });
        // The other theme's screenshot is hidden, so lazy loading would leave it blank the first time the theme flips
        warmModal(modal);
      }
      setTimeout(() => li.classList.remove("is-clicked"), 100);
    } else if (url) {
            // Wait for flip animation before external redirect
      setTimeout(() => {
        if (url.startsWith("/")) {
          window.location.href = url;
        } else {
          window.open(url, "_blank", "noopener");
        }
        setTimeout(() => li.classList.remove("is-clicked"), 100);
      }, 400);
    }
  });
  li.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    // Without this the same Enter would also press the modal's close button, which takes the focus on open
    e.preventDefault();
    li.click();
  });
});

const contactEmail = document.getElementById("contactExpandBtn");
const contactExpandable = document.getElementById("contactExpandable");

if (contactExpandable) {
  contactExpandable.addEventListener("click", (e) => {
    e.stopPropagation();
  });
}

const mailtoLink = document.querySelector("a.contact-email");
if (mailtoLink) {
  mailtoLink.addEventListener("click", (e) => {
    e.stopPropagation();
  });
}

const contactFormWrapper = document.getElementById("contactFormWrapper");
function syncContactForm() {
  if (!contactEmail || !contactExpandable || !contactFormWrapper) return;
  const open = contactExpandable.classList.contains("is-expanded");
  contactFormWrapper.inert = !open;
  contactEmail.setAttribute("aria-expanded", String(open));
}
if (contactExpandable) new MutationObserver(syncContactForm).observe(contactExpandable, { attributes: true, attributeFilter: ["class"] });
syncContactForm();

if (contactEmail && contactExpandable) {
  contactEmail.addEventListener("click", (e) => {
    e.preventDefault();
    contactExpandable.classList.toggle("is-expanded");
    loadTurnstile();
  });
}

// The anti-spam check only loads once the form is opened, not on every visit (it renders the .cf-turnstile box by itself)
let turnstileLoading = false;
function loadTurnstile() {
  if (turnstileLoading) return;
  turnstileLoading = true;
  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
  script.async = true;
  document.head.appendChild(script);
}

const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("contactSubmit");
    if (!btn) return;

    btn.disabled = true;
    btn.textContent = tr("enviando...");
    const formData = new FormData(contactForm);
    const data = Object.fromEntries(formData.entries());

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
      });

      if (res.status === 429) {
        showNotification(tr("Muitas tentativas, tente mais tarde."));
      } else if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        showNotification(tr(errorData.error || "Algo deu errado. Tente novamente mais tarde."));
      } else {
        showNotification(tr("Mensagem enviada com sucesso!"));
        contactForm.reset();
        const contactExpandable = document.getElementById("contactExpandable");
        if (contactExpandable) contactExpandable.classList.remove("is-expanded");
      }
    } catch (err) {
      console.error(err);
      showNotification(tr("Erro de conexão. Tente novamente."));
    } finally {
      btn.disabled = false;
      btn.textContent = tr("enviar");
      if (typeof turnstile !== "undefined") {
        turnstile.reset();
      }
    }
  });
}

// The name reacts to the pointer through the font's variable weight: heavier near it, lighter away from it
(function () {
  const title = heroStage.querySelector("h1");
  const text = title.textContent.trim();
  title.textContent = "";
  const letters = [...text].map((ch, i) => {
    const letter = document.createElement("span");
    letter.className = "name-letter";
    letter.style.setProperty("--i", i);
    letter.setAttribute("aria-hidden", "true");
    letter.innerHTML = "<span></span>";
    letter.firstChild.textContent = ch;
    title.appendChild(letter);
    return letter;
  });
  const plain = document.createElement("span");
  plain.className = "sr-only";
  plain.textContent = text;
  title.appendChild(plain);

  // Widths of the resting weight in em, taken from a hidden copy so the entrance does not interfere
  function setWidths() {
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;font-weight:500";
    title.appendChild(probe);
    const size = parseFloat(getComputedStyle(title).fontSize);
    const upTo = (n) => {
      probe.textContent = text.slice(0, n);
      return probe.getBoundingClientRect().width;
    };
    letters.forEach((letter, i) => (letter.style.width = (upTo(i + 1) - upTo(i)) / size + "em"));
    probe.remove();
  }
  document.fonts.load('500 16px "Familjen Grotesk"').then(setWidths, () => {}).then(measureOpening);

  if (!window.matchMedia("(hover: hover)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let frame = 0, px = 0, py = 0;
  const rest = () => letters.forEach((letter) => (letter.style.fontWeight = ""));
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || document.body.dataset.stage !== "hero") return;
    px = e.clientX;
    py = e.clientY;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const box = title.getBoundingClientRect();
      const reach = box.height * 2.2;
      if (px < box.left - reach || px > box.right + reach || py < box.top - reach || py > box.bottom + reach) return rest();
      letters.forEach((letter) => {
        const r = letter.getBoundingClientRect();
        const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2)) / reach;
        letter.style.fontWeight = Math.round(400 + 300 * Math.exp(-d * d * 3));
      });
    });
  });
  document.documentElement.addEventListener("pointerleave", rest);
})();
const themeToggle = document.getElementById("themeToggle");
const transCanvas = document.getElementById("pixel-transition");
const transCtx = transCanvas.getContext("2d");
let currentTheme = "light";
try {
  const saved = localStorage.getItem("theme");
  if (saved === "dark" || (!saved && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
    currentTheme = "dark";
    document.documentElement.setAttribute("data-theme", "dark");
  }
} catch (_) {}
// The browser bar matches the theme the page opened with
document.getElementById("meta-theme-color").setAttribute("content", currentTheme === "dark" ? "#121212" : "#f1f1f0");

const svgSun = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/></svg>`;

const svgMoon = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

function updateThemeIcon() {
  themeToggle.innerHTML = currentTheme === "light" ? svgMoon : svgSun;
  themeToggle.setAttribute("aria-label", currentTheme === "light" ? tr("Mudar para o tema escuro") : tr("Mudar para o tema claro"));
}

updateThemeIcon();

// The toggle is a div, so it takes Enter and Space itself (the page would read them as "go to the menu")
themeToggle.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  e.stopPropagation();
  themeToggle.click();
});

const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

let isTransitioning = false;
themeToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  if (isTransitioning) return;
  isTransitioning = true;
  const newTheme = currentTheme === "light" ? "dark" : "light";
  currentTheme = newTheme;
  try {
    localStorage.setItem("theme", newTheme);
  } catch (_) {}
  updateThemeIcon();
  
  const newBgColor = newTheme === "dark" ? "#121212" : "#f1f1f0";
  const metaTheme = document.getElementById("meta-theme-color");
  if (metaTheme) metaTheme.setAttribute("content", newBgColor);

  // With reduced motion the theme just switches, without the wave
  if (reduceMotionQuery.matches) {
    document.documentElement.setAttribute("data-theme", newTheme);
    isTransitioning = false;
    return;
  }
  
  transCanvas.width = window.innerWidth;
  transCanvas.height = window.innerHeight;
  transCanvas.classList.add("active");
  document.body.classList.add("is-transitioning");
  
  // The opening flips letter by letter: those of the name are already apart, those of the line under it only for the wave
  const role = heroStage.querySelector(".role");
  const roleText = role.textContent;
  role.replaceChildren(...[...roleText].map((ch) => {
    const letter = document.createElement("span");
    letter.textContent = ch;
    return letter;
  }));

  const elementsToFlip = document.querySelectorAll(
    '.theme-toggle, .pull-cord, .nav-blog-btn, .nav-blog-text, .nav-lang, .nav-name, h2, .name-letter, .role > span, p:not(.role), .name, .desc:not(.desc-row), .desc-row > *, .tl-band, .tl-year, .project-proof, .socials a img, .spotify-widget, .github-status, .visit-label, .visit-digit, .education-name, .contact-email, .btn, .blog-all-btn, .projects-toggle, .native-arrow, .link-arrow, .modal-link-text, .modal-shot, .shot-viewer img, .contact-form, .contact-form input, .contact-form textarea, .modal-content, .modal-close, .modal-arrow, .modal-title, .modal-points li, .modal-links, .modal-links a, code, .mascot, .mascot-bubble, .mascot-bubble a, .heat-cell, .term-title, .term-close, .term-line, .term-prompt, .term-input, .term-ghost, .project-meta .chip, .project-status, .ice, .ice-line i, .toy'
  );
  
  const ditherBandRatio = 0.5;
  const borderSel = '.mascot-bubble, .btn, .modal-content, .shot-viewer img, .contact-form input, .contact-form textarea, .blog-all-btn, .projects-toggle, .visit-digit, .project-meta .chip';
  const flips = [];
  const range = document.createRange();
  // The page may scroll, or go from one screen to the other, with the wave on its way, and what is on it is met where it has
  // got to by then. "reach" is how far below the screen there is something that may come up
  const page = pageAt();
  const reach = window.innerHeight + 100 + Math.max(0, runway - page);
  for (const el of elementsToFlip) {
    const rect = el.getBoundingClientRect();
    if ((!rect.width && !rect.height) || (rect.bottom < -100 && !heroStage.contains(el)) || rect.top > reach) continue;
    // A text shorter than its box counts from where it is
    range.selectNodeContents(el);
    const text = range.getBoundingClientRect();
    const box = text.width ? text : rect;
    flips.push({
      el,
      x: window.innerWidth - box.left - box.width / 2,
      y: rect.top + rect.height / 2,
      onPage: scroller.contains(el),
      flipped: false,
      hasBorder: el.matches(borderSel),
      isImg: el.tagName === "IMG",
    });
  }

  const size = window.innerWidth > 768 ? 30 : 20;
  const cols = Math.ceil(window.innerWidth / size);
  const rows = Math.ceil(window.innerHeight / size);
  const maxR = Math.sqrt(cols * cols + rows * rows);
  
  const ditherBand = 12;
  
  const duration = 800;
  let startTime = null;
  const targetTextColor = newTheme === "dark" ? "#e6e6e3" : "#1c1c1d";
  const targetLogoFilter = newTheme === "dark"
    ? "brightness(0) invert(90%)"
    : "brightness(0) invert(11%)";
  
  // The terminal pop-up has an opaque background, so it paints the old and new colours in two layers (see terminal.css)
  const newTermBg = newTheme === "dark" ? "#0b0b0c" : "#e4e4e2";
  document.documentElement.style.setProperty("--tr-old-bg", newTheme === "dark" ? "#f1f1f0" : "#121212");
  document.documentElement.style.setProperty("--tr-new-bg", newBgColor);
  document.documentElement.style.setProperty("--tr-old-term-bg", newTheme === "dark" ? "#e4e4e2" : "#0b0b0c");
  document.documentElement.style.setProperty("--tr-old-fg", newTheme === "dark" ? "#1c1c1d" : "#e6e6e3");
  document.documentElement.style.setProperty("--tr-new-fg", targetTextColor);

  function animateSweep(timestamp) {
    if (!startTime) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1.0);
    // EaseOutQuad for smooth deceleration
    const easeProgress = 1 - (1 - progress) * (1 - progress);
    // Calculate wave radius
    let waveR = -ditherBand + (Math.sqrt(cols * cols + rows * rows) + ditherBand * 2) * easeProgress;
    
    transCtx.clearRect(0, 0, transCanvas.width, transCanvas.height);
    // The new background spreads as a circle with a short soft edge, centred where the elements flip so the text stays readable
    const inner = Math.max(0, waveR - ditherBand * 0.6) * size;
    const outer = Math.max(1, (waveR - ditherBand * 0.4) * size);
    const wave = transCtx.createRadialGradient(cols * size, 0, inner, cols * size, 0, outer);
    wave.addColorStop(0, newBgColor);
    wave.addColorStop(1, newBgColor + "00");
    if (waveR > ditherBand * 0.4) {
      transCtx.fillStyle = wave;
      transCtx.fillRect(0, 0, transCanvas.width, transCanvas.height);
    }
    
    if (window.paintTermWave) window.paintTermWave({ size, cols, ditherBand, waveR, bg: newTermBg, fg: targetTextColor });

    // Flip individual elements as wave passes
    const moved = pageAt(timestamp) - page;
    for (let flip of flips) {
      if (!flip.flipped && waveR - ditherBand * ditherBandRatio > Math.hypot(flip.x, flip.onPage ? flip.y - moved : flip.y) / size) {
        flip.el.setAttribute("data-theme", newTheme);
        flip.el.style.color = targetTextColor;
        if (flip.hasBorder) {
          flip.el.style.borderColor = targetTextColor;
        }
        if (flip.isImg) {
          flip.el.style.filter = targetLogoFilter;
        }
        flip.flipped = true;
      }
    }
    
    if (progress < 1.0) {
      requestAnimationFrame(animateSweep);
    } else {
      document.documentElement.setAttribute("data-theme", newTheme);
      
      // Cleanup
      document.documentElement.style.removeProperty("--tr-old-bg");
      document.documentElement.style.removeProperty("--tr-new-bg");
      document.documentElement.style.removeProperty("--tr-old-term-bg");
      document.documentElement.style.removeProperty("--tr-old-fg");
      document.documentElement.style.removeProperty("--tr-new-fg");
      for (let flip of flips) {
        flip.el.removeAttribute("data-theme");
        flip.el.style.color = "";
        flip.el.style.borderColor = "";
        if (flip.el.tagName.toLowerCase() === "img") {
          flip.el.style.filter = "";
        }
      }
      
      role.textContent = roleText;

      transCanvas.classList.remove("active");
      transCtx.clearRect(0, 0, transCanvas.width, transCanvas.height);
      document.body.classList.remove("is-transitioning");
      isTransitioning = false;
    }
  }
  requestAnimationFrame(animateSweep);
});


// Spotify Integration
const spotifyWidget = document.getElementById("spotifyWidget");
const spotifyTrack = document.getElementById("spotifyTrack");
const spotifyLink = document.getElementById("spotifyLink");

// Grow the mobile bottom fade only by the widget's extra height
function updateMenuFade() {
  const extra = spotifyWidget.classList.contains("active")
    ? Math.max(0, spotifyWidget.offsetHeight - 50)
    : 0;
  menuStage.style.setProperty("--fade-bottom", `${extra}px`);
}
new ResizeObserver(updateMenuFade).observe(spotifyWidget);
new MutationObserver(updateMenuFade).observe(spotifyWidget, { attributes: true, attributeFilter: ["class"] });

let localProgressMs = 0;
let localDurationMs = 0;
let isPlayingLocal = false;
let localTimerInterval = null;

function formatSpotifyTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function updateLocalTimeUI() {
  const spotifyTime = document.getElementById("spotifyTime");
  const spotifyProgressBar = document.getElementById("spotifyProgressBar");
  
  if (spotifyTime && isPlayingLocal && localDurationMs > 0) {
        // Cap progress at total duration
    const safeProgress = Math.min(localProgressMs, localDurationMs);
    spotifyTime.textContent = `${formatSpotifyTime(safeProgress)} / ${formatSpotifyTime(localDurationMs)}`;
    
        // Update visual progress bar
    if (spotifyProgressBar) {
      const percentage = (safeProgress / localDurationMs) * 100;
      const currentWidth = parseFloat(spotifyProgressBar.style.width) || 0;
      
            // Remove animation when restarting or skipping
      if (percentage < currentWidth || percentage === 0) {
        spotifyProgressBar.style.transition = "none";
        spotifyProgressBar.style.width = `${percentage}%`;
        
                // Force reflow for instant change
        void spotifyProgressBar.offsetWidth;
        
                // Restore animation
        setTimeout(() => {
          spotifyProgressBar.style.transition = "width 1s linear";
        }, 50);
      } else {
        spotifyProgressBar.style.width = `${percentage}%`;
      }
    }
  }
}
let currentSpotifyUri = null;

// Tux (mascot.js) listens to this to react to the music
function announceSpotify(data) {
  const detail = data && data.is_playing ? { playing: true, title: String(data.title || ""), artist: String(data.artist || "") } : { playing: false };
  window.dispatchEvent(new CustomEvent("spotify:update", { detail }));
}

// The cover takes the place of the note while a song plays. Only from Spotify's own image server
const spotifyCover = document.getElementById("spotifyCover");
const coverOf = (data) => (data.is_playing && /^https:\/\/i\.scdn\.co\//.test(data.albumImageUrl || "") ? data.albumImageUrl : "");

function loadCover(src) {
  if (!src) return Promise.resolve("");
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(src);
    image.onerror = () => resolve("");
    image.src = src;
  });
}

function showCover(src) {
  if (src && spotifyCover.getAttribute("src") !== src) spotifyCover.src = src;
  spotifyCover.hidden = !src;
}

// From one song to another, or to silence, what is there leaves and only then what comes takes its place
const SPOTIFY_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const spotifyParts = () => [document.querySelector(".spotify-icon"), document.querySelector(".spotify-info")];
let spotifyShown = null;
let spotifySwapping = false;

async function spotifyLeaves() {
  const moves = spotifyParts().map((el, i) =>
    el.animate([{ opacity: 1 }, { opacity: 0, transform: i ? "translateX(-6px)" : "scale(0.86)" }], { duration: 260, delay: i ? 0 : 60, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "both" }));
  // A tab in the background may never tell that they ended
  await Promise.race([Promise.all(moves.map((move) => move.finished)), new Promise((done) => setTimeout(done, 500))]);
  return () => moves.forEach((move) => move.cancel());
}

function spotifyArrives(parts = spotifyParts()) {
  parts.forEach((el) => {
    const icon = el.classList.contains("spotify-icon");
    el.animate([{ opacity: 0, transform: icon ? "scale(0.86)" : "translateX(-6px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: icon ? 0 : 70, easing: SPOTIFY_EASE, fill: "backwards" });
  });
}

async function fetchSpotifyCurrentlyPlaying(cached) {
  const spotifyLabel = document.querySelector(".spotify-label");
  const spotifyTime = document.getElementById("spotifyTime");
  if (spotifySwapping) return;
  let mine = false;
  try {
    const res = cached ? { ok: true, json: async () => cached } : await fetch("/api/spotify");
    if (spotifySwapping) return;

    const data = res.ok ? await res.json() : { is_playing: false };
    if (spotifySwapping) return;
    widgetData.spotify = data;
    const progressWrapper = document.querySelector(".spotify-progress-wrapper");
    announceSpotify(data);

    const song = data.is_playing ? data.uri || data.title : "";
    const first = spotifyShown === null;
    const swap = !first && song !== spotifyShown;
    let clear = null;
    if (swap) {
      spotifySwapping = mine = true;
      // The new cover comes with the rest, unless it takes too long
      const cover = await Promise.race([loadCover(coverOf(data)), new Promise((done) => setTimeout(done, 1200, ""))]);
      if (!calmMotion.matches) clear = await spotifyLeaves();
      showCover(cover);
    } else if (first) {
      loadCover(coverOf(data)).then((src) => {
        if (!src || spotifyShown !== song) return;
        showCover(src);
        if (!calmMotion.matches) spotifyArrives([spotifyParts()[0]]);
      });
    }
    spotifyShown = song;

    if (data.is_playing) {
      spotifyLabel.textContent = tr("coto tá ouvindo agora");
      if (progressWrapper) progressWrapper.style.display = "block";
      
              // Sync local clock with API data
      if (data.progress_ms && data.duration_ms) {
        localProgressMs = data.progress_ms;
        localDurationMs = data.duration_ms;
        isPlayingLocal = true;
        updateLocalTimeUI();
        
                  // Start local timer if stopped
        if (!localTimerInterval) {
          localTimerInterval = setInterval(() => {
            if (isPlayingLocal && localProgressMs < localDurationMs) {
              localProgressMs += 1000;
              updateLocalTimeUI();
            }
          }, 1000);
        }
      }
      const text = `${data.artist} - ${data.title}`.toLowerCase();
      
              // Update text and animation only on song change
      if (spotifyTrack.textContent !== text) {
        spotifyTrack.textContent = text;
        
                  // Check for scrolling text
        setTimeout(() => {
          const info = spotifyTrack.parentElement;
          
                      // Clear previous animations
          if (spotifyTrack.scrollAnim) {
            spotifyTrack.scrollAnim.cancel();
          }
          
                      // Validate scrolling requirement
          if (spotifyTrack.scrollWidth > info.clientWidth) {
            const dist = spotifyTrack.scrollWidth - info.clientWidth;
                          // Calculate dynamic animation duration
            const duration = Math.min(Math.max(3000, dist * 40), 15000); 
            
            spotifyTrack.scrollAnim = spotifyTrack.animate([
              { transform: 'translateX(0)' },
              { transform: 'translateX(0)', offset: 0.10 },
              { transform: `translateX(-${dist}px)`, offset: 0.90 },
              { transform: `translateX(-${dist}px)` }
            ], {
              duration: duration,
              iterations: Infinity,
              direction: 'alternate',
              easing: 'ease-in-out'
            });
          }
        }, 100);
      }
      
      currentSpotifyUri = data.uri;
      spotifyLink.href = data.songUrl;
      spotifyLink.style.pointerEvents = "auto";
      if (document.getElementById("listenAlongBtn")) {
        const listenBtn = document.getElementById("listenAlongBtn");
        listenBtn.href = data.songUrl;
        listenBtn.style.display = "";
      }
      spotifyWidget.classList.remove("hide");
      spotifyWidget.classList.add("active");
      spotifyWidget.classList.add("is-playing");
    } else {
      spotifyLabel.textContent = tr("coto tá ouvindo");
      if (spotifyTime) spotifyTime.textContent = "";
      if (progressWrapper) progressWrapper.classList.remove("is-playing");
              // Pause local timer
      isPlayingLocal = false;
      if (localTimerInterval) {
        clearInterval(localTimerInterval);
        localTimerInterval = null;
      }
      if (spotifyTrack.textContent !== tr("nada no momento :c")) {
        spotifyTrack.textContent = tr("nada no momento :c");
        if (spotifyTrack.scrollAnim) {
          spotifyTrack.scrollAnim.cancel();
        }
      }
      spotifyLink.href = "#";
      spotifyLink.style.pointerEvents = "none";
      if (document.getElementById("listenAlongBtn")) {
        document.getElementById("listenAlongBtn").style.display = "";
      }
      spotifyWidget.classList.remove("is-playing");
      spotifyWidget.classList.remove("hide");
      spotifyWidget.classList.add("active");
    }

    if (clear) {
      clear();
      spotifyArrives();
    }
  } catch (error) {
    console.error("Erro ao buscar dados do Spotify:", error);
  } finally {
    if (mine) spotifySwapping = false;
  }
}

// After a language switch the widget starts from the other page's data, already risen (without the transition that brings it)
if (langSwap && langSwap.spotify) {
  spotifyWidget.style.transition = "none";
  fetchSpotifyCurrentlyPlaying(langSwap.spotify);
  setTimeout(() => (spotifyWidget.style.transition = ""), 1000);
} else {
  fetchSpotifyCurrentlyPlaying();
}
// Only while the tab is visible; coming back refreshes it at once
setInterval(() => {
  if (!document.hidden) fetchSpotifyCurrentlyPlaying();
}, 2500);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) fetchSpotifyCurrentlyPlaying();
});

// Notification System
let notificationTimeout;
function showNotification(msg) {
  const notifEl = document.getElementById("customNotification");
  if (!notifEl) return;
  notifEl.innerHTML = "";
  notifEl.className = "custom-notification show";
  
  // Create text container (invisible, used to establish dimensions)
  const textEl = document.createElement("div");
  textEl.className = "tetris-msg";
  textEl.textContent = msg.toLowerCase();
  notifEl.appendChild(textEl);

  // The blocks repeat the message, so screen readers get this single copy
  const srEl = document.createElement("span");
  srEl.className = "sr-only";
  srEl.textContent = msg;
  notifEl.appendChild(srEl);
  
  // Create falling blocks with clip-path masking
  const numBlocks = 5;
  for (let i = 0; i < numBlocks; i++) {
    const block = document.createElement("div");
    block.className = "tetris-chunk";
    block.setAttribute("aria-hidden", "true");
    block.textContent = msg.toLowerCase();
    
    // Set clip path: inset(top right bottom left)
    const leftPercent = i * 20;
    const rightPercent = 100 - (i + 1) * 20;
    
    // Add a 1px overlap on inner edges to prevent subpixel anti-aliasing gaps
    let leftInset = `${leftPercent}%`;
    let rightInset = `${rightPercent}%`;
    
    if (i > 0) leftInset = `calc(${leftPercent}% - 1px)`;
    if (i < numBlocks - 1) rightInset = `calc(${rightPercent}% - 1px)`;
    
    block.style.clipPath = `inset(0 ${rightInset} 0 ${leftInset})`;
    block.style.webkitClipPath = `inset(0 ${rightInset} 0 ${leftInset})`;
    
    // Center-last falling pattern
    const distFromCenter = Math.abs(i - 2);
    const delay = (2 - distFromCenter) * 0.1;
    block.style.setProperty('--delay-in', `${delay}s`);
    block.style.setProperty('--delay-out', `${0.2 - delay}s`);
    
    notifEl.appendChild(block);
  }
  
  clearTimeout(notificationTimeout);
  notificationTimeout = setTimeout(() => {
    notifEl.classList.remove("show");
    notifEl.classList.add("hide");
    setTimeout(() => {
      notifEl.innerHTML = "";
      notifEl.classList.remove("hide");
    }, 700);
  }, 4000);
}

// Spotify Listen Along
async function handleSpotifyAuthCode() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const error = params.get("error");
  
  if (error) {
    showNotification(tr("Erro na conexão com Spotify: {error}", { error }));
    const url = new URL(window.location);
    url.searchParams.delete("error");
    window.history.replaceState({}, document.title, url.pathname + url.search);
    return;
  }
  
  if (code) {
    try {
            // Fetch redirect URI from backend
      const resId = await fetch("/api/spotify-client-id");
      const dataId = await resId.json();
      const redirectUri = dataId.redirectUri || "https://cotoo.dev";
      
      const res = await fetch("/api/spotify-exchange", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ code, redirect_uri: redirectUri })
      });
      
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("visitor_spotify_token", data.access_token);
        localStorage.setItem("visitor_spotify_expires", Date.now() + (parseInt(data.expires_in) * 1000));
        
                // Clean URL parameters
        const url = new URL(window.location);
        url.searchParams.delete("code");
        window.history.replaceState({}, document.title, url.pathname + url.search);
        
        showNotification(tr("Spotify conectado com sucesso!"));
      }
    } catch (err) {
      console.error("Erro ao trocar o código:", err);
      showNotification(tr("Erro ao conectar com Spotify."));
    }
  }
}
handleSpotifyAuthCode();

const listenAlongBtn = document.getElementById("listenAlongBtn");
if (listenAlongBtn) {
  listenAlongBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!currentSpotifyUri) return;
    
    const token = localStorage.getItem("visitor_spotify_token");
    const expires = localStorage.getItem("visitor_spotify_expires");
    
    if (token && expires && Date.now() < parseInt(expires)) {
            // Sync with valid token
      try {
        listenAlongBtn.textContent = tr("sincronizando...");
        const res = await fetch("https://api.spotify.com/v1/me/player/play", {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            uris: [currentSpotifyUri],
            position_ms: localProgressMs
          })
        });
        
        if (res.ok || res.status === 204) {
          listenAlongBtn.textContent = tr("sincronizado!");
          showNotification(tr("sincronizado!"));
          setTimeout(() => { listenAlongBtn.textContent = tr("ouvir com o coto"); }, 3000);
        } else {
          const text = await res.text();
          let data = {};
          try {
            data = JSON.parse(text);
          } catch(e) {}
          
          if (res.status === 403) {
            showNotification(tr("o spotify exige conta premium para isso :c"));
            listenAlongBtn.textContent = tr("ouvir com o coto");
          } else if (data.error && data.error.reason === "NO_ACTIVE_DEVICE") {
            showNotification(tr("abra o Spotify e dê play em algo primeiro!"));
            listenAlongBtn.textContent = tr("ouvir com o coto");
          } else if (res.status === 401) {
            throw new Error("Token expirado ou revogado");
          } else {
            console.error("Erro da API:", text);
            showNotification(tr("erro. verifique se o Spotify está aberto."));
            listenAlongBtn.textContent = tr("ouvir com o coto");
          }
        }
      } catch (err) {
        console.error("Erro ao sincronizar:", err);
        if (err.message === "Token expirado ou revogado") {
          localStorage.removeItem("visitor_spotify_token");
          listenAlongBtn.textContent = tr("ouvir com o coto");
          showNotification(tr("Sessão expirada. Por favor, conecte de novo."));
        } else {
          listenAlongBtn.textContent = tr("ouvir com o coto");
          showNotification(tr("Falha na sincronização."));
        }
      }
    } else {
            // Authenticate if token is invalid
      try {
        listenAlongBtn.textContent = tr("conectando...");
        const res = await fetch("/api/spotify-client-id");
        const data = await res.json();
        const clientId = data.clientId;
        
                // Get redirect URI
        const redirectUri = data.redirectUri || "https://cotoo.dev";
        const scopes = "user-modify-playback-state";
        const authUrl = `https://accounts.spotify.com/authorize?client_id=${clientId}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scopes)}`;
        
        window.location.href = authUrl;
      } catch (err) {
        console.error("Erro ao buscar client id:", err);
        listenAlongBtn.textContent = tr("ouvir com o coto");
      }
    }
  });
}

if (spotifyWidget) {
  spotifyWidget.addEventListener("click", (e) => {
    e.stopPropagation();
  });
}

// GitHub Integration
function revealStatus(el, text) {
  // Fade out the loading dots, then wipe the result in from the right
  el.classList.add("leaving");
  setTimeout(() => {
    el.classList.remove("loading", "leaving");
    el.textContent = text;
    el.classList.add("reveal");
  }, 250);
}

function githubText(data) {
  return tr("última atividade: {when}", { when: dayAgo(data.date) });
}

async function fetchGithubActivity() {
  const el = document.getElementById("githubStatus");
  if (!el) return;

  // After a language switch, show what the other page had, with no loading dots
  if (langSwap && langSwap.github) {
    widgetData.github = langSwap.github;
    el.classList.remove("loading");
    el.textContent = githubText(langSwap.github);
    return;
  }
  const startedAt = Date.now();

  try {
    const res = await fetch("/api/github");
    if (!res.ok) throw new Error("API error");

    const data = await res.json();

    // Let the loading dots play for a moment before revealing the result
    const wait = Math.max(0, 900 - (Date.now() - startedAt));
    await new Promise((r) => setTimeout(r, wait));

    if (data.found) {
      widgetData.github = data;
      revealStatus(el, githubText(data));
    } else {
      el.style.display = "none";
    }
  } catch (err) {
    el.style.display = "none";
  }
}
fetchGithubActivity();

// Confetti Effect
function firePixelConfetti() {
  const colors = currentTheme === "dark" ? ["#e6e6e3", "#ffffff", "#444444"] : ["#1f7a3d", "#1c1c1d", "#6fcf8a"];
  const isMobile = window.innerWidth < 600;
  const count = isMobile ? 80 : 150;
  
    // Glitch Effect
  document.body.style.transition = "none";
  document.body.style.filter = "invert(100%) contrast(150%)";
  setTimeout(() => document.body.style.filter = "none", 50);
  setTimeout(() => document.body.style.filter = "invert(100%) contrast(150%)", 100);
  setTimeout(() => document.body.style.filter = "none", 150);
  
  for (let i = 0; i < count; i++) {
    const confetti = document.createElement("div");
    confetti.style.position = "fixed";
    const size = Math.random() > 0.5 ? "10px" : "16px";
    confetti.style.width = size;
    confetti.style.height = size;
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.left = "50%";
    confetti.style.top = "50%";
    confetti.style.zIndex = 100000;
    confetti.style.pointerEvents = "none";
        // Retro box shadow
    confetti.style.boxShadow = "2px 2px 0px rgba(0,0,0,0.5)";
    document.body.appendChild(confetti);

    const angle = Math.random() * Math.PI * 2;
    const velocity = 8 + Math.random() * 25;
    let vx = Math.cos(angle) * velocity;
    let vy = Math.sin(angle) * velocity - 15;
    
    let x = 0;
    let y = 0;
    let currentVy = vy;
    let rotation = 0;
    let rotSpeed = (Math.random() - 0.5) * 30;
    let bounces = 0;
    
    function animateConfetti() {
      x += vx;
      y += currentVy;
      currentVy += 0.8;
      rotation += rotSpeed;
      
            // Floor bounce
      const bottomLimit = window.innerHeight / 2 - 20;
      if (y > bottomLimit) {
        y = bottomLimit;
        currentVy = -currentVy * 0.5;
        vx *= 0.8;
        bounces++;
      }
      
      confetti.style.transform = `translate(${x}px, ${y}px) rotate(${rotation}deg)`;
      
            // Remove after momentum loss
      if (bounces < 3 || Math.abs(currentVy) > 1) {
        requestAnimationFrame(animateConfetti);
      } else {
                // Fade out
        confetti.style.transition = "opacity 0.5s";
        confetti.style.opacity = "0";
        setTimeout(() => confetti.remove(), 500);
      }
    }
    requestAnimationFrame(animateConfetti);
  }
}

// Visit Counter
async function registerVisit() {
  const el = document.getElementById("visitCounter");
  const box = document.getElementById("visitDigits");
  if (!el || !box) return;

  const MIN_DIGITS = 1;
  const makeDigits = (n) => {
    box.innerHTML = "";
    return Array.from({ length: n }, () => {
      const d = document.createElement("span");
      d.className = "visit-digit rolling";
      d.textContent = "0";
      box.appendChild(d);
      return d;
    });
  };

  // After a language switch, the number the other page showed, already settled
  if (langSwap && typeof langSwap.visits === "number") {
    widgetData.visits = langSwap.visits;
    const text = String(langSwap.visits).padStart(MIN_DIGITS, "0");
    makeDigits(text.length).forEach((d, i) => {
      d.textContent = text[i];
      d.classList.remove("rolling");
    });
    el.title = tr("{n} visitas", { n: langSwap.visits.toLocaleString(LOCALE) });
    el.style.animation = "none";
    el.hidden = false;
    return;
  }

  // Slot-machine roll while waiting for the API
  let digits = makeDigits(MIN_DIGITS);
  el.hidden = false;
  const roll = setInterval(() => {
    digits.forEach((d) => {
      if (d.classList.contains("rolling")) d.textContent = Math.floor(Math.random() * 10);
    });
  }, 70);
  const startedAt = Date.now();

  try {
    // Count once per browser session
    const counted = sessionStorage.getItem("visitCounted");
    const res = await fetch("/api/visits", { method: counted ? "GET" : "POST" });
    if (!res.ok) throw new Error("API error");

    const { visits } = await res.json();
    sessionStorage.setItem("visitCounted", "1");
    widgetData.visits = visits;

    // Keep the roll visible for a minimum time so it never just pops in
    const wait = Math.max(0, 700 - (Date.now() - startedAt));
    await new Promise((r) => setTimeout(r, wait));

    const text = String(visits).padStart(MIN_DIGITS, "0");
    if (text.length !== digits.length) digits = makeDigits(text.length);
    el.title = tr("{n} visitas", { n: visits.toLocaleString(LOCALE) });

    // Lock digits one by one, left to right
    digits.forEach((d, i) => {
      setTimeout(() => {
        d.textContent = text[i];
        d.classList.remove("rolling");
        d.classList.add("locked");
        if (i === digits.length - 1) clearInterval(roll);
      }, i * 120);
    });
  } catch (err) {
    clearInterval(roll);
    el.hidden = true;
  }
}
registerVisit();

// Dynamic latest blog post loader
// Live status of the projects' public sites (api/status.js); nothing shows until the check answers
async function fetchProjectStatus() {
  const chips = document.querySelectorAll(".project-status[data-status]");
  if (!chips.length) return;
  try {
    // After a language switch, the chips the other page showed
    const status = langSwap && langSwap.status ? langSwap.status : await fetch("/api/status").then((res) => (res.ok ? res.json() : null));
    if (!status) return;
    widgetData.status = status;
    chips.forEach((chip) => {
      const up = status[chip.dataset.status];
      if (typeof up !== "boolean") return;
      chip.textContent = up ? chip.dataset.up : tr("fora do ar");
      chip.classList.toggle("is-down", !up);
      chip.hidden = false;
    });
  } catch (e) {}
}
fetchProjectStatus();

async function initLatestBlogPost() {
  const blogList = document.getElementById("blogList");
  if (!blogList) return;

  try {
    const res = await fetch("/api/blog?format=json");
    if (!res.ok) return;
    const data = await res.json();
    const list = data && Array.isArray(data.posts) && data.posts.length ? data.posts : data && data.latest ? [data.latest] : [];
    if (list.length) {
      blogList.querySelectorAll("li").forEach((li, idx) => {
        const p = list[idx];
        if (!p) return;
        const targetUrl = `/blog/${p.slug}/`;
        if (li.getAttribute("data-url") === targetUrl) return;
        li.setAttribute("data-url", targetUrl);
        const nameEl = li.querySelector(".name");
        const descEl = li.querySelector(".desc");
        if (nameEl) {
          nameEl.textContent = tr(p.meta.shortTitle || p.meta.title);
        }
        if (descEl) descEl.textContent = tr(p.meta.description);
      });
    }
  } catch (_) {
    // Graceful fallback to static markup
  }
}
initLatestBlogPost();

// Instant blog prefetching on link hover / focus
(function initBlogPrefetch() {
  function prefetchUrl(url) {
    if (!url || document.querySelector(`link[rel="prefetch"][href="${url}"]`)) return;
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = url;
    document.head.appendChild(link);
  }

  const blogLinks = document.querySelectorAll('#navBlogBtn, .blog-all-btn, #blogList li');
  blogLinks.forEach((el) => {
    el.addEventListener(
      "mouseenter",
      () => {
        const target = el.getAttribute("data-url") || el.getAttribute("href") || "/blog/";
        prefetchUrl(target);
      },
      { once: true, passive: true }
    );
    el.addEventListener(
      "focus",
      () => {
        const target = el.getAttribute("data-url") || el.getAttribute("href") || "/blog/";
        prefetchUrl(target);
      },
      { once: true, passive: true }
    );
  });

  const navBlogBtn = document.getElementById("navBlogBtn");
  if (navBlogBtn) {
    navBlogBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      window.location.href = navBlogBtn.getAttribute("href") || "/blog/";
    });
    navBlogBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    navBlogBtn.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
  }
})();
