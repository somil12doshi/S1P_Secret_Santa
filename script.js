(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= CANVAS SNOW + CONFETTI ================= */
  const canvas = document.getElementById('snow-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const snowCount = Math.min(70, Math.floor(width / 22));
  const flakes = Array.from({ length: snowCount }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 2.4 + 0.8,
    speedY: Math.random() * 0.7 + 0.25,
    speedX: (Math.random() - 0.5) * 0.35,
    isGold: Math.random() < 0.22,
    alpha: Math.random() * 0.5 + 0.25,
  }));

  const confetti = [];
  const confettiColors = ['#f3d98b', '#d4af37', '#ffffff', '#185746', '#c83e4d'];

  function spawnConfettiBurst() {
    if (prefersReducedMotion || !ctx) return;
    const originX = width / 2;
    const originY = height * 0.55;
    for (let i = 0; i < 95; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = Math.random() * 7 + 3;
      confetti.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 3.5,
        size: Math.random() * 6 + 4,
        color: confettiColors[i % confettiColors.length],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.2,
        life: 1,
      });
    }
  }

  function resizeCanvas() {
    if (!canvas) return;
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);

  function animateCanvas() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    if (!prefersReducedMotion) {
      for (const f of flakes) {
        f.y += f.speedY;
        f.x += f.speedX;
        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.isGold
          ? `rgba(243, 217, 139, ${f.alpha})`
          : `rgba(255, 255, 255, ${f.alpha * 0.7})`;
        ctx.fill();
      }

      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.14;
        c.vx *= 0.99;
        c.rotation += c.vr;
        c.life -= 0.011;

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

  /* ================= SCROLL PROGRESS & TIMELINE LINE ================= */
  const scrollBar = document.getElementById('scroll-progress');
  const timeline = document.getElementById('timeline');
  const timelineFill = document.getElementById('timeline-fill');
  const chapterLabel = document.getElementById('chapter-label');
  const chapterSections = Array.from(document.querySelectorAll('[data-chapter]'));

  function updateScrollEffects() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    if (scrollBar) scrollBar.style.width = `${progress}%`;

    if (timeline && timelineFill) {
      const rect = timeline.getBoundingClientRect();
      const viewportMid = window.innerHeight * 0.55;
      const rawFill = ((viewportMid - rect.top) / rect.height) * 100;
      const clampedFill = Math.max(0, Math.min(100, rawFill));
      timelineFill.style.height = `${clampedFill}%`;
    }

    if (chapterLabel && chapterSections.length) {
      let current = chapterSections[0].dataset.chapter;
      for (const sec of chapterSections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.4) {
          current = sec.dataset.chapter;
        }
      }
      chapterLabel.textContent = current;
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
  const timelineItems = document.querySelectorAll('.timeline-item');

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
