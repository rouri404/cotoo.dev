// The path so far on one ruler, under the experience and the education of the home page. Each row gets its stretch of time
// as a band and the ruler is the axis of them all: a thread per month, drawn out around a cursor that follows the pointer,
// the finger or the arrow keys, with a cloth card that says how long each phase had been going by then. Left alone, it
// rests on today. Everything is read from the rows, which stay the readable version: their text, and data-from and data-to
// (YYYY-MM, with no data-to for what is still going on)
(function () {
  const list = document.getElementById("experienceList");
  const col = list && list.closest(".menu-col");
  const rows = col ? [...col.querySelectorAll("[data-from]")] : [];
  if (!rows.length) return;

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Time is counted in months: 24300.5 is the middle of January 2025. A phase without an end is still going on
  const date = new Date();
  const thisMonth = date.getFullYear() * 12 + date.getMonth();
  const daysIn = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const read = (text) => text.split("-").reduce((y, m) => y * 12 + (m - 1));
  const phases = rows.map((row) => {
    const from = read(row.dataset.from);
    const to = row.dataset.to ? read(row.dataset.to) : Math.max(from, thisMonth);
    return { row, from, to, name: row.querySelector(".desc-row > :first-child").textContent, ahead: !!row.dataset.to && to >= thisMonth };
  });
  const START = Math.floor(Math.min(...phases.map((p) => p.from)) / 12) * 12;
  const END = Math.max(...phases.map((p) => p.to)) + 1;
  const MONTHS = END - START;
  const today = clamp(thisMonth + (date.getDate() - 1 + date.getHours() / 24) / daysIn, START, END - 0.01);
  const during = (m) => phases.filter((p) => m >= p.from && m <= p.to);

  // How long a phase had been going by the end of a month; in the current one, by today
  function span(phase, m) {
    const months = m === thisMonth ? Math.floor(today - phase.from) : m - phase.from + 1;
    const years = Math.floor(months / 12);
    const rest = months % 12;
    const parts = [];
    if (years) parts.push(tr(years === 1 ? "{n} ano" : "{n} anos", { n: years }));
    if (rest) parts.push(tr(rest === 1 ? "{n} mês" : "{n} meses", { n: rest }));
    return parts.join(tr(" e ")) || tr("início");
  }

  // What is done of a phase that already has its end set
  function done(phase, m) {
    const months = m === thisMonth ? today - phase.from : m - phase.from + 1;
    return phase.ahead ? Math.round((100 * months) / (phase.to - phase.from + 1)) + "%" : "";
  }

  const when = (m, options) => new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: "UTC" }).format(Date.UTC(Math.floor(m / 12), m % 12));
  const shortDate = (m) => tr("{month}/{year}", { month: when(m, { month: "short" }).replace(".", ""), year: Math.floor(m / 12) });
  const longDate = (m) => when(m, { month: "long", year: "numeric" });

  // The bands: what has gone by of each phase, what is still planned, and in the accent colour how far it was at the cursor
  const share = (months) => (100 * months) / MONTHS + "%";
  col.classList.add("has-timeline");
  for (const phase of phases) {
    // On its first day a phase still gets a stretch that can be seen
    phase.end = phase.row.dataset.to ? phase.to + 1 : Math.max(today, phase.from + 0.3);
    const part = (name, from, to) => `<span class="${name}" style="left:${share(from - START)};width:${share(Math.max(0, to - from))}"></span>`;
    const band = document.createElement("span");
    band.className = "tl-band";
    band.setAttribute("aria-hidden", "true");
    band.innerHTML = (phase.ahead ? part("tl-ahead", phase.from, phase.end) : "") + part("tl-gone", phase.from, phase.ahead ? today : phase.end) + part("tl-fill", phase.from, phase.end);
    phase.fill = band.lastChild;
    (phase.row.querySelector(".label") || phase.row).appendChild(band);
  }

  // The ruler. The theme wave flips every p and li as it goes by, so the ruler is made of them: one li per year, and the card
  const years = Array.from({ length: Math.ceil(MONTHS / 12) }, (_, i) => START / 12 + i);
  const root = document.createElement("div");
  root.className = "tl";
  root.innerHTML = `
    <div class="tl-rule" role="slider" tabindex="0" aria-orientation="horizontal">
      <ol class="tl-years" aria-hidden="true">
        ${years.map((y) => `<li class="tl-year"><span>${y}</span><svg class="tl-ticks" width="1" height="1"><path class="tl-month" /><path class="tl-first" /></svg></li>`).join("")}
      </ol>
    </div>
    <p class="tl-card" aria-hidden="true">
      <svg class="tl-cloth"><path class="tl-sheet" /><path class="tl-cursor" /></svg>
      <span class="tl-line"><b></b><span></span></span>
      ${phases.map((_, i) => `<span class="tl-line" data-phase="${i}"><span></span><span></span></span>`).join("")}
    </p>`;
  col.appendChild(root);
  const rule = root.querySelector(".tl-rule");
  const card = root.querySelector(".tl-card");
  const sheet = root.querySelector(".tl-sheet");
  const thread = root.querySelector(".tl-cursor");
  const groups = [...root.querySelectorAll(".tl-year")].map((li) => ({ li, months: li.querySelector(".tl-month"), first: li.querySelector(".tl-first"), left: 0 }));
  const present = groups[Math.floor((today - START) / 12)];
  present.today = present.first.cloneNode();
  present.today.setAttribute("class", "tl-today");
  present.first.after(present.today);
  const [head, ...lines] = root.querySelectorAll(".tl-line");
  phases.forEach((phase, i) => (lines[i].firstChild.textContent = phase.name));
  rule.setAttribute("aria-label", tr("Linha do tempo da experiência e da formação"));
  rule.setAttribute("aria-valuemin", 0);
  rule.setAttribute("aria-valuemax", MONTHS - 1);

  // Threads, in px: how long they hang, how far the swell reaches and how deep the card is. A finger gets taller lines
  const SHORT = 7;
  const LONG = 13;
  const REACH = 26;
  const SPREAD = 17;
  const LINE = window.matchMedia("(pointer: coarse)").matches ? 32 : 20;
  const PAD = (34 - LINE) / 2;
  const GIVE = 20;
  const STEP = 1 / 240;

  let width = 0;
  let pitch = 0;
  let cardWidth = 0;
  // Where the cursor is asked to be, in months, how eagerly it goes, and where it is, in px
  let aim = today;
  let pace = 8;
  let x = 0;
  let vx = 0;
  let held = false;
  let shown = -1;

  // Each thread has a spring of its own and is tied to the ones beside it, so the swell travels and dies out along the ruler.
  // "off" is how far it is from the length it should have
  const ticks = Array.from({ length: MONTHS + 1 }, (_, i) => ({ base: i % 12 ? SHORT : LONG, x: 0, pull: 0, off: 0, v: 0, grown: 1 }));
  // How far the ruler has been unrolled, in px
  let front = Infinity;
  // The card hangs from its first knot; the others follow the one above, so a move runs down the cloth
  const KNOTS = 5;
  const knots = Array.from({ length: KNOTS }, () => ({ x: 0, v: 0 }));
  let depth = 0;
  // The box of the card is where it last came to rest, so that the theme wave finds it there; what is in it is drawn from its
  // left edge
  let origin = 0;
  const texts = [head, ...lines].map((el) => ({ el, on: true, y: 0, to: 0, show: 1 }));

  const hem = (count) => 2 * PAD + LINE * (count + 1);
  const cardAt = (at) => clamp(at - cardWidth / 2, 0, width - cardWidth);
  const swell = (at) => (held ? 11 : 5) * Math.exp(-(((at - x) / SPREAD) ** 2) / 2);
  const monthAt = (at) => clamp(Math.floor(at), START, END - 1);
  const facts = (phase, m) => [span(phase, m), done(phase, m)].filter(Boolean).join(", ");

  // What a screen reader hears, as soon as the cursor is asked to move
  function say() {
    const m = monthAt(aim);
    if (rule.getAttribute("aria-valuenow") === String(m - START)) return;
    rule.setAttribute("aria-valuenow", m - START);
    rule.setAttribute("aria-valuetext", (m === thisMonth ? tr("hoje") + ", " : "") + longDate(m) + ": " + during(m).map((p) => p.name + ", " + facts(p, m)).join("; "));
  }

  // What shows, as the cursor goes from one month to the next
  function show() {
    const m = monthAt(START + x / pitch + 0.001);
    if (m === shown) return;
    shown = m;
    const active = during(m);
    let slot = 1;
    phases.forEach((phase, i) => {
      const text = texts[i + 1];
      text.on = active.includes(phase);
      phase.row.classList.toggle("is-on", text.on);
      if (!text.on) return;
      text.el.lastChild.textContent = facts(phase, m);
      text.to = PAD + LINE * slot++;
    });
    head.firstChild.textContent = shortDate(m);
    head.lastChild.textContent = m === thisMonth ? tr("hoje") : "";
  }

  const round = (v) => Math.round(v * 100) / 100;

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const todayAt = (today - START) * pitch;
    // On the pixel grid, or some threads would look thicker than others
    const hang = (at, left, length) => `M${round(Math.round((at - 0.5) * dpr) / dpr + 0.5 - left)} 0V${round(Math.max(0, length))}`;
    // The cursor takes the place of the threads beside it, and today of the one it would touch
    const berth = Math.max(2.5, pitch * 0.55);
    const mark = (tick, left) => (Math.abs(tick.x - x) < berth || Math.abs(tick.x - todayAt) < 2.5 ? "" : hang(tick.x, left, tick.base * tick.grown + tick.pull));
    groups.forEach((group, g) => {
      // The end of the last month closes the last year
      const own = ticks.slice(g * 12 + 1, g === groups.length - 1 ? undefined : g * 12 + 12);
      group.months.setAttribute("d", own.map((tick) => mark(tick, group.left)).join("") || "M0 0");
      group.first.setAttribute("d", mark(ticks[g * 12], group.left) || "M0 0");
    });
    const beside = ticks[Math.round(today - START)];
    present.today.setAttribute("d", Math.abs(todayAt - x) < 3 ? "M0 0" : hang(todayAt, present.left, (LONG + 3) * beside.grown + beside.pull));
    for (const phase of phases) {
      const part = clamp((START + x / pitch - phase.from) / (phase.end - phase.from), 0, 1);
      phase.fill.style.clipPath = `inset(-1px ${part < 1 ? round(100 - 100 * part) + "%" : "-1px"} -1px -1px)`;
    }

    // The cloth: both sides go through the knots
    const r = 5;
    const at = knots.map((knot) => knot.x - origin);
    const level = (i) => clamp(REACH + (depth * i) / (KNOTS - 1), REACH + r, REACH + depth - r);
    const side = (dx, order) => order.map((i) => ({ x: at[i] + dx, y: level(i) }));
    const through = (dots) =>
      dots
        .slice(1)
        .map((c, i) => {
          const a = dots[Math.max(0, i - 1)];
          const b = dots[i];
          const d = dots[Math.min(dots.length - 1, i + 2)];
          return `C${round(b.x + (c.x - a.x) / 6)} ${round(b.y + (c.y - a.y) / 6)} ${round(c.x - (d.x - b.x) / 6)} ${round(c.y - (d.y - b.y) / 6)} ${round(c.x)} ${round(c.y)}`;
        })
        .join("");
    const down = [...knots.keys()];
    const right = side(cardWidth, down);
    const left = side(0, down.reverse());
    const top = at[0];
    const foot = at[KNOTS - 1];
    const bottom = round(REACH + depth);
    sheet.setAttribute(
      "d",
      `M${round(top + r)} ${REACH}H${round(top + cardWidth - r)}Q${round(top + cardWidth)} ${REACH} ${round(right[0].x)} ${round(right[0].y)}${through(right)}` +
        `Q${round(foot + cardWidth)} ${bottom} ${round(foot + cardWidth - r)} ${bottom}H${round(foot + r)}Q${round(foot)} ${bottom} ${round(left[0].x)} ${round(left[0].y)}${through(left)}` +
        `Q${round(top)} ${REACH} ${round(top + r)} ${REACH}Z`
    );
    thread.setAttribute("d", `M${round(x - origin)} 0L${round(top + x - cardAt(x))} ${REACH}`);

    for (const text of texts) {
      const gone = text.show < 0.02;
      if (text.el.hidden !== gone) text.el.hidden = gone;
      if (gone) continue;
      const k = clamp(((text.y + LINE / 2) / depth) * (KNOTS - 1), 0, KNOTS - 1.001);
      const i = Math.floor(k);
      const step = at[i + 1] - at[i];
      const lean = (Math.atan((step * (KNOTS - 1)) / depth) * 180) / Math.PI;
      text.el.style.transform = `translate(${round(at[i] + step * (k - i))}px, ${round(REACH + text.y)}px) skewX(${round(lean)}deg)`;
      text.el.style.opacity = round(text.show);
    }
  }

  // Straight to where everything is heading
  function settle() {
    x = (aim - START) * pitch;
    vx = 0;
    show();
    for (const tick of ticks) {
      tick.pull = swell(tick.x);
      tick.off = tick.v = 0;
      tick.grown = tick.x <= front ? 1 : 0;
    }
    for (const knot of knots) {
      knot.x = cardAt(x);
      knot.v = 0;
    }
    depth = hem(during(shown).length);
    for (const text of texts) {
      text.y = text.to;
      text.show = text.on ? 1 : 0;
    }
    origin = Math.round(cardAt(x));
    card.style.left = origin + "px";
    card.style.height = REACH + depth + "px";
    draw();
  }

  function advance(h) {
    if (tour) guide(h);
    vx += (((aim - START) * pitch - x) * pace * pace - 2 * pace * vx) * h;
    x += vx * h;

    for (const tick of ticks) tick.off = swell(tick.x) - tick.pull;
    ticks.forEach((tick, i) => {
      const beside = (ticks[i - 1] || tick).off + (ticks[i + 1] || tick).off;
      tick.v += (tick.off * 420 + (2 * tick.off - beside) * 900 - tick.v * 15) * h;
      tick.pull += tick.v * h;
      tick.grown += ((tick.x <= front ? 1 : 0) - tick.grown) * (1 - Math.exp(-h / 0.08));
    });

    // The thread stretches up to a point and then drags the card along
    const place = cardAt(x);
    const top = knots[0];
    top.v += ((place - top.x) * 150 - top.v * 19) * h;
    top.x += top.v * h;
    const lag = place - top.x;
    if (Math.abs(lag) > GIVE) top.x = place - Math.sign(lag) * (GIVE + GIVE * Math.tanh((Math.abs(lag) - GIVE) / GIVE));
    // Each stretch of cloth pulls on both its ends, gives less the more it leans and has the air against it
    const pulls = knots.map((knot, i) => {
      if (!i) return 0;
      const gap = knots[i - 1].x - knot.x;
      return gap * 2800 * (1 + (gap / 7) ** 2) + (knots[i - 1].v - knot.v) * 45;
    });
    for (let i = 1; i < KNOTS; i++) {
      const knot = knots[i];
      const above = knots[i - 1].x;
      knot.v += (pulls[i] - (pulls[i + 1] || 0) - knot.v * 11) * h;
      knot.x = clamp(knot.x + knot.v * h, above - 12, above + 12);
    }

    show();
    // First the lines that leave, then the cloth and the ones that stay, and what comes in when there is room for it
    const soon = (s) => 1 - Math.exp(-h / s);
    const leaving = texts.some((t) => !t.on && t.show > 0.06);
    const room = (text) => !leaving && depth > text.to + LINE && texts.every((t) => t === text || t.show < 0.06 || Math.abs(t.y - text.to) > LINE * 0.6);
    if (!leaving) depth += (hem(texts.filter((t) => t.on).length - 1) - depth) * soon(0.045);
    for (const text of texts) {
      if (!text.on) text.show -= text.show * soon(0.025);
      else if (text.show > 0.5 || room(text)) text.show += (1 - text.show) * soon(0.045);
      if (text.show < 0.06) text.y = text.to;
      else if (text.on && !leaving) text.y += (text.to - text.y) * soon(0.045);
    }
  }

  const still = () =>
    !tour &&
    Math.abs((aim - START) * pitch - x) < 0.05 &&
    Math.abs(vx) < 0.5 &&
    ticks.every((tick) => Math.abs(tick.v) < 0.5 && Math.abs(tick.off) < 0.05 && (tick.grown > 0.99 || tick.x > front)) &&
    knots.every((knot) => Math.abs(knot.v) < 0.8 && Math.abs(knot.x - cardAt(x)) < 0.1) &&
    texts.every((text) => Math.abs(text.show - (text.on ? 1 : 0)) < 0.01 && (!text.on || Math.abs(text.y - text.to) < 0.1));

  let running = false;
  let last = 0;
  let spare = 0;

  function frame(now) {
    spare += Math.min(1 / 30, last ? (now - last) / 1000 : STEP);
    last = now;
    for (; spare >= STEP; spare -= STEP) advance(STEP);
    if (still()) {
      running = false;
      settle();
      return;
    }
    draw();
    requestAnimationFrame(frame);
  }

  function wake() {
    if (calm.matches) return settle();
    if (running) return;
    running = true;
    last = 0;
    spare = 0;
    requestAnimationFrame(frame);
  }

  // The first time it is seen, the ruler unrolls while the cursor walks from the first month to today
  let tour = null;
  let toured = false;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  function guide(h) {
    tour.t += h;
    front = width * Math.min(1.02, tour.t / 0.9);
    aim = START + (today - START) * ease(clamp((tour.t - 0.15) / 1.7, 0, 1));
    if (tour.t > 1.9) endTour();
  }

  function endTour() {
    toured = true;
    tour = null;
    front = Infinity;
    aim = today;
    pace = 8;
    root.classList.remove("is-rolled");
  }

  // The reader takes the cursor, and lets it go: it stays a while, for the card to be read or clicked, and goes home to today
  let farewell = 0;

  function hold() {
    clearTimeout(farewell);
    if (!toured) endTour();
    held = true;
    col.classList.add("is-scrubbing");
  }

  function go(m, how) {
    hold();
    aim = clamp(m, START, END - 0.01);
    pace = how;
    say();
    wake();
  }

  function home() {
    clearTimeout(farewell);
    if (!held) return;
    held = false;
    col.classList.remove("is-scrubbing");
    aim = today;
    pace = 8;
    say();
    wake();
  }

  const release = (ms) => {
    clearTimeout(farewell);
    farewell = setTimeout(home, ms);
  };

  const follow = (e) => go(START + (e.clientX - rule.getBoundingClientRect().left) / pitch, 45);
  const LEAVE = 450;
  const LIFT = 3000;

  // The mouse only has to pass over it, but it has to move: the page may have scrolled and left the ruler under it. A finger
  // has to go sideways or tap: up and down it is scrolling the page
  let entry = null;
  let finger = null;
  rule.addEventListener("pointerenter", (e) => (entry = e));
  rule.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button) return;
    if (e.pointerType === "touch") return (finger = { id: e.pointerId, x: e.clientX, sideways: false });
    rule.setPointerCapture(e.pointerId);
    follow(e);
  });
  rule.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "touch") {
      if (entry && e.clientX === entry.clientX && e.clientY === entry.clientY) return;
      entry = null;
      return follow(e);
    }
    if (!finger || e.pointerId !== finger.id) return;
    if (Math.abs(e.clientX - finger.x) > 8) finger.sideways = true;
    if (finger.sideways) follow(e);
  });
  rule.addEventListener("pointerup", (e) => {
    if (!finger || e.pointerId !== finger.id) return;
    finger = null;
    follow(e);
    release(LIFT);
  });
  rule.addEventListener("pointercancel", () => {
    if (finger && finger.sideways) home();
    finger = null;
  });
  for (const part of [rule, card]) {
    part.addEventListener("pointerleave", (e) => e.pointerType !== "touch" && held && release(LEAVE));
  }
  card.addEventListener("pointerenter", (e) => held && (e.pointerType === "touch" ? release(LIFT) : clearTimeout(farewell)));

  // A line of the card opens what its row opens. Pressing it does not take the focus off the ruler, which would send the card
  // home before the click, but it still clears what was selected in the page, or the row would take the click for a selection
  card.addEventListener("mousedown", (e) => {
    e.preventDefault();
    getSelection().removeAllRanges();
  });
  card.addEventListener("click", (e) => {
    const line = e.target.closest("[data-phase]");
    const phase = line ? phases[line.dataset.phase] : during(shown)[0];
    if (phase) phase.row.click();
  });

  // The page listens for these keys too
  rule.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const m = monthAt(toured ? aim : today);
    const to = { ArrowRight: m + 1, ArrowUp: m + 1, ArrowLeft: m - 1, ArrowDown: m - 1, PageUp: m + 12, PageDown: m - 12, Home: START, End: END - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    const month = clamp(to, START, END - 1);
    go(month === thisMonth ? today : month + 0.5, 26);
  });
  rule.addEventListener("blur", home);

  // The card is as wide as the longest line it will ever have, so it does not change while it moves
  function measure() {
    if (!rule.clientWidth || rule.clientWidth === width) return;
    width = rule.clientWidth;
    pitch = width / MONTHS;
    ticks.forEach((tick, i) => (tick.x = i * pitch));
    const dpr = window.devicePixelRatio || 1;
    groups.forEach((group, g) => {
      group.left = Math.round(ticks[g * 12].x * dpr) / dpr;
      group.li.style.left = group.left + "px";
      group.li.style.width = Math.min(width, 12 * pitch * (g + 1)) - group.left + "px";
      // The last year may not fit after its thread, nor between it and the label before
      const label = group.li.firstChild;
      const over = Math.max(0, group.left + label.offsetWidth - width);
      label.style.marginLeft = -over + "px";
      label.style.visibility = over > 12 * pitch - label.offsetWidth - 4 ? "hidden" : "";
    });
    cardWidth = 0;
    phases.forEach((phase, i) => {
      const { el } = texts[i + 1];
      const all = Array.from({ length: phase.to - phase.from + 1 }, (_, k) => facts(phase, phase.from + k));
      el.lastChild.textContent = all.reduce((a, b) => (b.length > a.length ? b : a), "");
      el.hidden = false;
      el.style.width = "max-content";
      cardWidth = Math.max(cardWidth, Math.ceil(el.offsetWidth));
    });
    cardWidth = Math.min(width, cardWidth);
    for (const el of [card, ...texts.map((text) => text.el)]) el.style.width = cardWidth + "px";
    card.style.lineHeight = LINE + "px";
    root.style.height = 20 + REACH + hem(2) + "px";
    shown = -1;
    settle();
  }

  texts[0].y = texts[0].to = PAD;
  say();
  // Coming from the other language the page is as it was, with nothing left to present
  if (calm.matches || !("IntersectionObserver" in window) || document.documentElement.classList.contains("lang-resume")) toured = true;
  else {
    aim = START;
    front = -1;
    root.classList.add("is-rolled");
    new IntersectionObserver(
      (entries, watcher) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watcher.disconnect();
        if (toured) return;
        tour = { t: 0 };
        pace = 60;
        root.classList.remove("is-rolled");
        wake();
      },
      { rootMargin: "0px 0px -130px 0px", threshold: 0.6 }
    ).observe(rule);
  }
  measure();
  new ResizeObserver(measure).observe(root);
  if (document.fonts) document.fonts.ready.then(() => ((width = 0), measure()));
})();
