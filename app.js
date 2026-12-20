(() => {
  "use strict";

  const reduce =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    /[?&]static=1/.test(location.search);
  if (/[?&]static=1/.test(location.search)) {
    document.documentElement.classList.add("no-motion");
  }

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  /* ================================================================ */
  /*  Reveal on scroll                                                */
  /* ================================================================ */
  const reveals = $$(".reveal");
  // The hero never waits: it is visible even before any scroll observer runs.
  $$(".hero .reveal").forEach((el) => el.classList.add("in"));

  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("in"));
  } else {
    let ioFired = false;
    const io = new IntersectionObserver(
      (entries) => {
        ioFired = true;
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
    // Safety net: if the observer never answers, show everything anyway.
    window.setTimeout(() => {
      if (!ioFired) reveals.forEach((el) => el.classList.add("in"));
    }, 2000);
  }

  /* ================================================================ */
  /*  Envelope / letter                                               */
  /* ================================================================ */
  const stage = $("#letterStage");
  const envelope = $("#envelope");
  const paper = $("#letterPaper");
  let letterOpen = false;

  function openLetter() {
    if (letterOpen || !stage || !envelope || !paper) return;
    letterOpen = true;
    stage.classList.add("open");
    envelope.setAttribute("aria-expanded", "true");
    const showPaper = () => {
      paper.hidden = false;
      envelope.classList.add("gone");
    };
    if (reduce) showPaper();
    else window.setTimeout(showPaper, 620);
  }

  if (envelope) envelope.addEventListener("click", openLetter);

  const openBtn = $("#openLetter");
  if (openBtn) {
    openBtn.addEventListener("click", () => {
      if (letterOpen) return;
      window.setTimeout(openLetter, reduce ? 0 : 750);
    });
  }

  /* ================================================================ */
  /*  Notes                                                           */
  /* ================================================================ */
  const notes = $$(".note");
  const noteCount = $("#noteCount");

  function updateNoteCount() {
    const opened = notes.filter((b) => b.classList.contains("open")).length;
    if (noteCount) noteCount.textContent = opened + " of " + notes.length + " opened";
  }

  notes.forEach((note) => {
    note.addEventListener("click", () => {
      const on = note.classList.toggle("open");
      note.setAttribute("aria-expanded", String(on));
      const cue = $(".note-cue", note);
      if (cue) cue.textContent = on ? "tap to close" : "tap to open";
      updateNoteCount();
    });
  });
  updateNoteCount();

  /* ================================================================ */
  /*  The lamp                                                        */
  /* ================================================================ */
  const freeSec = $("#free");
  const freeBtn = $("#freeBtn");
  const freeMsg = $("#freeMsg");
  const lampWrap = $(".lamp-wrap");
  let freeOpen = false;

  function fireflyBurst(wrap) {
    if (!wrap) return;
    const total = 26;
    for (let i = 0; i < total; i++) {
      const f = document.createElement("span");
      f.className = "firefly-burst";
      f.setAttribute("aria-hidden", "true");
      const ang = (Math.PI * 2 * i) / total + Math.random() * 0.6;
      const dist = 90 + Math.random() * 170;
      f.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
      f.style.setProperty("--dy", (Math.sin(ang) * dist - 30).toFixed(1) + "px");
      f.style.setProperty("--dur", (1.6 + Math.random() * 1.6).toFixed(2) + "s");
      f.style.setProperty("--delay", (Math.random() * 0.3).toFixed(2) + "s");
      const size = (3 + Math.random() * 5).toFixed(1);
      f.style.width = size + "px";
      f.style.height = size + "px";
      f.addEventListener("animationend", () => f.remove(), { once: true });
      wrap.appendChild(f);
    }
  }

  if (freeBtn) {
    freeBtn.addEventListener("click", () => {
      if (freeOpen) return;
      freeOpen = true;
      if (freeSec) freeSec.classList.add("lit");
      freeBtn.classList.add("on");
      freeBtn.setAttribute("aria-expanded", "true");
      const label = $(".lamp-label", freeBtn);
      if (label) label.textContent = "You're here";
      if (freeMsg) {
        freeMsg.hidden = false;
        window.setTimeout(() => {
          if (!freeMsg) return;
          const r = freeMsg.getBoundingClientRect();
          if (r.bottom > window.innerHeight - 16) {
            freeMsg.scrollIntoView({
              behavior: reduce ? "auto" : "smooth",
              block: "center",
            });
          }
        }, 160);
      }
      if (!reduce) fireflyBurst(lampWrap);
    });
  }

  /* ================================================================ */
  /*  Night sky (stars, fireflies, a shooting star)                   */
  /* ================================================================ */
  try {
    const sky = $("#sky");
    const ctx = sky.getContext("2d");
    let W = 0;
    let H = 0;
    let stars = [];
    let motes = [];
    let shooting = null;
    let nextShot = 2.4;
    let prevT = 0;

    function buildSky() {
      W = window.innerWidth;
      H = window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sky.width = Math.round(W * dpr);
      sky.height = Math.round(H * dpr);
      sky.style.width = W + "px";
      sky.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.round(Math.min(230, Math.max(70, (W * H) / 8500)));
      stars = [];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.96,
          r: 0.35 + Math.random() * 1.25,
          a: 0.22 + Math.random() * 0.62,
          sp: 0.35 + Math.random() * 1.35,
          ph: Math.random() * Math.PI * 2,
          warm: Math.random() < 0.24,
          dx: (Math.random() - 0.5) * 1.6,
          dy: (Math.random() - 0.5) * 1.0,
        });
      }
      motes = [];
      for (let i = 0; i < 9; i++) {
        motes.push({
          bx: Math.random() * W,
          by: H * (0.32 + Math.random() * 0.62),
          r: 0.9 + Math.random() * 1.5,
          ph: Math.random() * Math.PI * 2,
          sp: 0.12 + Math.random() * 0.22,
          ax: 16 + Math.random() * 44,
          ay: 10 + Math.random() * 28,
        });
      }
      if (reduce) drawSky(0, 0);
    }

    function drawSky(t, dt) {
      ctx.clearRect(0, 0, W, H);

      for (const s of stars) {
        if (!reduce) {
          s.x += s.dx * dt * 0.5;
          s.y += s.dy * dt * 0.5;
          if (s.x < -3) s.x = W + 3;
          else if (s.x > W + 3) s.x = -3;
          if (s.y < -3) s.y = H + 3;
          else if (s.y > H + 3) s.y = -3;
        }
        const tw = reduce ? s.a : s.a * (0.55 + 0.45 * Math.sin(t * s.sp + s.ph));
        const rgb = s.warm ? "255,214,160" : "222,232,255";
        if (s.r > 1.05) {
          ctx.beginPath();
          ctx.fillStyle = "rgba(" + rgb + "," + (tw * 0.13).toFixed(3) + ")";
          ctx.arc(s.x, s.y, s.r * 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.fillStyle = "rgba(" + rgb + "," + tw.toFixed(3) + ")";
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (reduce) return;

      for (const m of motes) {
        const x = m.bx + Math.sin(t * m.sp + m.ph) * m.ax;
        const y = m.by + Math.cos(t * m.sp * 0.72 + m.ph) * m.ay;
        const a = 0.2 + 0.34 * (0.5 + 0.5 * Math.sin(t * 1.3 + m.ph));
        ctx.beginPath();
        ctx.fillStyle = "rgba(255,190,120," + (a * 0.28).toFixed(3) + ")";
        ctx.arc(x, y, m.r * 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.fillStyle = "rgba(255,222,172," + a.toFixed(3) + ")";
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!shooting && t > nextShot) {
        shooting = {
          x: W * (0.12 + Math.random() * 0.62),
          y: H * (0.06 + Math.random() * 0.24),
          vx: 330 + Math.random() * 150,
          vy: 110 + Math.random() * 70,
          life: 0,
          max: 0.85 + Math.random() * 0.45,
        };
        nextShot = t + 7 + Math.random() * 7;
      }
      if (shooting) {
        shooting.life += dt;
        shooting.x += shooting.vx * dt;
        shooting.y += shooting.vy * dt;
        const k = shooting.life / shooting.max;
        if (k >= 1) {
          shooting = null;
        } else {
          const a = Math.sin(Math.PI * k) * 0.85;
          const len = Math.sqrt(shooting.vx * shooting.vx + shooting.vy * shooting.vy);
          const tx = shooting.x - (shooting.vx / len) * 86;
          const ty = shooting.y - (shooting.vy / len) * 86;
          const g = ctx.createLinearGradient(shooting.x, shooting.y, tx, ty);
          g.addColorStop(0, "rgba(255,244,220," + a.toFixed(3) + ")");
          g.addColorStop(1, "rgba(255,244,220,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(shooting.x, shooting.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.beginPath();
          ctx.fillStyle = "rgba(255,250,236," + a.toFixed(3) + ")";
          ctx.arc(shooting.x, shooting.y, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function frame(ms) {
      const t = ms / 1000;
      const dt = prevT ? Math.min(0.05, t - prevT) : 0.016;
      prevT = t;
      drawSky(t, dt);
      window.requestAnimationFrame(frame);
    }

    buildSky();
    if (!reduce) window.requestAnimationFrame(frame);

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(buildSky, 140);
    });
  } catch (err) {
    /* The page still works without the star field. */
  }
})();
