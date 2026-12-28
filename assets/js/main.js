/* Andile Mushwana — portfolio interactions */
(() => {
  'use strict';

  const root = document.documentElement;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  /* ── Scroll reveal ─────────────────────────────────────────── */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  if (!hasIO || prefersReduced) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    root.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));

    // Safety net: if anything is still hidden after load + 2.5s (e.g. observer quirk), show it.
    window.setTimeout(() => {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }, 2500);
  }

  /* ── Header state, scroll progress, active nav link ────────── */
  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('scroll-progress-bar');
  const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
  const sectionIds = ['work', 'labs', 'credit', 'projects', 'education', 'stack', 'contact'];
  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  let ticking = false;

  function updateOnScroll() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset;

    if (header) header.classList.toggle('is-scrolled', y > 14);

    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    // Active section: the last one whose top has passed the reading line.
    const line = y + window.innerHeight * 0.34;
    let currentId = '';
    sections.forEach((section) => {
      if (section.offsetTop <= line) currentId = section.id;
    });
    // Near the very bottom, highlight the last section.
    if (y + window.innerHeight >= document.documentElement.scrollHeight - 4 && sections.length) {
      currentId = sections[sections.length - 1].id;
    }

    navLinks.forEach((link) => {
      const isActive = link.getAttribute('href') === `#${currentId}`;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  updateOnScroll();

  /* ── Mobile navigation ─────────────────────────────────────── */
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navToggleLabel = navToggle ? navToggle.querySelector('.nav-toggle-label') : null;

  function setMenu(open) {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute('aria-expanded', String(open));
    navMenu.classList.toggle('is-open', open);
    if (navToggleLabel) navToggleLabel.textContent = open ? 'Close' : 'Menu';
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      setMenu(!isOpen);
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (navToggle.getAttribute('aria-expanded') !== 'true') return;
      if (navMenu.contains(event.target) || navToggle.contains(event.target)) return;
      setMenu(false);
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 880) setMenu(false);
    });
  }

  /* ── Pointer spotlight on the big cards ────────────────────── */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer && !prefersReduced) {
    document.querySelectorAll('.feature, .pin-card, .lab-card, .rapstar, .edu-card').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        card.style.setProperty('--my', `${event.clientY - rect.top}px`);
      });
    });
  }

  /* ── Hero signal canvas: nodes, links and travelling packets ─ */
  const canvas = document.getElementById('hero-canvas');
  const hero = canvas ? canvas.closest('.hero') : null;

  if (canvas && hero && !prefersReduced) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      let width = 0;
      let height = 0;
      let dpr = 1;
      let nodes = [];
      let packets = [];
      let rafId = null;
      let heroVisible = true;

      const LINK_DIST = 158;
      const COLORS = {
        link: (a) => `rgba(201, 247, 90, ${a})`,
        node: (a) => `rgba(216, 255, 124, ${a})`,
        cool: (a) => `rgba(241, 244, 232, ${a})`,
        packet: (a) => `rgba(201, 247, 90, ${a})`,
      };

      function rand(min, max) {
        return Math.random() * (max - min) + min;
      }

      function buildScene() {
        const rect = hero.getBoundingClientRect();
        width = Math.max(1, Math.round(rect.width));
        height = Math.max(1, Math.round(rect.height));
        dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = Math.min(58, Math.max(18, Math.round((width * height) / 30000)));
        nodes = [];
        for (let i = 0; i < count; i += 1) {
          nodes.push({
            x: rand(0, width),
            y: rand(0, height),
            vx: rand(-0.22, 0.22),
            vy: rand(-0.22, 0.22),
            r: rand(1, 2.3),
            lime: Math.random() > 0.3,
            phase: rand(0, Math.PI * 2),
          });
        }
        packets = [];
      }

      function spawnPacket() {
        if (!nodes.length) return;
        const a = Math.floor(Math.random() * nodes.length);
        let b = -1;
        for (let attempt = 0; attempt < 14; attempt += 1) {
          const candidate = Math.floor(Math.random() * nodes.length);
          if (candidate === a) continue;
          const dx = nodes[a].x - nodes[candidate].x;
          const dy = nodes[a].y - nodes[candidate].y;
          if (dx * dx + dy * dy < LINK_DIST * LINK_DIST * 0.8) {
            b = candidate;
            break;
          }
        }
        if (b === -1) return;
        packets.push({ a, b, t: 0, speed: rand(0.006, 0.013) });
      }

      function draw(time) {
        rafId = null;
        ctx.clearRect(0, 0, width, height);

        // Move nodes and bounce softly off the edges.
        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -20) n.x = width + 20;
          if (n.x > width + 20) n.x = -20;
          if (n.y < -20) n.y = height + 20;
          if (n.y > height + 20) n.y = -20;
        }

        // Links between nearby nodes.
        for (let i = 0; i < nodes.length; i += 1) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j += 1) {
            const b = nodes[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < LINK_DIST) {
              const strength = (1 - dist / LINK_DIST) * 0.3;
              const shimmer = 0.85 + 0.15 * Math.sin(time * 0.0006 + a.phase + b.phase);
              ctx.strokeStyle = COLORS.link(strength * shimmer);
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }

        // Nodes with a gentle twinkle.
        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          const twinkle = 0.65 + 0.35 * Math.sin(time * 0.0014 + n.phase);
          const alpha = (n.lime ? 0.72 : 0.38) * twinkle;
          ctx.fillStyle = n.lime ? COLORS.node(alpha) : COLORS.cool(alpha);
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Travelling packets along links.
        if (packets.length < 5 && Math.random() < 0.04) spawnPacket();
        for (let i = packets.length - 1; i >= 0; i -= 1) {
          const p = packets[i];
          const a = nodes[p.a];
          const b = nodes[p.b];
          p.t += p.speed;
          if (p.t >= 1 || !a || !b) {
            packets.splice(i, 1);
            continue;
          }
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (dx * dx + dy * dy > LINK_DIST * LINK_DIST * 1.3) {
            packets.splice(i, 1);
            continue;
          }
          const x = a.x + (b.x - a.x) * p.t;
          const y = a.y + (b.y - a.y) * p.t;
          const fade = Math.sin(p.t * Math.PI);
          ctx.fillStyle = COLORS.packet(0.9 * fade);
          ctx.beginPath();
          ctx.arc(x, y, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = COLORS.packet(0.16 * fade);
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, Math.PI * 2);
          ctx.fill();
        }

        if (heroVisible && !document.hidden) {
          rafId = window.requestAnimationFrame(draw);
        }
      }

      function start() {
        if (rafId === null && heroVisible && !document.hidden) {
          rafId = window.requestAnimationFrame(draw);
        }
      }

      function stop() {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      buildScene();

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          buildScene();
          if (rafId === null) draw(performance.now());
        }, 160);
      });

      if (hasIO) {
        const heroObserver = new IntersectionObserver(
          (entries) => {
            heroVisible = entries[0].isIntersecting;
            if (heroVisible) start();
            else stop();
          },
          { threshold: 0.02 }
        );
        heroObserver.observe(hero);
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else start();
      });

      start();
    }
  }
})();
