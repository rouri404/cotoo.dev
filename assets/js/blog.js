// Blog interactions: theme toggle with Bayer dither canvas transition, font mode, and code copying
(function () {
  const root = document.documentElement;
  let currentTheme = "light";
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "dark" || saved === "light") {
      currentTheme = saved;
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      currentTheme = "dark";
    }
  } catch (_) {}
  root.setAttribute("data-theme", currentTheme);

  const svgSun = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/></svg>`;

  const svgMoon = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

  document.addEventListener("DOMContentLoaded", function () {
    const themeToggle = document.getElementById("themeToggle");
    const transCanvas = document.getElementById("pixel-transition");
    const transCtx = transCanvas ? transCanvas.getContext("2d") : null;
    const metaTheme = document.querySelector('meta[name="theme-color"]');

    function updateThemeIcon() {
      if (themeToggle) {
        themeToggle.innerHTML = currentTheme === "light" ? svgMoon : svgSun;
        themeToggle.setAttribute("aria-label", currentTheme === "light" ? tr("Mudar para o tema escuro") : tr("Mudar para o tema claro"));
      }
      if (metaTheme) {
        metaTheme.setAttribute("content", currentTheme === "dark" ? "#121212" : "#f1f1f0");
      }
    }
    updateThemeIcon();

    const blogBar = document.querySelector(".blog-bar");
    if (blogBar) {
      const markScrolled = () => blogBar.classList.toggle("is-scrolled", window.scrollY > 4);
      window.addEventListener("scroll", markScrolled, { passive: true });
      markScrolled();
    }
    function updateBarHeight() {
      if (blogBar) {
        document.documentElement.style.setProperty("--bar-height", Math.ceil(blogBar.getBoundingClientRect().height) + "px");
      }
    }
    updateBarHeight();
    window.addEventListener("resize", updateBarHeight, { passive: true });

    // 1. Theme toggle with a soft wave that sweeps from the corner, as on the home page
    let isTransitioning = false;
    if (themeToggle) {
      themeToggle.addEventListener("click", function (e) {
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

        // With reduced motion the theme just switches, without the wave
        if (!transCanvas || !transCtx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          root.setAttribute("data-theme", newTheme);
          isTransitioning = false;
          return;
        }

        transCanvas.width = window.innerWidth;
        transCanvas.height = window.innerHeight;
        transCanvas.classList.add("active");
        document.body.classList.add("is-transitioning");

        // Hide scrolled content behind the transparent header, relative to the viewport
        const blogMain = document.querySelector(".blog-main");
        function clipMainBelowHeader() {
          if (!blogMain || !blogBar) return;
          const top = blogBar.getBoundingClientRect().height - blogMain.getBoundingClientRect().top;
          blogMain.style.clipPath = top > 0 ? `inset(${top}px -100vw 0 -100vw)` : "";
        }
        clipMainBelowHeader();
        window.addEventListener("scroll", clipMainBelowHeader, { passive: true });

        const elementsToFlip = document.querySelectorAll(
          '.blog-brand-link, .blog-nav-slash, .blog-nav-current, .crumbs, .crumbs a, .post-figure figcaption, .lang-toggle, .theme-toggle, .pull-cord, .post-header, h1, h2, h3, h4, h5, h6, p, li, .tag, .post-card, .post-card-title, .post-card-desc, .post-card-meta, .post-title, .post-desc, .post-meta, #nowUpdatedAgo, .now-live-label, .now-live-value, .now-live-sub, .now-edu-title, .now-edu-meta, .now-edu-seg, hr, blockquote, .callout, .callout-header, .callout-title, .callout-body, .callout-icon, .code-block, .mermaid-block, .mermaid-header, .mermaid-label, .mermaid-toggle, time, a, .prose :not(pre) > code, .table-wrap, table, th, td, .toc-title, .toc-list, .post-toc a, .post-search-label, .post-search-input, .post-search-empty, .mascot, .mascot-bubble, .mascot-bubble a, .mermaid-zoom-title, .mermaid-zoom-btn, .mermaid-zoom-stage, .term-title, .term-close, .term-line, .term-prompt, .term-input, .term-ghost, .rss-link'
        );

        const flips = Array.from(elementsToFlip).map((el) => {
          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const d = Math.sqrt((window.innerWidth - cx) ** 2 + cy ** 2);
          return { el, d, lag: 0.5, flipped: false };
        });

        // Visible code lines hold the old theme until the wave reaches them, or the block would recolor all at once
        const oldTheme = newTheme === "dark" ? "light" : "dark";
        document.querySelectorAll(".code-line").forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) return;
          el.setAttribute("data-theme", oldTheme);
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          flips.push({ el, d: Math.sqrt((window.innerWidth - cx) ** 2 + cy ** 2), lag: 0.5, flipped: false });
        });

        // Split header text into letters so each one flips as the wave reaches it
        const splitEls = [];
        document.querySelectorAll(".blog-brand-link, .blog-nav-slash, .blog-nav-current, .lang-toggle").forEach((el) => {
          if (el.children.length) return;
          const text = el.textContent;
          el.textContent = "";
          for (const ch of text) {
            const span = document.createElement("span");
            span.textContent = ch;
            el.appendChild(span);
            const rect = span.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const d = Math.sqrt((window.innerWidth - cx) ** 2 + cy ** 2);
            flips.push({ el: span, d, cx, cy, letter: true, flipped: false });
          }
          splitEls.push({ el, text });
        });

        const size = window.innerWidth > 768 ? 30 : 20;
        const cols = Math.ceil(window.innerWidth / size);
        const rows = Math.ceil(window.innerHeight / size) + 1;
        // Shift the grid so the header text sits in the middle of a cell row
        const headerMid = blogBar ? blogBar.getBoundingClientRect().height / 2 : 29;
        const gridOffsetY = ((headerMid - size / 2) % size) - size;

        const ditherBand = 12;
        const duration = 800;
        let startTime = null;
        const targetTextColor = newTheme === "dark" ? "#e6e6e3" : "#1c1c1d";
        const newTermBg = newTheme === "dark" ? "#0b0b0c" : "#e4e4e2";
        const targetRuleColor = newTheme === "dark" ? "rgba(230, 230, 227, 0.3)" : "rgba(28, 28, 29, 0.3)";
        // Sticky headings paint their background from these (see blog.css), so it follows the wave
        const stickies = Array.from(document.querySelectorAll(".post-section > h2, .post-subsection > h3, .mermaid-zoom"));
        root.style.setProperty("--tr-old-bg", newTheme === "dark" ? "#f1f1f0" : "#121212");
        root.style.setProperty("--tr-new-bg", newBgColor);
        root.style.setProperty("--tr-old-term-bg", newTheme === "dark" ? "#e4e4e2" : "#0b0b0c");
        root.style.setProperty("--tr-old-fg", newTheme === "dark" ? "#1c1c1d" : "#e6e6e3");
        root.style.setProperty("--tr-new-fg", targetTextColor);
        root.style.setProperty("--tr-old-rule", newTheme === "dark" ? "rgba(28, 28, 29, 0.3)" : "rgba(230, 230, 227, 0.3)");
        root.style.setProperty("--tr-new-rule", targetRuleColor);
        // The reading progress bar spans the header, so it is split where the wave crosses it instead of flipping whole
        const progressBar = document.querySelector(".reading-progress");
        root.style.setProperty("--tr-old-progress", newTheme === "dark" ? "#1f7a3d" : "#6fcf8a");
        root.style.setProperty("--tr-new-progress", newTheme === "dark" ? "#6fcf8a" : "#1f7a3d");
        const barHeight = blogBar ? Math.round(blogBar.getBoundingClientRect().height) : 58;
        const borderTop = barHeight - 1;
        const borderBottom = barHeight;

        // A letter flips when the middle of the wave's soft edge gets to it
        const letterReached = (flip, waveR) => waveR - ditherBand / 2 > Math.hypot(cols * size - flip.cx, flip.cy - gridOffsetY) / size;

        function animateSweep(timestamp) {
          if (!startTime) startTime = timestamp;
          const progress = Math.min((timestamp - startTime) / duration, 1.0);
          const easeProgress = 1 - (1 - progress) * (1 - progress);
          const waveR = -ditherBand + (Math.sqrt(cols * cols + rows * rows) + ditherBand * 2) * easeProgress;

          transCtx.clearRect(0, 0, transCanvas.width, transCanvas.height);

          // The new background spreads as a circle with a short soft edge, and the header's rule is redrawn over it the same way
          if (waveR > ditherBand * 0.4) {
            const paint = (solid, clear, y, h) => {
              const wave = transCtx.createRadialGradient(cols * size, gridOffsetY, Math.max(0, waveR - ditherBand * 0.6) * size, cols * size, gridOffsetY, (waveR - ditherBand * 0.4) * size);
              wave.addColorStop(0, solid);
              wave.addColorStop(1, clear);
              transCtx.fillStyle = wave;
              transCtx.fillRect(0, y, transCanvas.width, h);
            };
            paint(newBgColor, newBgColor + "00", 0, transCanvas.height);
            if (blogBar && blogBar.classList.contains("is-scrolled")) paint(targetRuleColor, targetRuleColor.replace("0.3", "0"), borderTop, borderBottom - borderTop);
          }

          if (window.paintTermWave) {
            window.paintTermWave({ size, cols, ditherBand, waveR, offsetY: gridOffsetY, bg: newTermBg, fg: targetTextColor });
          }

          const sweptR = Math.max(0, waveR - ditherBand * 0.5) * size;
          for (const el of stickies) {
            const r = el.getBoundingClientRect();
            el.style.setProperty("--wave-r", sweptR + "px");
            el.style.setProperty("--wave-x", window.innerWidth - r.left + "px");
            el.style.setProperty("--wave-y", -r.top - gridOffsetY + "px");
          }

          if (progressBar) {
            const y = progressBar.getBoundingClientRect().top + 1 - gridOffsetY;
            const reach = sweptR > y ? Math.sqrt(sweptR * sweptR - y * y) : 0;
            progressBar.style.setProperty("--wave-split", window.innerWidth - reach + "px");
          }

          for (const flip of flips) {
            if (!flip.flipped && (flip.letter ? letterReached(flip, waveR) : waveR - ditherBand * flip.lag > flip.d / size)) {
              flip.el.setAttribute("data-theme", newTheme);
              if (!flip.el.matches('.callout, .callout-header, .callout-title, .callout-icon, .post-toc a')) {
                flip.el.style.color = targetTextColor;
              }
              if (flip.el.matches('.post-header, .post-card, h2, .post-subsection > h3, .post-search-input, hr, .code-block, .code-header, .mermaid-block, .mermaid-header, blockquote, .table-wrap, table, th, td, .tag, .rss-link, .mermaid-zoom-stage')) {
                flip.el.style.borderColor = targetRuleColor;
              } else if (flip.el.matches('.mascot-bubble')) {
                flip.el.style.borderColor = targetTextColor;
              }
              flip.flipped = true;
            }
          }

          if (progress < 1.0) {
            requestAnimationFrame(animateSweep);
          } else {
            root.setAttribute("data-theme", newTheme);
            for (const el of stickies) {
              el.style.removeProperty("--wave-r");
              el.style.removeProperty("--wave-x");
              el.style.removeProperty("--wave-y");
            }
            root.style.removeProperty("--tr-old-bg");
            root.style.removeProperty("--tr-new-bg");
            root.style.removeProperty("--tr-old-term-bg");
            root.style.removeProperty("--tr-old-fg");
            root.style.removeProperty("--tr-new-fg");
            root.style.removeProperty("--tr-old-rule");
            root.style.removeProperty("--tr-new-rule");
            root.style.removeProperty("--tr-old-progress");
            root.style.removeProperty("--tr-new-progress");
            if (progressBar) progressBar.style.removeProperty("--wave-split");
            for (const flip of flips) {
              flip.el.removeAttribute("data-theme");
              flip.el.style.color = "";
              flip.el.style.borderColor = "";
            }
            for (const { el, text } of splitEls) {
              el.textContent = text;
            }
            transCanvas.classList.remove("active");
            transCtx.clearRect(0, 0, transCanvas.width, transCanvas.height);
            document.body.classList.remove("is-transitioning");
            window.removeEventListener("scroll", clipMainBelowHeader);
            if (blogMain) blogMain.style.clipPath = "";
            isTransitioning = false;
          }
        }

        requestAnimationFrame(animateSweep);
      });
    }

    // Read counter of the post: one read per post and browser session
    const views = document.querySelector(".post-views[data-slug]");
    if (views) {
      const slug = views.dataset.slug;
      let counted = false;
      try {
        counted = sessionStorage.getItem("read:" + slug) === "1";
      } catch (e) {}
      fetch("/api/views?slug=" + encodeURIComponent(slug), { method: counted ? "GET" : "POST" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
        .then(({ views: total }) => {
          try {
            sessionStorage.setItem("read:" + slug, "1");
          } catch (e) {}
          if (!(total > 0)) return;
          views.textContent = " · " + total.toLocaleString("pt-BR") + (total === 1 ? " leitura" : " leituras");
          views.hidden = false;
        })
        .catch(() => {});
    }

    // Tables and diagrams wider than the screen must also scroll by keyboard
    const syncScrollable = (el) => {
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
        el.tabIndex = 0;
        el.setAttribute("role", "group");
        el.setAttribute("aria-label", el.matches(".table-wrap") ? tr("Tabela com rolagem") : tr("Diagrama com rolagem"));
      } else {
        el.removeAttribute("tabindex");
        el.removeAttribute("role");
        el.removeAttribute("aria-label");
      }
    };
    const scrollAreas = document.querySelectorAll(".table-wrap, .mermaid-stage");
    if (scrollAreas.length) {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const area = entry.target.closest(".table-wrap, .mermaid-stage");
          if (area) syncScrollable(area);
        }
      });
      scrollAreas.forEach((el) => {
        syncScrollable(el);
        observer.observe(el);
        if (el.firstElementChild) observer.observe(el.firstElementChild);
      });
    }

    // Section links: the "#" next to a heading copies the URL of that section
    document.addEventListener("click", function (e) {
      const anchor = e.target.closest(".heading-anchor");
      if (!anchor) return;
      e.preventDefault();
      const url = location.origin + location.pathname + anchor.getAttribute("href");
      history.replaceState(null, "", anchor.getAttribute("href"));
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(url).then(() => {
        anchor.classList.add("copied");
        setTimeout(() => anchor.classList.remove("copied"), 1500);
      }, () => {});
    });

    // 3. Code copy buttons
    document.addEventListener("click", function (e) {
      const btn = e.target.closest(".copy-btn");
      if (!btn) return;
      const block = btn.closest(".code-block");
      if (!block) return;
      const codeEl = block.querySelector("pre code");
      if (!codeEl) return;

      const text = codeEl.innerText || codeEl.textContent || "";
      navigator.clipboard
        .writeText(text)
        .then(() => {
          btn.classList.add("copied");
          const span = btn.querySelector(".copy-text");
          if (span) span.textContent = tr("copiado");
          setTimeout(() => {
            btn.classList.remove("copied");
            if (span) span.textContent = tr("copiar");
          }, 2000);
        })
        .catch((err) => {
          console.error("Falha ao copiar:", err);
        });
    });
  });
})();
