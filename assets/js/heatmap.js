// GitHub activity heatmap on the home menu: one square per day, drawn from /api/contributions
(function () {
  const section = document.getElementById("activitySection");
  const grid = document.getElementById("heatmap");
  const info = document.getElementById("heatmapInfo");
  if (!section || !grid || !info) return;

  // Smallest size of a square: the grid shows as many weeks as fit and then stretches to the column
  const CELL = 10;
  const GAP = 3;
  const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"].map((m) => tr(m));

  let data = null;
  let shown = 0;
  let summary = "";

  const label = ([date, count]) => {
    const [, m, d] = date.split("-").map(Number);
    return tr(count === 0 ? "nenhuma contribuição em {day} de {month}" : count === 1 ? "1 contribuição em {day} de {month}" : "{n} contribuições em {day} de {month}", { n: count, day: d, month: MONTHS[m - 1] });
  };

  function render() {
    const room = grid.clientWidth;
    const fit = Math.max(8, Math.min(data.weeks.length, Math.floor((room + GAP) / (CELL + GAP))));
    if (fit === shown) return;
    shown = fit;

    const weeks = data.weeks.slice(-fit);
    const frag = document.createDocumentFragment();
    weeks.forEach((week, w) => {
      week.forEach((day) => {
        const cell = document.createElement("i");
        cell.className = "heat-cell";
        cell.dataset.level = day[2];
        cell.dataset.info = label(day);
        cell.style.setProperty("--w", w);
        // Weeks run Sunday to Saturday, but the first and the current one can be partial
        cell.style.gridRow = new Date(day[0] + "T12:00:00").getDay() + 1;
        frag.appendChild(cell);
      });
    });
    grid.replaceChildren(frag);
    grid.style.setProperty("--weeks", fit);
    const first = weeks[0][0][0].split("-");
    summary = tr("{n} contribuições no último ano", { n: data.total });
    info.textContent = summary;
    grid.setAttribute("aria-label", `${summary}, exibindo desde ${first[2]}/${first[1]}`);
  }

  grid.addEventListener("pointerover", (e) => {
    if (e.target.classList.contains("heat-cell")) info.textContent = e.target.dataset.info;
  });
  // A touch pointer "leaves" as soon as the finger lifts, so the day stays until the next tap elsewhere
  grid.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "touch") info.textContent = summary;
  });
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && !grid.contains(e.target)) info.textContent = summary;
  });

  // The squares light up in a wave the first time the grid comes up, as the blocks around it come in. Whoever rushes past
  // finds it lit (see settleContent in script.js). The class is dropped afterwards, so a resize does not replay the wave
  new IntersectionObserver(
    (entries, watcher) => {
      if (!entries[entries.length - 1].isIntersecting) return;
      watcher.disconnect();
      if (grid.classList.contains("is-still")) return;
      grid.classList.add("is-playing");
      setTimeout(() => grid.classList.remove("is-playing"), 1800);
    },
    { root: document.querySelector(".scroll-wrapper"), rootMargin: "99999px 0px -105px 0px" }
  ).observe(grid);

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => data && !section.hidden && render(), 150);
  });

  // After a language switch the grid is drawn at once from the other page's data (langSwap and widgetData are in script.js)
  const resumed = typeof langSwap !== "undefined" && langSwap && langSwap.heatmap;
  if (resumed) {
    data = widgetData.heatmap = resumed;
    section.hidden = false;
    render();
    return;
  }

  fetch("/api/contributions")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((json) => {
      if (!json.weeks || !json.weeks.length) return;
      data = json;
      if (typeof widgetData !== "undefined") widgetData.heatmap = json;
      section.hidden = false;
      render();
    })
    .catch(() => {});
})();
