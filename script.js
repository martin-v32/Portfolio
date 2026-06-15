/* =========================================================
   Martin Vasilovski — Portfolio interactions
   Vanilla JS · no dependencies · accessibility-aware.
   ========================================================= */
(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const body = document.body;
  const lerp = (a, b, n) => a + (b - a) * n;

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* =======================================================
     Intro loader → reveals the hero
     ======================================================= */
  const intro = document.getElementById("intro");

  function startHero() {
    body.classList.add("intro-done");
    body.classList.remove("intro-active");
  }

  // Allow skipping the intro (e.g. ?nointro) for previews / deep links.
  const skipIntro = /[?&#]nointro\b/.test(location.search + location.hash);

  if (reduced || skipIntro || !intro) {
    startHero();
    if (intro) intro.style.display = "none";
  } else {
    body.classList.add("intro-active");
    const countEl = document.getElementById("introCount");
    const fillEl = document.getElementById("introFill");
    const dur = 1100;
    const start = performance.now();

    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 2);
      const val = Math.round(eased * 100);
      countEl.textContent = val;
      fillEl.style.width = val + "%";
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        intro.classList.add("is-done");
        startHero();
        setTimeout(() => {
          intro.style.display = "none";
        }, 950);
      }
    };
    requestAnimationFrame(tick);
  }

  /* =======================================================
     Split-text wrapping (for [data-split] headlines)
     ======================================================= */
  document.querySelectorAll("[data-split]").forEach((el) => {
    el.innerHTML =
      '<span class="line-mask"><span class="line-inner">' +
      el.innerHTML +
      "</span></span>";
  });

  /* =======================================================
     Reveal on scroll (+ stagger + split)
     ======================================================= */
  const revealEls = document.querySelectorAll("[data-reveal], [data-split]");

  // Stagger children inside grids
  document
    .querySelectorAll(".skills__grid, .socials, .edu__grid, .timeline")
    .forEach((grid) => {
      [...grid.children].forEach((child, i) => {
        if (child.hasAttribute("data-reveal")) {
          child.style.transitionDelay = i * 80 + "ms";
        }
      });
    });

  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));

    // Proficiency bars
    const profs = document.querySelectorAll(".prof");
    const profIO = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-visible");
          obs.unobserve(e.target);
        });
      },
      { threshold: 0.4 }
    );
    profs.forEach((p) => profIO.observe(p));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
    document.querySelectorAll(".prof").forEach((p) => p.classList.add("is-visible"));
  }

  /* =======================================================
     Animated counters
     ======================================================= */
  const counters = document.querySelectorAll(".stat__num[data-count]");
  function animateCount(el) {
    const target = parseInt(el.dataset.count, 10);
    const dur = 1500;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(eased * target);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    };
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window && !reduced) {
    const countIO = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((c) => countIO.observe(c));
  } else {
    counters.forEach((c) => (c.textContent = c.dataset.count));
  }

  /* =======================================================
     Nav: scrolled state, hide-on-scroll, progress, scrollspy
     ======================================================= */
  const nav = document.getElementById("nav");
  const progress = document.querySelector(".scroll-progress");
  let lastY = window.scrollY;

  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 24);
    if (y > 640 && y > lastY + 6) nav.classList.add("is-hidden");
    else if (y < lastY - 6) nav.classList.remove("is-hidden");
    lastY = y;

    const max = document.body.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Scrollspy — highlight active nav link
  const navLinks = document.querySelectorAll("[data-nav]");
  const sections = [...navLinks]
    .map((l) => document.querySelector(l.getAttribute("href")))
    .filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const id = "#" + e.target.id;
          navLinks.forEach((l) =>
            l.classList.toggle("is-active", l.getAttribute("href") === id)
          );
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* =======================================================
     Custom cursor + spotlight (desktop, fine pointer only)
     ======================================================= */
  if (finePointer && !reduced) {
    body.classList.add("has-cursor");
    const cursor = document.querySelector(".cursor");
    const dot = document.querySelector(".cursor__dot");
    const ring = document.querySelector(".cursor__ring");
    const spotlight = document.querySelector(".spotlight");

    let mx = window.innerWidth / 2,
      my = window.innerHeight / 2;
    let rx = mx,
      ry = my,
      sx = mx,
      sy = my;

    window.addEventListener(
      "pointermove",
      (e) => {
        mx = e.clientX;
        my = e.clientY;
        dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
      },
      { passive: true }
    );
    window.addEventListener("pointerdown", () => cursor.classList.add("is-down"));
    window.addEventListener("pointerup", () => cursor.classList.remove("is-down"));

    const render = () => {
      rx = lerp(rx, mx, 0.18);
      ry = lerp(ry, my, 0.18);
      sx = lerp(sx, mx, 0.08);
      sy = lerp(sy, my, 0.08);
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      spotlight.style.setProperty("--sx", sx + "px");
      spotlight.style.setProperty("--sy", sy + "px");
      requestAnimationFrame(render);
    };
    requestAnimationFrame(render);

    // Grow on interactive hover
    document
      .querySelectorAll("a, button, .skill-card, .stat, .social, .edu-card, .tl-card, [data-cursor]")
      .forEach((el) => {
        el.addEventListener("mouseenter", () => cursor.classList.add("is-hover"));
        el.addEventListener("mouseleave", () => cursor.classList.remove("is-hover"));
      });

    /* ---------- Magnetic elements ---------- */
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      const strength = 0.32;
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transform = "";
      });
    });

    /* ---------- 3D tilt cards + skill glow ---------- */
    document.querySelectorAll("[data-tilt]").forEach((el) => {
      const max = 7;
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rotX = (0.5 - py) * max;
        const rotY = (px - 0.5) * max;
        el.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
        if (el.classList.contains("skill-card")) {
          el.style.setProperty("--mx", e.clientX - r.left + "px");
          el.style.setProperty("--my", e.clientY - r.top + "px");
        }
      });
      el.addEventListener("mouseleave", () => {
        el.style.transform = "";
      });
    });
  }

  /* =======================================================
     Smooth in-page scrolling (with nav offset)
     ======================================================= */
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href");
      if (id === "#" || id === "#top") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    });
  });
})();
