/**
 * 1RS Tattoo Studio — Main Interactive Script
 */
(function () {
  "use strict";

  // 0. ALWAYS START AT TOP ON RELOAD (WITHOUT YANKING USER AFTER SCROLLING)
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  let userInteracted = false;
  const markInteracted = () => { userInteracted = true; };
  window.addEventListener("touchstart", markInteracted, { passive: true, once: true });
  window.addEventListener("wheel", markInteracted, { passive: true, once: true });
  window.addEventListener("pointerdown", markInteracted, { passive: true, once: true });
  window.addEventListener("keydown", markInteracted, { passive: true, once: true });

  function forceScrollTop() {
    if (userInteracted) return;
    if (window.location.hash && window.location.hash !== "#top") return;
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch (e) {
      window.scrollTo(0, 0);
    }
  }
  forceScrollTop();
  requestAnimationFrame(() => {
    forceScrollTop();
    if (typeof applyScrollState === "function") applyScrollState();
  });
  window.addEventListener("pageshow", e => {
    if (e.persisted && !userInteracted) {
      forceScrollTop();
      if (typeof applyScrollState === "function") applyScrollState();
    }
  });

  // 1. SCROLL REVEAL ANIMATIONS
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -40px 0px", threshold: 0.06 });

  document.querySelectorAll(".fade-in-up").forEach(el => revealObserver.observe(el));
  setTimeout(() => {
    document.querySelectorAll(".fade-in-up").forEach(el => el.classList.add("visible"));
  }, 1800);

  // 2. HEADER SCROLL STATE, BACK-TO-TOP BUTTON & CONTINUOUS SCROLL-DRIVEN BODY REVEAL
  const stickyHeader = document.getElementById("sticky-header");
  const bodyReveal = document.getElementById("site-body-reveal");
  const backToTopBtn = document.getElementById("back-to-top");
  let scrollRafPending = false;

  function applyScrollState() {
    scrollRafPending = false;
    const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (stickyHeader) {
      stickyHeader.classList.toggle("is-scrolled", scrollY > 12);
    }
    if (backToTopBtn) {
      backToTopBtn.classList.toggle("is-visible", scrollY > 240);
    }
    if (bodyReveal) {
      const hasHashTarget = Boolean(window.location.hash && window.location.hash !== "#top");
      let alpha = 1;
      if (!hasHashTarget) {
        const range = Math.min(280, Math.max(170, window.innerHeight * 0.3));
        const t = Math.min(1, Math.max(0, (scrollY - 8) / range));
        alpha = t * t * (3 - 2 * t); // cubic smoothstep
      }
      bodyReveal.style.opacity = alpha.toFixed(3);
      bodyReveal.style.pointerEvents = alpha > 0.15 ? "auto" : "none";
    }
  }

  function handleScroll() {
    if (scrollRafPending) return;
    scrollRafPending = true;
    requestAnimationFrame(applyScrollState);
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  window.addEventListener("resize", handleScroll, { passive: true });
  applyScrollState();

  // 3. COPY ADDRESS BUTTON
  const copyBtn = document.getElementById("copy-address-btn");
  const copyHint = document.getElementById("copy-address-hint");
  if (copyBtn && copyHint) {
    let copyTimer = null;

    function showCopied() {
      copyHint.textContent = "Скопировано";
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyHint.textContent = "Копировать";
      }, 2000);
    }

    function fallbackCopy(text) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      ta.style.fontSize = "16px";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      showCopied();
    }

    copyBtn.addEventListener("click", () => {
      const address = copyBtn.getAttribute("data-address") || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(address).then(showCopied).catch(() => fallbackCopy(address));
      } else {
        fallbackCopy(address);
      }
    });
  }

  // 4. RANDOMIZED WORKS GRID FROM works/list.js + SWIPEABLE LIGHTBOX
  const worksGrid = document.getElementById("works-grid");
  const loadMoreBtn = document.getElementById("load-more-portfolio");
  const loadMoreWrap = document.getElementById("works-more-wrap");
  const lightbox = document.getElementById("lightbox");
  const lightboxContent = document.getElementById("lightbox-content");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxClose = document.querySelector(".lightbox-close");
  const lightboxBackdrop = document.querySelector(".lightbox-backdrop");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  const rawList = Array.isArray(window.WORKS_LIST) ? window.WORKS_LIST : [];
  const shuffledWorks = shuffleArray(rawList).map(name => "works/" + encodeURIComponent(name));
  const BATCH_SIZE = 12;
  let renderedCount = 0;
  let currentLightboxIndex = 0;

  function resetLightboxTransform() {
    if (!lightboxContent) return;
    lightboxContent.classList.remove("is-dragging");
    lightboxContent.style.transform = "";
    lightboxContent.style.opacity = "";
  }

  function openLightboxAt(index) {
    if (!lightbox || !lightboxImg || shuffledWorks.length === 0) return;
    currentLightboxIndex = (index + shuffledWorks.length) % shuffledWorks.length;
    resetLightboxTransform();
    lightboxImg.src = shuffledWorks[currentLightboxIndex];
    lightboxImg.alt = "Работа 1RS Tattoo Studio";
    lightbox.classList.add("active");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("active");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    resetLightboxTransform();
  }

  function renderNextBatch() {
    if (!worksGrid) return;
    const end = Math.min(renderedCount + BATCH_SIZE, shuffledWorks.length);
    const frag = document.createDocumentFragment();

    for (let i = renderedCount; i < end; i++) {
      const src = shuffledWorks[i];
      const idx = i;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "work-card";
      card.setAttribute("aria-label", "Открыть работу");

      const img = document.createElement("img");
      img.src = src;
      img.alt = "Работа 1RS Tattoo Studio";
      img.loading = "lazy";
      img.decoding = "async";

      const zoom = document.createElement("span");
      zoom.className = "work-card-zoom";
      zoom.setAttribute("aria-hidden", "true");
      zoom.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>';

      card.appendChild(img);
      card.appendChild(zoom);
      card.addEventListener("click", () => openLightboxAt(idx));
      frag.appendChild(card);
    }

    worksGrid.appendChild(frag);
    renderedCount = end;

    if (loadMoreWrap) {
      loadMoreWrap.style.display = renderedCount >= shuffledWorks.length ? "none" : "";
    }
  }

  if (worksGrid) renderNextBatch();
  if (loadMoreBtn) loadMoreBtn.addEventListener("click", renderNextBatch);

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxBackdrop) lightboxBackdrop.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => openLightboxAt(currentLightboxIndex - 1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => openLightboxAt(currentLightboxIndex + 1));

  // Mobile Touch Swipes for Lightbox (left/right = prev/next, up/down = close)
  if (lightbox && lightboxContent) {
    let touchStartX = 0;
    let touchStartY = 0;
    let swipeAxis = null; // "x" | "y" | null
    let lastDx = 0;
    let lastDy = 0;

    lightbox.addEventListener("touchstart", e => {
      if (!lightbox.classList.contains("active") || e.touches.length !== 1) return;
      const t = e.touches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      swipeAxis = null;
      lastDx = 0;
      lastDy = 0;
      lightboxContent.classList.add("is-dragging");
    }, { passive: true });

    lightbox.addEventListener("touchmove", e => {
      if (!lightbox.classList.contains("active") || e.touches.length !== 1) return;
      e.preventDefault();
      const t = e.touches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;

      if (!swipeAxis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
        swipeAxis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      }

      if (swipeAxis === "x") {
        lastDx = dx;
        lightboxContent.style.transform = "translate3d(" + dx + "px, 0, 0)";
        lightboxContent.style.opacity = String(Math.max(0.45, 1 - Math.abs(dx) / 420));
      } else if (swipeAxis === "y") {
        lastDy = dy;
        lightboxContent.style.transform = "translate3d(0, " + dy + "px, 0)";
        lightboxContent.style.opacity = String(Math.max(0.25, 1 - Math.abs(dy) / 300));
      }
    }, { passive: false });

    lightbox.addEventListener("touchend", () => {
      if (!lightbox.classList.contains("active")) return;
      lightboxContent.classList.remove("is-dragging");

      if (swipeAxis === "x" && Math.abs(lastDx) > 45) {
        if (lastDx < 0) openLightboxAt(currentLightboxIndex + 1);
        else openLightboxAt(currentLightboxIndex - 1);
      } else if (swipeAxis === "y" && Math.abs(lastDy) > 65) {
        closeLightbox();
      } else {
        resetLightboxTransform();
      }
      swipeAxis = null;
    });
  }

  window.addEventListener("keydown", e => {
    if (!lightbox || !lightbox.classList.contains("active")) return;
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowLeft") openLightboxAt(currentLightboxIndex - 1);
    else if (e.key === "ArrowRight") openLightboxAt(currentLightboxIndex + 1);
  });

  // 5. SUBTLE RANDOM DIAGONAL ANGLE PER SHEEN PASS (UPDATES DURING DARK PAUSE)
  const sheenEl = document.querySelector(".bg-lacquer-sheen");
  if (sheenEl) {
    let lastDeg = 45;
    sheenEl.addEventListener("animationiteration", () => {
      let nextDeg = 32 + Math.random() * 26; // 32deg .. 58deg (always diagonal)
      if (Math.abs(nextDeg - lastDeg) < 5) {
        nextDeg = lastDeg > 45 ? 34 + Math.random() * 7 : 49 + Math.random() * 7;
      }
      lastDeg = nextDeg;
      sheenEl.style.setProperty("--sheen-deg", nextDeg.toFixed(1) + "deg");
    });
  }

  // 6. SMOOTH SCROLL
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", function (e) {
      const targetId = this.getAttribute("href");
      if (targetId === "#" || targetId === "#top") {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const targetElem = document.querySelector(targetId);
      if (targetElem) {
        e.preventDefault();
        const isMobile = window.innerWidth <= 768;
        const headerH = isMobile ? 8 : (stickyHeader ? Math.max(46, stickyHeader.offsetHeight - 10) : 56);
        const offsetPos = targetElem.getBoundingClientRect().top + window.pageYOffset - headerH;
        window.scrollTo({ top: offsetPos, behavior: "smooth" });
      }
    });
  });
})();
