(() => {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js-enabled");

  /* ------------------------------------------------------------------------
     Reading Progress Bar
     ------------------------------------------------------------------------ */
  const progressFill = document.getElementById("reading-progress");

  function updateReadingProgress() {
    if (!progressFill) return;
    const scrollTop = window.scrollY || root.scrollTop;
    const docHeight = root.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    progressFill.style.width = `${pct.toFixed(1)}%`;
  }

  window.addEventListener("scroll", updateReadingProgress, { passive: true });
  window.addEventListener("resize", updateReadingProgress, { passive: true });
  updateReadingProgress();

  /* ------------------------------------------------------------------------
     Theme Toggle (Parchment Day / Fireside Evening)
     ------------------------------------------------------------------------ */
  const themeToggle = document.getElementById("btn-theme-toggle");
  const themeLabel = document.getElementById("theme-label");

  function applyTheme(theme) {
    const next = theme === "evening" ? "evening" : "parchment";
    root.setAttribute("data-theme", next);
    if (themeLabel) {
      themeLabel.textContent = next === "evening" ? "Parchment" : "Evening";
    }
    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-label",
        next === "evening"
          ? "Switch to parchment day reading mode"
          : "Switch to fireside evening reading mode"
      );
    }
    try {
      localStorage.setItem("gruff-theme", next);
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  try {
    const savedTheme = localStorage.getItem("gruff-theme");
    if (savedTheme === "evening" || savedTheme === "parchment") {
      applyTheme(savedTheme);
    }
  } catch (_) {
    // Ignore storage errors
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = root.getAttribute("data-theme");
      applyTheme(current === "evening" ? "parchment" : "evening");
    });
  }

  /* ------------------------------------------------------------------------
     Adjustable Body Font Size (sm / md / lg)
     ------------------------------------------------------------------------ */
  const fontSizes = ["sm", "md", "lg"];
  const btnDecrease = document.getElementById("btn-font-decrease");
  const btnIncrease = document.getElementById("btn-font-increase");

  function applyFontSize(sizeKey) {
    const idx = fontSizes.includes(sizeKey) ? fontSizes.indexOf(sizeKey) : 1;
    const chosen = fontSizes[idx];
    root.setAttribute("data-font-size", chosen);
    if (btnDecrease) btnDecrease.disabled = idx === 0;
    if (btnIncrease) btnIncrease.disabled = idx === fontSizes.length - 1;
    try {
      localStorage.setItem("gruff-font-size", chosen);
    } catch (_) {
      // Ignore storage errors
    }
  }

  try {
    const savedSize = localStorage.getItem("gruff-font-size");
    applyFontSize(savedSize || "md");
  } catch (_) {
    applyFontSize("md");
  }

  if (btnDecrease) {
    btnDecrease.addEventListener("click", () => {
      const currentIdx = fontSizes.indexOf(root.getAttribute("data-font-size") || "md");
      if (currentIdx > 0) applyFontSize(fontSizes[currentIdx - 1]);
    });
  }

  if (btnIncrease) {
    btnIncrease.addEventListener("click", () => {
      const currentIdx = fontSizes.indexOf(root.getAttribute("data-font-size") || "md");
      if (currentIdx < fontSizes.length - 1) applyFontSize(fontSizes[currentIdx + 1]);
    });
  }

  /* ------------------------------------------------------------------------
     Gentle Scroll-Reveal & Active Plate Navigation Highlight
     ------------------------------------------------------------------------ */
  const revealNodes = document.querySelectorAll(".reveal");
  const plates = document.querySelectorAll(".story-plate");
  const navLinks = document.querySelectorAll(".plate-link");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    revealNodes.forEach((node) => revealObserver.observe(node));

    const plateObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const activeId = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.dataset.plate === activeId);
          });
        });
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: 0.1 }
    );

    plates.forEach((plate) => plateObserver.observe(plate));
  } else {
    revealNodes.forEach((node) => node.classList.add("is-visible"));
  }

  /* ------------------------------------------------------------------------
     Full-Screen Illustration Lightbox
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById("plate-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const btnClose = document.getElementById("lightbox-close-btn");
  const btnPrev = document.getElementById("lightbox-prev");
  const btnNext = document.getElementById("lightbox-next");
  const triggers = Array.from(document.querySelectorAll(".plate-trigger"));

  const plateData = triggers.map((trigger) => {
    const img = trigger.querySelector("img");
    const figure = trigger.closest(".story-plate");
    const caption = figure ? figure.querySelector(".plate-caption") : null;
    return {
      src: img ? img.getAttribute("src") : "",
      alt: img ? img.getAttribute("alt") : "",
      caption: caption ? caption.textContent.replace(/\s+/g, " ").trim() : "",
    };
  });

  let activeIndex = 0;
  let lastFocusedTrigger = null;

  function renderLightbox(index) {
    if (!plateData.length || !lightboxImg || !lightboxCaption) return;
    activeIndex = (index + plateData.length) % plateData.length;
    const item = plateData[activeIndex];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    lightboxCaption.textContent = item.caption;
  }

  function openLightbox(index, triggerEl) {
    if (!lightbox) return;
    lastFocusedTrigger = triggerEl || document.activeElement;
    renderLightbox(index);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    if (btnClose) btnClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
      lastFocusedTrigger.focus();
    }
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const idx = Number(trigger.dataset.lightboxIndex || 0);
      openLightbox(idx, trigger);
    });
  });

  if (btnClose) btnClose.addEventListener("click", closeLightbox);
  if (btnPrev) btnPrev.addEventListener("click", () => renderLightbox(activeIndex - 1));
  if (btnNext) btnNext.addEventListener("click", () => renderLightbox(activeIndex + 1));

  if (lightbox) {
    lightbox.addEventListener("click", (event) => {
      if (event.target.hasAttribute("data-lightbox-close")) {
        closeLightbox();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === "Escape") {
      closeLightbox();
    } else if (event.key === "ArrowLeft") {
      renderLightbox(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      renderLightbox(activeIndex + 1);
    }
  });
})();
