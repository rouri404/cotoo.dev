// What comes along while Tux slides between the opening and the content of the home page (see mascot.js): the fish he is
// after, the snow his belly throws up and the groove he leaves on the ice, with icebergs passing far behind. All of it is
// drawn in characters, like him, on a canvas that is empty and hidden the rest of the time. At the end of the page the ice
// belongs to it (footer.js): the drawing goes inside, and what he is after there is a thing of its own
(function () {
  const canvas = document.createElement("canvas");
  canvas.className = "ice";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const FISH = ["  _.-=-._   ,", ".' o     `./|", "`-._ )) _.'\\|", "    `~~`    '"];
  const BERGS = [
    ["        /\\", "       /  \\_", "    /\\/     \\", "   /   .     \\__", " _/  .    .     \\_"],
    ["      __", "    _/  \\", "   /  .  \\_/\\", " _/  .      .\\_"],
    ["         /\\__", "     _/\\/    \\", "    /   .   . \\_", "  _/  .    .    \\", " /   .   .    .  \\__"],
  ];
  const FLAKES = ["*", "+", ".", "'", "\u00b0", "\u00b7"];

  let vw = 0;
  let cell = 8;
  let flakes = [];
  let bergs = [];
  let shown = 0;
  let owing = 0;
  let from = null;
  let to = null;
  let colors = null;
  let line = 0;
  // The browser's own animation that keeps the drawing on the line of the page while it moves
  let move = null;
  let moving = null;

  function carry(trip, look) {
    settle();
    if (move) move.cancel();
    moving = trip;
    move = trip.play(canvas, look);
  }

  function rest() {
    if (move) move.cancel();
    move = moving = null;
  }

  // It moves house only when it is empty, or he is sliding again: what is left of the last slide melts where it is
  let docked = false;
  let next = null;
  function dock(floor) {
    next = { floor };
    if (!shown && !flakes.length) settle();
  }
  function settle() {
    if (!next) return;
    const { floor } = next;
    next = null;
    end();
    docked = !!floor;
    line = 0;
    (floor || document.body).appendChild(canvas);
    canvas.classList.toggle("is-docked", docked);
  }

  // Only a band over the line is drawn, tall enough for the leaps and the snow, and it is made ahead of time
  const BAND = 190;
  const UNDER = 6;
  function measure() {
    const ratio = Math.min(1.5, window.devicePixelRatio || 1);
    vw = window.innerWidth;
    canvas.width = Math.round(vw * ratio);
    canvas.height = Math.round(BAND * ratio);
    canvas.style.height = BAND + "px";
    ctx.setTransform(canvas.width / vw, 0, 0, canvas.height / BAND, 0, 0);
    cell = vw < 700 ? 8 : 11;
  }
  measure();
  window.addEventListener("resize", measure);

  function begin() {
    canvas.classList.add("is-on");
    const count = vw < 700 ? 2 : 4;
    bergs = Array.from({ length: count }, (_, i) => ({ art: BERGS[i % BERGS.length], x: ((i + 0.2 + Math.random() * 0.35) / count) * vw, far: 0.6 + Math.random() * 0.4 }));
    flakes = [];
    from = to = null;
    owing = 0;
  }

  function end() {
    shown = 0;
    flakes = [];
    rest();
    canvas.classList.remove("is-on");
    ctx.clearRect(0, 0, vw, BAND);
    settle();
  }

  // Mirrored for the other way: the lines turned round, and with them the characters that point somewhere
  const TURN = { "/": "\\", "\\": "/", "(": ")", ")": "(", "`": "'", "'": "`" };
  function mirror(art) {
    const wide = Math.max(...art.map((row) => row.length));
    return art.map((row) => [...row.padEnd(wide)].reverse().map((c) => TURN[c] || c).join(""));
  }
  const HSIF = mirror(FISH);

  function write(art, x, y, size) {
    ctx.font = `600 ${size}px ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace`;
    art.forEach((row, i) => ctx.fillText(row, x, y + i * size));
  }

  // Called by Tux at every frame of his with where he is: his box, the height of the ground under his belly before the page
  // carries it, his speed (px/s), the side he faces, how far down he lies and how much of the way to the content is done.
  // Nothing is on while he stands
  function step({ x, w, h, ground, speed, heading, lie, far, dt }) {
    const on = lie > 0.4 && Math.abs(speed) > 40 && x < window.innerWidth && x + w > 0;
    if (!shown && !on && !flakes.length) return;
    if (on) settle();
    if (!shown && !flakes.length) {
      begin();
      if (moving && moving !== trip) rest();
    }
    // Once he is off the screen the ground he is told from is another one
    if ((on || !line) && ground !== line) {
      line = ground;
      canvas.style.top = Math.round(line - BAND + UNDER) + "px";
    }
    // From here on, measured inside the band
    ground = BAND - UNDER;
    const s = Math.min(dt, 50) / 1000;
    shown = Math.max(0, Math.min(1, shown + (on ? s / 0.14 : -s / 0.3)));

    const css = getComputedStyle(canvas);
    colors = { ink: css.color, fish: css.getPropertyValue("--accent") };
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, vw, BAND);
    ctx.textBaseline = "alphabetic";
    const way = heading < 0 ? -1 : 1;
    const middle = x + w / 2;

    // Far things pass slower, and against him
    ctx.fillStyle = colors.ink;
    for (const b of bergs) {
      b.x -= speed * 0.12 * b.far * s;
      ctx.globalAlpha = 0.32 * b.far * shown * (1 - 0.85 * Math.min(1, far));
      write(b.art, b.x, ground - (b.art.length - 1) * cell - 3, cell);
    }

    // The groove: from where he touched the ice to where he is, fading at its old end
    if (on) {
      if (from === null) from = middle;
      to = middle;
    }
    if (from !== null && Math.abs(to - from) > 4) {
      const ink = ctx.createLinearGradient(from, 0, to, 0);
      ink.addColorStop(0, "transparent");
      ink.addColorStop(1, colors.fish);
      ctx.globalAlpha = shown;
      ctx.fillStyle = ink;
      ctx.fillRect(Math.min(from, to), ground - 1, Math.abs(to - from), 2);
    }

    // Snow from under his belly, thrown back and up
    if (on) {
      owing += Math.min(1, Math.abs(speed) / 900) * 130 * s;
      for (; owing >= 1; owing--) {
        flakes.push({
          x: middle - way * w * (0.1 + Math.random() * 0.4),
          y: ground - 2,
          vx: speed * 0.25 - way * (60 + Math.random() * 260),
          vy: -(70 + Math.random() * 330),
          size: Math.round(cell + Math.random() * cell * 0.7),
          mark: FLAKES[(Math.random() * FLAKES.length) | 0],
          life: 1,
        });
      }
    }
    ctx.fillStyle = colors.ink;
    flakes = flakes.filter((f) => (f.life -= s / (on ? 0.7 : 0.35)) > 0);
    for (const f of flakes) {
      f.vy += 950 * s;
      f.x += f.vx * s;
      f.y += f.vy * s;
      if (f.y > ground - 2) {
        f.y = ground - 2;
        f.vy *= -0.25;
        f.vx *= 0.6;
      }
      ctx.globalAlpha = Math.min(1, f.life * 1.6) * 0.75;
      ctx.font = `600 ${f.size}px ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace`;
      ctx.fillText(f.mark, f.x, f.y);
    }

    if (!shown && !flakes.length) return end();
    // The fish keeps just ahead of his beak, in leaps, and has gone too when he is off the screen
    if (docked || x > vw || x + w < 0) return;
    const art = way > 0 ? HSIF : FISH;
    const size = cell * 1.05;
    const long = 13 * size * 0.6;
    const leap = Math.abs(Math.sin(((middle - (from === null ? middle : from)) / Math.max(260, vw * 0.24)) * Math.PI));
    const ahead = middle + way * (w * 0.72 + long / 2);
    ctx.save();
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.fish;
    ctx.translate(ahead, ground - size * 1.6 - leap * h * 0.42);
    ctx.rotate(way * (0.35 - leap * 0.55));
    write(art, -long / 2, -size * 0.6, size);
    ctx.restore();
  }

  window.iceRide = { step, carry, dock };
})();
