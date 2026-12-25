// Tux mascot: a 3D model rasterized into text characters on a canvas.
// Model: "Tux" by Andy Cuccaro (CC BY 4.0), reduced by scripts/build-tux-model.js
//
// One fixed layer that moves around the screen:
//   home hero    -> bottom center; the scroll sends him sliding on his belly along the first line of the page and away
//   home end     -> he slides in from the other side, stands up on the ice there and fetches what is thrown (footer.js)
//   blog         -> bottom left corner, out of the way (or at the end of the page on narrow screens); on /uses he
//                   sits at an old CRT computer, typing
//   dragged      -> on the home hero only, he stays wherever he was dropped until the tab is closed; the menu and the blog always send him back to their own spot
// Pages are separate documents, so the last position is kept in sessionStorage and Tux glides from there.
(function () {
  const hero = document.getElementById("stage-hero");
  const isHome = !!hero;
  const isPost = document.body.classList.contains("page-post");
  const isIndex = document.body.classList.contains("page-index");
  const is404 = document.body.classList.contains("page-404");
  if (!isHome && !isPost && !isIndex && !is404) return;
  const atDesk = document.body.classList.contains("page-uses");

  const STORE_KEY = "mascot-pos";
  const MODEL_URL = "/assets/models/tux.bin";
  const REPO_URL = "https://github.com/rouri404/cotoo.dev";
  // The text he shows by himself; posts have none, only the short comments from say()
  const BUBBLE_TEXT = isHome
    ? tr("curtiu o site? da uma estrelinha lá :p")
    : isIndex
      ? tr("bora ler um post? escolhe um aí :)")
      : is404
        ? tr("ué, não tem nada aqui... 404 o.O")
        : "";
  const CREDIT_GAP = 24;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const touchScreen = window.matchMedia("(pointer: coarse)");

  // Where Tux was when the previous page closed
  let saved = null;
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (Date.now() - s.t < 8000) saved = s;
    }
    sessionStorage.removeItem(STORE_KEY);
  } catch (_) {}

  // Where he was dropped after a drag, as fractions of the free room so it holds on any screen size
  const PERCH_KEY = "mascot-perch";
  // A fingertip wobbles more than a mouse, so a tap must not turn into a drag too easily
  const DRAG_PX = { mouse: 6, touch: 12 };
  let perch = null;
  try {
    const p = JSON.parse(sessionStorage.getItem(PERCH_KEY));
    if (p && isFinite(p.fx) && isFinite(p.fy)) perch = p;
  } catch (_) {}
  let drag = null;
  let justDragged = false;
  const dragging = () => !!drag && drag.moved;

  // Layer
  const box = document.createElement("div");
  box.className = "mascot-box";
  box.hidden = true;
  box.innerHTML =
    `<div class="mascot-bubble"><svg class="mascot-bubble-art" aria-hidden="true"></svg>${
      isHome
        ? `<a class="mascot-bubble-text" href="${REPO_URL}" target="_blank" rel="noopener noreferrer" aria-label="${BUBBLE_TEXT}">`
        : '<span class="mascot-bubble-text">'
    }<span class="on"></span><span class="off">${BUBBLE_TEXT}</span>${isHome ? "</a>" : "</span>"}</div>` +
    '<canvas id="mascot" class="mascot" aria-hidden="true"></canvas>' +
    `<button class="mascot-hit" type="button" aria-label="${tr("Tux, o mascote do Linux. Clique para abrir ou fechar o terminal")}${
      isHome ? tr(". Arraste para mudar o lugar dele, duplo clique o devolve") : ""
    }"></button>`;
  document.body.appendChild(box);

  const canvas = box.querySelector("canvas");
  const hit = box.querySelector(".mascot-hit");
  const bubble = box.querySelector(".mascot-bubble");
  const bubbleArt = box.querySelector(".mascot-bubble-art");
  const bubbleText = box.querySelector(".mascot-bubble-text");
  const bubbleOn = box.querySelector(".mascot-bubble .on");
  const bubbleOff = box.querySelector(".mascot-bubble .off");
  const ctx = canvas.getContext("2d");

  // The block Tux follows when he waits at the end of a page
  let spot = null;
  const spotParent = isHome ? document.querySelector(".scroll-wrapper") : document.querySelector(".blog-main");
  // The home page ends in ice, whose line is where that block does, and there he has something to fetch (footer.js)
  const floor = isHome ? document.getElementById("iceFloor") : null;
  const toy = floor && window.iceToy;
  if (spotParent) {
    spot = document.createElement("div");
    spot.className = "mascot-spot";
    spot.setAttribute("aria-hidden", "true");
    (floor || spotParent).appendChild(spot);
  }

  // Characters ordered by ink density, from empty to solid
  const RAMP = " .,:;i1tfLCG08@";
  const FONT = 'ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace';

  // Material: 0 black, 1 white, 2 accent (beak and feet), 3 seasonal colour (the Santa hat), 4 the screen of his
  // computer on /uses, drawn as scrolling code instead of shading

  // Subsamples per cell side: they give the edges a coverage instead of a hard cut
  const SS = 2;

  // The canvas is larger than his box (see .mascot in mascot.css), so that hopping and somersaulting
  // never reach its edges. The model keeps the same size on screen.
  const PAD = 1.6;

  // Camera and light
  const CAM_Z = 6;
  const HALF = 1.6;
  const LIGHT = (() => {
    const l = [-0.45, 0.65, 0.62];
    const n = Math.hypot(l[0], l[1], l[2]);
    return [l[0] / n, l[1] / n, l[2] / n];
  })();

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

  // Static per-cell noise so neighbouring glyphs vary without flickering
  const hash = (x, y) => {
    const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };

  async function loadModel() {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error("model not found");
    const buf = await res.arrayBuffer();
    const dv = new DataView(buf);
    if (dv.getUint32(0, false) !== 0x54555831) throw new Error("bad model file");

    const V = dv.getUint32(4, true);
    const T = dv.getUint32(8, true);
    const extent = dv.getFloat32(12, true);
    const even = (n) => n + (n % 2);

    const q = new Int16Array(buf, 16, V * 3);
    const pos = new Float32Array(V * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = (q[i] / 32767) * extent;

    const nStart = 16 + V * 6;
    const nq = new Int8Array(buf, nStart, V * 3);
    const nor = new Float32Array(V * 3);
    for (let i = 0; i < nor.length; i++) nor[i] = nq[i] / 127;

    const mats = new Uint8Array(buf, nStart + even(V * 3), V);
    const idx = new Uint16Array(buf, nStart + even(V * 3) + even(V), T * 3);
    return {
      V, T, pos, nor, mats, idx,
      sx: new Float32Array(V), sy: new Float32Array(V), sz: new Float32Array(V), lum: new Float32Array(V),
    };
  }

  // Skins: a few extra shapes merged into the model, so the rasterizer draws them like the rest of him.
  // Some follow the calendar: "natal" (Dec 1 to Jan 6) is a Santa hat, "halloween" (Oct 20 to Nov 2) a witch hat,
  // "pascoa" (Easter week) bunny ears and "junina" (June) a straw hat. The others, "formatura" (graduation cap),
  // "coroa" (crown), "festa" (party hat, with a balloon) and "rainbow" (no shape, his black feathers drawn in a drifting band of hues)
  // are only worn on request ("tux skin <nome>" in the terminal).
  // "fone" (headphones) is worn on request and whenever Spotify says the owner is listening to something, and
  // "sono" (a striped nightcap) from midnight to 6 am, local time. On the owner's birthday (April 27) he wears "festa" all day
  const SKIN_KEY = "mascot-skin";
  const MUSIC_KEY = "mascot-music";
  // The widget only reports on the home page, so the blog trusts the last report for this long
  const MUSIC_TTL = 5 * 60 * 1000;
  const SKINS = ["natal", "halloween", "pascoa", "junina", "formatura", "fone", "coroa", "festa", "sono", "rainbow"];

  // The /uses scene. The desk is laid out around Tux, who faces +z: the keyboard right in front of his belly, at the
  // height his flippers reach, and an old CRT on his right turning its screen to him. Then he leans a little, the
  // scene turns by "face" (three quarters, like the old GIF), moves to "tux" (seen from above as [x, z]) and is
  // shrunk into his box. Any hat goes along with him.
  // His flippers swing from the shoulders ("arm"): turned in and forward onto the keys at rest, and raised further
  // between taps ("lift"). They are short for that, so they also stretch forward a little ("reach"); more than that
  // and seen from the side he looks fat
  const DESK = {
    face: 0.35, tux: [-0.75, -0.3], floor: -1.3, lean: 0.06, top: -0.3, pitch: 0.22,
    board: { x0: -0.65, x1: 1.95, z0: 0.56, z1: 1.45 },
    keyboard: [0, 0.7], monitor: [1.25, 1.05], monitorScale: 0.85,
    shift: [0.1, -0.1], scale: 0.8,
    arm: { x: 0.5, y: 0.3, z: -0.05, inward: 0.12, rest: -0.3, lift: -0.8, reach: 0.05 },
  };

  // How much a vertex of his black body belongs to a flipper: they hang on his sides, outside the body (which narrows
  // towards the shoulders), down to just above the feet. The weight fades in over a short band, so the body bends there
  // instead of tearing
  const flipperInner = (y) => 0.4 + (0.2 - y) * 0.42;
  const flipperWeight = (x, y, z) => {
    if (y > 0.36 || y < -0.55) return 0;
    return clamp((Math.abs(x) - flipperInner(y)) / 0.1, 0, 1) * clamp((0.36 - y) / 0.14, 0, 1) * clamp((z + 0.3) / 0.15, 0, 1);
  };

  // Holding the balloon: his right flipper is folded into his side (it is part of the body mesh, so bending it would
  // drag the side along) and drawn again on its own, slim and raised from the shoulder to "hand"
  const HOLD = { shoulder: [0.48, 0.28, 0.12], hand: [1.15, -0.3, 0.32] };

  // Sliding on his belly, after Tux Racer: his neck bends back so that he looks where he goes, his feet trail behind and
  // his flippers sweep back, each about its own joint [y, z]; then the whole of him tips forward. "yaw" is how far he
  // turns from the reader to face the way he slides, and "view" how much of him is seen from above
  const BELLY = {
    tip: 1.62, yaw: 0.95, view: 0.14,
    neck: 1.9, neckAt: [0.32, -0.25], feet: 2.88, feetAt: [-1.12, 0.3], back: 0.9, out: 1.3, wingAt: [0.3, -0.05],
  };

  // How much of each turn a vertex takes. His beak and whatever he wears on his head follow the head as one piece, and what
  // he holds (from heldV on) stays as it is
  function bellyWeights(m, bodyV, heldV) {
    m.neck = new Float32Array(m.V);
    m.foot = new Uint8Array(m.V);
    m.wing = new Float32Array(m.V);
    for (let i = 0; i < heldV; i++) {
      const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2];
      // The tips of his flippers rest on his legs, in front of his belly
      const hand = y < -0.15 && y > -0.8 ? clamp((z - 0.42) / 0.06, 0, 1) : 0;
      const wing = i < bodyV && m.mats[i] === 0 ? Math.max(flipperWeight(x, y, z), hand) : 0;
      if (wing) m.wing[i] = Math.sign(x) * wing;
      else if (i < bodyV && m.mats[i] === 2 && y < 0.2) m.foot[i] = 1;
      else {
        const t = clamp(y / 0.52, 0, 1);
        m.neck[i] = (i >= bodyV || m.mats[i] === 2) && y > 0.3 ? 1 : t * t * (3 - 2 * t);
      }
    }
    return m;
  }

  // One vertex of the pose, k of the way down (o = 0 for a normal, which only turns)
  const bent = [0, 0, 0];
  function bend(m, i, x, y, z, k, o) {
    const wing = m.wing[i];
    const at = wing ? BELLY.wingAt : m.foot[i] ? BELLY.feetAt : BELLY.neckAt;
    const a = k * (wing ? BELLY.back * Math.abs(wing) : m.foot[i] ? -BELLY.feet : -BELLY.neck * m.neck[i]);
    const c = Math.cos(a), s = Math.sin(a);
    const dy = y - at[0] * o, dz = z - at[1] * o;
    y = dy * c - dz * s;
    z = dy * s + dz * c + at[1] * o;
    if (wing) {
      const b = BELLY.out * wing * k;
      const dx = x - Math.sign(wing) * 0.5 * o;
      x = dx * Math.cos(b) - y * Math.sin(b) + Math.sign(wing) * 0.5 * o;
      y = dx * Math.sin(b) + y * Math.cos(b);
    }
    bent[0] = x;
    bent[1] = y + at[0] * o;
    bent[2] = z;
  }

  // Easter Sunday for a year (the Gregorian computus)
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114;
    return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
  }

  const birthday = (date) => date.getMonth() === 3 && date.getDate() === 27;

  function listening() {
    try {
      return Date.now() - Number(sessionStorage.getItem(MUSIC_KEY)) < MUSIC_TTL;
    } catch (_) {
      return false;
    }
  }

  function seasonSkin() {
    try {
      const forced = sessionStorage.getItem(SKIN_KEY);
      if (forced === "none" || SKINS.includes(forced)) return forced === "none" ? "" : forced;
    } catch (_) {}
    if (listening()) return "fone";
    const now = new Date();
    if (birthday(now)) return "festa";
    if (now.getHours() < 6) return "sono";
    const m = now.getMonth();
    const d = now.getDate();
    if (m === 11 || (m === 0 && d <= 6)) return "natal";
    if ((m === 9 && d >= 20) || (m === 10 && d <= 2)) return "halloween";
    if (m === 5) return "junina";
    const today = new Date(now.getFullYear(), m, d);
    const sunday = easter(now.getFullYear());
    if (today >= new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() - 7) && today <= new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + 1)) return "pascoa";
    return "";
  }

  function buildSkin(skin) {
    const pos = [], nor = [], mats = [], idx = [];
    // How much each vertex sways with the balloon (only the balloon has it)
    let sway = null;

    // A grid over a parametric surface f(u, v) -> [x, y, z]. Normals come from its derivatives and point away from
    // center(u, v); each triangle is wound so its face normal agrees with them (the model's own convention)
    function surface(f, nu, nv, center, matOf) {
      const base = pos.length / 3;
      const e = 1e-3;
      for (let j = 0; j <= nv; j++) {
        for (let i = 0; i <= nu; i++) {
          const u = i / nu, v = j / nv;
          const p = f(u, v);
          const pu = f(Math.min(1, u + e), v), pu0 = f(Math.max(0, u - e), v);
          const pv = f(u, Math.min(1, v + e)), pv0 = f(u, Math.max(0, v - e));
          const du = [pu[0] - pu0[0], pu[1] - pu0[1], pu[2] - pu0[2]];
          const dv = [pv[0] - pv0[0], pv[1] - pv0[1], pv[2] - pv0[2]];
          let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
          const c = center(u, v);
          const out = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
          let len = Math.hypot(n[0], n[1], n[2]);
          // Degenerate spots (a cone's tip, a sphere's poles) take the outward direction instead
          if (len < 1e-9) {
            n = out;
            len = Math.hypot(n[0], n[1], n[2]) || 1;
          }
          const sign = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1;
          pos.push(p[0], p[1], p[2]);
          nor.push((sign * n[0]) / len, (sign * n[1]) / len, (sign * n[2]) / len);
          mats.push(matOf(p, u, v));
        }
      }
      const at = (i, j) => base + j * (nu + 1) + i;
      const tri = (a, b, c) => {
        const A = a * 3, B = b * 3, C = c * 3;
        const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2];
        const vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2];
        const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
        const d = fx * (nor[A] + nor[B] + nor[C]) + fy * (nor[A + 1] + nor[B + 1] + nor[C + 1]) + fz * (nor[A + 2] + nor[B + 2] + nor[C + 2]);
        if (d >= 0) idx.push(a, b, c);
        else idx.push(a, c, b);
      };
      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          tri(at(i, j), at(i + 1, j), at(i + 1, j + 1));
          tri(at(i, j), at(i + 1, j + 1), at(i, j + 1));
        }
      }
    }

    const TAU = Math.PI * 2;
    // Shapes can pass through a transform "xf" (a tilt, a lean) before they are placed on his head
    const same = (p) => p;
    const matFn = (mat) => (typeof mat === "function" ? mat : () => mat);
    const sphere = (cx, cy, cz, rx, ry, rz, mat, xf = same) =>
      surface(
        (u, v) => {
          const a = u * TAU, b = v * Math.PI;
          return xf([cx + rx * Math.sin(b) * Math.cos(a), cy + ry * Math.cos(b), cz + rz * Math.sin(b) * Math.sin(a)]);
        },
        14, 8, () => xf([cx, cy, cz]), matFn(mat)
      );
    // A cone standing on y0, its tip h above
    const cone = (cx, y0, cz, r, h, mat, xf = same) =>
      surface(
        (u, t) => xf([cx + r * (1 - t) * Math.cos(u * TAU), y0 + h * t, cz + r * (1 - t) * Math.sin(u * TAU)]),
        14, 6, (u, t) => xf([cx, y0 + h * t, cz]), matFn(mat)
      );
    // A wall of a cylinder around the y axis
    const wall = (cx, y0, y1, cz, r, mat, xf = same) =>
      surface(
        (u, v) => xf([cx + r * Math.cos(u * TAU), y0 + (y1 - y0) * v, cz + r * Math.sin(u * TAU)]),
        20, 2, (u, v) => xf([cx, y0 + (y1 - y0) * v, cz]), matFn(mat)
      );
    // A ring: a circle of radius R around the y axis, swept by a tube of radius r
    const ring = (cx, cy, cz, R, r, mat, xf = same) =>
      surface(
        (u, v) => {
          const a = u * TAU, b = v * TAU;
          return xf([cx + (R + r * Math.cos(b)) * Math.cos(a), cy + r * Math.sin(b), cz + (R + r * Math.cos(b)) * Math.sin(a)]);
        },
        20, 6, (u) => xf([cx + R * Math.cos(u * TAU), cy, cz + R * Math.sin(u * TAU)]), matFn(mat)
      );
    // A box with rounded edges (a superquadric), for flat boards
    const slab = (cx, cy, cz, rx, ry, rz, mat, xf = same) => {
      const sp = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
      return surface(
        (u, v) => {
          const w = u * TAU - Math.PI, h = v * Math.PI - Math.PI / 2;
          return xf([cx + rx * sp(Math.cos(h), 0.3) * sp(Math.cos(w), 0.3), cy + ry * sp(Math.sin(h), 0.3), cz + rz * sp(Math.cos(h), 0.3) * sp(Math.sin(w), 0.3)]);
        },
        20, 10, () => xf([cx, cy, cz]), matFn(mat)
      );
    };
    // Rotations about a pivot, and a way to chain them
    const rotZ = (a, px, py) => ([x, y, z]) => [px + (x - px) * Math.cos(a) - (y - py) * Math.sin(a), py + (x - px) * Math.sin(a) + (y - py) * Math.cos(a), z];
    const rotX = (a, py, pz) => ([x, y, z]) => [x, py + (y - py) * Math.cos(a) - (z - pz) * Math.sin(a), pz + (y - py) * Math.sin(a) + (z - pz) * Math.cos(a)];
    // About the vertical axis through the origin, turning +z towards +x
    const rotY = (a) => ([x, y, z]) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
    const chain = (...fs) => (p) => fs.reduce((q, f) => f(q), p);

    if (skin === "natal") {
      // The hat sits tilted back on his head, above the eyes; its cone flops over to one side
      const tilt = -0.3;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      const frame = ([x, y, z]) => [x, 1.06 + y * ct - z * st, -0.02 + y * st + z * ct];
      const axis = (t) => [0.6 * t * t, 1.15 * t - 0.3 * t * t * t, -0.12 * t * t];
      const radius = (t) => 0.45 * Math.pow(1 - t, 0.8);
      surface(
        (u, t) => {
          const a = u * TAU, c = axis(t), r = radius(t);
          return frame([c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)]);
        },
        16, 10, (u, t) => frame(axis(t)), () => 3
      );
      // White fur band around the brim
      surface(
        (u, v) => {
          const a = u * TAU, b = v * TAU, R = 0.45, r = 0.1;
          return frame([(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)]);
        },
        20, 6, (u) => frame([0.45 * Math.cos(u * TAU), 0, 0.45 * Math.sin(u * TAU)]), () => 1
      );
      const tip = frame(axis(1));
      sphere(tip[0], tip[1], tip[2], 0.13, 0.13, 0.13, 1);
    } else if (skin === "halloween") {
      // A witch hat: a wide flat brim and a tall cone whose tip bends back
      const tilt = -0.22;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      const frame = ([x, y, z]) => [x, 1.1 + y * ct - z * st, -0.02 + y * st + z * ct];
      const axis = (t) => [0.08 * t * t, 1.2 * t - 0.25 * t * t * t, -0.45 * t * t * t];
      const radius = (t) => 0.4 * (1 - t);
      surface(
        (u, v) => {
          const a = u * TAU, b = v * Math.PI;
          return frame([0.8 * Math.sin(b) * Math.cos(a), 0.05 * Math.cos(b), 0.8 * Math.sin(b) * Math.sin(a)]);
        },
        24, 6, () => frame([0, 0, 0]), () => 0
      );
      surface(
        (u, t) => {
          const a = u * TAU, c = axis(t), r = radius(t);
          return frame([c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)]);
        },
        16, 10, (u, t) => frame(axis(t)), () => 0
      );
    } else if (skin === "pascoa") {
      // Bunny ears: two long white ears with an accent lining, leaning out and a little back
      for (const side of [-1, 1]) {
        const xf = chain(rotZ(-side * 0.22, side * 0.2, 1.25), rotX(-0.12, 1.25, 0));
        sphere(side * 0.2, 1.68, 0, 0.11, 0.4, 0.06, 1, xf);
        sphere(side * 0.2, 1.66, 0.04, 0.06, 0.3, 0.03, 2, xf);
      }
    } else if (skin === "junina") {
      // Festa junina: a straw hat with a red band
      const xf = rotX(-0.14, 1.05, 0);
      sphere(0, 1.08, 0, 0.78, 0.05, 0.78, 2, xf);
      sphere(0, 1.1, 0, 0.42, 0.34, 0.42, 2, xf);
      ring(0, 1.16, 0, 0.42, 0.055, 3, xf);
    } else if (skin === "formatura") {
      // A graduation cap: a flat square board, turned a little, with a button and a tassel hanging on one side
      const xf = chain(rotX(-0.1, 1.3, 0), ((a) => ([x, y, z]) => [x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)])(0.5));
      slab(0, 1.36, 0, 0.62, 0.035, 0.62, 0, xf);
      sphere(0, 1.41, 0, 0.06, 0.04, 0.06, 2);
      const cord = [[0, 1.4, 0], [0.3, 1.39, 0.12], [0.55, 1.34, 0.22], [0.6, 1.12, 0.24]];
      surface(
        (u, v) => {
          const f = u * 3, i = Math.min(2, Math.floor(f)), k = f - i;
          const A = cord[i], B = cord[i + 1];
          const c = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];
          const b = v * TAU;
          return [c[0] + 0.03 * Math.cos(b), c[1] + 0.03 * Math.sin(b), c[2]];
        },
        12, 6, (u) => {
          const f = u * 3, i = Math.min(2, Math.floor(f)), k = f - i;
          const A = cord[i], B = cord[i + 1];
          return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2])  * k];
        }, () => 2
      );
      sphere(0.6, 1.02, 0.24, 0.07, 0.14, 0.07, 2);
    } else if (skin === "fone") {
      // Headphones: a band over his head and a cup over each ear
      surface(
        (u, v) => {
          const A = Math.PI * u, b = v * TAU;
          const c = [0.47 * Math.cos(A), 0.72 + 0.66 * Math.sin(A)];
          let nx = Math.cos(A) / 0.47, ny = Math.sin(A) / 0.66;
          const n = Math.hypot(nx, ny);
          nx /= n;
          ny /= n;
          return [c[0] + 0.055 * (Math.cos(b) * nx), c[1] + 0.055 * (Math.cos(b) * ny), -0.02 + 0.055 * Math.sin(b)];
        },
        24, 6, (u) => [0.47 * Math.cos(Math.PI * u), 0.72 + 0.66 * Math.sin(Math.PI * u), -0.02], () => 3
      );
      for (const side of [-1, 1]) sphere(side * 0.46, 0.72, -0.02, 0.11, 0.2, 0.2, 3);
    } else if (skin === "coroa") {
      // A crown: a gold band with five points, each ending in a white bead
      const xf = rotX(-0.1, 1.02, 0);
      wall(0, 1.02, 1.16, 0, 0.43, 2, xf);
      ring(0, 1.02, 0, 0.43, 0.025, 2, xf);
      ring(0, 1.16, 0, 0.43, 0.025, 2, xf);
      for (let k = 0; k < 5; k++) {
        const a = 0.5 + (k * TAU) / 5;
        const x = 0.43 * Math.cos(a), z = 0.43 * Math.sin(a);
        cone(x, 1.16, z, 0.12, 0.34, 2, xf);
        sphere(x, 1.54, z, 0.065, 0.065, 0.065, 1, xf);
      }
    } else if (skin === "sono") {
      // A nightcap: a long striped cone that rises a little and then flops down beside his head, with a pompom
      const frame = ([x, y, z]) => [x, 1.04 + y * Math.cos(-0.25) - z * Math.sin(-0.25), -0.02 + y * Math.sin(-0.25) + z * Math.cos(-0.25)];
      const axis = (t) => [0.8 * t * t, 1.35 * t - 0.95 * t * t * t, -0.12 * t * t];
      const radius = (t) => 0.44 * Math.pow(1 - t, 0.9) + 0.02;
      surface(
        (u, t) => {
          const a = u * TAU, c = axis(t), r = radius(t);
          return frame([c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)]);
        },
        16, 14, (u, t) => frame(axis(t)), (p, u, t) => (Math.floor(t * 6) % 2 ? 2 : 1)
      );
      ring(0, 0, 0, 0.45, 0.07, 1, frame);
      const tip = frame(axis(1));
      sphere(tip[0], tip[1], tip[2], 0.12, 0.12, 0.12, 1);
    } else if (skin === "festa") {
      // A party hat: a striped cone leaning to one side, with a white pompom
      const frame = chain(rotZ(-0.28, 0, 1.06), rotX(-0.15, 1.06, 0));
      cone(0, 1.06, 0, 0.36, 0.95, (p, u, t) => (Math.floor(t * 7) % 2 ? 1 : 3), frame);
      const tip = frame([0, 2.01, 0]);
      sphere(tip[0], tip[1], tip[2], 0.1, 0.1, 0.1, 1);
    } else if (skin === "balao") {
      // Not a skin: the balloon. His raised right flipper (see HOLD), a flat oval along the line from the shoulder to the
      // hand, and a red balloon beside his head (no higher, so the big party Tux keeps it on screen and under the
      // title), tied to a white string that rises from the hand in a slight curve
      const { shoulder, hand } = HOLD;
      const d = hand.map((h, k) => h - shoulder[k]);
      const len = Math.hypot(d[0], d[1], d[2]);
      const turn = Math.atan2(-d[0], d[1]);
      const flipper = ([x, y, z]) => [
        (shoulder[0] + hand[0]) / 2 + x * Math.cos(turn) - y * Math.sin(turn),
        (shoulder[1] + hand[1]) / 2 + x * Math.sin(turn) + y * Math.cos(turn),
        (shoulder[2] + hand[2]) / 2 + z + (y / len) * d[2],
      ];
      // Broad at the shoulder and narrowing to a rounded tip, like his own flippers
      const taper = ([x, y, z]) => {
        const k = 1 - 0.5 * clamp((y + len / 2) / len, 0, 1);
        return flipper([x * k, y, z * k]);
      };
      sphere(0, 0, 0, 0.18, len / 2 + 0.06, 0.09, 0, taper);
      const knot = [1.38, 0.54, 0.2], bend = [1.3, 0.2, 0.3];
      const at = (u) => hand.map((h, k) => (1 - u) * (1 - u) * h + 2 * (1 - u) * u * bend[k] + u * u * knot[k]);
      const string0 = pos.length / 3;
      surface(
        (u, v) => {
          const c = at(u), b = v * TAU;
          return [c[0] + 0.03 * Math.cos(b), c[1], c[2] + 0.03 * Math.sin(b)];
        },
        12, 6, at, () => 1
      );
      const string1 = pos.length / 3;
      cone(knot[0], knot[1] - 0.02, knot[2], 0.06, 0.08, 3);
      // Narrower towards the knot, like a balloon, with a white glint on its upper left
      const drop = ([x, y, z]) => {
        const k = y < 0.9 ? 1 - 0.25 * ((0.9 - y) / 0.34) ** 2 : 1;
        return [1.42 + (x - 1.42) * k, y, 0.2 + (z - 0.2) * k];
      };
      sphere(1.42, 0.9, 0.2, 0.27, 0.34, 0.27, 3, drop);
      sphere(1.33, 1.03, 0.42, 0.05, 0.08, 0.03, 1);
      // The string sways more the further it is from his hand (rows of 13 vertices along it), the balloon all of it
      sway = new Float32Array(pos.length / 3);
      for (let k = string0; k < sway.length; k++) sway[k] = k < string1 ? ((k - string0) % 13) / 12 : 1;
    } else if (skin === "pc") {
      // Not a skin: his desk on /uses, laid out around him (see DESK). A board on four legs, an old CRT with its
      // screen turned to him (bezel, glass, the deep tube behind and a stand), and a keyboard with three rows of keys
      const top = DESK.top;
      const { x0, x1, z0, z1 } = DESK.board;
      slab((x0 + x1) / 2, top - 0.03, (z0 + z1) / 2, (x1 - x0) / 2, 0.03, (z1 - z0) / 2, 2);
      for (const [x, z] of [[x0 + 0.08, z0 + 0.08], [x1 - 0.08, z0 + 0.08], [x0 + 0.08, z1 - 0.08], [x1 - 0.08, z1 - 0.08]]) {
        slab(x, (DESK.floor + top - 0.06) / 2, z, 0.035, (top - 0.06 - DESK.floor) / 2, 0.035, 2);
      }
      const [mx, mz] = DESK.monitor;
      const k = DESK.monitorScale;
      const monitor = chain(([x, y, z]) => [x * k, y * k, z * k], rotY(Math.atan2(-mx, -mz)), ([x, y, z]) => [x + mx, y + top, z + mz]);
      slab(0, 0.6, 0, 0.62, 0.5, 0.14, 1, monitor);
      slab(0, 0.62, 0.12, 0.5, 0.4, 0.05, 4, monitor);
      slab(0, 0.6, -0.4, 0.46, 0.4, 0.3, 1, monitor);
      slab(0, 0.05, -0.12, 0.36, 0.05, 0.34, 1, monitor);
      const [kx, kz] = DESK.keyboard;
      const keyboard = ([x, y, z]) => [x + kx, y + top, z + kz];
      slab(0, 0.035, 0, 0.74, 0.035, 0.12, 0, keyboard);
      for (const z of [-0.06, 0, 0.06]) slab(0, 0.075, z, 0.68, 0.012, 0.022, 1, keyboard);
    }
    return { pos, nor, mats, idx, sway };
  }

  function withSkin(base, skin, party = false) {
    // He holds a balloon at the party and with the party hat, except at the desk, where his flippers are on the keys
    const balloon = (party || skin === "festa") && !atDesk;
    if (!skin && !atDesk && !balloon) return base.neck ? base : bellyWeights(base, base.V, base.V);
    const parts = [base];
    if (skin) parts.push(buildSkin(skin));
    const heldV = parts.reduce((n, p) => n + p.pos.length / 3, 0);
    if (balloon) parts.push(buildSkin("balao"));
    // Vertices before bobV are Tux, his hat and the balloon, the only ones that nod while he types
    const bobV = parts.reduce((n, p) => n + p.pos.length / 3, 0);
    if (atDesk) parts.push(buildSkin("pc"));
    const V = parts.reduce((n, p) => n + p.pos.length / 3, 0);
    const T = parts.reduce((n, p) => n + p.idx.length / 3, 0);
    const pos = new Float32Array(V * 3);
    const nor = new Float32Array(V * 3);
    const mats = new Uint8Array(V);
    const idx = new Uint16Array(T * 3);
    const sway = balloon ? new Float32Array(V) : null;
    let v0 = 0, t0 = 0;
    for (const p of parts) {
      if (p.sway) sway.set(p.sway, v0);
      pos.set(p.pos, v0 * 3);
      nor.set(p.nor, v0 * 3);
      mats.set(p.mats, v0);
      idx.set(v0 ? Array.from(p.idx, (i) => i + v0) : p.idx, t0 * 3);
      v0 += p.pos.length / 3;
      t0 += p.idx.length / 3;
    }

    // The right flipper folds into his side, where the body would be without it; the raised one is in the balloon
    if (balloon) {
      for (let i = 0; i < base.V; i++) {
        const k = i * 3;
        const x = pos[k], y = pos[k + 1], z = pos[k + 2];
        const w = mats[i] === 0 && x > 0 ? flipperWeight(x, y, z) : 0;
        if (w) pos[k] = x - (x - flipperInner(y)) * w;
      }
    }

    // At the desk each flipper vertex keeps two poses: "pos" on the keys and "alt" raised (flip: 1 left, 2 right)
    let flip = null, alt = null;
    if (atDesk) {
      flip = new Uint8Array(V);
      alt = new Float32Array(V * 3);
      const A = DESK.arm;
      // Turn in about the z axis and forward about the x axis, both through the shoulder, and stretch forward
      // (o = 0 for a normal, which only turns)
      const swing = (out, x, y, z, side, k, reach, o) => {
        const a = -side * A.inward * k, b = reach * k;
        x -= side * A.x * o;
        y -= A.y * o;
        z -= A.z * o;
        const x1 = x * Math.cos(a) - y * Math.sin(a);
        const y1 = x * Math.sin(a) + y * Math.cos(a);
        out[0] = x1 + side * A.x * o;
        out[1] = y1 * Math.cos(b) - z * Math.sin(b) + A.y * o;
        out[2] = y1 * Math.sin(b) + z * Math.cos(b) + (A.z + A.reach * k) * o;
      };
      const p = [0, 0, 0];
      for (let i = 0; i < base.V; i++) {
        const k = i * 3;
        const x = pos[k], y = pos[k + 1], z = pos[k + 2];
        const w = mats[i] === 0 ? flipperWeight(x, y, z) : 0;
        if (!w) continue;
        const side = x < 0 ? -1 : 1;
        flip[i] = side < 0 ? 1 : 2;
        swing(p, x, y, z, side, w, A.lift, 1);
        alt.set(p, k);
        swing(p, x, y, z, side, w, A.rest, 1);
        pos.set(p, k);
        swing(p, nor[k], nor[k + 1], nor[k + 2], side, w, A.rest, 0);
        nor.set(p, k);
      }

      // Then Tux (and his hat) lean about the feet, everything turns by "face", moves to his spot and shrinks into his box
      const cl = Math.cos(DESK.lean), sl = Math.sin(DESK.lean);
      const cf = Math.cos(DESK.face), sf = Math.sin(DESK.face);
      const place = (a, k, lean, normal) => {
        let y = a[k + 1], z = a[k + 2];
        if (lean) {
          const foot = normal ? 0 : DESK.floor;
          const y1 = foot + (y - foot) * cl - z * sl;
          z = (y - foot) * sl + z * cl;
          y = y1;
        }
        const x = a[k] * cf + z * sf;
        z = -a[k] * sf + z * cf;
        if (normal) {
          a[k] = x;
          a[k + 1] = y;
          a[k + 2] = z;
          return;
        }
        a[k] = (x + DESK.tux[0] + DESK.shift[0]) * DESK.scale;
        a[k + 1] = (y + DESK.shift[1]) * DESK.scale;
        a[k + 2] = (z + DESK.tux[1]) * DESK.scale;
      };
      for (let i = 0; i < V; i++) {
        place(pos, i * 3, i < bobV, false);
        place(nor, i * 3, i < bobV, true);
        if (flip[i]) place(alt, i * 3, true, false);
      }
    }
    const built = {
      V, T, pos, nor, mats, idx, skin, bobV: atDesk ? bobV : 0, flip, alt, sway,
      sx: new Float32Array(V), sy: new Float32Array(V), sz: new Float32Array(V), lum: new Float32Array(V),
    };
    return atDesk ? built : bellyWeights(built, base.V, heldV);
  }

  // Size and screen position
  let vw = 0, vh = 0, W = 0, H = 0;

  // During the party the real size grows (so the ASCII stays sharp); only the transition between sizes is a CSS scale
  let boosted = false;
  let baseW = 0;

  function measure() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    // Sized so that he fits under the hero text
    const hMax = Math.min(0.27 * vh, vh / 2 - 170, 260);
    baseW = Math.max(110, Math.min((hMax * 300) / 340, vw * 0.42));
    const baseH = (baseW * 340) / 300;
    const boost = boosted ? Math.max(1, Math.min((vh * 0.76) / baseH, (vw * 0.6) / baseW)) : 1;
    W = baseW * boost;
    H = baseH * boost;
    box.style.width = W + "px";
    box.style.height = H + "px";
    if (spot) spot.style.height = Math.round(floor ? baseH * STAND + 104 : baseH + 134 + 44) + "px";
    measureLine();
  }

  // On the home page he goes with the passage between the opening and the content (see "pass" in script.js, where "inside",
  // "trip" and "runway" come from). One push and he drops on his belly; the first line of the content comes up to him, and
  // he rides it while he slides off the screen. Going back he slides in along it and stands up in his place. At the end of
  // the page he comes in from the other side
  const atOpening = () => isHome && !inside && !trip;
  // Out of sight: past the side of the screen
  let gone = false;
  // He belongs to the opening until he has left it, and to the end of the page until the page has taken him away
  const heroActive = () => isHome && (mode === "follow" ? !inside && !onScreen : !inside || (mode === "opening" && !gone));
  const line = isHome ? document.querySelector(".menu-content .eyebrow") : null;
  // From the top of his box to the ground he lies on, and to the one he stands on, as a fraction of its height
  const GROUND = 0.876;
  const STAND = 0.94;
  // How far the page goes before the line is under him, and how far it has carried him by then
  let boardAt = 0;
  const carried = (at) => Math.max(0, at - boardAt);
  // The titles along the line, as [left, right], and how far their letters lift him above its rule
  let words = [];
  const WORD = 8;

  function measureLine() {
    if (!line) return;
    const { top, height } = line.getBoundingClientRect();
    boardAt = Math.max(0, top + height / 2 + pageAt() - floorY() - baseW * (340 / 300) * GROUND);
    words = [...document.querySelectorAll(".menu-content .eyebrow")].filter((el) => Math.abs(el.getBoundingClientRect().top - top) < 4).map((el) => {
      const text = document.createRange();
      text.selectNodeContents(el);
      const { left, right } = text.getBoundingClientRect();
      return [left, right];
    });
  }

  // The browser itself carries his layer with the page, so he never trembles over the line. Not during the party, which
  // scales the layer and would scale this along with it
  let ride = null;
  let rideTrip = null;
  function updateRide() {
    const now = isHome && mode === "opening" && !boosted ? trip : null;
    // Whatever is left of his way out goes on along the line, already in its place
    if (now === rideTrip || (!now && inside && !gone && !boosted)) return;
    const before = ride;
    rideTrip = now;
    ride = now && now.play(box, (at) => ({ transform: `translateY(${-carried(at)}px)` }));
    if (before) before.cancel();
    // The ice goes along with him, and stays with the line when he is gone
    if (now && window.iceRide) window.iceRide.carry(now, (at) => ({ transform: `translateY(${-carried(at)}px)` }));
  }

  // Where he stands on the opening: under its text, with room for his speech bubble on phones
  function floorY() {
    const h = (baseW * 340) / 300;
    if (vw >= 700) return vh - h - CREDIT_GAP - 48;
    return Math.max(hero.querySelector(".hint").offsetTop + 30, vh - h - CREDIT_GAP - 40);
  }
  // Only the home hero lets him be moved, and not on short screens (a phone on its side), where he is not shown at all
  const canDrag = () => atOpening() && vh >= 560;

  function follow() {
    if (!spot) return { mode: "away", x: (vw - W) / 2, y: vh + 40 };
    const r = spot.getBoundingClientRect();
    return { mode: "follow", x: r.left + (r.width - W) / 2, y: r.bottom - (floor ? H * STAND : H + CREDIT_GAP + 20) };
  }

  function targetFor() {
    if (partyStart >= 0 && !partyLeaving) return { mode: "fixed", x: (vw - W) / 2, y: (vh - H) / 2 + vh * 0.07 };
    if (dragging()) return { mode: "fixed", x: drag.x, y: drag.y };
    if (!boosted) return homeTarget();

    // Walking home while still big: aim where the small box will be, shifted so the two boxes share a centre
    // (the CSS scale shrinks him around it), so nothing slides when the real size comes back
    const bigW = W;
    const bigH = H;
    W = baseW;
    H = (baseW * 340) / 300;
    const t = homeTarget();
    t.x -= (bigW - W) / 2;
    t.y -= (bigH - H) / 2;
    W = bigW;
    H = bigH;
    return t;
  }

  function homeTarget() {
    if (isHome) {
      if (!heroActive()) return follow();
      if (vh < 560) return { mode: "away", x: (vw - W) / 2, y: vh + 40 };
      // Wherever he was left, he drops to the floor when the page starts to move
      if (perch) return { mode: "opening", x: perch.fx * Math.max(0, vw - W), y: atOpening() ? perch.fy * Math.max(0, vh - H) : floorY() };
      return { mode: "opening", x: (vw - W) / 2, y: floorY() };
    }

    // Blog: the bottom left corner when there is room beside the text (the right side has the table of
    // contents), else the end of the page
    if (vw >= 2 * W + 856) return { mode: "fixed", x: 24, y: vh - H - CREDIT_GAP - 44 };
    return follow();
  }

  let pos = null;
  // Where he is on the screen: "pos" plus his slide
  const seen = { x: 0, y: 0 };
  let mode = "";
  let modeSince = 0;
  let onScreen = false;

  // The slide: 0 in his place, 1 off the screen on the right, -1 off it on the left, and its speed, in those per second.
  // He leaves at full speed, and arrives braking all the way, as on ice
  const GO = 1.9;
  const BRAKE = { opening: 3.2, follow: 1.5 };
  let slide = 0;
  let speed = 0;
  // Coming back he waits for the line to go down this much of his height, so he does not cross the header
  const CLEAR = 0.3;
  // 0 standing, 1 on his belly: a spring, so he never stops halfway down
  let lie = 0;
  let lieSpeed = 0;
  let downAt = -1e9;
  // The side he faces on his belly: -1 left, 1 right
  let heading = 1;
  // At the end of the page he comes once there is ground for him on the screen, and leaves with it
  let called = false;
  // What was thrown for him: 1 he has seen it go, 2 he is after it, 3 both are off the screen, on their way round the world
  let errand = 0;
  let errandAt = 0;
  let sees = 0;
  const AWAY = 520;

  // On that ice he is part of the page, so nothing trembles between him and the line under his feet as it scrolls.
  // Everywhere else he is a layer over it
  let docked = false;
  let dockY = 0;
  // Where that line is on his canvas
  let glass = 0;
  function dock(on) {
    if (on === docked) return;
    docked = on;
    dropRun();
    (on ? floor : document.body).appendChild(box);
    box.classList.toggle("is-docked", on);
    if (window.iceRide) window.iceRide.dock(on ? floor : null);
  }

  // The page fades out above the bottom of the screen (see #stage-menu in style.css), and at its end so does he
  const stageMenu = document.getElementById("stage-menu");
  const fadeEnd = () => vh - 90 - (vw <= 600 ? parseFloat(stageMenu.style.getPropertyValue("--fade-bottom")) || 0 : 0);
  let mask = "";
  function setFade(bottom) {
    const at = Math.round(bottom + H * 0.3);
    const next = at < H * 1.6 ? `linear-gradient(#000 ${at - 50}px, transparent ${at}px)` : "";
    if (next === mask) return;
    mask = next;
    for (const el of box.querySelectorAll(".mascot")) el.style.maskImage = el.style.webkitMaskImage = mask;
  }

  // One stretch of the slide towards where he is going
  function push(s, goal, ms) {
    for (let left = ms; left > 0; left -= 8) {
      const h = Math.min(left, 8) / 1000;
      const to = goal - s.slide;
      const want = Math.sign(to) * (goal ? GO : Math.min(GO, Math.sqrt(2 * (BRAKE[mode] || 1) * Math.abs(to))));
      const braking = want * s.speed > 0 && Math.abs(want) < Math.abs(s.speed);
      s.speed += (want - s.speed) * (1 - Math.exp(-h / (braking ? 0.03 : 0.12)));
      s.slide += s.speed * h;
      if (Math.abs(s.slide) > 1) {
        s.slide = Math.sign(s.slide);
        s.speed = 0;
      }
      if (!goal && Math.abs(s.slide) < 0.004 && Math.abs(s.speed) < 0.3) s.slide = s.speed = 0;
    }
  }

  const slideX = (x, s) => x + s * (s > 0 ? vw - x + W * 0.3 : x + W * 1.3);
  // Over a title he goes on top of its letters, and slips off them onto the rule
  const overWords = (x, at) => Math.max(0, ...words.map(([a, b]) => 1 - Math.max(0, a - x - W * 0.83, x + W * 0.17 - b) / 30)) * clamp(at - boardAt + WORD, 0, WORD);
  const openingGoal = (at) => (inside || at > runway - H * CLEAR ? 1 : 0);

  // The whole slide of a passage is worked out as it starts and handed to the browser, as the page's own move is: a late frame
  // of the script then costs him a pose, and never a jump. The script follows the same track to know where he is
  const TICK = 1000 / 60;
  let track = null;
  let lastPlanned = null;
  function dropTrack() {
    if (track) track.move.cancel();
    track = null;
  }
  function planTrack(now, t) {
    dropTrack();
    const s = { slide, speed };
    const at = { x: pos.x, y: pos.y };
    const points = [];
    const k = 1 - Math.exp(-TICK / 140);
    for (let ms = 0; ms < 4000; ms += TICK) {
      const page = trip.at(now + ms);
      const x = slideX(at.x, s.slide);
      points.push({ ...s, px: at.x, py: at.y, x, y: at.y - overWords(x, page) });
      const goal = openingGoal(page);
      if (ms > 200 && !s.speed && s.slide === goal && Math.abs(page - trip.to) < 0.5) break;
      push(s, goal, TICK);
      at.x += (t.x - at.x) * k;
      at.y += (t.y - at.y) * k;
    }
    const move = box.animate(points.map((p) => ({ translate: `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px` })), { duration: (points.length - 1) * TICK, fill: "forwards" });
    move.startTime = now;
    track = { trip, inside, points, start: now, move };
  }
  function followTrack(now) {
    const { points, start } = track;
    const i = (now - start) / TICK;
    if (i >= points.length - 1) {
      const end = points[points.length - 1];
      ({ slide, speed } = end);
      Object.assign(pos, { x: end.px, y: end.py });
      return dropTrack();
    }
    const a = points[Math.max(0, Math.floor(i))], b = points[Math.max(0, Math.floor(i)) + 1], f = Math.max(0, i % 1);
    const mix = (key) => a[key] + (b[key] - a[key]) * f;
    slide = mix("slide");
    speed = mix("speed");
    Object.assign(pos, { x: mix("px"), y: mix("py") });
  }

  // His runs on the ice of the page are worked out ahead too, and what he brings goes along the same way
  let run = null;
  function dropRun() {
    if (run) run.move.cancel();
    run = null;
  }
  function planRun(now, goal) {
    dropRun();
    const s = { slide, speed };
    const points = [];
    for (let ms = 0; ms < 4000; ms += TICK) {
      points.push({ ...s, x: slideX(pos.x, s.slide) });
      if (s.slide === goal && !s.speed) break;
      push(s, goal, TICK);
    }
    const move = box.animate(points.map((p) => ({ translate: `${p.x.toFixed(2)}px ${dockY}px` })), { duration: (points.length - 1) * TICK, fill: "forwards" });
    move.startTime = now;
    if (toy && slide < 0) toy.come(points.map((p) => p.x + W / 2), TICK, now, W, H);
    run = { goal, points, start: now, move };
  }
  function followRun(now) {
    const { points, start } = run;
    const i = Math.max(0, (now - start) / TICK);
    const a = points[Math.min(points.length - 1, Math.floor(i))], b = points[Math.min(points.length - 1, Math.floor(i) + 1)];
    slide = a.slide + (b.slide - a.slide) * (i % 1);
    speed = a.speed + (b.speed - a.speed) * (i % 1);
    if (a === b) dropRun();
  }

  function updateSlide(now, dt, first) {
    const calm = reduceMotion.matches;
    let goal = 0;
    if (mode === "opening") goal = openingGoal(trip ? pageAt(now) : 0);
    else if (mode === "follow" && isHome) {
      const room = fadeEnd() - pos.y;
      if (room < 0) {
        called = false;
        slide = -1;
        speed = 0;
        dropRun();
        if (toy) toy.hide(!!errand);
        errand = 0;
      } else if (room > H * STAND + 40) called = true;
      if (errand === 1 && now - errandAt > sees) errand = 2;
      if (errand === 2 && slide === 1) {
        errand = 3;
        errandAt = now;
      }
      if (errand === 3 && now - errandAt > AWAY) {
        errand = 0;
        slide = -1;
        toy.hide(true);
      }
      goal = !called ? -1 : errand > 1 ? 1 : 0;
    }
    // A jump to the content leaves nothing of him behind
    if (calm || first || (mode === "opening" && inside && !trip && !ride)) {
      slide = goal;
      speed = 0;
    }
    if (docked && !calm && !first && slide !== goal && (!run || run.goal !== goal)) planRun(now, goal);
    if (track) followTrack(now);
    else if (run) followRun(now);
    else {
      const s = { slide, speed };
      push(s, goal, Math.min(dt, 100));
      ({ slide, speed } = s);
    }
    // He gets up with what is left of the slide
    const down = !calm && ((mode === "opening" && goal === 1) || errand > 1 || Math.abs(slide) > 0.05);
    if (down) downAt = now;
    if (calm || first) lie = down ? 1 : 0;
    for (let left = Math.min(dt, 100); left > 0; left -= 8) {
      const h = Math.min(left, 8) / 1000;
      lieSpeed += (((down ? 1 : 0) - lie) * 190 - lieSpeed * 17) * h;
      lie += lieSpeed * h;
    }
    if (!down && Math.abs(lie) < 0.001 && Math.abs(lieSpeed) < 0.01) lie = lieSpeed = 0;
    // He faces the way he goes
    if (Math.abs(speed) > 0.1) heading += (Math.sign(speed) - heading) * (1 - Math.exp(-dt / 90));
    if (!lie) heading = 1;
    if (docked && toy && called && !slide && !speed && !errand) toy.rest(pos.x + W / 2, W, H);
  }

  if (toy) {
    window.addEventListener("mascot:fetch", (e) => {
      hush();
      errand = 1;
      errandAt = performance.now();
      sees = e.detail.wait;
    });
  }

  function updatePosition(now, dt) {
    // The stage changed (or the screen turned) while he was held: let go
    if (drag && !canDrag()) endDrag();
    box.classList.toggle("is-draggable", canDrag());
    // On a touch screen the finger goes through him wherever it cannot drag him, or the page under him would not scroll
    hit.style.pointerEvents = isHome && touchScreen.matches && !canDrag() && !docked ? "none" : "";
    const t = targetFor();
    const first = !mode;
    if (t.mode !== mode) {
      const ends = [mode, t.mode].includes("opening") && [mode, t.mode].includes("follow");
      mode = t.mode;
      modeSince = now;
      // He goes from one end of the page to the other out of sight
      if (isHome && (first || ends)) {
        modeSince = -1e9;
        if (ends) {
          Object.assign(pos, { x: t.x, y: t.y });
          slide = mode === "opening" ? 1 : -1;
          heading = -slide;
          speed = 0;
          lie = 1;
        }
      }
    }
    dock(!!floor && mode === "follow" && !boosted && partyStart < 0);
    const planned = mode === "opening" && !boosted && !reduceMotion.matches && !dragging() && !first;
    if (track && (!planned || (trip ? trip !== track.trip : inside !== track.inside))) dropTrack();
    // Only the home page has the passage
    if (mode === "opening") {
      if (!track && planned && trip && trip !== lastPlanned) planTrack(now, t);
      lastPlanned = trip;
    }
    const k = 1 - Math.exp(-dt / 140);
    // At the end of a page he sticks to the page, so scrolling does not make him lag behind
    if (dragging() || (mode === "follow" && now - modeSince > 1400)) {
      pos.x = t.x;
      pos.y = t.y;
    } else if (!track) {
      pos.x += (t.x - pos.x) * k;
      pos.y += (t.y - pos.y) * k;
    }
    // Inside the page, still on whole pixels of the screen
    const ice = docked ? floor.getBoundingClientRect() : null;
    if (ice && !trip) dockY = Math.round(ice.top + scroller.scrollTop + pos.y - ice.top) - (ice.top + scroller.scrollTop);
    if (ice) glass = ice.height - dockY + H * 0.3;
    updateRide();
    updateSlide(now, dt, first);

    const at = isHome ? pageAt(now) : 0;
    const wasX = seen.x;
    const x = (seen.x = slideX(pos.x, slide));
    const y = mode === "opening" ? pos.y - overWords(x, at) : pos.y;
    seen.y = ride ? y - carried(at) : y;
    gone = isHome && (Math.abs(slide) > 0.995 || seen.y < -H * 1.2);
    if (window.iceRide && isHome && !boosted && !reduceMotion.matches) {
      const far = mode === "opening" ? at / runway : 0;
      window.iceRide.step({ x, w: W, h: H, ground: ice ? ice.height : pos.y + H * GROUND, speed: first || !dt ? 0 : ((x - wasX) / dt) * 1000, heading, lie, far, dt });
    }
    // The translate property, not transform: the CSS scale applies after it, so it scales around the box and leaves its position alone
    // Whole pixels: a fractional offset smears the characters and the cloud's edges
    box.style.translate = ice ? `${Math.round(x - ice.left)}px ${dockY}px` : `${Math.round(x)}px ${Math.round(y)}px`;
    box.style.visibility = gone ? "hidden" : "";
    // Along with a bubble still on its way out, which goes by its own visibility
    box.style.opacity = gone ? 0 : "";
    setFade(isHome && mode === "follow" && !docked ? fadeEnd() - seen.y : vh);
    onScreen = !gone && seen.y + H > 0 && seen.y < vh && x + W * 1.3 > 0 && x - W * 0.3 < vw;
  }

  // Thought bubble: a pixel-art cloud up and to the side of his head, joined to it by a trail of dots
  const CELL = 2;
  const ANGLE = (38 * Math.PI) / 180;
  // Flatter ones, tried in order when the usual angle would cover the hero's hint or be pushed back into the screen
  const LOW_ANGLES = [24, 10, 0].map((d) => (d * Math.PI) / 180);
  const SVG_NS = "http://www.w3.org/2000/svg";

  // The trail: distance from the cloud's edge in px, and radius in cells
  const DOTS = [[10, 4.5], [27, 3.2], [40, 2]];
  const TRAIL = 46;

  let bw = 0, bh = 0;
  let typedAt = 0;
  let typedLen = -1;
  let typingDone = false;
  // Set when a post is opened: the bubble fades out before the page changes
  let leaving = false;

  // Rows of runs, as one path of rectangles
  function cellsToPath(cells) {
    const rowsMap = new Map();
    for (const [i, j] of cells) {
      if (!rowsMap.has(j)) rowsMap.set(j, []);
      rowsMap.get(j).push(i);
    }
    let d = "";
    for (const [j, list] of rowsMap) {
      list.sort((x, y) => x - y);
      let start = list[0], prev = start;
      for (let k = 1; k <= list.length; k++) {
        if (k < list.length && list[k] === prev + 1) {
          prev = list[k];
          continue;
        }
        d += `M${start * CELL} ${j * CELL}h${(prev - start + 1) * CELL}v${CELL}h${-(prev - start + 1) * CELL}z`;
        if (k < list.length) start = prev = list[k];
      }
    }
    return d;
  }

  function addPath(cls, cells) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("class", cls);
    path.setAttribute("d", cellsToPath(cells));
    bubbleArt.appendChild(path);
  }

  // Splits the cells of a shape into its outline (one cell thick) and its inside
  function outline(inside, i0, i1, j0, j1) {
    const edge = [], fill = [];
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (!inside(i, j)) continue;
        const isEdge = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1);
        (isEdge ? edge : fill).push([i, j]);
      }
    }
    return { edge, fill };
  }

  // Size the cloud to its text, so that the text sits inside it
  function sizeBubble() {
    const tw = bubbleText.offsetWidth;
    const th = bubbleText.offsetHeight;
    if (!tw || !th) return false;
    bw = Math.ceil((tw * 1.32 + 16) / CELL) * CELL;
    bh = Math.ceil((th * 1.5 + 14) / CELL) * CELL;
    bubble.style.width = bw + "px";
    bubble.style.height = bh + "px";
    // Centred by hand: translate(-50%, -50%) lands on half pixels when the text has an odd size
    bubbleText.style.left = Math.round((bw - tw) / 2) + "px";
    bubbleText.style.top = Math.round((bh - th) / 2) + "px";
    return true;
  }

  function drawBubble(vx, vy) {
    const gw = bw / CELL, gh = bh / CELL;
    const rx = gw / 2, ry = gh / 2;

    // A core ellipse with round bumps around its rim
    const r = Math.max(3, Math.round(gh * 0.26));
    const A = rx - r, B = ry - r;
    const n = Math.max(8, Math.round((2 * Math.PI * Math.sqrt((A * A + B * B) / 2)) / (r * 1.25)));
    const bumps = [];
    for (let k = 0; k < n; k++) {
      const phi = (2 * Math.PI * k) / n;
      bumps.push([rx + A * Math.cos(phi), ry + B * Math.sin(phi)]);
    }
    const coreX = rx - r * 0.8, coreY = ry - r * 0.8;
    const cloud = (i, j) => {
      if (i < 0 || j < 0 || i >= gw || j >= gh) return false;
      const x = i + 0.5, y = j + 0.5;
      const dx = (x - rx) / coreX, dy = (y - ry) / coreY;
      if (dx * dx + dy * dy <= 1) return true;
      return bumps.some(([bx, by]) => (x - bx) * (x - bx) + (y - by) * (y - by) <= r * r);
    };
    const shape = outline(cloud, 0, gw - 1, 0, gh - 1);

    bubbleArt.replaceChildren();
    bubbleArt.setAttribute("width", bw);
    bubbleArt.setAttribute("height", bh);
    addPath("b", shape.edge);
    addPath("f", shape.fill);

    // Dots from the cloud towards his head, each smaller than the last
    const len = Math.hypot(vx, vy) || 1;
    const ux = vx / len, uy = vy / len;
    const rim = 1 / Math.hypot(ux / (bw / 2), uy / (bh / 2)) - 2;
    let lastX = 0, lastY = 0;
    for (const [d, rc] of DOTS) {
      const cx = (bw / 2 + ux * (rim + d)) / CELL;
      const cy = (bh / 2 + uy * (rim + d)) / CELL;
      const dot = (i, j) => (i + 0.5 - cx) * (i + 0.5 - cx) + (j + 0.5 - cy) * (j + 0.5 - cy) <= rc * rc;
      const parts = outline(dot, Math.floor(cx - rc - 1), Math.ceil(cx + rc + 1), Math.floor(cy - rc - 1), Math.ceil(cy + rc + 1));
      addPath("b", parts.edge);
      addPath("f", parts.fill);
      lastX = cx * CELL;
      lastY = cy * CELL;
    }

    // The cloud pops out from the last dot
    bubble.style.transformOrigin = `${lastX}px ${lastY}px`;
  }

  // On the blog index the cloud must not cover the list, so it needs the free space left of the text
  function fitsBeside() {
    if (isHome || mode !== "fixed") return true;
    const main = document.querySelector(".blog-main");
    if (!main) return true;
    if (!bw) sizeBubble();
    return main.getBoundingClientRect().left - 24 >= bw;
  }

  // Which side of his head the cloud is on, and what was last drawn (the art is only rebuilt when it changes)
  let bubbleSide = 1;
  let drawnKey = "";

  function placeBubble() {
    if (!bubble || (!bw && !sizeBubble())) return;
    const a = bw / 2, b = bh / 2;
    // Where his head is inside the layer
    const hx = W / 2, hy = H * 0.2, rh = H * 0.15;
    // Where the cloud goes for a given angle above the horizontal, and how far keeping it on screen had to push it
    const spotAt = (ang) => {
      const re = 1 / Math.hypot(Math.cos(ang) / a, Math.sin(ang) / b);
      const dist = re + rh + TRAIL;
      // Some slack before it goes back to the right, so it does not flip back and forth while he walks
      const room = vw - 8 - (pos.x + hx + dist * Math.cos(ang) + a);
      // On the ice what he fetches is on his right, and the cloud goes over his other shoulder
      const side = docked ? -1 : room < 0 ? -1 : room > 48 ? 1 : bubbleSide;
      const cx = hx + side * dist * Math.cos(ang);
      const absLeft = pos.x + cx - a;
      let maxLeft = vw - 8 - bw;
      const main = !isHome && mode === "fixed" && document.querySelector(".blog-main");
      if (main) maxLeft = Math.min(maxLeft, main.getBoundingClientRect().left - 16 - bw);
      const shift = clamp(absLeft, 8, Math.max(8, maxLeft)) - absLeft;
      return { side, cx: cx + shift, cy: hy - dist * Math.sin(ang), shift };
    };

    // On the home hero the "scroll or click" hint is right above him: the cloud tilts down to his side when it would
    // cover it, as long as there is room there
    const hint = isHome && heroActive() ? hero.querySelector(".hint") : null;
    const hr = hint && hint.getBoundingClientRect();
    const coversHint = (p) => {
      if (!hr || !hr.width) return false;
      const left = pos.x + p.cx - a, top = pos.y + p.cy - b;
      return left < hr.right && left + bw > hr.left && top < hr.bottom && top + bh > hr.top;
    };
    const tagline = hint ? hero.querySelector(".role") : null;
    const tr2 = tagline && tagline.getBoundingClientRect();
    const coversTagline = (p) => {
      if (!tr2 || !tr2.width) return false;
      const left = pos.x + p.cx - a, top = pos.y + p.cy - b;
      return left < tr2.right && left + bw > tr2.left && top < tr2.bottom && top + bh > tr2.top;
    };
    let place = spotAt(isHome ? ANGLE : (72 * Math.PI) / 180);
    if (coversHint(place) || coversTagline(place)) {
      const lows = LOW_ANGLES.map(spotAt).filter((low) => Math.abs(low.shift) < 12 && !coversTagline(low));
      // The hint can step aside for the cloud, the tagline cannot
      place = lows.find((low) => !coversHint(low)) || lows[0] || place;
    }
    bubbleSide = place.side;
    // On narrow phones no spot misses it, so the hint steps aside while the cloud is up
    setHintCovered(coversHint(place));
    const { cx, cy } = place;

    bubble.style.left = Math.round(cx - a) + "px";
    bubble.style.top = Math.round(cy - b) + "px";
    const key = `${bw},${bh},${Math.round(hx - cx)},${Math.round(hy - cy)}`;
    if (key !== drawnKey) {
      drawnKey = key;
      drawBubble(hx - cx, hy - cy);
    }
  }

  // The hint hides at once, but comes back only after 320ms clear (the cloud's exit, as in leftAt), so it never blinks
  // while the cloud settles
  let hintCovered = false;
  let hintTimer = 0;
  function setHintCovered(on) {
    if (!isHome) return;
    const hint = hero.querySelector(".hint");
    if (on) {
      clearTimeout(hintTimer);
      hintTimer = 0;
      if (!hintCovered && hint) hint.classList.add("is-covered");
      hintCovered = true;
    } else if (hintCovered && !hintTimer) {
      hintTimer = setTimeout(() => {
        hintTimer = 0;
        hintCovered = false;
        if (hint) hint.classList.remove("is-covered");
      }, 320);
    }
  }

  function refitBubble() {
    if (!bubble) return;
    bw = 0;
    if (pos && bubble.classList.contains("is-on")) placeBubble();
  }

  // A short comment that takes the bubble over for a while (sleeping, reading milestones, copying code)
  let speech = null;
  let shownText = null;
  // When a new comment replaces the one on screen (swapAt), and when the cloud last left (leftAt)
  let swapAt = 0;
  let leftAt = -1e9;

  function say(text, ms = 4500) {
    speech = { text, until: performance.now() + ms };
  }

  // His own text and where it leads. On the ice it changes with each thing he brings (footer.js)
  let own = { text: BUBBLE_TEXT, href: REPO_URL, from: Math.max(0, BUBBLE_TEXT.indexOf("? ") + 2) };
  window.addEventListener("mascot:own", (e) => {
    hush();
    const [before, link = ""] = e.detail.text.split("|");
    own = { ...e.detail, text: before + link, from: before.length };
    typingDone = false;
  });
  window.addEventListener("mascot:say", (e) => say(e.detail.text, e.detail.ms));
  // A comment of the moment leads nowhere
  if (isHome) bubbleText.addEventListener("click", (e) => !speech && own.act && own.act(e));

  // One comment can wait for the current one to end (a greeting and a song can arrive together)
  let nextSpeech = null;
  function hush() {
    speech = nextSpeech = null;
  }

  function sayNext(text, ms) {
    if (speech) nextSpeech = { text, ms };
    else say(text, ms);
  }

  // His own comments stay off the home menu, where the bubble belongs to the repository link
  const chatty = () => !isHome || atOpening();

  function updateBubble(now) {
    if (!bubble) return;
    if (speech && now >= speech.until) {
      speech = null;
      if (nextSpeech) {
        say(nextSpeech.text, nextSpeech.ms);
        nextSpeech = null;
      }
    }
    // The little face at the end never goes to a line of its own
    const text = (speech ? speech.text : partyStart >= 0 ? "" : own.text).replace(/ (:\S)$/, "\u00a0$1");
    const rel = parseFloat(bubble.style.top);
    const top = pos.y + (isNaN(rel) ? -90 : rel);
    const placed = speech ? true : isHome ? mode === "follow" && !errand && now - modeSince > 900 && now - downAt > 400 && seen.y + H * 0.4 < fadeEnd() : (isIndex || is404) && now - modeSince > 1800;
    const want = !!text && placed && !leaving && !dragging() && now - downAt > 300 && onScreen && top > 8 && fitsBeside();
    const isOn = bubble.classList.contains("is-on");

    // New text: the cloud is sized again, and the home link only makes sense for his own text
    const applyText = () => {
      shownText = text;
      typedAt = now;
      typedLen = -1;
      bubbleOn.textContent = "";
      bubbleOff.textContent = text;
      bw = 0;
      if (isHome) {
        if (speech || !own.href) bubbleText.removeAttribute("href");
        else bubbleText.setAttribute("href", own.href);
        bubbleText.target = /^http/.test(own.href) ? "_blank" : "_self";
        bubbleText.setAttribute("aria-label", text);
      }
    };

    if (text !== shownText) {
      if (!isOn) {
        // Hidden: swap at once when the cloud is about to show, else once the last exit has finished
        if (want || now - leftAt > 320) applyText();
      } else if (want) {
        // Visible and staying: the cloud dips, the words and the shape change unseen, and it comes back
        if (!swapAt) {
          swapAt = now;
          if (!reduceMotion.matches) bubble.classList.add("is-swapping");
        }
        if (now - swapAt >= (reduceMotion.matches ? 0 : 170)) {
          applyText();
          placeBubble();
          bubble.classList.remove("is-swapping");
          swapAt = 0;
        }
      }
      // Leaving: the old words stay until the cloud is gone, so it never shows empty
    }

    if (want && !isOn) {
      placeBubble();
      bubble.classList.add("is-on");
      typedAt = now;
      typedLen = -1;
    } else if (!want && isOn) {
      bubble.classList.remove("is-on", "is-swapping");
      swapAt = 0;
      leftAt = now;
      setHintCovered(false);
    }
    if (!want) return;
    // He keeps moving while the cloud is up, so it is placed again every frame
    placeBubble();
    if (swapAt) return;

    // His own text is typed only the first time: opening the contact form moves the page, and the bubble must not start over
    const total = text.length;
    const n = (!speech && typingDone) || reduceMotion.matches ? total : clamp(Math.floor((now - typedAt - 250) / 38), 0, total);
    if (!speech && n === total) typingDone = true;
    if (n !== typedLen) {
      typedLen = n;
      // The words that are the link look like one
      const from = isHome && !speech && own.href ? own.from : n;
      bubbleOn.textContent = text.slice(0, Math.min(n, from));
      if (n > from) bubbleOn.appendChild(document.createElement("u")).textContent = text.slice(from, n);
      bubbleOff.textContent = text.slice(n);
    }
  }

  // Canvas layout and raster buffers
  let dpr = 1, cssW = 0, cssH = 0, cols = 0, rows = 0, cellW = 0, cellH = 0, SW = 0, SH = 0;
  let zbuf, lbuf, mbuf, hbuf;

  function layout() {
    // Layout size, not getBoundingClientRect: the party's CSS scale must not shrink the bitmap
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = w;
    cssH = h;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    // Small characters for detail: 2 px cells on sharp screens, 3 px on the others, where 2 px would blur. The
    // party's big Tux keeps about 160 columns, so his characters grow a little and the frame costs what it used to
    const minCell = dpr >= 2 ? 2 : 3;
    cellW = boosted ? Math.max(minCell, Math.round(cssW / PAD / 160)) : minCell;
    cellH = Math.round(cellW * 1.7);
    cols = Math.floor(cssW / cellW);
    rows = Math.floor(cssH / cellH);
    SW = cols * SS;
    SH = rows * SS;
    zbuf = new Float32Array(SW * SH);
    lbuf = new Float32Array(SW * SH);
    mbuf = new Uint8Array(SW * SH);
    hbuf = new Uint8Array(SW * SH);
  }

  // The "rainbow" palette: darker hues on the light theme and brighter ones on the dark, so both read against the page
  const RAINBOW_STEPS = 24;
  const rainbowPalette = (light) => Array.from({ length: RAINBOW_STEPS }, (_, k) => `hsl(${(k * 360) / RAINBOW_STEPS} 90% ${light}%)`);
  const RAINBOW = { light: rainbowPalette(40), dark: rainbowPalette(64) };

  // The characters are too small to model him by density alone, so light and shadow are in their colour: each material
  // goes from a shadow to a highlight of its own colour
  const TONES = 14;
  const toneCache = new Map();
  function tones(hex) {
    let list = toneCache.get(hex);
    if (list) return list;
    const n = parseInt(hex.slice(1), 16);
    const rgb = [n >> 16, (n >> 8) & 255, n & 255];
    list = Array.from({ length: TONES }, (_, k) => {
      const t = k / (TONES - 1);
      return `rgb(${rgb.map((c) => Math.round(t < 0.6 ? c * (0.5 + (t / 0.6) * 0.5) : c + (255 - c) * ((t - 0.6) / 0.4) * 0.38)).join(" ")})`;
    });
    toneCache.set(hex, list);
    return list;
  }

  // A line of make-believe code on his computer's screen, read at column c: some lines are empty, the others are
  // indented and of varying length
  const CODE = "{}()[]<>=+-*/;:.#$&|01abcdefnrstx";
  function screenGlyph(c, line) {
    if (hash(line, 2.3) < 0.2) return "";
    const indent = 1 + Math.floor(hash(line, 4.1) * 3) * 2;
    const len = 3 + Math.floor(hash(line, 6.7) * 9);
    if (c < indent || c >= indent + len) return "";
    return CODE[Math.floor(hash(c, line) * CODE.length)];
  }

  // "lie" goes from 0 (standing) to 1 (on his belly), a little past either end when he bounces
  function render(model, yaw, pitch, lift, bob = 0, raise = null, lie = 0) {
    if (!cols || !rows) return;
    const style = getComputedStyle(canvas);
    const colors = ["body", "white", "accent", model.skin === "fone" ? "headphones" : "red"].map((name) => style.getPropertyValue(`--mascot-${name}`).trim());
    const shades = colors.map(tones);
    const theme = canvas.getAttribute("data-theme") || document.documentElement.getAttribute("data-theme") || "light";
    // The party happens on a darkened screen, so he is drawn light on dark whatever the theme
    const isDark = theme === "dark" || partyLook;
    const rainbow = model.skin === "rainbow" ? RAINBOW[isDark ? "dark" : "light"] : null;
    // The band drifts a full turn every 3 s; with reduced motion it holds still
    const drift = rainbow && !reduceMotion.matches ? (performance.now() / 3000) * RAINBOW_STEPS : 0;

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const aspect = (cols * cellW) / (rows * cellH);
    const half = HALF * PAD;
    const { V, T, pos: P, nor, mats, idx, sx, sy: sY, sz, lum, bobV = 0, flip, alt, sway } = model;
    // The balloon swings on its string about his hand, side to side and a little back and forth, slower than the beat
    const swayT = reduceMotion.matches ? 0 : performance.now();
    const swing = Math.sin(swayT / 1300) * 0.12, nod = Math.sin(swayT / 1900 + 1) * 0.08;
    // The code on the screen moves up a line every 170 ms
    const scroll = reduceMotion.matches ? 0 : Math.floor(performance.now() / 170);

    const tip = BELLY.tip * lie;
    const ct = Math.cos(tip), st = Math.sin(tip);
    const down = clamp(lie, 0, 1);
    let low = Infinity;

    // Vertices: pose and turn the model, and light it once per vertex
    for (let i = 0; i < V; i++) {
      let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      let nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
      // At the desk, a flipper rises from the keys towards its raised pose
      const up = flip && raise && flip[i] ? raise[flip[i] - 1] : 0;
      if (up) {
        x += (alt[i * 3] - x) * up;
        y += (alt[i * 3 + 1] - y) * up;
        z += (alt[i * 3 + 2] - z) * up;
      }
      const s = sway ? sway[i] : 0;
      if (s) {
        const [hx, hy, hz] = HOLD.hand;
        const a = swing * s, b = nod * s;
        const dx = x - hx, dy = y - hy, dz = z - hz;
        const dy1 = dx * Math.sin(a) + dy * Math.cos(a);
        x = hx + dx * Math.cos(a) - dy * Math.sin(a);
        y = hy + dy1 * Math.cos(b) - dz * Math.sin(b);
        z = hz + dy1 * Math.sin(b) + dz * Math.cos(b);
        // It floats straight up whatever he does
        const dy2 = y - hy, dz2 = z - hz;
        y = hy + dy2 * ct + dz2 * st;
        z = hz - dy2 * st + dz2 * ct;
      }
      if (lie) {
        bend(model, i, x, y, z, down, 1);
        x = bent[0];
        y = bent[1] * ct - bent[2] * st;
        z = bent[1] * st + bent[2] * ct;
        if (y < low) low = y;
        bend(model, i, nx, ny, nz, down, 0);
        nx = bent[0];
        ny = bent[1] * ct - bent[2] * st;
        nz = bent[1] * st + bent[2] * ct;
      }
      const z1 = -x * sy + z * cy;
      sx[i] = x * cy + z * sy;
      sY[i] = y * cp - z1 * sp + (i < bobV ? bob : 0);
      sz[i] = y * sp + z1 * cp;

      const nz1 = -nx * sy + nz * cy;
      const nx1 = nx * cy + nz * sy;
      const ny2 = ny * cp - nz1 * sp;
      const nz2 = ny * sp + nz1 * cp;
      const diff = Math.max(0, nx1 * LIGHT[0] + ny2 * LIGHT[1] + nz2 * LIGHT[2]);
      const r = 1 - Math.max(0, nz2);
      const m = mats[i];
      // The rim keeps his outline: lit on a dark page, in shadow on a light one
      const rim = r * r * r * (isDark ? (m === 0 ? 0.5 : 0.12) : -0.35);
      lum[i] = (isDark ? 0.22 : 0.16) + diff * 0.72 + rim;
    }

    // Projection. Lying down, whatever is lowest rests where his feet were
    const fall = lie ? DESK.floor - low : 0;
    for (let i = 0; i < V; i++) {
      const depth = CAM_Z - sz[i] - fall * sp;
      const k = CAM_Z / depth;
      sx[i] = ((sx[i] * k) / (half * aspect) * 0.5 + 0.5) * SW;
      sY[i] = (0.5 - (((sY[i] + fall * cp + lift) * k) / half) * 0.5) * SH;
      sz[i] = depth;
    }

    // Triangles into the depth buffer
    zbuf.fill(Infinity);
    hbuf.fill(0);
    for (let t = 0; t < T; t++) {
      const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2];
      const x0 = sx[a], y0 = sY[a], x1 = sx[b], y1 = sY[b], x2 = sx[c], y2 = sY[c];
      const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      // Lying down, both sides are drawn: his beak no longer hides the opening under it
      if (lie ? !area : area >= 0) continue;

      const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
      const maxX = Math.min(SW - 1, Math.ceil(Math.max(x0, x1, x2)));
      const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
      const maxY = Math.min(SH - 1, Math.ceil(Math.max(y0, y1, y2)));
      if (minX > maxX || minY > maxY) continue;

      const inv = 1 / area;
      const z0 = sz[a], z1 = sz[b], z2 = sz[c];
      const l0 = lum[a], l1 = lum[b], l2 = lum[c];
      const m = mats[a];
      for (let py = minY; py <= maxY; py++) {
        const pyc = py + 0.5;
        for (let px = minX; px <= maxX; px++) {
          const pxc = px + 0.5;
          const w0 = ((x2 - x1) * (pyc - y1) - (y2 - y1) * (pxc - x1)) * inv;
          const w1 = ((x0 - x2) * (pyc - y2) - (y0 - y2) * (pxc - x2)) * inv;
          const w2 = ((x1 - x0) * (pyc - y0) - (y1 - y0) * (pxc - x0)) * inv;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * z0 + w1 * z1 + w2 * z2;
          const p = py * SW + px;
          if (z < zbuf[p]) {
            zbuf[p] = z;
            lbuf[p] = w0 * l0 + w1 * l1 + w2 * l2;
            mbuf[p] = m;
            hbuf[p] = 1;
          }
        }
      }
    }

    // Cells: coverage, average light and the material that covers most of them
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.font = `bold ${cellH}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const offX = (cssW - cols * cellW) / 2;
    const offY = (cssH - rows * cellH) / 2;
    let lastColor = "";

    // The ice gives his feet back, every other row, less and less as it goes down
    const deep = H * 0.2;
    const twins = [];

    for (let j = 0; j < rows; j++) {
      const y = offY + (j + 0.5) * cellH;
      const over = docked ? glass - y : -1;
      const twin = over > 0 && over < deep && j % 2;
      // The first screen cell of the row, where its line of code starts
      let screenAt = -1;
      for (let i = 0; i < cols; i++) {
        let count = 0, sum = 0, m0 = 0, m1 = 0, m2 = 0, m3 = 0, m4 = 0;
        for (let v = 0; v < SS; v++) {
          for (let u = 0; u < SS; u++) {
            const p = (j * SS + v) * SW + i * SS + u;
            if (!hbuf[p]) continue;
            count++;
            sum += lbuf[p];
            const m = mbuf[p];
            if (m === 0) m0++; else if (m === 1) m1++; else if (m === 2) m2++; else if (m === 3) m3++; else m4++;
          }
        }
        if (count < 2) continue;

        let material = m1 >= m0 && m1 >= m2 ? 1 : m2 > m0 ? 2 : 0;
        if (m3 > m0 && m3 > m1 && m3 > m2) material = 3;
        let ch;
        let tone = 0;
        if (m4 > m0 && m4 > m1 && m4 > m2 && m4 > m3) {
          material = 4;
          if (screenAt < 0) screenAt = i;
          ch = screenGlyph(i - screenAt, j + scroll);
          if (!ch) continue;
        } else {
          tone = clamp(sum / count, 0, 1);
          // Dense characters all over, thinner only where he ends, so the silhouette stays clean
          const ink = clamp(0.66 + tone * 0.3 + (hash(i, j) - 0.5) * 0.1, 0, 1) * (0.6 + 0.4 * (count / (SS * SS)));
          ch = RAMP[Math.min(RAMP.length - 1, Math.floor(ink * RAMP.length))];
          if (ch === " ") continue;
        }

        // Diagonal stripes, about one spectrum across his body (he fills about a third of the canvas width)
        const color = material === 4
          ? colors[2]
          : rainbow && material === 0
            ? rainbow[(((Math.floor(((i + j * 0.6) / cols) * RAINBOW_STEPS * 3 - drift)) % RAINBOW_STEPS) + RAINBOW_STEPS) % RAINBOW_STEPS]
            : shades[material][Math.round(tone * (TONES - 1))];
        if (color !== lastColor) {
          ctx.fillStyle = color;
          lastColor = color;
        }
        const x = offX + (i + 0.5) * cellW;
        ctx.fillText(ch, x, y);
        if (twin) twins.push(ch, x, color);
      }
      if (!twins.length) continue;
      ctx.globalAlpha = 0.36 * (1 - over / deep);
      for (let k = 0; k < twins.length; k += 3) {
        ctx.fillStyle = twins[k + 2];
        ctx.fillText(twins[k], twins[k + 1], glass + over);
      }
      twins.length = 0;
      ctx.globalAlpha = 1;
      lastColor = "";
    }
  }

  // Motion
  let model = null;
  let yaw = -0.4, pitch = 0;
  let spinStart = -1;
  let flipStart = -1;
  let pointer = null;
  let lastMove = -1e9;
  let last = 0;
  let acc = 0;

  // How far each flipper is raised off the keys, left and right (0 on the keys, 1 raised)
  const raise = [0, 0];

  const SPIN_MS = 1200;
  const FLIP_MS = 650;
  // The party: Tux goes to the middle of the screen and dances to a 126 bpm beat, while party.js runs the lights
  const PARTY_MS = 8000;
  const BEAT_MS = 476;
  // The way out overlaps the lights fading: he shrinks and walks home over the last 900 ms, and the party look
  // (light on dark) is dropped 400 ms before the end, while the screen is still half dark
  const LEAVE_MS = 900;
  const LOOK_END_MS = 400;
  let partyLeaving = false;
  let partyLook = false;
  // On the darkened screen he keeps to his own colours, only lighter: pale body, white belly, yellow beak and feet, and
  // a bright red balloon
  function partyColors(on) {
    if (!on) {
      canvas.style.removeProperty("--mascot-body");
      canvas.style.removeProperty("--mascot-white");
      canvas.style.removeProperty("--mascot-accent");
      canvas.style.removeProperty("--mascot-red");
      return;
    }
    canvas.style.setProperty("--mascot-body", "#a9aec4");
    canvas.style.setProperty("--mascot-white", "#ffffff");
    canvas.style.setProperty("--mascot-accent", "#ffd21f");
    canvas.style.setProperty("--mascot-red", "#ff3b5c");
  }
  let partyStart = -1;

  // After a while without any input he dozes off (head down, "zzz"), and wakes with a spin when you come back.
  // Late at night (midnight to 6 am, local time) he is sleepier
  const lateNight = () => new Date().getHours() < 6;
  const idleMs = () => (lateNight() ? 20000 : 45000);
  let lastActive = performance.now();
  let sleeping = false;

  function wake() {
    lastActive = performance.now();
    if (!sleeping) return;
    sleeping = false;
    if (!reduceMotion.matches) spin(performance.now());
    say(lateNight() ? tr("hm? tava cochilando... que horas são? o.O") : tr("opa, voltou amigao? o.O"), 2800);
  }

  // A greeting by time of day, once per visit
  const GREET_KEY = "mascot-greeted";
  function greet() {
    try {
      if (sessionStorage.getItem(GREET_KEY)) return;
      sessionStorage.setItem(GREET_KEY, "1");
    } catch (_) {}
    if (!chatty()) return;
    const h = new Date().getHours();
    const text = birthday(new Date()) ? tr("hoje é aniversário do coto! bora comemorar :D") :
      h < 6 ? tr("madrugada, hein? eu também não durmo :p") :
      h < 12 ? tr("bom dia! o café já tá passado?") :
      h < 18 ? tr("boa tarde! bora fuçar o site?") :
      tr("boa noite! fica à vontade :)");
    sayNext(text, 4000);
  }

  // The Spotify widget on the home page (script.js) reports what is playing: he bobs to the music and comments on new songs
  let music = null;
  window.addEventListener("spotify:update", (e) => {
    const d = e.detail || {};
    const key = d.playing ? d.artist + " - " + d.title : "";
    const isNew = key && (!music || music.key !== key);
    music = key ? { key } : null;
    const wasListening = listening();
    try {
      if (key) sessionStorage.setItem(MUSIC_KEY, String(Date.now()));
      else sessionStorage.removeItem(MUSIC_KEY);
    } catch (_) {}
    if (baseModel && wasListening !== !!key) model = dressed();
    if (!isNew || sleeping || partyStart >= 0 || !chatty()) return;
    const title = d.title.length > 22 ? d.title.slice(0, 21).trimEnd() + "..." : d.title;
    sayNext(tr("ouvindo {title}? boa escolha :)", { title: title.toLowerCase() }), 4000);
  });

  // Capture phase, so keys typed in the terminal (which stops them) still count
  for (const type of ["pointermove", "pointerdown", "keydown", "wheel", "scroll", "touchstart"]) {
    window.addEventListener(type, wake, { passive: true, capture: true });
  }
  document.addEventListener("visibilitychange", wake);

  if (isPost && !document.body.matches(".page-now, .page-uses, .page-colophon")) {
    const said = { half: false, end: false };
    window.addEventListener(
      "scroll",
      () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (max < window.innerHeight * 2) return;
        const p = window.scrollY / max;
        if (!said.half && p >= 0.5) {
          said.half = true;
          say(tr("metade do post, segura aí :)"));
        } else if (!said.end && p >= 0.985) {
          said.end = true;
          say(tr("acabou! bora pro próximo?"));
        }
      },
      { passive: true }
    );
    document.addEventListener("click", (e) => {
      if (e.target.closest && e.target.closest(".copy-btn")) say(tr("copiou! confere antes de rodar ;)"), 3500);
    });
  }

  // Konami code easter egg (also reachable with a "mascot:party" event)
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let konamiAt = 0;

  function confetti() {
    if (!pos) return;
    const style = getComputedStyle(box);
    const palette = [style.color, style.getPropertyValue("--mascot-accent").trim(), style.getPropertyValue("--mascot-white").trim()].filter(Boolean);
    // From the middle of the screen when he is away from it
    const ox = gone ? vw / 2 : seen.x + W / 2;
    const oy = gone ? vh / 2 : seen.y + H * 0.35;
    for (let i = 0; i < 36; i++) {
      const dot = document.createElement("i");
      dot.className = "mascot-confetti";
      dot.style.background = palette[i % palette.length];
      dot.style.left = ox + "px";
      dot.style.top = oy + "px";
      document.body.appendChild(dot);
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const speed = 160 + Math.random() * 260;
      const dx = Math.cos(angle) * speed;
      const dy = Math.sin(angle) * speed;
      dot.animate(
        [
          { transform: "translate(0, 0)", opacity: 1 },
          { transform: `translate(${dx * 0.6}px, ${dy * 0.6}px)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy + 380}px)`, opacity: 0 },
        ],
        { duration: 1300 + Math.random() * 600, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)", delay: Math.random() * 120 }
      ).onfinish = () => dot.remove();
    }
  }

  function growTux() {
    const oldW = W;
    const oldH = H;
    boosted = true;
    measure();
    pos.x -= (W - oldW) / 2;
    pos.y -= (H - oldH) / 2;
    box.style.scale = String(oldW / W);
    const anim = box.animate([{ scale: oldW / W }, { scale: 1 }], { duration: 900, easing: "cubic-bezier(0.2, 0.9, 0.3, 1.15)", fill: "both" });
    anim.onfinish = () => {
      anim.cancel();
      box.style.scale = "";
    };
  }

  function shrinkTux() {
    box.style.scale = "1";
    const anim = box.animate([{ scale: 1 }, { scale: baseW / W }], { duration: LEAVE_MS, easing: "ease-in-out", fill: "forwards" });
    anim.onfinish = () => {
      const oldW = W;
      const oldH = H;
      boosted = false;
      measure();
      pos.x += (oldW - W) / 2;
      pos.y += (oldH - H) / 2;
      anim.cancel();
      box.style.scale = "";
    };
  }

  function party() {
    if (reduceMotion.matches || partyStart >= 0 || !pos || box.hidden) return;
    partyStart = performance.now();
    partyLeaving = false;
    partyLook = true;
    partyColors(true);
    lastActive = partyStart;
    if (baseModel) model = dressed();
    sleeping = false;
    if (docked) hush();
    if (toy && errand) toy.hide(true);
    errand = 0;
    dock(false);
    confetti();
    growTux();
    window.dispatchEvent(new CustomEvent("party:start", { detail: { ms: PARTY_MS } }));
  }

  window.addEventListener("mascot:party", party);

  // Esc or the "sair" button: jump to the start of the way out, so he shrinks back right away
  window.addEventListener("party:stop", () => {
    if (partyStart >= 0 && !partyLeaving) partyStart = Math.min(partyStart, performance.now() - (PARTY_MS - LEAVE_MS));
  });
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.body.classList.contains("modal-open")) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konamiAt = key === KONAMI[konamiAt] ? konamiAt + 1 : key === KONAMI[0] ? 1 : 0;
    if (konamiAt === KONAMI.length) {
      konamiAt = 0;
      party();
    }
  });

  function spin(now) {
    if (spinStart < 0 || now - spinStart > SPIN_MS) spinStart = now;
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      lastMove = performance.now();
    },
    { passive: true }
  );

  // The spin plays first, then the terminal pops out of him (terminal.js listens for this event)
  let toggleTimer = 0;
  let toggleFired = false;
  function openTerminal() {
    clearTimeout(toggleTimer);
    toggleFired = false;
    toggleTimer = setTimeout(() => {
      toggleTimer = 0;
      toggleFired = true;
      window.dispatchEvent(new Event("terminal:toggle"));
    }, reduceMotion.matches ? 0 : 350);
  }

  // Back to his own spot after a drag (double click, or "tux reset" in the terminal). Returns whether he had been moved
  function resetPerch() {
    const moved = !!perch;
    perch = null;
    try {
      sessionStorage.removeItem(PERCH_KEY);
    } catch (_) {}
    if (moved && canDrag()) say(tr("de volta pro meu cantinho :)"), 2500);
    return moved;
  }

  window.addEventListener("mascot:reset", (e) => {
    const moved = resetPerch();
    if (e.detail) e.detail.moved = moved;
  });

  // Drag him anywhere: a press that moves a few pixels picks him up, a plain press still opens the terminal
  hit.addEventListener("pointerdown", (e) => {
    justDragged = false;
    // A second finger is ignored while one is already dragging
    if (drag || !pos || partyStart >= 0 || !canDrag() || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag = { touch: e.pointerType !== "mouse", id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, x: pos.x, y: pos.y, since: performance.now(), moved: false };
    try {
      hit.setPointerCapture(e.pointerId);
    } catch (_) {}
  });

  hit.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx;
    const dy = e.clientY - drag.sy;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < (drag.touch ? DRAG_PX.touch : DRAG_PX.mouse)) return;
      // A quick push up with the finger is meant for the page
      if (drag.touch && isHome && -dy > Math.abs(dx) && performance.now() - drag.since < 160) {
        drag = null;
        return pass(true);
      }
      drag.moved = true;
      box.classList.add("is-dragging");
    }
    drag.x = clamp(drag.ox + dx, 0, Math.max(0, vw - W));
    drag.y = clamp(drag.oy + dy, 0, Math.max(0, vh - H));
  });

  function endDrag() {
    if (!drag) return;
    if (drag.moved) {
      justDragged = true;
      perch = { fx: drag.x / Math.max(1, vw - W), fy: drag.y / Math.max(1, vh - H) };
      try {
        sessionStorage.setItem(PERCH_KEY, JSON.stringify(perch));
      } catch (_) {}
    }
    drag = null;
    box.classList.remove("is-dragging");
  }
  const release = (e) => {
    if (drag && e.pointerId === drag.id) endDrag();
  };
  hit.addEventListener("pointerup", release);
  hit.addEventListener("pointercancel", release);
  hit.addEventListener("lostpointercapture", release);
  // Switching apps or tabs mid-drag must not leave him stuck to a finger that is gone
  window.addEventListener("blur", endDrag);
  document.addEventListener("visibilitychange", () => document.hidden && endDrag());

  // A tap that went through him is still his, unless it landed on something of the page
  window.addEventListener(
    "click",
    (e) => {
      if (hit.style.pointerEvents !== "none" || gone || !e.isTrusted || !spotParent.contains(e.target) || e.target.closest("a, button, input, textarea")) return;
      const r = hit.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      e.stopPropagation();
      hit.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: e.detail }));
    },
    true
  );

  hit.addEventListener("click", (e) => {
    e.stopPropagation();
    if (justDragged) {
      justDragged = false;
      return;
    }
    // A double click puts him back and leaves the terminal as it was: the first click's toggle is cancelled, or undone if it already ran
    if (partyStart >= 0) return;
    if (e.detail === 2) {
      if (toggleTimer) {
        clearTimeout(toggleTimer);
        toggleTimer = 0;
      } else if (toggleFired) {
        window.dispatchEvent(new Event("terminal:toggle"));
      }
      toggleFired = false;
      resetPerch();
      return;
    }
    // Keyboard presses are handled on keydown, and a third click of a burst is ignored
    if (e.detail === 1) {
      if (!reduceMotion.matches) spin(performance.now());
      openTerminal();
    }
  });
  hit.addEventListener("keydown", (e) => {
    if (partyStart >= 0) return;
    if (e.key === "Enter" || e.key === " ") {
      // The page also uses these keys to leave the hero
      e.preventDefault();
      e.stopPropagation();
      if (!reduceMotion.matches) spin(performance.now());
      openTerminal();
    }
  });

  // A somersault when the theme changes, as the dither wave starts to sweep; on his belly he spins instead
  const themeToggle = document.getElementById("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener(
      "click",
      () => {
        if (reduceMotion.matches) return;
        if (lie > 0.5) spin(performance.now());
        else flipStart = performance.now() + 100;
      },
      true
    );
  }

  // Opening a post: let the bubble fade out first, then follow the link
  if (isIndex && bubble) {
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || leaving || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== "_self") return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith("/blog/") || url.pathname === location.pathname) return;
      if (!bubble.classList.contains("is-on")) return;
      e.preventDefault();
      leaving = true;
      setTimeout(() => (location.href = url.href), reduceMotion.matches ? 0 : 320);
    });
  }

  // Remember where he is, for the next page
  window.addEventListener("pagehide", () => {
    try {
      if (!pos || box.hidden || gone) sessionStorage.removeItem(STORE_KEY);
      else {
        // The last frame goes along, so the next page can show him at once while the model loads
        let img = "";
        try {
          if (model && onScreen) img = canvas.toDataURL("image/png");
        } catch (_) {}
        sessionStorage.setItem(STORE_KEY, JSON.stringify({ ...seen, yaw, pitch, img, t: Date.now() }));
      }
    } catch (_) {}
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(100, now - last);
    last = now;
    if (!pos) return;

    updatePosition(now, dt);
    if (!sleeping && onScreen && !document.hidden && now - lastActive > idleMs()) {
      sleeping = true;
      say("zzz...", 1e9);
    }
    updateBubble(now);

    if (!model || document.hidden || !onScreen) return;

    // 30 fps is plenty for ASCII, but not for his drop or his slide, and 4 fps when motion is reduced (only to follow theme changes)
    acc += dt;
    const step = reduceMotion.matches ? 250 : speed || Math.abs(lieSpeed) > 0.1 || (lie && Math.abs(heading) < 0.97) ? 15 : 33;
    if (acc < step) return;
    const catchUp = 1 - Math.pow(0.9, acc / 33);
    acc = 0;

    let lift = 0;
    let spinYaw = 0;
    let flipPitch = 0;
    let bob = 0;
    if (!reduceMotion.matches) {
      const t = now / 1000;
      // At his computer he is busy, so he sways less
      let targetYaw = atDesk ? 0.12 * Math.sin(t * 0.5) - 0.1 : 0.45 * Math.sin(t * 0.7) - 0.15;
      let targetPitch = 0.04 * Math.sin(t * 1.3);

      if (sleeping) {
        targetYaw = -0.15;
        targetPitch = 0.38 + 0.03 * Math.sin(t * 1.1);
      } else if (pointer && now - lastMove < 4000) {
        const rect = canvas.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cyy = rect.top + rect.height / 2;
        targetYaw = clamp(((pointer.x - cx) / (window.innerWidth / 2)) * 1.0, -1, 1);
        targetPitch = clamp(((pointer.y - cyy) / (window.innerHeight / 2)) * 0.3, -0.3, 0.3);
      }

      // He watches it go before he goes after it
      if (errand === 1) yaw += (1.1 - yaw) * catchUp;
      yaw += (targetYaw - yaw) * catchUp;
      pitch += (targetPitch - pitch) * catchUp;

      if (spinStart >= 0) {
        const p = (now - spinStart) / SPIN_MS;
        if (p >= 1) {
          spinStart = -1;
        } else {
          spinYaw = ease(p) * Math.PI * 2;
          lift = Math.max(lift, Math.sin(Math.PI * Math.min(1, p * 1.4)) * 0.3);
        }
      }

      if (partyStart >= 0) {
        const t = now - partyStart;
        if (!partyLeaving && t >= PARTY_MS - LEAVE_MS) {
          partyLeaving = true;
          shrinkTux();
        }
        if (partyLook && t >= PARTY_MS - LOOK_END_MS) {
          partyLook = false;
          partyColors(false);
        }
        if (t >= PARTY_MS) {
          partyStart = -1;
          partyLeaving = false;
          if (baseModel) model = dressed();
          say(tr("festinha boa slk"), 3500);
        } else {
          const k = clamp(t / 900, 0, 1) * clamp((PARTY_MS - t) / LEAVE_MS, 0, 1);
          const beat = t / BEAT_MS;
          lift = Math.max(lift, Math.abs(Math.sin(Math.PI * (beat % 1))) * 0.22 * k);
          spinYaw += Math.sin((beat * Math.PI) / 2) * 0.7 * k;
          const turn = beat % 8;
          if (turn >= 6 && beat > 2) spinYaw += ease((turn - 6) / 2) * Math.PI * 2;
          const roll = beat % 16;
          if (roll >= 10 && roll < 12 && beat > 2) flipPitch += ease((roll - 10) / 2) * Math.PI * 2;
        }
      }

      // He cannot keep still while it is in someone's hand
      if (toy && toy.held && !errand) lift = Math.max(lift, Math.abs(Math.sin((now / 300) * Math.PI)) * 0.09);

      // A small bob to the music, about 120 bpm
      if (music && !sleeping && partyStart < 0) lift = Math.max(lift, Math.abs(Math.sin((now / 500) * Math.PI)) * 0.06);

      // He types in bursts, each flipper tapping at its own pace with a small nod, and stops now and then to read the screen
      raise[0] = raise[1] = 0;
      if (atDesk && !sleeping && partyStart < 0 && hash(Math.floor(now / 1100), 0.5) > 0.35) {
        raise[0] = Math.max(0, Math.sin(now / 70));
        raise[1] = Math.max(0, Math.sin(now / 57 + 2));
        bob = Math.max(raise[0], raise[1]) * 0.03;
      }

      if (flipStart >= 0 && now >= flipStart) {
        const p = (now - flipStart) / FLIP_MS;
        if (p >= 1) {
          flipStart = -1;
        } else {
          flipPitch = ease(p) * Math.PI * 2;
          lift = Math.max(lift, Math.sin(Math.PI * p) * 0.4);
        }
      }
    } else {
      yaw = -0.35;
      pitch = 0;
      raise[0] = raise[1] = 0;
    }

    // On his belly he faces the way he slides, still glancing at the pointer; he hops into and out of it
    const down = clamp(lie, 0, 1);
    const turn = yaw + (heading * BELLY.yaw - yaw * 0.8) * down;
    const tilt = pitch + (BELLY.view - pitch * 0.75) * down;
    if (spinStart < 0) lift *= 1 - down;
    lift += Math.sin(Math.PI * down) * 0.2;
    // The line of the ice is under his feet, and his belly has to reach it
    if (docked) lift -= ((STAND - GROUND) / 0.3125) * down;
    // The desk is seen a little from above, so the keyboard under his flippers shows
    render(model, turn + spinYaw, tilt + flipPitch + (atDesk ? DESK.pitch : 0), lift, bob, raise, lie);
  }

  measure();
  window.addEventListener("resize", () => {
    measure();
    refitBubble();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      measureLine();
      refitBubble();
    });
  }
  if ("ResizeObserver" in window) {
    new ResizeObserver(layout).observe(canvas);
  } else {
    window.addEventListener("resize", layout);
  }

  // Coming from another page: show his last frame right away, in the same place, until the model is ready
  let snap = null;
  if (saved) {
    pos = { x: clamp(saved.x, -W, vw), y: clamp(saved.y, -H, vh + H) };
    if (typeof saved.yaw === "number") yaw = saved.yaw;
    if (typeof saved.pitch === "number") pitch = saved.pitch;
    if (typeof saved.img === "string" && saved.img.startsWith("data:image/png")) {
      snap = document.createElement("img");
      snap.className = "mascot";
      snap.alt = "";
      snap.setAttribute("aria-hidden", "true");
      snap.src = saved.img;
      box.insertBefore(snap, canvas);
      updatePosition(performance.now(), 16);
      box.hidden = false;
    }
  }

  let baseModel = null;
  // His model with today's skin, and a balloon while the party lasts
  const dressed = () => withSkin(baseModel, seasonSkin(), partyStart >= 0);
  // "tux skin" in the terminal previews a skin for the rest of the visit ("auto" goes back to the calendar)
  window.addEventListener("mascot:skin", (e) => {
    const want = e.detail && e.detail.skin;
    try {
      if (want === "auto") sessionStorage.removeItem(SKIN_KEY);
      else sessionStorage.setItem(SKIN_KEY, want || "none");
    } catch (_) {}
    if (baseModel) model = dressed();
    if (e.detail) e.detail.skin = seasonSkin();
  });

  loadModel()
    .then((m) => {
      baseModel = m;
      model = dressed();

      // Start where he was, or rise from below the screen
      if (!pos) pos = { x: targetFor().x, y: vh + 40 };

      layout();
      updatePosition(performance.now(), 16);
      if (snap) {
        // Draw the first real frame, then drop the picture
        acc = 1e9;
        requestAnimationFrame(() => requestAnimationFrame(() => snap.remove()));
      }
      box.hidden = false;

      // A hello spin when he first shows up
      if (!saved && !reduceMotion.matches) setTimeout(() => spin(performance.now()), 600);
      setTimeout(greet, saved ? 600 : 1600);
      if (atDesk) {
        setTimeout(() => {
          if (!sleeping && chatty()) sayNext(tr("anotando meu setup aqui, não repara a bagunça :p"), 4000);
        }, saved ? 1200 : 2800);
      }
    })
    .catch(() => box.remove());

  requestAnimationFrame(frame);
})();
