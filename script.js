(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

  /* ================= NAVBAR & MOBILE MENU ================= */
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('nav-hamburger');
  const navLinksWrap = document.getElementById('nav-links');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));

  if (hamburger && navLinksWrap) {
    hamburger.addEventListener('click', () => {
      const open = navLinksWrap.classList.toggle('is-open');
      hamburger.setAttribute('aria-expanded', String(open));
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        navLinksWrap.classList.remove('is-open');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ================= 3-LAYER SCROLL-REACTIVE SNOW + CONFETTI ================= */
  const canvas = document.getElementById('snow-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  let blizzardMode = false;
  let scrollVelocity = 0;
  let lastScrollY = window.scrollY;
  const pointer = { x: -9999, y: -9999, active: false };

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

  let flakes = [];
  function initFlakes() {
    const base = Math.min(95, Math.floor(width / 16));
    const total = blizzardMode ? Math.floor(base * 1.85) : base;
    flakes = Array.from({ length: total }, (_, i) => {
      const layer = i % 5 === 0 ? 2 : i % 2 === 0 ? 1 : 0;
      return createFlake(layer);
    });
  }
  initFlakes();

  const snowToggle = document.getElementById('snow-toggle');
  if (snowToggle) {
    snowToggle.addEventListener('click', () => {
      blizzardMode = !blizzardMode;
      snowToggle.setAttribute('aria-pressed', String(blizzardMode));
      const label = snowToggle.querySelector('.snow-toggle-label');
      if (label) label.textContent = blizzardMode ? 'Blizzard Magic' : 'Cozy Snow';
      initFlakes();
    });
  }

  window.addEventListener('mousemove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    pointer.active = false;
  });

  const confetti = [];
  const confettiColors = ['#f5df96', '#d4af37', '#ffffff', '#1d6b5d', '#c83e4d'];

  function spawnConfettiBurst() {
    if (prefersReducedMotion || !ctx) return;
    const originX = width / 2;
    const originY = height * 0.55;
    for (let i = 0; i < 110; i++) {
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
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-radius, 0);
      ctx.lineTo(radius, 0);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
  }

  window.addEventListener('resize', () => {
    if (!canvas) return;
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    initFlakes();
  });

  function animateCanvas() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    if (!prefersReducedMotion) {
      const boost = blizzardMode ? 1.45 : 1;
      scrollVelocity *= 0.92;

      for (const f of flakes) {
        const depthFactor = f.layer === 0 ? 0.4 : f.layer === 1 ? 0.85 : 1.45;
        f.swayPhase += f.swaySpeed;
        f.rotation += f.vr;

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

        f.x += (f.speedX * boost) + windX + (scrollVelocity * 0.08 * depthFactor);
        f.y += (f.speedY * boost) + windY - (scrollVelocity * 0.24 * depthFactor);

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
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.14;
        c.vx *= 0.99;
        c.rotation += c.vr;
        c.life -= 0.01;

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
    }

    requestAnimationFrame(animateCanvas);
  }
  animateCanvas();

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
  const chapterLabel = document.getElementById('chapter-label');
  const chapterEra = document.getElementById('chapter-era');
  const heroParallax = document.getElementById('hero-parallax');
  const ambientOrbs = Array.from(document.querySelectorAll('.ambient-orb'));
  const chapterSections = Array.from(document.querySelectorAll('[data-chapter]'));
  const timelineItems = Array.from(document.querySelectorAll('.timeline-item'));

  function updateScrollEffects() {
    const scrollTop = window.scrollY;
    const delta = scrollTop - lastScrollY;
    lastScrollY = scrollTop;
    scrollVelocity = Math.max(-45, Math.min(45, scrollVelocity + delta * 0.45));

    if (navbar) {
      navbar.classList.toggle('is-scrolled', scrollTop > 40);
    }

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    if (scrollBar) scrollBar.style.width = `${progress}%`;

    if (!prefersReducedMotion) {
      if (heroParallax && scrollTop < window.innerHeight * 1.1) {
        const shift = scrollTop * 0.22;
        const fade = Math.max(0, 1 - scrollTop / (window.innerHeight * 0.85));
        heroParallax.style.transform = `translateY(${shift}px)`;
        heroParallax.style.opacity = String(fade);
      }

      ambientOrbs.forEach((orb) => {
        const speed = parseFloat(orb.dataset.parallax || '0.1');
        orb.style.transform = `translate3d(0, ${scrollTop * speed}px, 0)`;
      });
    }

    if (timeline && timelineFill) {
      const rect = timeline.getBoundingClientRect();
      const viewportMid = window.innerHeight * 0.55;
      const rawFill = ((viewportMid - rect.top) / rect.height) * 100;
      const clampedFill = Math.max(0, Math.min(100, rawFill));
      timelineFill.style.height = `${clampedFill}%`;
    }

    if (chapterLabel && chapterSections.length) {
      let currentSec = chapterSections[0];
      for (const sec of chapterSections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.42) {
          currentSec = sec;
        }
      }
      chapterLabel.textContent = currentSec.dataset.chapter || '';
      let activeEra = currentSec.dataset.era || '';

      if (currentSec.id === 'journey') {
        for (const item of timelineItems) {
          if (item.classList.contains('is-hidden')) continue;
          const r = item.getBoundingClientRect();
          if (r.top <= window.innerHeight * 0.52) {
            activeEra = item.dataset.era || activeEra;
          }
        }
      }
      if (chapterEra) chapterEra.textContent = activeEra;

      navLinks.forEach((link) => {
        const targetId = link.getAttribute('href')?.slice(1);
        link.classList.toggle('is-active', targetId === currentSec.id);
      });
    }
  }

  window.addEventListener('scroll', updateScrollEffects, { passive: true });
  updateScrollEffects();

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

      setTimeout(updateScrollEffects, 60);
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
      }, 520);
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', spawnConfettiBurst);
  }
})();
