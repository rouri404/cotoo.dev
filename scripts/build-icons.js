// Builds the logo, a G made of characters and lit as Tux is, in every size the site and the README use:
// node scripts/build-icons.js (needs playwright-core, see docs/checks.md)
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const { chromium } = require("playwright-core");

const IMG = path.join(__dirname, "../assets/img");
const FONT = fs.readFileSync(path.join(__dirname, "../assets/fonts/FamiljenGrotesk-latin.woff2")).toString("base64");
const LIGHT = { ink: "#1c1c1d", green: "#1f7a3d", muted: "#555553" };
const DARK = { ink: "#e6e6e3", green: "#6fcf8a", muted: "#a9a9a5", bg: "#121212" };

// At the size of a browser tab characters are only noise, so there the G is solid
const flat = (ink, green, style = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${style}<path class="i" d="M81.6 23.3A41.5 41.5 0 1 0 91.5 50H74.5A24.5 24.5 0 1 1 68.7 34.2Z" fill="${ink}"/><path class="g" d="M52 41H90.5Q91.5 45 91.5 50V58H52Z" fill="${green}"/></svg>`;

// Runs in the page: draws the G on a canvas of "size" pixels with "cols" characters across
function draw(canvas, size, cols, dark) {
  const RADIUS = 35, HALF = 10, MOUTH = -0.8, BAR = 8.6, SS = 4;
  const RAMP = "tfLCG08@";
  // From shadow to light
  const tones = dark
    ? { body: [[120, 120, 122], [255, 255, 252]], bar: [[47, 125, 72], [143, 240, 172]] }
    : { body: [[22, 22, 23], [124, 124, 121]], bar: [[18, 82, 39], [47, 168, 87]] };
  // The part of the letter at a point of a 100x100 square, and which way its rounded surface faces there
  const surface = (x, y) => {
    const dx = x - 50, dy = y - 50, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (x > 52 && Math.abs(dy) <= BAR && d < RADIUS + HALF) return { bar: true, nx: 0, ny: dy / BAR };
    if (Math.abs(d - RADIUS) > HALF || (a > MOUTH && a < 0)) return null;
    const s = (d - RADIUS) / HALF;
    return { bar: false, nx: (s * dx) / d, ny: (s * dy) / d };
  };

  const ctx = canvas.getContext("2d");
  canvas.width = canvas.height = size;
  const cw = size / cols, ch = cw * 1.62, rows = Math.floor(size / ch), top = (size - rows * ch) / 2;
  ctx.font = `900 ${ch}px "DejaVu Sans Mono", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let hits = 0, bar = 0, sum = 0;
      for (let v = 0; v < SS; v++) {
        for (let u = 0; u < SS; u++) {
          const p = surface(((c + (u + 0.5) / SS) / cols) * 100, ((top + (r + (v + 0.5) / SS) * ch) / size) * 100);
          if (!p) continue;
          hits++;
          if (p.bar) bar++;
          sum += Math.max(0, -0.5 * p.nx - 0.62 * p.ny + 0.6 * Math.sqrt(Math.max(0, 1 - p.nx * p.nx - p.ny * p.ny)));
        }
      }
      if (hits < 6) continue;
      const light = Math.min(1, sum / hits);
      const grain = Math.abs(Math.sin(c * 12.9 + r * 78.2) * 43758.5) % 1;
      const ink = Math.min(0.999, (0.45 + light * 0.5 + (grain - 0.5) * 0.16) * (0.62 + (0.38 * hits) / (SS * SS)));
      const [from, to] = bar > hits / 2 ? tones.bar : tones.body;
      ctx.fillStyle = `rgb(${from.map((n, i) => Math.round(n + (to[i] - n) * light))})`;
      ctx.fillText(RAMP[Math.floor(ink * RAMP.length)], (c + 0.5) * cw, top + (r + 0.55) * ch);
    }
  }
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(`<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${FONT});font-weight:400 700}body{margin:0;font-family:F}canvas{display:block}</style>`);
  await page.addScriptTag({ content: `window.draw = ${draw}` });
  await page.evaluate(() => document.fonts.load("500 20px F"));

  // "g" is the size, the columns and the theme of the canvas in "html"
  async function save(file, width, height, bg, html, g) {
    await page.setViewportSize({ width, height });
    await page.evaluate(({ bg, html, g }) => {
      document.body.style.background = bg || "transparent";
      document.body.innerHTML = html;
      if (g) window.draw(document.querySelector("canvas"), ...g);
    }, { bg, html, g });
    const shot = await page.screenshot({ omitBackground: !bg });
    await sharp(shot).png({ compressionLevel: 9, palette: true, quality: 95, effort: 10 }).toFile(path.join(IMG, file));
  }

  const style = `<style>@media (prefers-color-scheme:dark){.i{fill:${DARK.ink}}.g{fill:${DARK.green}}}</style>`;
  fs.writeFileSync(path.join(IMG, "favicon.svg"), flat(LIGHT.ink, LIGHT.green, style) + "\n");
  // For browsers without SVG icons, which cannot follow the theme: one green that shows on both
  await save("favicon.png", 64, 64, "", flat("#2a9450", "#2a9450"));

  // Maskable: the G keeps to the safe zone, the middle 80%
  for (const [file, size, share, cols] of [["icon-512", 512, 0.76, 26], ["icon-maskable-512", 512, 0.58, 20], ["icon-192", 192, 0.8, 20], ["apple-touch-icon", 180, 0.8, 20]]) {
    const side = Math.round(size * share);
    await save(`icons/${file}.png`, size, size, DARK.bg, `<canvas style="margin:${(size - side) / 2}px"></canvas>`, [side, cols, true]);
  }

  for (const [theme, c] of [["light", LIGHT], ["dark", DARK]]) {
    await save(`header-${theme}.png`, 1120, 320, "", `<div style="display:flex;align-items:center;gap:44px;height:320px;padding:0 10px;color:${c.ink}"><canvas style="width:300px"></canvas><div><div style="font-size:124px;font-weight:500;letter-spacing:-.025em;line-height:1">Gabriel Couto</div><div style="font-size:46px;margin-top:20px;color:${c.green}">cotoo.dev</div></div></div>`, [600, 34, theme === "dark"]);
  }

  await save("og-image.png", 1200, 630, DARK.bg, `<div style="position:absolute;left:84px;height:630px;display:flex;flex-direction:column;justify-content:center;color:${DARK.ink}"><div style="font-size:92px;font-weight:500;letter-spacing:-.025em;line-height:1">Gabriel Couto</div><div style="font-size:32px;margin-top:22px;color:${DARK.muted}">Architecture and Software Developer</div><div style="font-size:28px;margin-top:44px;color:${DARK.green}">cotoo.dev</div></div><canvas style="position:absolute;right:64px;top:115px;width:400px"></canvas>`, [800, 34, true]);

  await browser.close();
  console.log("logo written to", path.relative(process.cwd(), IMG));
})();
