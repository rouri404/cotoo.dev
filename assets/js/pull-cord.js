// The theme toggle as a lamp cord: it hangs from the top of the window, and pulling the bead until it clicks and
// letting it go back up switches the theme. The control is still #themeToggle, whose label, keyboard and wave belong to script.js and blog.js; this file only
// draws the cord beside it, moves the drawing and calls its click()
(function () {
  const toggle = document.getElementById("themeToggle");
  if (!toggle) return;

  // How far the hand goes, in px, until the switch clicks over
  const CLICK_AT = 40;
  // The theme switches on the way back, when the cord is this close to its rest
  const BACK_AT = CLICK_AT * 0.3;
  // From the end of the cord to the middle of the bead
  const BEAD_MID = 11;
  // The cord swings from a little above the window, and is drawn from further up for when the page is pulled past its top
  const ABOVE = 12;
  const DRAWN_FROM = -120;
  const LINKS = 8;
  const STEP = 1 / 240;

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const bead = "M-2.2 1.4C-2.4 3.6-3 5-3.7 6.4C-4.9 8.8-5.9 11-5.9 13.9A5.9 5.9 0 0 0 5.9 13.9C5.9 11 4.9 8.8 3.7 6.4C3 5 2.4 3.6 2.2 1.4Z";
  toggle.classList.add("has-cord");
  toggle.insertAdjacentHTML(
    "afterend",
    `<svg class="pull-cord" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="pullCordTurn">
          <stop offset="0" stop-color="#000" stop-opacity="0.14" /><stop offset="0.2" stop-color="#fff" stop-opacity="0.08" />
          <stop offset="0.36" stop-color="#fff" stop-opacity="0.3" /><stop offset="0.56" stop-color="#fff" stop-opacity="0" />
          <stop offset="0.6" stop-color="#000" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity="0.34" />
        </linearGradient>
      </defs>
      <g transform="translate(12 0)">
        <path class="pull-cord-line" /><path class="pull-cord-twist" />
        <g class="pull-cord-bead">
          <path class="pull-cord-body" d="${bead}" /><path d="${bead}" fill="url(#pullCordTurn)" />
          <path class="pull-cord-groove" d="M-3.8 6.5Q0 7.6 3.8 6.5" /><rect class="pull-cord-cap" x="-2.6" y="-1.2" width="5.2" height="3.2" rx="1" />
        </g>
      </g>
    </svg>`
  );
  const svg = toggle.nextElementSibling;
  const line = svg.querySelector(".pull-cord-line");
  const twist = svg.querySelector(".pull-cord-twist");
  const knob = svg.querySelector(".pull-cord-bead");

  // Where it hangs, the cord's length when nothing touches it, and how far it can go before the edge of the window
  let hangX = 0;
  let rest = 0;
  let room = 0;
  // The end of the cord: how much of it is out, and how far it is to the side
  let len = 0;
  let vLen = 0;
  let side = 0;
  let vSide = 0;
  // The bead turns after the cord, a little late
  let tilt = 0;
  let vTilt = 0;
  // A short shiver when the switch clicks
  let buzz = 0;
  let vBuzz = 0;
  // Cord let out so far. It is reeled in later than the bead comes back, and goes slack in between
  let out = 0;
  const links = Array.from({ length: LINKS + 1 }, () => ({ x: 0, y: 0, px: 0, py: 0 }));

  // The hand on the end of the cord, measured from where it hangs. It is the pointer's (grip), or a ghost's after a click
  let hand = null;
  let grip = null;
  let ghost = null;
  let hovering = false;
  // Which side the cord leans to when nothing says so
  let way = 1;
  // The switch has clicked in this pull; the page is told once the cord is back up; the click being sent is ours
  let clicked = false;
  let owed = false;
  let mine = false;
  let muteUntil = 0;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const round = (v) => Math.round(v * 100) / 100;
  const busy = () => document.body.classList.contains("is-transitioning");
  const endY = () => Math.sqrt(Math.max(0, len * len - side * side));
  const pulled = () => Math.hypot(hand.x, hand.y) - rest;
  const inside = (x, wide) => clamp(x, -wide, Math.min(wide, room));

  // What the cord gives for what the hand pulls: stiffer until the click, a small jump there, then a soft stop
  function give(pull) {
    if (pull <= 0) return pull;
    if (!clicked) return pull * (1 - (0.22 * pull) / CLICK_AT);
    return pull < CLICK_AT ? pull : CLICK_AT + 28 * (1 - Math.exp((CLICK_AT - pull) / 28));
  }

  // Where the end of the cord is heading: to the hand, or to rest, a touch lower under the mouse
  function goal() {
    if (!hand) return { len: rest + (hovering && !calm.matches ? 3 : 0), side: 0 };
    const to = Math.max(6, rest + give(pulled()));
    return { len: to, side: inside((hand.x / (pulled() + rest || 1)) * to, to * 0.55) };
  }

  function straighten() {
    const y = endY();
    links.forEach((p, i) => {
      p.x = p.px = (side * i) / LINKS;
      p.y = p.py = -ABOVE + ((y + ABOVE) * i) / LINKS;
    });
    out = Math.hypot(side, y + ABOVE);
  }

  function draw() {
    // The links joined by a smooth curve, sampled so the twist can follow it
    const dots = [];
    const at = (i) => ({ x: links[i].x + buzz * Math.sin((Math.PI * i) / LINKS), y: links[i].y });
    let from = at(0);
    dots.push({ x: 0, y: DRAWN_FROM }, from);
    for (let i = 1; i < LINKS; i++) {
      const c = at(i);
      const next = at(i + 1);
      const to = i === LINKS - 1 ? next : { x: (c.x + next.x) / 2, y: (c.y + next.y) / 2 };
      for (let k = 1; k <= 3; k++) {
        const t = k / 3;
        const u = 1 - t;
        dots.push({ x: u * u * from.x + 2 * u * t * c.x + t * t * to.x, y: u * u * from.y + 2 * u * t * c.y + t * t * to.y });
      }
      from = to;
    }
    line.setAttribute("d", "M" + dots.map((p) => round(p.x) + " " + round(p.y)).join("L"));

    // The strands are counted from the bead, so they come out of the ceiling as the cord is pulled
    let marks = "";
    let left = 0.6;
    for (let i = dots.length - 1; i > 0; i--) {
      const a = dots[i];
      const b = dots[i - 1];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      if (!d) continue;
      const tx = (a.x - b.x) / d;
      const ty = (a.y - b.y) / d;
      for (; left < d; left += 3.1) {
        const x = a.x - tx * left;
        const y = a.y - ty * left;
        marks += `M${round(x - ty * 1.3 + tx)} ${round(y + tx * 1.3 + ty)}L${round(x + ty * 1.3 - tx)} ${round(y - tx * 1.3 - ty)}`;
      }
      left -= d;
    }
    twist.setAttribute("d", marks || "M0 0");

    knob.setAttribute("transform", `translate(${round(side)} ${round(endY())}) rotate(${round((-tilt * 180) / Math.PI)})`);
  }

  function settle() {
    const to = goal();
    len = to.len;
    side = to.side;
    tilt = hand ? Math.asin(clamp(side / len, -1, 1)) : 0;
    vLen = vSide = vTilt = buzz = vBuzz = 0;
    straighten();
    draw();
  }

  // The switch clicks once, and again only after the cord has gone back up. Asked at every move of the hand and not at every
  // frame: a quick tug can begin and end between two of them. The second press of a double click finds the cord still
  // stretched, and just holding it there is not a pull
  function work() {
    if (clicked) {
      clicked = pulled() > BACK_AT;
    } else if (pulled() >= CLICK_AT && (!grip || grip.moved)) {
      clicked = true;
      if (grip) owed = true;
      vLen += 120;
      vBuzz = way * 160;
    }
  }

  // Back up: let go and nearly at rest, or brought there by the hand that still holds it
  function due() {
    if (!owed || clicked || ghost) return false;
    return hand ? pulled() <= BACK_AT : len - rest <= BACK_AT && vLen < 1;
  }

  function flip() {
    owed = false;
    mine = true;
    toggle.click();
    mine = false;
  }

  function letGo() {
    hand = grip = ghost = null;
    clicked = false;
    // A cord pulled dead straight would fold on itself: a nudge lets it bow to one side as it comes back
    links.forEach((p, i) => (p.px -= way * 0.35 * Math.sin((Math.PI * i) / LINKS)));
    wake();
  }

  function advance(h) {
    if (ghost) {
      ghost.t += h;
      const t = Math.min(1, ghost.t / 0.09);
      const ease = t * (2 - t);
      hand = { x: ghost.x + way * 7 * ease, y: ghost.y + (rest + CLICK_AT + 8 - ghost.y) * ease };
      work();
      if (ghost.t > 0.16) letGo();
    }

    const to = goal();
    if (hand) {
      vLen += ((to.len - len) * 3000 - vLen * 78) * h;
      vSide += ((to.side - side) * 3000 - vSide * 78) * h;
    } else {
      // Above its rest the cord is slack and pushes nothing, so the bead is held back harder on the way up
      const rising = len < to.len && vLen < 0;
      vLen += ((to.len - len) * 300 - vLen * (rising ? 32 : 11)) * h;
      vSide += ((-side * 2700) / (len + BEAD_MID) - vSide * 2.6) * h;
    }
    len += vLen * h;
    side += vSide * h;
    if (len < 5) {
      len = 5;
      vLen = Math.abs(vLen) * 0.2;
    }
    const kept = inside(side, len * 0.7);
    if (kept !== side) {
      side = kept;
      vSide *= -0.2;
    }

    vBuzz += (-buzz * 9000 - vBuzz * 26) * h;
    buzz += vBuzz * h;

    const y = endY();
    const span = Math.hypot(side, y + ABOVE);
    out = Math.max(span, out + (Math.max(span, rest + ABOVE) - out) * (1 - Math.exp(-h / 0.045)));
    for (let i = 1; i < LINKS; i++) {
      const p = links[i];
      const x = p.x + (p.x - p.px) * 0.95;
      const down = p.y + (p.y - p.py) * 0.95 + 2400 * h * h;
      p.px = p.x;
      p.py = p.y;
      p.x = x;
      p.y = down;
    }
    links[0].y = -ABOVE;
    links[LINKS].x = side;
    links[LINKS].y = y;
    for (let k = 0; k < 10; k++) {
      for (let i = 0; i < LINKS; i++) {
        const a = links[i];
        const b = links[i + 1];
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 0.001;
        const fix = (d - out / LINKS) / d;
        const dx = (b.x - a.x) * fix;
        const dy = (b.y - a.y) * fix;
        // Both ends are held, so their neighbours take the whole correction
        const share = i === 0 ? 0 : i === LINKS - 1 ? 1 : 0.5;
        a.x += dx * share;
        a.y += dy * share;
        b.x -= dx * (1 - share);
        b.y -= dy * (1 - share);
      }
      // Twisted cord is a little stiff: it bows instead of folding
      for (let i = 1; i < LINKS; i++) {
        links[i].x += ((links[i - 1].x + links[i + 1].x) / 2 - links[i].x) * 0.35;
        links[i].y += ((links[i - 1].y + links[i + 1].y) / 2 - links[i].y) * 0.35;
      }
    }

    // A taut cord turns the bead with it; a slack one leaves it to its own weight
    const above = links[LINKS - 2];
    const taut = clamp(1 - (out - span) / 8, 0.15, 1);
    const lean = Math.atan2(side - above.x, Math.max(1, y - above.y)) * taut;
    vTilt += ((lean - tilt) * 420 - vTilt * 13) * h;
    tilt += vTilt * h;
  }

  let running = false;
  let last = 0;
  let spare = 0;

  function frame(now) {
    // Switching the theme takes a long frame: the cord slows down with it instead of jumping
    spare += Math.min(1 / 30, last ? (now - last) / 1000 : STEP);
    last = now;
    for (; spare >= STEP; spare -= STEP) advance(STEP);
    // The page ignores a switch while its wave runs, so that one waits
    if (due() && !busy()) flip();
    const to = goal();
    const still =
      !ghost && !due() && Math.abs(len - to.len) < 0.05 && Math.abs(vLen) < 1 && Math.abs(side - to.side) < 0.1 && Math.abs(vSide) < 1 &&
      Math.abs(vTilt) < 0.05 && Math.abs(buzz) < 0.05 && Math.abs(vBuzz) < 5;
    if (still) {
      running = false;
      settle();
      return;
    }
    draw();
    requestAnimationFrame(frame);
  }

  function wake() {
    // With reduced motion the cord goes straight to where it should be
    if (calm.matches) {
      settle();
      if (due()) flip();
      return;
    }
    if (running) return;
    running = true;
    last = 0;
    spare = 0;
    requestAnimationFrame(frame);
  }

  // The toggle's box is the resting place of the bead, whatever the page. The drawing goes from there to the top of the window
  function measure() {
    const box = toggle.getBoundingClientRect();
    if (!box.width) return;
    const header = toggle.offsetParent.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const length = box.top + box.height / 2 - BEAD_MID;
    if (x === hangX && length === rest) return;
    hangX = x;
    rest = length;
    room = document.documentElement.clientWidth - x - 8;
    svg.style.right = header.right - x - 12 + "px";
    svg.style.top = -header.top + "px";
    svg.style.height = rest + 2 * BEAD_MID + "px";
    if (!running) settle();
  }

  measure();
  new ResizeObserver(measure).observe(document.documentElement);
  if (document.fonts) document.fonts.ready.then(measure);

  // On the first page of a visit it drops in from above and sways once
  try {
    if (!calm.matches && !sessionStorage.getItem("cord-seen")) {
      sessionStorage.setItem("cord-seen", "1");
      svg.classList.add("is-arriving");
      svg.addEventListener("animationend", () => svg.classList.remove("is-arriving"), { once: true });
      setTimeout(() => {
        vSide -= 1.6 * rest;
        wake();
      }, 700);
    }
  } catch (_) {}

  // It is held by where it was grabbed, so the bead does not jump to the pointer: it only gives a little
  toggle.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    toggle.setPointerCapture(e.pointerId);
    ghost = null;
    clicked = false;
    grip = { id: e.pointerId, dx: side - e.clientX, dy: endY() - e.clientY + 2, x: e.clientX, y: e.clientY, slop: e.pointerType === "mouse" ? 5 : 10 };
    hand = { x: side, y: endY() + 2 };
    wake();
  });

  toggle.addEventListener("pointermove", (e) => {
    if (!grip || e.pointerId !== grip.id) return;
    if (!e.buttons) return drop(e);
    if (Math.hypot(e.clientX - grip.x, e.clientY - grip.y) > grip.slop) grip.moved = true;
    // Pushed up, it stops at the top of the window
    hand = { x: e.clientX + grip.dx, y: Math.max(4, e.clientY + grip.dy) };
    way = hand.x < 0 ? -1 : 1;
    work();
    wake();
  });

  function drop(e) {
    if (!grip || e.pointerId !== grip.id) return;
    if (grip.moved) muteUntil = performance.now() + 350;
    letGo();
  }

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) toggle.addEventListener(type, drop);

  // The browser still sends a click when a drag ends, which would switch the theme back or leave the hero of the home page
  window.addEventListener("pointerdown", () => (muteUntil = 0), true);
  window.addEventListener(
    "click",
    (e) => {
      if (!e.isTrusted || !e.detail || performance.now() >= muteUntil) return;
      muteUntil = 0;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true
  );

  // A click, a key or the terminal's "theme" pulls the cord too, and the theme waits for it to come back. Caught at the window,
  // before the page and Tux hear of it
  window.addEventListener(
    "click",
    (e) => {
      if (mine || calm.matches || busy() || !toggle.contains(e.target)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (owed || grip) return;
      owed = true;
      way = -way;
      ghost = { t: 0, x: side, y: endY() };
      clicked = false;
      wake();
    },
    true
  );

  for (const type of ["pointerenter", "pointerleave"]) {
    toggle.addEventListener(type, (e) => {
      if (e.pointerType !== "mouse") return;
      hovering = type === "pointerenter";
      if (!calm.matches) wake();
    });
  }

  // A mouse that brushes past quickly sets it swinging
  let was = null;
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const before = was;
      was = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (!before || hand || calm.matches || Math.min(before.y, e.clientY) > rest + 2 * BEAD_MID + 14) return;
      const speed = (e.clientX - before.x) / Math.max(1, e.timeStamp - before.t);
      const x = hangX + side;
      if (Math.abs(speed) < 0.6 || e.timeStamp - before.t > 100) return;
      if (Math.max(before.x, e.clientX) < x - 14 || Math.min(before.x, e.clientX) > x + 14) return;
      // Some 12 degrees at the most, whatever the length
      vSide = clamp(vSide + speed * 45, -2 * rest, 2 * rest);
      wake();
    },
    { passive: true }
  );
})();
