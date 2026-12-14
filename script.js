(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

  /* ================= NAVBAR & MOBILE MENU ================= */
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('nav-hamburger');
  const navLinksWrap = document.getElementById('nav-links');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));

  if (hamburger && navLinksWrap) {
    const setMenu = (open) => {
      navLinksWrap.classList.toggle('is-open', open);
      hamburger.setAttribute('aria-expanded', String(open));
    };

    hamburger.addEventListener('click', () => {
      setMenu(!navLinksWrap.classList.contains('is-open'));
    });
    navLinks.forEach((link) => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('pointerdown', (e) => {
      if (navbar && !navbar.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  /* ================= 3-LAYER SCROLL-REACTIVE SNOW + CONFETTI ================= */
  const canvas = document.getElementById('snow-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const maxDpr = isTouchDevice ? 1.5 : 2;
  let width = 0;
  let height = 0;
  let dpr = 1;

  let blizzardMode = false;
  let scrollVelocity = 0;
  let lastFrameScrollY = window.scrollY;
  let lastFrameTime = 0;
  const pointer = { x: -9999, y: -9999, active: false };
  const flakes = [];

  function createFlake(layer) {
    const depthScale = layer === 0 ? 0.45 : layer === 1 ? 0.85 : 1.45;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      layer,
      r: (Math.random() * 2 + 1.1) * depthScale,
      speedY: (Math.random() * 0.55 + 0.35) * depthScale,
      speedX: (Math.random() - 0.5) * 0.4 * depthScale,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: Math.random() * 0.018 + 0.008,
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.015,
      isCrystal: layer === 1 && Math.random() < 0.45,
      isGold: Math.random() < (layer === 2 ? 0.32 : 0.16),
      alpha: layer === 0 ? 0.28 : layer === 1 ? 0.55 : 0.72,
    };
  }

  // Adds or trims flakes without moving the ones already on screen.
  function syncFlakes() {
    const base = Math.min(95, Math.floor(width / 16));
    const total = blizzardMode ? Math.floor(base * 1.85) : base;
    while (flakes.length < total) {
      const i = flakes.length;
      flakes.push(createFlake(i % 5 === 0 ? 2 : i % 2 === 0 ? 1 : 0));
    }
    flakes.length = total;
  }

  function resizeCanvas() {
    if (!ctx) return;
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;

    flakes.forEach((f) => {
      f.x *= nextWidth / width;
      f.y *= nextHeight / height;
    });
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    syncFlakes();
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const snowToggle = document.getElementById('snow-toggle');
  if (snowToggle) {
    snowToggle.addEventListener('click', () => {
      blizzardMode = !blizzardMode;
      snowToggle.setAttribute('aria-pressed', String(blizzardMode));
      const label = snowToggle.querySelector('.snow-toggle-label');
      if (label) label.textContent = blizzardMode ? 'Blizzard Magic' : 'Cozy Snow';
      syncFlakes();
    });
  }

  // Mouse only: a tap on a phone would otherwise leave a "hole" in the snow.
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  }, { passive: true });

  document.documentElement.addEventListener('mouseleave', () => {
    pointer.active = false;
  });

  const confetti = [];
  const confettiColors = ['#f5df96', '#d4af37', '#ffffff', '#1d6b5d', '#c83e4d'];

  function spawnConfettiBurst() {
    if (prefersReducedMotion || !ctx) return;
    const originX = width / 2;
    const originY = window.innerHeight * 0.55;
    const count = isTouchDevice ? 70 : 110;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = Math.random() * 8 + 3;
      confetti.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 4,
        size: Math.random() * 7 + 4,
        color: confettiColors[i % confettiColors.length],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        life: 1,
      });
    }
  }

  function drawCrystal(x, y, radius, rotation, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const angle = rotation + (i * Math.PI) / 3;
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius;
      ctx.moveTo(x - dx, y - dy);
      ctx.lineTo(x + dx, y + dy);
    }
    ctx.stroke();
  }

  function animateCanvas(now) {
    // dt is elapsed time in 60fps frames, so speed matches on 30, 60 and 120Hz screens.
    const dt = lastFrameTime ? Math.max(0.1, Math.min((now - lastFrameTime) / (1000 / 60), 3)) : 1;
    lastFrameTime = now;

    const scrollY = window.scrollY;
    const perFrame = (scrollY - lastFrameScrollY) / dt;
    lastFrameScrollY = scrollY;
    const target = Math.max(-24, Math.min(24, perFrame));
    scrollVelocity += (target - scrollVelocity) * (1 - Math.pow(0.85, dt));
    const scrollPush = scrollVelocity * (isTouchDevice ? 0.3 : 0.5);

    ctx.clearRect(0, 0, width, height);
    const boost = blizzardMode ? 1.45 : 1;

    for (const f of flakes) {
      const depthFactor = f.layer === 0 ? 0.4 : f.layer === 1 ? 0.85 : 1.45;
      f.swayPhase += f.swaySpeed * dt;
      f.rotation += f.vr * dt;

      let windX = Math.sin(f.swayPhase) * 0.35 * depthFactor;
      let windY = 0;

      if (pointer.active) {
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 110 && dist > 1) {
          const force = ((110 - dist) / 110) * 1.4 * depthFactor;
          windX += (dx / dist) * force;
          windY += (dy / dist) * force;
        }
      }

      f.x += (f.speedX * boost + windX) * dt;
      f.y += (f.speedY * boost + windY - scrollPush * depthFactor) * dt;

      if (f.y > height + 16) {
        f.y = -14;
        f.x = Math.random() * width;
      } else if (f.y < -18) {
        f.y = height + 14;
        f.x = Math.random() * width;
      }
      if (f.x > width + 16) f.x = -14;
      if (f.x < -16) f.x = width + 14;

      const color = f.isGold
        ? `rgba(245, 223, 150, ${f.alpha})`
        : `rgba(255, 255, 255, ${f.alpha})`;

      if (f.isCrystal) {
        drawCrystal(f.x, f.y, f.r * 1.75, f.rotation, color);
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }

    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 0.14 * dt;
      c.vx *= Math.pow(0.99, dt);
      c.rotation += c.vr * dt;
      c.life -= 0.01 * dt;

      if (c.life <= 0) {
        confetti.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rotation);
      ctx.globalAlpha = c.life;
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }

    requestAnimationFrame(animateCanvas);
  }
  if (ctx && !prefersReducedMotion) requestAnimationFrame(animateCanvas);

  /* ================= 3D TILT CARDS ================= */
  if (!prefersReducedMotion && !isTouchDevice) {
    const tiltCards = document.querySelectorAll('.tilt-card');
    tiltCards.forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const rx = ((y / rect.height) - 0.5) * -7;
        const ry = ((x / rect.width) - 0.5) * 7;

        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
        card.style.setProperty('--mx', `${(x / rect.width) * 100}%`);
        card.style.setProperty('--my', `${(y / rect.height) * 100}%`);
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ================= SCROLL PARALLAX, TIMELINE & CHAPTER PILL ================= */
  const scrollBar = document.getElementById('scroll-progress');
  const timeline = document.getElementById('timeline');
  const timelineFill = document.getElementById('timeline-fill');
  const traveler = document.getElementById('timeline-traveler');
  const chapterLabel = document.getElementById('chapter-label');
  const chapterEra = document.getElementById('chapter-era');
  const heroParallax = document.getElementById('hero-parallax');
  const ambientOrbs = Array.from(document.querySelectorAll('.ambient-orb'));
  const chapterSections = Array.from(document.querySelectorAll('[data-chapter]'));
  const timelineItems = Array.from(document.querySelectorAll('.timeline-item'));
  const narrowScreen = window.matchMedia('(max-width: 768px)');
  // Scroll-linked parallax lags behind touch scrolling and looks jittery, so desktop only.
  const useParallax = !prefersReducedMotion && !isTouchDevice;

  // Positions are measured only when the layout changes, never while scrolling.
  let layout = { viewport: 0, maxScroll: 0, timelineTop: 0, timelineHeight: 0, sections: [], items: [] };
  let scrollQueued = false;

  function measure() {
    const offset = window.scrollY;
    const top = (el) => el.getBoundingClientRect().top + offset;
    const timelineRect = timeline ? timeline.getBoundingClientRect() : null;
    layout = {
      viewport: window.innerHeight,
      maxScroll: document.documentElement.scrollHeight - window.innerHeight,
      timelineTop: timelineRect ? timelineRect.top + offset : 0,
      timelineHeight: timelineRect ? timelineRect.height : 0,
      sections: chapterSections.map((el) => ({ el, top: top(el) })),
      items: timelineItems
        .filter((el) => !el.classList.contains('is-hidden'))
        .map((el) => ({ el, top: top(el) })),
    };
    queueScrollUpdate();
  }

  function setText(el, value) {
    if (el && el.textContent !== value) el.textContent = value;
  }

  function updateScrollEffects() {
    scrollQueued = false;
    const scrollTop = window.scrollY;
    const { viewport, maxScroll } = layout;

    if (navbar) {
      navbar.classList.toggle('is-scrolled', scrollTop > 40);
    }

    const progress = maxScroll > 0 ? Math.max(0, Math.min(1, scrollTop / maxScroll)) : 0;
    if (scrollBar) scrollBar.style.transform = `scaleX(${progress})`;

    if (useParallax) {
      if (heroParallax && scrollTop < viewport * 1.1) {
        heroParallax.style.transform = `translate3d(0, ${scrollTop * 0.22}px, 0)`;
        heroParallax.style.opacity = String(Math.max(0, 1 - scrollTop / (viewport * 0.85)));
      }

      ambientOrbs.forEach((orb) => {
        const speed = parseFloat(orb.dataset.parallax || '0.1');
        orb.style.transform = `translate3d(0, ${scrollTop * speed}px, 0)`;
      });
    }

    if (timelineFill && layout.timelineHeight) {
      const raw = (scrollTop + viewport * 0.55 - layout.timelineTop) / layout.timelineHeight;
      const fill = Math.max(0, Math.min(1, raw));
      // The narrow-screen line is not centred, so it has no horizontal shift.
      const shift = narrowScreen.matches ? '' : 'translateX(-50%) ';
      timelineFill.style.transform = `${shift}scaleY(${fill})`;
      if (traveler) {
        traveler.style.transform = `translate3d(-50%, ${fill * layout.timelineHeight}px, 0)`;
      }
    }

    if (chapterLabel && layout.sections.length) {
      let current = layout.sections[0].el;
      for (const sec of layout.sections) {
        if (sec.top <= scrollTop + viewport * 0.42) current = sec.el;
      }
      setText(chapterLabel, current.dataset.chapter || '');
      let activeEra = current.dataset.era || '';

      if (current.id === 'journey') {
        for (const item of layout.items) {
          if (item.top <= scrollTop + viewport * 0.52) {
            activeEra = item.el.dataset.era || activeEra;
          }
        }
      }
      setText(chapterEra, activeEra);

      navLinks.forEach((link) => {
        const targetId = link.getAttribute('href')?.slice(1);
        link.classList.toggle('is-active', targetId === current.id);
      });
    }
  }

  function queueScrollUpdate() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(updateScrollEffects);
  }

  // Alternate sides based on what is visible, so filtering keeps a clean zig-zag.
  function alignTimeline() {
    timelineItems
      .filter((item) => !item.classList.contains('is-hidden'))
      .forEach((item, i) => item.classList.toggle('is-right', i % 2 === 1));
  }
  alignTimeline();

  window.addEventListener('scroll', queueScrollUpdate, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  measure();

  /* ================= INTERSECTION REVEALS & COUNTERS ================= */
  const revealTargets = document.querySelectorAll('.reveal-up, .timeline-item');
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  revealTargets.forEach((el) => revealObserver.observe(el));

  // Once revealed, drop the class so its slow transition stops overriding hover effects.
  document.querySelectorAll('.reveal-up').forEach((el) => {
    el.addEventListener('transitionend', function done(e) {
      if (e.target !== el || e.propertyName !== 'transform') return;
      el.classList.remove('reveal-up', 'is-visible');
      el.removeEventListener('transitionend', done);
    });
  });

  const counters = document.querySelectorAll('.counter');
  const counterObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        const target = parseInt(el.dataset.target, 10) || 0;
        if (prefersReducedMotion) {
          el.textContent = target;
          counterObserver.unobserve(el);
          continue;
        }
        const duration = 1200;
        const start = performance.now();
        function tick(now) {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(eased * target);
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        counterObserver.unobserve(el);
      }
    },
    { threshold: 0.4 }
  );
  counters.forEach((c) => counterObserver.observe(c));

  /* ================= TIMELINE CHAPTER FILTERS ================= */
  const filterBtns = document.querySelectorAll('.filter-btn');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      const filter = btn.dataset.filter;
      timelineItems.forEach((item) => {
        const match = filter === 'all' || item.dataset.category === filter;
        if (match) {
          item.classList.remove('is-hidden');
          requestAnimationFrame(() => item.classList.add('is-visible'));
        } else {
          item.classList.add('is-hidden');
        }
      });

      alignTimeline();
      measure();
    });
  });

  /* ================= SECRET SANTA GIFT REVEAL ================= */
  const giftBox = document.getElementById('gift-box');
  const santaCard = document.getElementById('santa-card');
  const replayBtn = document.getElementById('replay-confetti');

  if (giftBox && santaCard) {
    giftBox.addEventListener('click', () => {
      if (giftBox.classList.contains('is-opening')) return;
      giftBox.classList.add('is-opening');
      spawnConfettiBurst();

      setTimeout(() => {
        giftBox.style.display = 'none';
        santaCard.hidden = false;
        santaCard.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }, 520);
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', spawnConfettiBurst);
  }
})();
