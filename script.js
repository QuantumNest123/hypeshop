/* HypeShop — interactions + Apple-style mesh gradient hero canvas */
(() => {
  'use strict';

  document.documentElement.classList.add('js-on');

  // Viewport-aware tuning for particle systems (mobile = lighter)
  const isMobile = matchMedia('(max-width: 767px)').matches;
  const isTinyPhone = matchMedia('(max-width: 480px)').matches;

  /* ---------- Preloader: hide after intro ---------- */
  const preloader = document.getElementById('preloader');
  if (preloader) {
    // Lock scroll while intro plays
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const HIDE_AFTER = matchMedia('(prefers-reduced-motion: reduce)').matches ? 400 : 2700;

    const finishIntro = () => {
      preloader.classList.add('is-done');
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      // remove from DOM after fade-out completes
      setTimeout(() => preloader.remove(), 1300);
      // re-enable Lenis if it was paused
      window.__lenis?.start?.();
    };

    // Pause Lenis if available
    const tryPauseLenis = () => window.__lenis?.stop?.();
    window.addEventListener('load', () => {
      tryPauseLenis();
      setTimeout(finishIntro, HIDE_AFTER);
    });
    // Safety: if `load` never fires within 5s, force-finish anyway
    setTimeout(() => {
      if (document.body.contains(preloader)) finishIntro();
    }, 5000);
  }

  /* ---------- Lenis smooth inertia scroll ---------- */
  const setupLenis = () => {
    if (!window.Lenis || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      smoothTouch: false,
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
    });
    const rafLoop = (time) => { lenis.raf(time); requestAnimationFrame(rafLoop); };
    requestAnimationFrame(rafLoop);
    window.__lenis = lenis;
  };
  // Lenis script is loaded with `defer`, may not be ready yet.
  if (window.Lenis) setupLenis();
  else window.addEventListener('load', setupLenis);

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  revealEls.forEach((el) => {
    const siblings = Array.from(el.parentElement?.querySelectorAll('[data-reveal]') || []);
    const i = siblings.indexOf(el);
    el.style.setProperty('--reveal-delay', `${Math.min(i, 6) * 80}ms`);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
  revealEls.forEach((el) => io.observe(el));

  /* ---------- Nav: scrolled state ---------- */
  const nav = document.querySelector('.nav');
  const onScroll = () => {
    if (window.scrollY > 24) nav?.classList.add('is-scrolled');
    else nav?.classList.remove('is-scrolled');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Smooth-scroll for anchor links ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 70;
      if (window.__lenis) window.__lenis.scrollTo(top, { duration: 1.4 });
      else window.scrollTo({ top, behavior: 'smooth' });
      document.querySelector('.nav__links')?.classList.remove('is-open');
    });
  });

  /* ---------- Cursor-tracked glow on category cards ---------- */
  document.querySelectorAll('.cat').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--mx', `${x}%`);
      card.style.setProperty('--my', `${y}%`);
    });
  });

  /* ---------- Burger (mobile) ---------- */
  const burger = document.querySelector('.nav__burger');
  const navLinks = document.querySelector('.nav__links');
  if (burger && navLinks) {
    burger.addEventListener('click', () => {
      const open = navLinks.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- Floating Telegram badge (phone-only) ----------
     Shows ~2.5s after load, dismissable, dismissal persists across visits. */
  const floatingTg = document.getElementById('floatingTg');
  if (floatingTg) {
    const DISMISS_KEY = 'hsTgDismissed';
    let dismissed = false;
    try { dismissed = localStorage.getItem(DISMISS_KEY) === '1'; } catch (_) {}
    if (dismissed) {
      floatingTg.remove();
    } else {
      const reveal = () => {
        floatingTg.hidden = false;
        // double rAF so the initial state (opacity 0, translateY) is committed
        // before the transition triggers
        requestAnimationFrame(() => requestAnimationFrame(() => {
          floatingTg.classList.add('is-visible');
        }));
      };
      const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 400 : 2500;
      // Wait for preloader to finish (it locks scroll for ~2.7s)
      if (document.readyState === 'complete') setTimeout(reveal, delay);
      else window.addEventListener('load', () => setTimeout(reveal, delay));

      floatingTg.querySelector('.floating-tg__close')?.addEventListener('click', () => {
        floatingTg.classList.remove('is-visible');
        try { localStorage.setItem(DISMISS_KEY, '1'); } catch (_) {}
        setTimeout(() => floatingTg.remove(), 500);
      });
    }
  }

  /* ---------- Catalog carousel: initial swipe-hint nudge ---------- */
  const catGrid = document.querySelector('.cat-grid');
  if (catGrid && matchMedia('(max-width: 639px)').matches) {
    let hinted = false;
    const playHint = () => {
      if (hinted) return;
      hinted = true;
      const dist = Math.min(90, catGrid.clientWidth * 0.22);
      catGrid.scrollTo({ left: dist, behavior: 'smooth' });
      setTimeout(() => catGrid.scrollTo({ left: 0, behavior: 'smooth' }), 850);
    };
    // Fire when carousel scrolls into view (or after preloader if user lands on it)
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { setTimeout(playHint, 350); cio.disconnect(); }
      });
    }, { threshold: 0.4 });
    cio.observe(catGrid);
  }

  /* ===========================================================
     GLOBAL BACKGROUND CANVAS — Apple-style animated mesh
     Spans entire viewport (position: fixed), stays put on scroll.
     8 large soft "metaballs" drift along sine waves and blend
     additively. CSS `filter: blur(50px) saturate(150%)` merges
     them into a fluid mesh — Apple Vision Pro / Intelligence look.
     =========================================================== */
  const canvas = document.querySelector('.bg-canvas');
  if (canvas && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const ctx = canvas.getContext('2d');
    const DPR = Math.min(window.devicePixelRatio || 1, 1.5);

    let W = 0, H = 0;

    // hue values keep an Apple-cinematic palette: cyan, blue, violet, magenta, deep blue
    const blobs = [
      { ax: 0.18, ay: 0.22, rx: 0.20, ry: 0.16, r: 0.50, hue: 195, sat: 95, light: 60, a: 0.55, sp: 0.00018, ph: 0    },
      { ax: 0.82, ay: 0.28, rx: 0.18, ry: 0.18, r: 0.48, hue: 220, sat: 95, light: 58, a: 0.50, sp: 0.00022, ph: 1.2  },
      { ax: 0.65, ay: 0.55, rx: 0.20, ry: 0.16, r: 0.42, hue: 270, sat: 80, light: 56, a: 0.45, sp: 0.00026, ph: 2.4  },
      { ax: 0.25, ay: 0.62, rx: 0.20, ry: 0.18, r: 0.48, hue: 305, sat: 75, light: 60, a: 0.42, sp: 0.00020, ph: 3.6  },
      { ax: 0.50, ay: 0.18, rx: 0.16, ry: 0.12, r: 0.34, hue: 175, sat: 95, light: 62, a: 0.48, sp: 0.00028, ph: 4.8  },
      { ax: 0.50, ay: 0.78, rx: 0.18, ry: 0.10, r: 0.40, hue: 240, sat: 90, light: 55, a: 0.40, sp: 0.00024, ph: 6.0  },
      { ax: 0.12, ay: 0.85, rx: 0.10, ry: 0.10, r: 0.30, hue: 200, sat: 95, light: 58, a: 0.42, sp: 0.00030, ph: 7.2  },
      { ax: 0.88, ay: 0.80, rx: 0.10, ry: 0.10, r: 0.32, hue: 290, sat: 80, light: 60, a: 0.38, sp: 0.00026, ph: 8.4  },
    ];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width  = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Pre-build a single radial gradient for each blob's color
    const buildGradient = (b, x, y, R) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0.00, `hsla(${b.hue}, ${b.sat}%, ${b.light}%, ${b.a})`);
      g.addColorStop(0.55, `hsla(${b.hue}, ${b.sat}%, ${b.light - 10}%, ${b.a * 0.25})`);
      g.addColorStop(1.00, `hsla(${b.hue}, ${b.sat}%, ${b.light - 15}%, 0)`);
      return g;
    };

    let t0 = performance.now();
    // Throttle to ~30fps — metaballs move very slowly, no visual difference,
    // halves draw cost on a canvas that spans the full viewport.
    const FRAME_MS = 1000 / 30;
    let lastDraw = 0;
    const tick = (now) => {
      if (now - lastDraw < FRAME_MS) { raf = requestAnimationFrame(tick); return; }
      lastDraw = now;
      const t = now * 0.001;

      // Dark base — bluish near-black so blobs blend nicely
      ctx.globalCompositeOperation = 'source-over';
      const base = ctx.createLinearGradient(0, 0, 0, H);
      base.addColorStop(0, '#070912');
      base.addColorStop(1, '#040508');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, W, H);

      // Additive blending so blobs merge into iridescent mesh
      ctx.globalCompositeOperation = 'lighter';

      const m = Math.min(W, H);
      for (const b of blobs) {
        const x = (b.ax + Math.sin(t * b.sp * 1000 + b.ph) * b.rx) * W;
        const y = (b.ay + Math.cos(t * b.sp * 800  + b.ph * 0.7) * b.ry) * H;
        const R = b.r * m * (1 + 0.08 * Math.sin(t * 0.6 + b.ph));
        ctx.fillStyle = buildGradient(b, x, y, R);
        ctx.beginPath();
        ctx.arc(x, y, R, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(tick);
    };

    let raf = requestAnimationFrame(tick);

    // pause canvas when tab is hidden (perf)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && raf) { cancelAnimationFrame(raf); raf = null; }
      else if (!document.hidden && !raf) raf = requestAnimationFrame(tick);
    });
  } else if (canvas) {
    // Fallback static gradient if reduced-motion
    const ctx = canvas.getContext('2d');
    const w = canvas.width = canvas.offsetWidth;
    const h = canvas.height = canvas.offsetHeight;
    const g = ctx.createRadialGradient(w * .5, h * .4, 0, w * .5, h * .4, Math.max(w, h) * .8);
    g.addColorStop(0, '#1a2540');
    g.addColorStop(.5, '#0a0d14');
    g.addColorStop(1, '#050608');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  /* ===========================================================
     HERO SPARKLES — swarm of 320 glowing dots
     Each particle drifts slowly, lives a few seconds, fades in/out,
     re-spawns. Density highest around the Apple logo center bottom.
     Gives the «открыл сайт — ВАУ» depth feeling.
     =========================================================== */
  const sparkles = document.querySelector('.hero__sparkles');
  if (sparkles && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const sctx = sparkles.getContext('2d');
    const SDPR = Math.min(window.devicePixelRatio || 1, 2);
    let SW = 0, SH = 0;
    let mouseX = 0, mouseY = 0;

    const sResize = () => {
      const rect = sparkles.getBoundingClientRect();
      SW = rect.width; SH = rect.height;
      sparkles.width  = Math.round(SW * SDPR);
      sparkles.height = Math.round(SH * SDPR);
      sctx.setTransform(SDPR, 0, 0, SDPR, 0, 0);
    };
    sResize();
    window.addEventListener('resize', sResize);

    // Spawn position: bias toward the Apple logo zone (lower-center)
    const spawn = () => {
      // 65% bias toward bottom-center, 35% anywhere
      const biased = Math.random() < .65;
      const cx = SW * 0.5, cy = SH * 0.75;
      let x, y;
      if (biased) {
        // gaussian-ish: sum 3 randoms, normalized
        const r = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
        const rr = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
        x = cx + r * SW * 0.9;
        y = cy + rr * SH * 0.7;
      } else {
        x = Math.random() * SW;
        y = Math.random() * SH;
      }
      const palette = [195, 200, 210, 220]; // cyan→blue
      return {
        x, y,
        baseX: x, baseY: y,
        vx: (Math.random() - 0.5) * 0.15,
        vy: -0.12 - Math.random() * 0.25, // drift upward
        size: 0.6 + Math.random() * 2.2,
        life: 0,
        ttl: 2500 + Math.random() * 3500,
        hue: palette[(Math.random() * palette.length) | 0],
        twinkleSp: 0.002 + Math.random() * 0.004,
        twinklePh: Math.random() * Math.PI * 2,
        big: Math.random() < 0.08, // rare bigger «star» particles
      };
    };

    const N = isTinyPhone ? 110 : isMobile ? 160 : 320;
    const parts = Array.from({ length: N }, spawn);

    // Track mouse for subtle parallax
    sparkles.parentElement.addEventListener('mousemove', (e) => {
      const rect = sparkles.getBoundingClientRect();
      mouseX = (e.clientX - rect.left) / rect.width - 0.5;
      mouseY = (e.clientY - rect.top)  / rect.height - 0.5;
    });

    let sRaf = null;
    let sLast = performance.now();
    const sTick = (now) => {
      const dt = Math.min(40, now - sLast);
      sLast = now;
      sctx.clearRect(0, 0, SW, SH);

      // Parallax offset — particles "look at" cursor very subtly
      const px = mouseX * 14;
      const py = mouseY * 10;

      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.life += dt;
        if (p.life > p.ttl) {
          parts[i] = spawn();
          continue;
        }
        p.x += p.vx * (dt / 16);
        p.y += p.vy * (dt / 16);

        const lifeT = p.life / p.ttl;          // 0..1
        // smooth fade in/out (sine arch)
        const env = Math.sin(lifeT * Math.PI);
        const twinkle = 0.55 + 0.45 * Math.sin(now * p.twinkleSp + p.twinklePh);
        const alpha = env * twinkle * (p.big ? 0.95 : 0.7);
        if (alpha <= 0.01) continue;

        const sx = p.x + px * (p.big ? 1.6 : 0.8);
        const sy = p.y + py * (p.big ? 1.6 : 0.8);

        // Glow halo
        if (p.big || alpha > 0.5) {
          const glow = sctx.createRadialGradient(sx, sy, 0, sx, sy, p.size * (p.big ? 14 : 6));
          glow.addColorStop(0, `hsla(${p.hue}, 100%, 75%, ${alpha * 0.55})`);
          glow.addColorStop(1, `hsla(${p.hue}, 100%, 60%, 0)`);
          sctx.fillStyle = glow;
          sctx.beginPath();
          sctx.arc(sx, sy, p.size * (p.big ? 14 : 6), 0, Math.PI * 2);
          sctx.fill();
        }

        // Core dot
        sctx.fillStyle = `hsla(${p.hue}, 100%, ${p.big ? 90 : 80}%, ${alpha})`;
        sctx.beginPath();
        sctx.arc(sx, sy, p.size, 0, Math.PI * 2);
        sctx.fill();

        // Sparkle cross for big ones
        if (p.big && alpha > 0.4) {
          sctx.strokeStyle = `hsla(195, 100%, 95%, ${alpha * 0.5})`;
          sctx.lineWidth = 0.8;
          sctx.beginPath();
          sctx.moveTo(sx - p.size * 5, sy);
          sctx.lineTo(sx + p.size * 5, sy);
          sctx.moveTo(sx, sy - p.size * 5);
          sctx.lineTo(sx, sy + p.size * 5);
          sctx.stroke();
        }
      }

      sRaf = requestAnimationFrame(sTick);
    };
    sRaf = requestAnimationFrame(sTick);

    // Pause when hero scrolls out of view (saves GPU once user scrolls away)
    let sparklesInView = true;
    const sparkleIO = new IntersectionObserver((entries) => {
      const e = entries[0];
      sparklesInView = e.isIntersecting;
      if (!sparklesInView && sRaf) { cancelAnimationFrame(sRaf); sRaf = null; }
      else if (sparklesInView && !sRaf && !document.hidden) {
        sLast = performance.now();
        sRaf = requestAnimationFrame(sTick);
      }
    }, { rootMargin: '120px' });
    sparkleIO.observe(sparkles.parentElement || sparkles);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && sRaf) { cancelAnimationFrame(sRaf); sRaf = null; }
      else if (!document.hidden && !sRaf && sparklesInView) { sLast = performance.now(); sRaf = requestAnimationFrame(sTick); }
    });
  }

  /* ===========================================================
     APPLE LOGO CONSTELLATION — ~2200 twinkling dots that
     trace the Apple-logo silhouette. We rasterize the SVG path
     into an offscreen canvas, sample non-transparent pixels,
     pick N of them as fixed dot positions, then animate each
     dot with its own twinkle phase + occasional flicker.
     =========================================================== */
  const appleCanvas = document.querySelector('.hero__apple-canvas');
  if (appleCanvas && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const APP_DPR = Math.min(window.devicePixelRatio || 1, 2);
    const ctx = appleCanvas.getContext('2d');

    // Apple logo path (viewBox 170 x 200)
    const BODY_PATH = 'M125 105c-.1-19 15.5-28 16.2-28.4-8.8-12.9-22.6-14.7-27.5-14.9-11.7-1.2-22.8 6.9-28.7 6.9-5.9 0-15-6.7-24.8-6.5C46.9 62.3 35 69.7 28.4 81.1c-13.5 23.4-3.5 58.1 9.6 77.1 6.4 9.3 14 19.7 24 19.3 9.6-.4 13.3-6.2 24.8-6.2 11.5 0 14.9 6.2 24.9 6 10.3-.2 16.9-9.4 23.2-18.7 7.3-10.7 10.4-21.1 10.5-21.6-.2-.1-20.2-7.8-20.4-31Z';
    const LEAF_PATH = 'M107 39.4c5.3-6.4 8.9-15.4 7.9-24.4-7.6.3-16.8 5.1-22.3 11.5-4.9 5.7-9.2 14.8-8.1 23.6 8.5.6 17.2-4.3 22.5-10.7Z';
    const VBW = 170, VBH = 200;

    let dots = [];     // {x,y,size,hue,phase,sp,flickerAt}
    let CW = 0, CH = 0;

    // Build the dot constellation. We collect interior points via
    // Path2D.isPointInPath (works everywhere Path2D exists) and add
    // outline points via SVG getPointAtLength for a crisp silhouette.
    const buildDots = () => {
      const parent = appleCanvas.parentElement;
      const prect = parent.getBoundingClientRect();
      const rect = appleCanvas.getBoundingClientRect();
      CW = rect.width  || prect.width  || 600;
      CH = rect.height || prect.height || 700;
      if (CW < 4 || CH < 4) { CW = 600; CH = 700; }
      appleCanvas.width  = Math.round(CW * APP_DPR);
      appleCanvas.height = Math.round(CH * APP_DPR);
      appleCanvas.style.width  = CW + 'px';
      appleCanvas.style.height = CH + 'px';
      ctx.setTransform(APP_DPR, 0, 0, APP_DPR, 0, 0);

      const points = [];
      let bodyPath, leafPath;
      try { bodyPath = new Path2D(BODY_PATH); leafPath = new Path2D(LEAF_PATH); }
      catch (e) { bodyPath = leafPath = null; }

      // ---- Interior fill via isPointInPath (rejection sampling) ----
      if (bodyPath && leafPath) {
        // Use a small probe context (1×1 pixel) — we only need hit-testing
        const probe = document.createElement('canvas').getContext('2d');
        const want = isTinyPhone ? 800 : isMobile ? 1200 : 1800;
        let attempts = 0, got = 0;
        while (got < want && attempts < want * 6) {
          attempts++;
          const px = Math.random() * VBW;
          const py = Math.random() * VBH;
          if (probe.isPointInPath(bodyPath, px, py) ||
              probe.isPointInPath(leafPath, px, py)) {
            points.push([px / VBW, py / VBH]);
            got++;
          }
        }
      }

      // ---- Outline via inline SVG getTotalLength / getPointAtLength ----
      // (Adds a sharp silhouette no matter what.)
      try {
        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
        svg.style.position = 'absolute'; svg.style.opacity = '0';
        document.body.appendChild(svg);
        [BODY_PATH, LEAF_PATH].forEach((d) => {
          const p = document.createElementNS(svgNS, 'path');
          p.setAttribute('d', d);
          svg.appendChild(p);
          const L = p.getTotalLength();
          const step = 1.0; // pixel per sample on the contour
          for (let s = 0; s < L; s += step) {
            const pt = p.getPointAtLength(s);
            points.push([pt.x / VBW, pt.y / VBH]);
          }
        });
        svg.remove();
      } catch (e) { /* ignore — interior fill is enough */ }

      // Fallback: if nothing collected (very old browser) — make a rectangle
      if (points.length === 0) {
        for (let i = 0; i < 1500; i++) {
          points.push([0.1 + Math.random() * 0.8, 0.1 + Math.random() * 0.8]);
        }
      }

      // Shuffle
      for (let i = points.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const t = points[i]; points[i] = points[j]; points[j] = t;
      }

      // Cap to a manageable count — fewer dots on mobile for perf
      const CAP = isTinyPhone ? 1100 : isMobile ? 1600 : 2400;
      const N = Math.min(CAP, points.length);
      const palette = [190, 195, 200, 205, 215, 225];
      dots = points.slice(0, N).map(([nx, ny]) => {
        const big = Math.random() < 0.04;
        return {
          nx, ny,
          size: big ? 1.6 + Math.random() * 1.6 : 0.5 + Math.random() * 1.3,
          hue: palette[(Math.random() * palette.length) | 0],
          phase: Math.random() * Math.PI * 2,
          sp: 0.0015 + Math.random() * 0.0035,
          big,
          flickerAt: Math.random() * 6000 + 1000,
          flickerDur: 250,
          baseAlpha: 0.4 + Math.random() * 0.45,
        };
      });
    };

    const tryBuild = () => {
      const r = appleCanvas.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) { buildDots(); return true; }
      return false;
    };
    if (!tryBuild()) {
      requestAnimationFrame(() => {
        if (!tryBuild()) setTimeout(tryBuild, 200);
      });
    }
    window.addEventListener('resize', () => requestAnimationFrame(buildDots));
    // Rebuild after page fully loads (fonts settled, preloader gone)
    window.addEventListener('load', () => setTimeout(buildDots, 100));

    let appleRaf = null;
    let appleT0 = performance.now();
    const VIEWBOX_ASPECT = VBW / VBH; // 17/20 = 0.85 — natural Apple logo
    const appleTick = (now) => {
      const t = now - appleT0;
      ctx.clearRect(0, 0, CW, CH);

      // Diagnostic — visible 1px ring around canvas bounds
      if (window.__HS_DEBUG__) {
        ctx.strokeStyle = 'rgba(255,0,0,.6)';
        ctx.strokeRect(0.5, 0.5, CW - 1, CH - 1);
      }

      // Subtle global breathing — entire logo scales 1 ↔ 1.025
      const breathe = 1 + Math.sin(t * 0.0008) * 0.012;
      const cx = CW / 2, cy = CH / 2;

      /* Letterbox the silhouette: dots are normalized within the 17:20 viewBox,
         so we project them through a fixed-aspect display box regardless of the
         actual canvas dimensions. Otherwise a square or wide canvas would
         visually stretch the apple. */
      const canvasAspect = CW / CH;
      let displayW, displayH;
      if (canvasAspect > VIEWBOX_ASPECT) {
        displayH = CH;
        displayW = CH * VIEWBOX_ASPECT;
      } else {
        displayW = CW;
        displayH = CW / VIEWBOX_ASPECT;
      }

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        // Position with subtle breathing scale, projected through fixed-aspect box
        const lx = (d.nx - 0.5) * displayW * breathe + cx;
        const ly = (d.ny - 0.5) * displayH * breathe + cy;

        // Twinkle: smooth sine pulse + occasional flicker spike
        let alpha = d.baseAlpha * (0.55 + 0.45 * Math.sin(t * d.sp + d.phase));
        if (t > d.flickerAt && t < d.flickerAt + d.flickerDur) {
          alpha = Math.min(1, alpha * 2.5);
        } else if (t > d.flickerAt + d.flickerDur) {
          d.flickerAt = t + 1500 + Math.random() * 8000;
        }
        if (alpha < 0.04) continue;

        // Halo for bigger dots
        if (d.big) {
          const r = d.size * 6;
          const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
          g.addColorStop(0, `hsla(${d.hue}, 100%, 80%, ${alpha * 0.6})`);
          g.addColorStop(1, `hsla(${d.hue}, 100%, 60%, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(lx, ly, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Core point
        const light = d.big ? 92 : 78;
        ctx.fillStyle = `hsla(${d.hue}, 100%, ${light}%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(lx, ly, d.size, 0, Math.PI * 2);
        ctx.fill();
      }

      appleRaf = requestAnimationFrame(appleTick);
    };
    appleRaf = requestAnimationFrame(appleTick);

    // Pause apple constellation when hero scrolls out of view
    let appleInView = true;
    const appleIO = new IntersectionObserver((entries) => {
      const e = entries[0];
      appleInView = e.isIntersecting;
      if (!appleInView && appleRaf) { cancelAnimationFrame(appleRaf); appleRaf = null; }
      else if (appleInView && !appleRaf && !document.hidden) {
        appleT0 = performance.now();
        appleRaf = requestAnimationFrame(appleTick);
      }
    }, { rootMargin: '120px' });
    appleIO.observe(appleCanvas.parentElement || appleCanvas);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && appleRaf) { cancelAnimationFrame(appleRaf); appleRaf = null; }
      else if (!document.hidden && !appleRaf && appleInView) { appleT0 = performance.now(); appleRaf = requestAnimationFrame(appleTick); }
    });
  }

})();
