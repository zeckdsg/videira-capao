/* ═══════════════════════════════════════════════════════════════════════════
 * VIDEIRA CAPÃO — PREMIUM MOTION ENGINE (Anime.js v5.1.0)
 * Coreografia editorial em todas as páginas:
 *   • Barra de progresso de leitura no topo (GPU scaleX)
 *   • Revelação editorial suave (translateY + opacity + blur-settle)
 *   • Stagger não-uniforme em ondas para grades (Ministérios, Agenda, Vídeos, News, Cursos)
 *   • Cortina clip-path no <img> interno (parent-observed, 100% compositor)
 *   • Micro-atração magnética sutil nos botões principais (desktop fine pointer)
 *   • Limpa inline transform/filter ao concluir para nunca bloquear :hover CSS
 *   • Respeito total a prefers-reduced-motion
 * ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const reduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ── 1. Barra de progresso de leitura no topo ───────────────────────────────
  function initScrollProgress() {
    let bar = document.querySelector('.scroll-progress-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'scroll-progress-bar';
      bar.setAttribute('aria-hidden', 'true');
      document.body.prepend(bar);
    }
    let ticking = false;
    function update() {
      ticking = false;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
    }
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }

  // ── 2. Revelação editorial premium em seções e títulos ─────────────────────
  function initEditorialReveals() {
    const anime = window.anime;
    if (!anime) return;

    const headings = document.querySelectorAll(
      '.vision-heading, .section-heading, .section-eyebrow, .frame-border-content h2, main section h1:not(.hero-title-capao):not(.rl-hero-title)'
    );
    const seen = new WeakSet();

    const clearInline = (el) => {
      el.style.transform = '';
      el.style.filter = '';
      el.style.opacity = '';
    };

    const headingObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          headingObs.unobserve(el);
          if (seen.has(el)) return;
          seen.add(el);
          anime.animate(el, {
            opacity: [0, 1],
            translateY: [20, 0],
            filter: ['blur(3px)', 'blur(0px)'],
            duration: 720,
            ease: 'out(4)',
            onComplete: () => clearInline(el),
          });
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    headings.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.92) {
        el.style.opacity = '0';
        headingObs.observe(el);
      } else {
        seen.add(el);
        anime.animate(el, {
          opacity: [0, 1],
          translateY: [14, 0],
          duration: 600,
          ease: 'out(4)',
          onComplete: () => clearInline(el),
        });
      }
    });

    // Ondas não-uniformes em grades (Agenda, Vídeos, News, Estatísticas, Timeline, Cards)
    const grids = document.querySelectorAll(
      '.stats-grid, .lenticular-ministries-grid, .agenda-track, .messages-grid, .blog-grid, .timeline-wrap'
    );

    const gridObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const container = en.target;
          gridObs.unobserve(container);
          const children = Array.from(container.children).filter(
            (c) => !c.classList.contains('timeline-line')
          );
          if (!children.length) return;
          // Delays decrescentes (não-uniforme: 0, 72, 130, 174, 206...)
          children.forEach((child, idx) => {
            // Evita conflito de transição com [data-reveal] do CSS
            if (child.hasAttribute('data-reveal')) {
              child.classList.add('revealed');
              child.style.transition = 'none';
            }
            const delay = Math.round(idx * 72 - Math.min(idx * idx * 4, idx * 28));
            anime.animate(child, {
              opacity: [0, 1],
              translateY: [22, 0],
              scale: [0.975, 1],
              duration: 620,
              delay: Math.max(0, delay),
              ease: 'out(4)',
              onComplete: () => {
                child.style.transform = '';
                child.style.opacity = '';
                if (child.hasAttribute('data-reveal')) {
                  child.style.transition = '';
                }
              },
            });
          });
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
    );

    grids.forEach((g) => {
      const children = Array.from(g.children).filter(
        (c) => !c.classList.contains('timeline-line')
      );
      if (!children.length) return;
      const rect = g.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.95) {
        children.forEach((c) => {
          if (c.hasAttribute('data-reveal')) c.classList.add('revealed');
          c.style.opacity = '0';
        });
        gridObs.observe(g);
      }
    });
  }

  // ── 3. Cortina clip-path suave em miniaturas de mídia (parent-observed) ────
  function initMediaCurtains() {
    const thumbs = document.querySelectorAll('.blog-thumb, .video-card, .pastor-tile');
    if (!thumbs.length) return;

    if (reduced) {
      thumbs.forEach((el) => el.classList.add('is-open'));
      return;
    }

    const curtainObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          curtainObs.unobserve(el);
          el.classList.add('is-open');
        });
      },
      { threshold: 0.05 }
    );

    thumbs.forEach((el) => {
      el.classList.add('pm-curtain');
      curtainObs.observe(el);
    });
  }

  // ── 4. Micro-atração magnética sutil nos botões primários (desktop) ────────
  function initMagneticButtons() {
    if (!finePointer || reduced) return;
    const btns = document.querySelectorAll(
      '.btn-pill-white, .btn-pill-primary, .frame-border-btn-primary, .nav-cta'
    );
    btns.forEach((btn) => {
      btn.addEventListener(
        'pointermove',
        (e) => {
          const r = btn.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width - 0.5) * 7;
          const y = ((e.clientY - r.top) / r.height - 0.5) * 5;
          btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        },
        { passive: true }
      );
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  function boot() {
    initScrollProgress();
    initMediaCurtains();
    if (!reduced) {
      initEditorialReveals();
      initMagneticButtons();
    }
  }

  // Aguarda DOMContentLoaded para garantir que cards dinâmicos (Agenda, Vídeos, News) já existam
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(boot), { once: true });
  } else {
    requestAnimationFrame(boot);
  }
})();
