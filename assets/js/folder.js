// The projects beyond the featured ones are kept in a fabric folder: it tips open, their papers fan out and the list goes on
// below it. The control is still #projectsToggle, whose label, state and keyboard belong to script.js; this file moves it
// into the list, draws the folder beside it and follows its aria-expanded. Without WebGL 2 or folder.css, or if the drawing
// fails, the plain button stays where it was.
//
// makeFront()  the physics of the front: cloth on a sprung hinge, in CSS pixels
// makeStage()  WebGL 2: smooths that cloth, lights its weave and seams, and gives it a soft shadow
// The papers are plain elements between the two drawings, the back and the front, so their names are as sharp as any text
(function () {
  const list = document.getElementById("projectList");
  const toggle = document.getElementById("projectsToggle");
  const scroller = document.querySelector(".scroll-wrapper");
  if (!list || !toggle || toggle.hidden || !scroller || !window.WebGL2RenderingContext) return;
  // Without folder.css the rule that folds the list would take the button along
  if (!getComputedStyle(list).getPropertyValue("--folder-cloth")) return;
  const projects = [...list.children].filter((li) => !li.classList.contains("featured"));
  if (!projects.length) return;

  // Heights in CSS px, from the hinge at the bottom: the front, the back, and the tab that sticks out of the back. The width
  // comes from folder.css
  const FRONT = 74, BACK = 100, TAB = 11, TAB_W = 60;
  // Where it is seen from: how far, and how high above the hinge
  const EYE = 420, EYE_UP = 96;
  // How far the front leans when shut, when pointed at and when open, in radians
  const SHUT = 0.05, PEEK = 0.15, OPEN = 0.72;
  // Room around the folder for the front to tip and for its shadow
  const SIDE = 28, ABOVE = 9, BELOW = 20;
  const STEP = 1 / 240;

  // The front is a sheet of cloth sewn along the bottom. Each point is pulled to where a flat front would have it, the more
  // the closer to the hinge, and to where its neighbours are, so the mouth lags, flaps and settles
  function makeFront(W) {
    const COLS = Math.round(W / 11), ROWS = 7;
    const cell = W / COLS, row = FRONT / ROWS;
    const count = (COLS + 1) * (ROWS + 1);
    const p = new Float32Array(count * 3), v = new Float32Array(count * 3), goal = new Float32Array(count * 3);
    const hinge = { at: SHUT, speed: 0, aim: SHUT };
    // A finger resting on the cloth: how deep it sinks, and where, along and up the front
    const finger = { at: 0, speed: 0, aim: 0, x: 0, up: FRONT / 2, toX: 0, toUp: FRONT / 2 };
    // A hand that holds it: the point, and how far it takes it from where the hinge alone would
    let hand = null;

    function aim() {
      let y = 0, z = 0;
      for (let r = ROWS; r >= 0; r--) {
        const up = (ROWS - r) * row, high = up / FRONT;
        // It leaves the seam in a curve and not in a crease
        if (r < ROWS) {
          const lean = hinge.at * (1 - Math.exp(-(up - row / 2) / 8));
          y -= Math.cos(lean) * row;
          z += Math.sin(lean) * row;
        }
        for (let c = 0, i = r * (COLS + 1) * 3; c <= COLS; c++, i += 3) {
          const x = c * cell - W / 2, middle = 1 - (x / (W / 2)) ** 2;
          goal[i] = x;
          // Its mouth hangs a little, the papers fill it, and the seam does not give under the finger
          goal[i + 1] = y + 1.4 * middle * high * high;
          goal[i + 2] = z + 5 * middle * Math.sin(high * 2.4) - finger.at * Math.min(1, up / 16) * Math.exp(-((x - finger.x) ** 2 + (up - finger.up) ** 2) / 480);
        }
      }
    }

    const spring = (s, k, damping, dt) => {
      s.speed += ((s.aim - s.at) * k - s.speed * damping) * dt;
      s.at += s.speed * dt;
    };

    function step(dt) {
      spring(hinge, hand ? 900 : 190, hand ? 48 : 13, dt);
      spring(finger, 420, 26, dt);
      const follow = 1 - Math.exp(-dt / 0.045);
      finger.x += (finger.toX - finger.x) * follow;
      finger.up += (finger.toUp - finger.up) * follow;
      aim();
      const wide = COLS + 1;
      for (let r = 0; r < ROWS; r++) {
        const high = 1 - r / ROWS, stiff = 1500 - 1130 * high;
        for (let c = 0; c <= COLS; c++) {
          const i = (r * wide + c) * 3;
          // How much a hand has this point
          let held = 0;
          if (hand) held = Math.exp(-(((c - hand.c) * cell) ** 2 + ((r - hand.r) * row) ** 2) / 420);
          for (let k = 0; k < 3; k++) {
            const off = p[i + k] - goal[i + k];
            // Its neighbours' offsets; past the edges there is nobody, and so nothing pulls
            let around = 0;
            around += c ? p[i - 3 + k] - goal[i - 3 + k] : off;
            around += c < COLS ? p[i + 3 + k] - goal[i + 3 + k] : off;
            around += r ? p[i - wide * 3 + k] - goal[i - wide * 3 + k] : off;
            around += p[i + wide * 3 + k] - goal[i + wide * 3 + k];
            let push = -off * stiff + (around / 4 - off) * 9000 - v[i + k] * 13;
            if (held) push += (hand.by[k] - off) * 5200 * held - v[i + k] * 60 * held;
            v[i + k] += push * dt;
          }
        }
      }
      for (let i = 0; i < p.length; i++) p[i] += v[i] * dt;
    }

    // Puts everything where it is going
    function rest() {
      hinge.at = hinge.aim;
      finger.at = finger.aim;
      finger.x = finger.toX;
      finger.up = finger.toUp;
      hinge.speed = finger.speed = 0;
      aim();
      p.set(goal);
      v.fill(0);
    }

    // Whether it still moves enough to be seen
    function moves() {
      if (hand || Math.abs(hinge.speed) > 0.01 || Math.abs(hinge.aim - hinge.at) > 0.002) return true;
      if (Math.abs(finger.speed) > 0.6 || Math.abs(finger.aim - finger.at) > 0.06) return true;
      if (finger.at > 0.3 && Math.hypot(finger.toX - finger.x, finger.toUp - finger.up) > 0.4) return true;
      for (let i = 0; i < v.length; i++) if (Math.abs(v[i]) > 0.8 || Math.abs(p[i] - goal[i]) > 0.08) return true;
      return false;
    }

    // Where a point of the front is on the drawing, "up" px along it: how high, and how much bigger the lean makes it
    function project(up, lean) {
      const y = EYE_UP - up * Math.cos(lean), near = 1 / (1 - (up * Math.sin(lean)) / EYE);
      return { up: EYE_UP - y * near, near };
    }

    // The lean that takes that point to a height on the drawing
    function leanFor(up, height) {
      let low = 0, high = 1.15;
      for (let i = 0; i < 14; i++) {
        const mid = (low + high) / 2;
        if (project(up, mid).up > height) low = mid;
        else high = mid;
      }
      return low;
    }

    rest();
    return {
      p, COLS, ROWS, hinge, finger, step, rest, moves, project, leanFor,
      grab(x, up) {
        hand = { c: ((x + W / 2) / W) * COLS, r: ROWS - (up / FRONT) * ROWS, by: [0, 0, 0] };
        return hand;
      },
      letGo: () => (hand = null),
    };
  }

  // Always the same cloth: numbers that look random, from a seed
  function dice(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The painted sheet has the front on top and the back under it
  const BACK_Y = FRONT + 6, SHEET_H = BACK_Y + TAB + BACK;

  // Paints the cloth: how high each thread stands (red), the seams (green) and how light each thread is (blue)
  function paintSheet(W, scale) {
    const canvas = document.createElement("canvas");
    const w = (canvas.width = Math.ceil(W * scale)), h = (canvas.height = Math.ceil(SHEET_H * scale));
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(w, h), data = image.data;
    const thread = Math.max(2, Math.round(1.55 * scale));
    const roll = dice(7);
    // Threads are spun unevenly: each one gets lighter and darker along its length
    const KNOTS = 14;
    const spin = (threads) => Float32Array.from({ length: threads * (KNOTS + 1) }, () => (roll() + roll() - 1) * 0.5);
    const across = Math.ceil(w / thread), down = Math.ceil(h / thread);
    const warp = spin(across), weft = spin(down);
    const tone = (knots, which, t) => {
      const k = t * KNOTS, i = Math.min(KNOTS - 1, k | 0), at = which * (KNOTS + 1) + i;
      return knots[at] + (knots[at + 1] - knots[at]) * (k - i);
    };
    const ridge = Float32Array.from({ length: thread }, (_, i) => Math.sin(((i + 0.5) / thread) * Math.PI));
    for (let y = 0, at = 0; y < h; y++) {
      const j = (y / thread) | 0, ry = ridge[y % thread];
      for (let x = 0; x < w; x++, at += 4) {
        const i = (x / thread) | 0, rx = ridge[x % thread];
        const over = (i + j) & 1;
        const shade = over ? tone(weft, j, x / w) : tone(warp, i, y / h);
        data[at] = 40 + 105 * (over ? ry * (0.55 + 0.45 * rx) : rx * (0.55 + 0.45 * ry)) + shade * 26;
        data[at + 2] = 128 + shade * 160;
        data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);

    ctx.scale(scale, scale);
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgb(70 255 0)";
    ctx.lineCap = "round";
    const sew = (width, dash, draw) => {
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      draw();
      ctx.stroke();
    };
    const IN = 4.6, R = 4;
    // The front: round it, and twice along the mouth, which takes the wear
    sew(1.15, [3.6, 2.9], () => {
      ctx.moveTo(IN, IN);
      ctx.lineTo(W - IN, IN);
      ctx.moveTo(IN + 1, IN + 4.2);
      ctx.lineTo(W - IN - 1, IN + 4.2);
      ctx.moveTo(IN, IN + 4.2);
      ctx.lineTo(IN, FRONT - IN - R);
      ctx.arcTo(IN, FRONT - IN, IN + R, FRONT - IN, R);
      ctx.lineTo(W - IN - R, FRONT - IN);
      ctx.arcTo(W - IN, FRONT - IN, W - IN, FRONT - IN - R, R);
      ctx.lineTo(W - IN, IN + 4.2);
    });
    // The back, tab included
    sew(1.15, [3.6, 2.9], () => {
      const top = BACK_Y + IN, low = BACK_Y + TAB + IN;
      ctx.moveTo(IN, SHEET_H - IN);
      ctx.lineTo(IN, top + R);
      ctx.arcTo(IN, top, IN + R, top, R);
      ctx.lineTo(TAB_W - 9, top);
      ctx.bezierCurveTo(TAB_W - 1, top, TAB_W - 1, low, TAB_W + 7, low);
      ctx.lineTo(W - IN - R, low);
      ctx.arcTo(W - IN, low, W - IN, low + R, R);
      ctx.lineTo(W - IN, SHEET_H - IN);
    });
    return canvas;
  }

  const VERTEX = `
    layout(location = 0) in vec3 pos;
    layout(location = 1) in vec3 nor;
    layout(location = 2) in vec2 at;
    uniform vec4 view;
    uniform vec2 fall;
    out vec2 vAt;
    out vec3 vNor, vPos;
    void main() {
      vec3 p = pos;
      vAt = at;
      vNor = nor;
      vPos = p;
      // A shadow falls further away the closer the cloth comes
      if (fall.y > 0.) p = vec3(p.xy + fall + max(p.z, 0.) * vec2(.05, .16), 0.);
      float far = 1. - p.z / ${EYE}.;
      vec2 eye = vec2(0., -${EYE_UP}.);
      vec2 s = ((view.xy + eye) * far + p.xy - eye) / view.zw * 2. - far;
      gl_Position = vec4(s.x, -s.y, 0., far);
    }`;

  // The outline: a rounded sheet, and a tab that joins it in a curve (the back) or a ribbon over its edge (the front)
  const EDGE = `
    uniform vec4 rect, tab;
    uniform vec3 corner;
    float box(vec2 at, vec4 r, float round) {
      vec2 q = abs(at - r.xy) - r.zw + round;
      return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - round;
    }
    float edge(vec2 at) {
      float a = box(at, rect, corner.x), b = box(at, tab, corner.y);
      float k = max(corner.z * smoothstep(tab.x + tab.z - 26., tab.x + tab.z - 8., at.x), .01);
      float h = max(k - abs(a - b), 0.) / k;
      return min(a, b) - h * h * k * .25;
    }`;

  const SHADOW = `
    in vec2 vAt;
    in vec3 vPos;
    uniform float shadow;
    out vec4 color;
    ${EDGE}
    void main() {
      float far = max(vPos.z, 0.) / 50.;
      float a = 1. - smoothstep(-5. - far * 5., 9. + far * 5., edge(vAt));
      color = vec4(0., 0., 0., a * a * shadow / (1. + far * .6));
    }`;

  // Tones: cloth, seam and ribbon. "look": how much folds darken it, how much they shine, the depth of the weave and how
  // uneven its threads are. "deep": how dark the back gets towards the pocket
  const CLOTH = `
    in vec2 vAt;
    in vec3 vNor, vPos;
    uniform sampler2D sheet;
    uniform vec2 size, origin;
    uniform vec3 before[3], tones[3];
    uniform float dye, deep, ribbon;
    uniform vec4 look;
    out vec4 color;
    ${EDGE}
    vec3 tone(int i, float k) { return mix(before[i], tones[i], k); }
    void main() {
      float d = edge(vAt);
      float a = clamp(.5 - d / max(fwidth(d), 1e-4), 0., 1.);
      if (a < .01) discard;

      vec2 uv = (vAt + origin) / size;
      vec3 s = texture(sheet, uv, -.5).rgb;
      // A new theme dyes it from the corner the wave comes from
      float k = smoothstep(0., .35, dye * 1.35 - dot(vec2(1. - vAt.x / (rect.z * 2.), vAt.y / 110.), vec2(.5, .5)));
      float r = box(vAt, tab, corner.y);
      float band = ribbon * clamp(.5 - r / max(fwidth(r), 1e-4), 0., 1.);
      vec3 c = tone(0, k) * (1. + (s.b - .5) * look.w);
      c = mix(c, tone(1, k), s.g);
      // The ribbon is woven across, sewn down near its end, and casts a little shadow of its own
      c *= 1. - ribbon * .3 * exp(-max(r, 0.) / 1.8);
      float ribs = sin(vAt.y * 2.9), sewn = smoothstep(.9, .2, abs(vAt.y - tab.y - tab.w + 2.6)) * step(abs(vAt.x - tab.x), tab.z - 1.8);
      c = mix(c, mix(tone(2, k) * (1. + .07 * ribs), tone(1, k), sewn * .55), band);

      vec3 n = normalize(vNor), light = normalize(vec3(-.42, -.6, .68));
      // The edge is hemmed, so it turns away
      vec2 away = vec2(dFdx(d), -dFdy(d));
      n = normalize(n + vec3(away / max(length(away), 1e-4), 0.) * smoothstep(-2.6, 0., d) * .5);
      float folds = dot(n, light) - light.z;
      // Weave and stitches stand out of the surface
      vec3 sx = dFdx(vPos), sy = dFdy(vPos);
      vec3 rx = cross(sy, n), ry = cross(n, sx);
      float det = dot(sx, rx);
      float hx = texture(sheet, uv + dFdx(uv), -.5).r - s.r, hy = texture(sheet, uv + dFdy(uv), -.5).r - s.r;
      n = normalize(abs(det) * n - sign(det) * (hx * rx + hy * ry) * look.z * (1. - band));
      float grain = dot(n, light) - light.z - folds;

      c *= 1. + ((folds < 0. ? folds / (1. - folds * .7) : 0.) + grain) * look.x;
      c += max(folds + grain, 0.) * mix(look.y, .2, s.g);
      c *= 1. - deep * smoothstep(4., 44., vAt.y);
      color = vec4(clamp(c, 0., 1.) * a, a);
    }`;

  // Soft folds the front keeps even at rest: how much its surface tilts at a point
  function creases(W) {
    const height = (x, y) => {
      const u = (x - W / 2) / (W / 2), t = y / FRONT;
      // The weight of the papers gathers it above the bottom corners
      const corner = (side) => Math.exp(-(((x - W / 2) * side - W * 0.36 + (t - 0.7) * 26) ** 2) / 130) * Math.exp(-((t - 0.78) ** 2) / 0.05);
      return 1.5 * corner(1) + 1.1 * corner(-1) + 0.9 * Math.exp(-((t - 0.52 + 0.1 * u) ** 2) / 0.008) * (0.6 - 0.4 * u);
    };
    return (x, y) => [(height(x + 1, y) - height(x - 1, y)) / 2, (height(x, y + 1) - height(x, y - 1)) / 2];
  }

  // Draws the front on its canvas, and the back on "under", which only has the picture copied to it. It is made in steps:
  // at each "yield" the page may see to something else, unless there is a hurry
  function* makeStage(canvas, under, W, front, ratio, hurry) {
    const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
    if (!gl) throw new Error("no WebGL 2");
    // What is made on the GPU, to be freed when another size asks for another folder
    const made = [];
    const keep = (what) => {
      const id = gl["create" + what]();
      made.push(() => gl["delete" + what](id));
      return id;
    };
    // Asking for a shader, or for a picture, before the GPU has it ready would hold up everything
    function* until(ready) {
      for (let i = 0; !hurry && i < 120 && !ready(); i++) yield;
    }
    const program = (fragment) => {
      const id = keep("Program");
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, "#version 300 es\nprecision highp float;\n" + source);
        gl.compileShader(shader);
        gl.attachShader(id, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(id);
      return id;
    };
    const places = (id) => {
      if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(id) || "no shader");
      const at = {};
      for (let i = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
        const { name } = gl.getActiveUniform(id, i);
        at[name.replace("[0]", "")] = gl.getUniformLocation(id, name);
      }
      return { id, at };
    };
    const programs = [CLOTH, SHADOW].map(program);
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    yield* until(() => !parallel || programs.every((id) => gl.getProgramParameter(id, parallel.COMPLETION_STATUS_KHR)));
    yield;
    const [cloth, shade] = programs.map(places);

    // A piece of cloth from a grid of control points, get(c, r, axis): a cubic B-spline surface cut finer, so folds come out
    // smooth, that goes on in a straight line for "beyond" cells around it. where(c, r) is a point's place on the piece
    function piece(nc, nr, fine, beyond, where, get, crease) {
      const pad = beyond + 1, gw = nc + pad * 2, gh = nr + pad * 2;
      const cuts = (n) => {
        const total = (n - 1 + beyond * 2) * fine + 1;
        const start = new Uint16Array(total), weight = new Float32Array(total * 4);
        for (let s = 0; s < total; s++) {
          const i = Math.min(Math.floor(s / fine), n - 2 + beyond * 2), t = s / fine - i;
          start[s] = i;
          weight.set([(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], s * 4);
        }
        return { total, start, weight };
      };
      const X = cuts(nc), Y = cuts(nr);
      const grid = new Float32Array(gw * gh * 3), half = new Float32Array(X.total * gh * 3);
      const mesh = new Float32Array(X.total * Y.total * 6);

      function surface(get, axes) {
        for (let r = 0; r < nr; r++) {
          for (let c = 0; c < nc; c++) for (let k = 0; k < axes; k++) grid[((r + pad) * gw + c + pad) * 3 + k] = get(c, r, k);
        }
        const extend = (at, near, next) => {
          for (let k = 0; k < axes; k++) grid[at + k] = grid[near + k] * 2 - grid[next + k];
        };
        for (let r = pad; r < pad + nr; r++) {
          for (let e = 1; e <= pad; e++) {
            const l = (r * gw + pad - e) * 3, g = (r * gw + pad + nc - 1 + e) * 3;
            extend(l, l + 3, l + 6);
            extend(g, g - 3, g - 6);
          }
        }
        for (let e = 1; e <= pad; e++) {
          for (let c = 0; c < gw; c++) {
            const t = ((pad - e) * gw + c) * 3, b = ((pad + nr - 1 + e) * gw + c) * 3, row = gw * 3;
            extend(t, t + row, t + row * 2);
            extend(b, b - row, b - row * 2);
          }
        }
        for (let r = 0; r < gh; r++) {
          for (let s = 0; s < X.total; s++) {
            const from = (r * gw + X.start[s]) * 3, w = s * 4, to = (r * X.total + s) * 3;
            for (let k = 0; k < axes; k++) {
              half[to + k] = grid[from + k] * X.weight[w] + grid[from + 3 + k] * X.weight[w + 1] + grid[from + 6 + k] * X.weight[w + 2] + grid[from + 9 + k] * X.weight[w + 3];
            }
          }
        }
        const row = X.total * 3;
        for (let j = 0, to = 0; j < Y.total; j++) {
          const w = j * 4;
          for (let s = 0; s < X.total; s++, to += 6) {
            const from = Y.start[j] * row + s * 3;
            for (let k = 0; k < axes; k++) {
              mesh[to + k] = half[from + k] * Y.weight[w] + half[from + row + k] * Y.weight[w + 1] + half[from + row * 2 + k] * Y.weight[w + 2] + half[from + row * 3 + k] * Y.weight[w + 3];
            }
          }
        }
      }

      // Where each vertex is on the piece, and the creases there: these never change
      surface((c, r, k) => where(c, r)[k], 2);
      const spots = new Float32Array(X.total * Y.total * 2), tilt = new Float32Array(spots.length);
      for (let i = 0; i < spots.length; i += 2) {
        spots[i] = mesh[i * 3];
        spots[i + 1] = mesh[i * 3 + 1];
        if (crease) tilt.set(crease(spots[i], spots[i + 1]), i);
      }

      const vao = keep("VertexArray");
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, keep("Buffer"));
      gl.bufferData(gl.ARRAY_BUFFER, spots, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
      const live = keep("Buffer");
      gl.bindBuffer(gl.ARRAY_BUFFER, live);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      const index = [];
      for (let j = 0; j < Y.total - 1; j++) {
        for (let s = 0; s < X.total - 1; s++) {
          const i = j * X.total + s;
          index.push(i, i + X.total, i + 1, i + 1, i + X.total, i + X.total + 1);
        }
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, keep("Buffer"));
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from(index), gl.STATIC_DRAW);
      gl.bindVertexArray(null);

      return {
        update() {
          surface(get, 3);
          // Normals from the neighbours, tilted by the creases
          const stride = X.total * 6;
          for (let j = 0, i = 0; j < Y.total; j++) {
            const up = j ? -stride : 0, down = j < Y.total - 1 ? stride : 0;
            for (let s = 0; s < X.total; s++, i += 6) {
              const l = s ? -6 : 0, g = s < X.total - 1 ? 6 : 0;
              let ux = mesh[i + g] - mesh[i + l], uy = mesh[i + g + 1] - mesh[i + l + 1], uz = mesh[i + g + 2] - mesh[i + l + 2];
              let dx = mesh[i + down] - mesh[i + up], dy = mesh[i + down + 1] - mesh[i + up + 1], dz = mesh[i + down + 2] - mesh[i + up + 2];
              const lu = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1), ld = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1);
              ux *= lu; uy *= lu; uz *= lu;
              dx *= ld; dy *= ld; dz *= ld;
              const a = tilt[i / 3], b = tilt[i / 3 + 1];
              const nx = uy * dz - uz * dy - ux * a - dx * b, ny = uz * dx - ux * dz - uy * a - dy * b, nz = ux * dy - uy * dx - uz * a - dz * b;
              const ln = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
              mesh[i + 3] = nx * ln; mesh[i + 4] = ny * ln; mesh[i + 5] = nz * ln;
            }
          }
          gl.bindBuffer(gl.ARRAY_BUFFER, live);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh);
        },
        draw() {
          gl.bindVertexArray(vao);
          gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
        },
      };
    }

    const { COLS, ROWS, p } = front;
    const ahead = piece(
      COLS + 1, ROWS + 1, 3, 2,
      (c, r) => [(c / COLS) * W, (r / ROWS) * FRONT],
      (c, r, k) => p[(r * (COLS + 1) + c) * 3 + k],
      creases(W)
    );
    const tall = TAB + BACK;
    const behind = piece(2, 2, 1, 1, (c, r) => [c * W, r * tall], (c, r, k) => [(c - 0.5) * W, (r - 1) * tall, 0][k]);
    behind.update();
    const shapes = {
      ahead: { rect: [W / 2, FRONT / 2, W / 2, FRONT / 2], tab: [W - 30, 0.6, 6.5, 8], corner: [8, 1.2, 0], origin: [0, 0], fall: [1, 2.5], ribbon: 1, deep: 0 },
      behind: { rect: [W / 2, TAB + BACK / 2, W / 2, BACK / 2], tab: [TAB_W / 2, TAB + 10, TAB_W / 2, TAB + 10], corner: [8, 7, 13], origin: [0, BACK_Y], fall: [1, 4], ribbon: 0, deep: 0.42 },
    };

    gl.bindTexture(gl.TEXTURE_2D, keep("Texture"));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    yield;
    const view = [SIDE + W / 2, ABOVE + tall, W + SIDE * 2, ABOVE + tall + BELOW];
    canvas.width = under.width = Math.round(view[2] * ratio);
    canvas.height = under.height = Math.round(view[3] * ratio);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintSheet(W, Math.min(4, Math.max(2, ratio * 2))));
    gl.generateMipmap(gl.TEXTURE_2D);
    yield;

    function picture(what, shape, cloths, from, to, dye) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const { id, at } of [shade, cloth]) {
        gl.useProgram(id);
        gl.uniform4fv(at.view, view);
        gl.uniform4fv(at.rect, shape.rect);
        gl.uniform4fv(at.tab, shape.tab);
        gl.uniform3fv(at.corner, shape.corner);
        if (id === shade.id) {
          gl.uniform2fv(at.fall, shape.fall);
          gl.uniform1f(at.shadow, from.shadow + (to.shadow - from.shadow) * dye);
        } else {
          gl.uniform2f(at.fall, 0, 0);
          gl.uniform2f(at.size, W, SHEET_H);
          gl.uniform2fv(at.origin, shape.origin);
          gl.uniform3fv(at.before, from[cloths]);
          gl.uniform3fv(at.tones, to[cloths]);
          gl.uniform4fv(at.look, from.look.map((v, i) => v + (to.look[i] - v) * dye));
          gl.uniform1f(at.dye, dye);
          gl.uniform1f(at.deep, shape.deep);
          gl.uniform1f(at.ribbon, shape.ribbon);
        }
        what.draw();
      }
    }

    // Colours before and after a change of theme, and how far it has gone. The back only changes with them
    function draw(from, to, dye, back) {
      if (back) {
        picture(behind, shapes.behind, "back", from, to, dye);
        const ctx = under.getContext("2d");
        ctx.clearRect(0, 0, under.width, under.height);
        ctx.drawImage(canvas, 0, 0);
      }
      ahead.update();
      picture(ahead, shapes.ahead, "front", from, to, dye);
    }

    // The first picture is the slow one, so the back is only copied once the GPU has got through it
    draw(from, to, 1, false);
    const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    yield* until(() => gl.getSyncParameter(done, gl.SYNC_STATUS) === gl.SIGNALED);
    gl.deleteSync(done);
    return { draw, free: () => made.forEach((drop) => drop()) };
  }

  // The page. The button goes into the list, after the featured projects: closed, that is still its end, and open, the
  // folder stays under the pointer while the others come out below it
  const create = (tag, name, ...children) => {
    const el = document.createElement(tag);
    if (name) el.className = name;
    el.append(...children);
    return el;
  };
  const text = (li, selector) => {
    const el = li.querySelector(selector);
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  };
  const papers = projects.slice(0, 5).map((li, i, all) => {
    const el = create("span", "folder-paper", create("b", "", text(li, ".name")), create("small", "", text(li, ".desc")));
    // 0 is the one in front, the last of the list
    const behind = all.length - 1 - i;
    el.style.setProperty("--behind", behind);
    const axis = () => ({ at: 0, speed: 0, aim: 0 });
    return { el, li, behind, x: axis(), top: axis(), turn: axis(), due: 0 };
  });
  const under = create("canvas", "folder-back"), canvas = create("canvas", "folder-front");
  const art = create("span", "folder-art", under, create("span", "folder-papers", ...papers.map((paper) => paper.el)), canvas);
  art.setAttribute("aria-hidden", "true");
  const folder = create("li", "folder static");
  folder.setAttribute("role", "none");
  projects[0].before(folder);
  folder.append(toggle, art);

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let W = 0, ratio = 0, front = null, stage = null;
  // The pointer or the keyboard is on it; the paper under the pointer; the hand that pulls the front
  let near = false, lifted = null, pull = null;
  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";

  // Where everything goes from here
  function pose() {
    const open = isOpen(), many = papers.length;
    folder.classList.toggle("is-open", open);
    if (!front) return;
    front.hinge.aim = pull ? pull.lean : open ? OPEN - (near && !lifted ? 0.05 : 0) : near ? PEEK : SHUT;
    const lip = front.project(FRONT, OPEN).up;
    for (const paper of papers) {
      const { behind } = paper;
      // From the one in front, leaning to the left, to the one at the back, leaning to the right
      const fan = many > 1 ? (behind / (many - 1)) * 2 - 1 : 0;
      if (open) {
        // Those behind the one that is picked go up with it, or it would cover their names
        paper.top.aim = lip + 40 + behind * 18.5 + (lifted && behind >= lifted.behind ? 6 : 0);
        paper.turn.aim = fan * 5;
        paper.x.aim = fan * 5;
      } else {
        paper.top.aim = FRONT + 17.5 + behind * 2.5 + (near ? 5 + behind * 2.2 : 0);
        paper.turn.aim = near ? fan * 1.8 : [0, 0.5, -0.4, 0.3, -0.3][behind];
        paper.x.aim = near ? fan * 1.5 : [0, 0.8, -0.8, 0.5, 0][behind];
      }
    }
  }

  function place() {
    for (const { el, x, top, turn } of papers) el.style.transform = `translate(${x.at.toFixed(2)}px, ${(-top.at).toFixed(2)}px) rotate(${turn.at.toFixed(3)}deg)`;
  }

  // The theme wave sets data-theme on what it reaches, and on the root at the end. It comes from the right, so it gets to the
  // button first; that is when the dye starts to spread over the folder
  let from = null, to = null, dye = 1;
  const probe = document.createElement("canvas").getContext("2d");
  function readTones() {
    const style = getComputedStyle(toggle.hasAttribute("data-theme") ? toggle : folder);
    const value = (name) => style.getPropertyValue(name).trim();
    // Canvas turns any way of writing a colour into #rrggbb
    const rgb = (name) => {
      probe.fillStyle = value(name);
      const n = parseInt(probe.fillStyle.slice(1), 16);
      return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    };
    const seam = rgb("--folder-seam"), ribbon = rgb("--folder-ribbon");
    return {
      key: ["--folder-cloth", "--folder-ribbon"].map(value).join(),
      front: [rgb("--folder-cloth"), seam, ribbon].flat(),
      back: [rgb("--folder-inside"), seam, ribbon].flat(),
      paper: rgb("--folder-paper"),
      look: value("--folder-look").split(/\s+/).map(Number),
      shadow: Number(value("--folder-shadow")),
    };
  }

  function recolor() {
    const tones = readTones();
    if (to && tones.key === to.key) return;
    from = to || tones;
    to = tones;
    dye = from === to || calm.matches || !seen ? 1 : 0;
    if (dye < 1) return wake();
    dyePapers();
    if (stage) stage.draw(from, to, dye, true);
  }

  // The list and its column change theme on their own, before the wave is here, so the papers do not take their colour
  function dyePapers() {
    const rgb = from.paper.map((v, i) => Math.round((v + (to.paper[i] - v) * dye) * 255));
    art.style.setProperty("--paper", `rgb(${rgb.join(" ")})`);
  }

  // The loop: awake while something moves on screen, and nothing at all otherwise
  let seen = false, raf = 0, last = 0, owed = 0;
  function wake() {
    if (!stage || raf) return;
    if (!seen || (calm.matches && dye === 1)) return rest();
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function settle() {
    front.rest();
    for (const paper of papers) for (const s of [paper.x, paper.top, paper.turn]) Object.assign(s, { at: s.aim, speed: 0 });
    place();
  }

  function rest() {
    if (!stage) return;
    settle();
    const stale = dye < 1;
    dye = 1;
    if (stale) dyePapers();
    stage.draw(from, to, 1, stale);
  }

  function frame(now) {
    raf = 0;
    if (!stage) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const dyeing = dye < 1;
    if (dyeing) dye = Math.min(1, dye + dt / 0.085);
    let moving = false;
    for (owed += dt; owed >= STEP; owed -= STEP) {
      front.step(STEP);
      for (const paper of papers) {
        if (now < paper.due) continue;
        for (const [s, k, damping] of [[paper.top, 170, 15], [paper.turn, 130, 12], [paper.x, 130, 13]]) {
          s.speed += ((s.aim - s.at) * k - s.speed * damping) * STEP;
          s.at += s.speed * STEP;
        }
      }
    }
    moving = front.moves();
    for (const paper of papers) {
      if (now < paper.due) moving = true;
      for (const s of [paper.x, paper.top, paper.turn]) if (Math.abs(s.speed) > 0.5 || Math.abs(s.aim - s.at) > 0.05) moving = true;
    }
    if (dyeing) dyePapers();
    if (!moving && dye === 1) {
      if (dyeing) stage.draw(from, to, 1, true);
      return rest();
    }
    place();
    stage.draw(from, to, dye, dyeing);
    if (seen) raf = requestAnimationFrame(frame);
    else rest();
  }

  function go() {
    pose();
    wake();
  }

  // From the screen to the front: along it from its middle, and up it from the hinge
  function onFront(e) {
    const box = folder.getBoundingClientRect();
    const height = box.bottom - e.clientY, lip = front.project(FRONT, front.hinge.at);
    const up = Math.max(0, Math.min(FRONT, (height / lip.up) * FRONT));
    return { x: (e.clientX - box.left - W / 2) / (1 + (lip.near - 1) * (up / FRONT)), up, height, on: height > 0 && height < lip.up + 4 && e.clientX - box.left < W + 10 };
  }

  function touch(e, depth) {
    const at = onFront(e), { finger } = front;
    // A finger that arrives sinks where it is, instead of coming from where the last one was
    if (finger.at < 0.3) {
      finger.x = at.x;
      finger.up = at.up;
    }
    finger.toX = at.x;
    finger.toUp = at.up;
    finger.aim = at.on ? depth : 0;
    return at;
  }

  // Pulled down past this, it opens, and pushed up past it, it shuts
  const GIVES = 16;
  let muteUntil = 0;
  folder.addEventListener("pointerdown", (e) => {
    if (!front || e.button || calm.matches || e.target !== toggle) return;
    const at = touch(e, 9);
    go();
    // A finger only taps: pulling the front down with it is how the page is scrolled
    if (e.pointerType === "touch" || !at.on) return;
    pull = { id: e.pointerId, y: e.clientY, x: e.clientX, up: Math.max(26, at.up), lean: front.hinge.at, moved: false, hand: null };
    pull.height = front.project(pull.up, pull.lean).up;
    try {
      toggle.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  folder.addEventListener("pointermove", (e) => {
    if (!front || calm.matches) return;
    if (!pull) {
      if (e.pointerType !== "touch") {
        touch(e, 4.5);
        wake();
      }
      return;
    }
    if (e.pointerId !== pull.id) return;
    const dx = e.clientX - pull.x, dy = e.clientY - pull.y;
    if (!pull.moved && Math.hypot(dx, dy) < 4) return;
    if (!pull.moved) {
      pull.moved = true;
      pull.hand = front.grab(front.finger.toX, pull.up);
      front.finger.aim = 0;
      folder.classList.add("is-pulled");
    }
    pull.lean = Math.min(1.05, front.leanFor(pull.up, pull.height - dy * 0.85));
    // The cloth in the hand goes a little ahead of the rest
    pull.hand.by = [Math.max(-14, Math.min(14, dx * 0.3)), Math.max(-10, Math.min(12, dy * 0.22)), 5];
    if (!pull.done && (isOpen() ? dy < -GIVES : dy > GIVES)) {
      pull.done = true;
      toggle.click();
    }
    go();
  });
  function letGo() {
    if (front) front.finger.aim = 0;
    if (pull) {
      if (pull.moved) muteUntil = performance.now() + 80;
      pull = null;
      front.letGo();
      folder.classList.remove("is-pulled");
    }
    go();
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    folder.addEventListener(type, (e) => {
      if (pull ? e.pointerId === pull.id : type !== "lostpointercapture") letGo();
    });
  }
  window.addEventListener("blur", () => pull && letGo());
  // A pull that ends on the button is not a click on it
  folder.addEventListener("click", (e) => {
    if (!e.isTrusted || performance.now() > muteUntil) return;
    e.stopPropagation();
    e.preventDefault();
  }, true);

  const approach = (yes) => {
    if (near === yes) return;
    near = yes;
    if (!yes && front && !pull) front.finger.aim = 0;
    go();
  };
  folder.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && approach(true));
  folder.addEventListener("pointerleave", (e) => e.pointerType !== "touch" && approach(toggle.matches(":focus-visible")));
  toggle.addEventListener("focus", () => toggle.matches(":focus-visible") && approach(true));
  toggle.addEventListener("blur", () => approach(folder.matches(":hover")));

  // The papers do what their projects do. For the keyboard and for screen readers, there is the list below
  for (const paper of papers) {
    paper.el.addEventListener("click", (e) => {
      e.stopPropagation();
      paper.li.click();
    });
    const lift = (yes) => {
      if (yes === (lifted === paper)) return;
      lifted = yes ? paper : null;
      go();
    };
    // The paper comes up when its project is pointed at in the list. Pointing at the paper is the same for the project, whose
    // screenshots start loading (see warmModal in script.js)
    paper.li.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && isOpen() && lift(true));
    paper.el.addEventListener("pointerenter", ({ pointerType }) => paper.li.dispatchEvent(new PointerEvent("pointerenter", { pointerType })));
    for (const el of [paper.el, paper.li]) el.addEventListener("pointerleave", () => lift(false));
  }

  // script.js decides whether it is open, be it by a click, by the keyboard or after a language switch
  new MutationObserver(() => {
    const now = performance.now();
    // The papers follow one another, from the back when it opens and from the front when it shuts
    for (const paper of papers) paper.due = now + (isOpen() ? 30 + (papers.length - 1 - paper.behind) * 42 : paper.behind * 22);
    lifted = null;
    go();
  }).observe(toggle, { attributes: true, attributeFilter: ["aria-expanded"] });

  // The button is one of the blocks that glide into the page (settleContent in script.js). The drawing comes in with it, by
  // the same classes and after the same wait
  let landed = toggle.classList.contains("is-in"), sways = 0;
  function follow() {
    const { classList } = toggle, now = classList.contains("is-in"), wait = toggle.style.getPropertyValue("--wait");
    art.className = ["folder-art", ...classList].filter((name) => name !== "projects-toggle").join(" ");
    art.style.setProperty("--wait", wait || "0ms");
    if (now && !landed && !classList.contains("is-still") && !calm.matches) sways = performance.now() + (parseFloat(wait) || 0);
    landed = now;
    sway();
  }

  // As it comes in, or once it can be seen, its papers sway
  function sway() {
    if (!sways || !seen || !stage) return;
    for (const paper of papers) {
      paper.due = sways;
      paper.turn.speed += 42 + paper.behind * 14;
    }
    sways = 0;
    wake();
  }
  follow();
  new MutationObserver(follow).observe(toggle, { attributes: true, attributeFilter: ["class"] });

  // The drawing starts on a whole pixel of the screen, so it is sharp. Measured inside its block of the page, which comes in
  // from the opening as a whole, so it does not matter whether the page is on its way
  const block = [...scroller.children].find((el) => el.contains(folder));
  function snap() {
    if (!W) return;
    const box = folder.getBoundingClientRect();
    const whole = (n) => Math.round(n * ratio) / ratio - n;
    const left = whole(box.left) - SIDE, bottom = whole(box.bottom - block.getBoundingClientRect().top) + BELOW;
    for (const c of [under, canvas]) c.style.cssText = `left:${left}px;bottom:${-bottom}px;width:${W + SIDE * 2}px;height:${ABOVE + TAB + BACK + BELOW}px`;
  }

  // The width comes from the style sheet
  const width = () => parseFloat(getComputedStyle(folder).getPropertyValue("--folder-w"));
  const density = () => Math.min(window.devicePixelRatio || 1, 3);

  function* build(hurry) {
    if (stage) stage.free();
    stage = null;
    W = width();
    ratio = density();
    snap();
    front = makeFront(W);
    recolor();
    pose();
    settle();
    const next = yield* makeStage(canvas, under, W, front, ratio, hurry);
    // The page may have moved on in the meantime
    recolor();
    pose();
    settle();
    dye = 1;
    dyePapers();
    next.draw(from, to, 1, true);
    stage = next;
  }

  // Each step waits for a moment the page has to spare, so that none holds up a scroll
  const spare = (go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 200 }) : setTimeout(go, 30));
  let steps = null;
  function make(hurry) {
    const mine = (steps = build(hurry));
    const next = () => {
      if (steps !== mine) return;
      try {
        if (hurry) while (!mine.next().done);
        else if (!mine.next().done) return spare(next);
      } catch (_) {
        return giveUp();
      }
      folder.classList.add("is-live");
      // The window may have changed while it was being made
      relayout();
    };
    next();
  }

  // Without its drawing, the button goes back to being only a button
  function giveUp() {
    steps = stage = front = null;
    list.after(toggle);
    folder.remove();
  }

  function relayout() {
    if (!stage) return;
    snap();
    if (width() !== W || density() !== ratio) make(true);
  }
  new ResizeObserver(relayout).observe(folder);
  window.addEventListener("resize", relayout);
  // From one screen to another only the density may change
  (function watch() {
    window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener("change", () => {
      relayout();
      watch();
    }, { once: true });
  })();
  // The browser may take the GPU away, and give it back later. Meanwhile there is the button
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    steps = stage = null;
    folder.classList.remove("is-live");
  });
  canvas.addEventListener("webglcontextrestored", () => make(false));

  // Made once the page has loaded, or as soon as the list comes close. A page that comes back from a language switch is
  // painted as it was, folder included
  const start = () => steps || make(false);
  if (document.documentElement.classList.contains("lang-swap")) make(true);
  else if (document.readyState === "complete") spare(start);
  else window.addEventListener("load", () => spare(start), { once: true });
  new IntersectionObserver((entries, self) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    self.disconnect();
    start();
  }, { root: scroller, rootMargin: "300px" }).observe(folder);

  // Only awake where it can be seen
  new IntersectionObserver((entries) => {
    seen = entries[entries.length - 1].isIntersecting;
    if (seen) {
      relayout();
      return sway();
    }
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
    rest();
  }, { root: scroller, rootMargin: "60px" }).observe(folder);

  const themes = new MutationObserver(recolor);
  for (const el of [toggle, folder, document.documentElement]) themes.observe(el, { attributes: true, attributeFilter: ["data-theme"] });
  calm.addEventListener("change", () => go());
  pose();
})();
