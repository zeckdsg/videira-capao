/* ═══════════════════════════════════════════════════════════════════════════
 * RADICAIS LIVRES CAPÃO — Motion (Anime.js v5.1.0 + compositor CSS)
 *   • Pop elástico (createSpring) na entrada do lettering da hero
 *   • Stagger não-uniforme nos destaques (stories) e cards de identidade
 *   • Parallax leve nos objetos 3D (torus / esfera / icosaedro) ao rolar
 *   • Respeito total a prefers-reduced-motion
 * ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const reduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anime = window.anime;

  // Marca JS ativo para os [data-rl-reveal]
  if (!reduced) document.documentElement.classList.add('rl-js');

  function clearInline(el) {
    el.removeAttribute('data-rl-reveal');
    el.style.opacity = '';
    el.style.transform = '';
  }

  function initHero() {
    const words = document.querySelectorAll('.rl-hero-title .rl-word, .rl-hero-title .rl-capao-tag');
    const badge = document.querySelector('.rl-hero-badge');
    if (reduced || !anime) return;

    const spring = anime.createSpring ? anime.createSpring({ stiffness: 220, damping: 16, mass: 0.9 }) : 'out(4)';
    words.forEach((w, i) => {
      anime.animate(w, {
        opacity: [0, 1],
        translateY: [28, 0],
        scale: [0.9, 1],
        duration: 620,
        delay: 80 + i * 95,
        ease: spring,
        onComplete: () => clearInline(w),
      });
    });
    if (badge) {
      anime.animate(badge, {
        opacity: [0, 1],
        scale: [0.9, 1],
        rotate: [-8, 0],
        duration: 780,
        delay: 220,
        ease: spring,
        onComplete: () => clearInline(badge),
      });
    }
  }

  function initReveals() {
    const items = document.querySelectorAll('[data-rl-reveal]');
    if (!items.length) return;
    if (reduced || !anime || !('IntersectionObserver' in window)) {
      items.forEach((el) => { el.style.opacity = '1'; });
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          io.unobserve(el);
          const idx = Number(el.getAttribute('data-rl-i') || 0);
          const delay = Math.round(idx * 65 - Math.min(idx * idx * 4, idx * 24));
          anime.animate(el, {
            opacity: [0, 1],
            translateY: [24, 0],
            scale: [0.96, 1],
            duration: 580,
            delay: Math.max(0, delay),
            ease: 'out(4)',
            onComplete: () => clearInline(el),
          });
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    items.forEach((el) => io.observe(el));
  }

  function initParallax() {
    if (reduced) return;
    const layers = Array.from(document.querySelectorAll('[data-rl-parallax]'));
    if (!layers.length) return;
    let ticking = false;
    function update() {
      ticking = false;
      const vh = window.innerHeight || 900;
      layers.forEach((el) => {
        const speed = Number(el.getAttribute('data-rl-parallax') || 0.08);
        const parent = el.closest('section') || el.parentElement;
        if (!parent) return;
        const r = parent.getBoundingClientRect();
        const progress = (r.top + r.height * 0.5 - vh * 0.5) / vh;
        const y = Math.max(-60, Math.min(60, progress * speed * -240));
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      });
    }
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function boot() {
    initHero();
    initReveals();
    initParallax();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(boot), { once: true });
  } else {
    requestAnimationFrame(boot);
  }
})();
