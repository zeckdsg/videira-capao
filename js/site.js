/* ============================================================================
   IGREJA VIDEIRA DE CAPÃO DA CANOA — RUNTIME (Theme, Nav, Counters, Reveal)
   ============================================================================ */
(function () {
  const html = document.documentElement;
  html.classList.remove('dark');

  let toastTimer = null;
  window.showToast = function (msg) {
    let el = document.getElementById('site-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'site-toast';
      el.className = 'site-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  };

  const navPill = document.querySelector('.nav-pill');
  const isHome = document.body.dataset.page === 'home';
  function updateNavScroll() {
    if (!navPill) return;
    if (isHome && window.scrollY <= 40) navPill.classList.add('nav-transparent');
    else navPill.classList.remove('nav-transparent');
  }
  updateNavScroll();
  window.addEventListener('scroll', updateNavScroll, { passive: true });

  const menuBtn = document.querySelector('[data-menu-open]');
  const drawer = document.querySelector('.mobile-drawer');
  const backdrop = document.querySelector('.mobile-backdrop');
  const closeBtn = document.querySelector('[data-menu-close]');
  function setDrawer(open) {
    if (!drawer || !backdrop) return;
    drawer.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtn && menuBtn.addEventListener('click', () => setDrawer(true));
  closeBtn && closeBtn.addEventListener('click', () => setDrawer(false));
  backdrop && backdrop.addEventListener('click', () => setDrawer(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setDrawer(false); });

  const scrollTopBtn = document.querySelector('.scroll-top-btn');
  if (scrollTopBtn) {
    window.addEventListener('scroll', () => scrollTopBtn.classList.toggle('visible', window.scrollY > 300), { passive: true });
    scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  const reveals = document.querySelectorAll('[data-reveal]');
  if (reveals.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('revealed'); io.unobserve(en.target); }
      });
    }, { rootMargin: '-40px 0px', threshold: 0.05 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('revealed'));
  }

  const counters = document.querySelectorAll('[data-count-to]');
  if (counters.length) {
    const run = (el) => {
      const target = Number(el.dataset.countTo || 0);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      let start = null;
      const step = (ts) => {
        if (!start) start = ts;
        const p = Math.min((ts - start) / 1600, 1);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = `${prefix}${Math.floor(eased * target)}${suffix}`;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = `${prefix}${target}${suffix}`;
      };
      requestAnimationFrame(step);
    };
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { run(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.25 });
    counters.forEach((el) => cio.observe(el));
  }

  const rotator = document.getElementById('hero-word-rotator');
  if (rotator && window.SITE_CONFIG?.heroWords?.length) {
    const words = window.SITE_CONFIG.heroWords;
    let idx = 0;
    setInterval(() => {
      rotator.classList.add('is-switching');
      setTimeout(() => {
        idx = (idx + 1) % words.length;
        rotator.textContent = words[idx] + '.';
        rotator.classList.remove('is-switching');
      }, 300);
    }, 2600);
  }

  const agendaSection = document.getElementById('agenda-section');
  const agendaTrack = document.getElementById('agenda-track');
  const agendaProgress = document.getElementById('agenda-progress-fill');
  const prevBtn = document.querySelector('[data-carousel-prev]');
  const nextBtn = document.querySelector('[data-carousel-next]');

  if (agendaTrack) {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let maxShift = 0;
    let scrollDist = 0;
    let pinned = false;
    let ticking = false;

    const measureAgenda = () => {
      if (!agendaSection || reduced) return;
      agendaSection.classList.remove('is-scroll-pinned');
      agendaSection.style.height = '';
      agendaTrack.style.transform = '';

      // Só ativa pin horizontal quando há cards além da largura visível (mobile / tablet)
      const overflow = agendaTrack.scrollWidth - agendaTrack.clientWidth;
      if (overflow > 16 && window.innerWidth < 1280) {
        maxShift = overflow;
        scrollDist = Math.max(overflow * 1.15, 360);
        pinned = true;
        agendaSection.classList.add('is-scroll-pinned');
        agendaSection.style.height = `${Math.round(window.innerHeight + scrollDist)}px`;
        updateAgendaScroll();
      } else {
        pinned = false;
        maxShift = 0;
        scrollDist = 0;
        if (agendaProgress) agendaProgress.style.transform = 'scaleX(0)';
      }
    };

    const updateAgendaScroll = () => {
      ticking = false;
      if (!pinned || !agendaSection || scrollDist <= 0) return;
      const rect = agendaSection.getBoundingClientRect();
      const raw = -rect.top / scrollDist;
      const p = Math.min(1, Math.max(0, raw));
      const x = p * maxShift;
      agendaTrack.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0)`;
      if (agendaProgress) agendaProgress.style.transform = `scaleX(${Math.max(0.06, p).toFixed(4)})`;
    };

    const onScroll = () => {
      if (!pinned) return;
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateAgendaScroll);
      }
    };

    // Aguarda os cards dinâmicos serem inseridos no #agenda-track
    const bootAgenda = () => requestAnimationFrame(measureAgenda);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootAgenda, { once: true });
    } else {
      bootAgenda();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => requestAnimationFrame(measureAgenda), { passive: true });

    if (prevBtn && nextBtn) {
      const nudge = (dir) => {
        if (pinned && scrollDist > 0) {
          const stepY = scrollDist / Math.max(1, agendaTrack.children.length - 1);
          window.scrollBy({ top: dir * stepY, behavior: 'smooth' });
        } else {
          const stepX = Math.max(agendaTrack.clientWidth * 0.75, 280);
          agendaTrack.scrollBy({ left: dir * stepX, behavior: 'smooth' });
        }
      };
      prevBtn.addEventListener('click', () => nudge(-1));
      nextBtn.addEventListener('click', () => nudge(1));
    }
  }

  const wordmark = document.querySelector('[data-footer-wordmark]');
  if (wordmark) {
    const baseText = wordmark.querySelector('.footer-watermark-base');
    const glowText = wordmark.querySelector('.footer-watermark-glow');
    const fitWordmark = () => {
      if (!baseText || !glowText) return;
      const cs = getComputedStyle(wordmark);
      const avail = wordmark.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (avail < 120) return;
      baseText.style.fontSize = '100px';
      const measured = baseText.getBoundingClientRect().width;
      if (measured > 0) {
        const fitted = (avail / measured) * 100 * 0.985;
        baseText.style.fontSize = `${fitted.toFixed(2)}px`;
        glowText.style.fontSize = `${fitted.toFixed(2)}px`;
      }
    };
    fitWordmark();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWordmark);
    if ('ResizeObserver' in window) new ResizeObserver(fitWordmark).observe(wordmark);

    if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      wordmark.addEventListener('pointermove', (e) => {
        const r = glowText ? glowText.getBoundingClientRect() : wordmark.getBoundingClientRect();
        wordmark.style.setProperty('--mx', `${e.clientX - r.left}px`);
        wordmark.style.setProperty('--my', `${e.clientY - r.top}px`);
      }, { passive: true });
    }
  }

  // Aceternity UI AnimatedTooltip (spring tilt + translateX por avatar)
  const tooltipHosts = document.querySelectorAll('[data-animated-tooltip]');
  const team = window.SITE_CONFIG && window.SITE_CONFIG.teamTooltips;
  if (tooltipHosts.length && Array.isArray(team) && team.length) {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tooltipHosts.forEach((host) => {
      const label = host.getAttribute('data-label') || 'Liderança';
      host.innerHTML =
        `<span class="animated-tooltip-label">${label}</span>` +
        `<div class="animated-tooltip-row">` +
        team
          .map((m) => {
            const inner = m.image
              ? `<img src="${m.image}" alt="${m.name}" width="46" height="46" loading="lazy">`
              : `<span>${m.initials || m.name.slice(0, 2).toUpperCase()}</span>`;
            return `<div class="at-item">
              <div class="at-popover" role="tooltip">
                <span class="at-name">${m.name}</span>
                <span class="at-role">${m.designation}</span>
              </div>
              <a href="${m.instagram}" target="_blank" rel="noopener noreferrer" class="at-avatar" aria-label="${m.name} (${m.designation})">${inner}</a>
            </div>`;
          })
          .join('') +
        `</div>`;

      host.querySelectorAll('.at-item').forEach((item) => {
        const pop = item.querySelector('.at-popover');
        const link = item.querySelector('.at-avatar');
        if (!pop || !link) return;

        let targetX = 0;
        let targetY = 8;
        let targetScale = 0.92;
        let curX = 0;
        let curY = 8;
        let curScale = 0.92;
        let vx = 0;
        let vy = 0;
        let vs = 0;
        let raf = 0;

        const step = () => {
          const dt = 0.016;
          // Spring physics inspirada no Aceternity AnimatedTooltip (stiffness 180, damping 14)
          vx += ((targetX - curX) * 180 - vx * 14) * dt;
          vy += ((targetY - curY) * 220 - vy * 18) * dt;
          vs += ((targetScale - curScale) * 220 - vs * 18) * dt;
          curX += vx * dt;
          curY += vy * dt;
          curScale += vs * dt;

          const rot = Math.max(-24, Math.min(24, curX * 0.55));
          const tx = Math.max(-28, Math.min(28, curX * 0.5));
          pop.style.transform = `translate3d(calc(-50% + ${tx.toFixed(2)}px), ${curY.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${curScale.toFixed(3)})`;

          const moving =
            Math.abs(targetX - curX) + Math.abs(targetY - curY) + Math.abs(targetScale - curScale) > 0.01 ||
            Math.abs(vx) + Math.abs(vy) + Math.abs(vs) > 0.05;
          if (moving) {
            raf = requestAnimationFrame(step);
          } else {
            raf = 0;
          }
        };

        const wake = () => {
          if (reduced) return;
          if (!raf) raf = requestAnimationFrame(step);
        };

        const open = () => {
          item.classList.add('is-active');
          targetY = 0;
          targetScale = 1;
          wake();
        };
        const close = () => {
          item.classList.remove('is-active');
          targetX = 0;
          targetY = 8;
          targetScale = 0.92;
          wake();
        };

        item.addEventListener('pointerenter', open);
        item.addEventListener('pointerleave', close);
        link.addEventListener('focus', open);
        link.addEventListener('blur', close);
        item.addEventListener('pointermove', (e) => {
          const r = link.getBoundingClientRect();
          targetX = e.clientX - (r.left + r.width / 2);
          wake();
        }, { passive: true });
      });
    });
  }

  document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.addEventListener('click', window.toggleSiteTheme));
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
