/* ═══════════════════════════════════════════════════════════════════════════
 * Videira Capão — Intro Portal Zoom (Estilo landonorris.com + Anime.js v5.1.0)
 * 1) Traço oficial desenhado -> Preenchimento em degradê
 * 2) Pequena antecipação (0.92x)
 * 3) Portal circular abre na máscara SVG + logo dá zoom gigante PARA FRENTE
 *    atravessando a câmera e revelando a Hero real por dentro!
 * Clique em qualquer lugar ou pressione ESC para pular.
 * ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const STORAGE_KEY = 'vc_intro_seen_v1';
  const params = new URLSearchParams(window.location.search);
  const forceIntro = params.get('intro') === '1';
  const introEl = document.getElementById('vc-intro');
  if (!introEl) return;

  const portalSvg = document.getElementById('vc-intro-portal');
  const portalWhite = document.getElementById('vc-portal-white');
  const portalBg = document.getElementById('vc-portal-bg');
  const portalHole = document.getElementById('vc-portal-hole');
  const emblemEl = introEl.querySelector('.vc-intro-emblem');
  const stageEl = introEl.querySelector('.vc-intro-stage');
  const glowEl = introEl.querySelector('.vc-intro-glow');
  const auraEl = introEl.querySelector('.vc-intro-aura');
  const heroEl = document.querySelector('.hero-home');

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let alreadySeen = false;
  try {
    alreadySeen = sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch (_) {}

  if (alreadySeen && !forceIntro) {
    introEl.hidden = true;
    document.body.classList.remove('vc-intro-active', 'vc-intro-prep');
    return;
  }

  let activeTimeline = null;
  let safetyTimer = null;
  let isFinished = false;

  function markSeen() {
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch (_) {}
  }

  function syncPortalGeometry() {
    const vw = Math.max(window.innerWidth, 320);
    const vh = Math.max(window.innerHeight, 320);
    const cx = vw / 2;
    const cy = vh / 2;
    const pad = 120;

    if (portalSvg) portalSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    if (portalWhite) {
      portalWhite.setAttribute('x', -pad);
      portalWhite.setAttribute('y', -pad);
      portalWhite.setAttribute('width', vw + pad * 2);
      portalWhite.setAttribute('height', vh + pad * 2);
    }
    if (portalBg) {
      portalBg.setAttribute('x', -pad);
      portalBg.setAttribute('y', -pad);
      portalBg.setAttribute('width', vw + pad * 2);
      portalBg.setAttribute('height', vh + pad * 2);
    }
    if (portalHole) {
      portalHole.setAttribute('cx', cx);
      portalHole.setAttribute('cy', cy);
      portalHole.setAttribute('r', '0');
    }

    const rect = emblemEl ? emblemEl.getBoundingClientRect() : { width: 168 };
    const ringRadius = (rect.width || 168) * (82 / 180);
    const maxRadius = Math.hypot(cx, cy) * 1.18;
    return { ringRadius, maxRadius };
  }

  function clearHeroPrep() {
    document.body.classList.remove('vc-intro-prep');
    if (heroEl) heroEl.style.transform = '';
  }

  function finishIntro(immediate) {
    if (isFinished) return;
    isFinished = true;
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    markSeen();
    document.removeEventListener('keydown', onKeyDown);

    if (immediate && activeTimeline && typeof activeTimeline.pause === 'function') {
      activeTimeline.pause();
    }
    clearHeroPrep();

    introEl.hidden = true;
    introEl.style.opacity = '';
    if (portalHole) portalHole.setAttribute('r', '0');
    document.body.classList.remove('vc-intro-active', 'vc-intro-prep');
  }

  function skipNow() {
    if (isFinished) return;
    const anime = window.anime;
    if (activeTimeline && typeof activeTimeline.pause === 'function') {
      activeTimeline.pause();
    }
    clearHeroPrep();
    if (!anime || prefersReduced) {
      finishIntro(true);
      return;
    }
    anime.animate(introEl, {
      opacity: [1, 0],
      duration: 240,
      ease: 'out(3)',
      onComplete: () => finishIntro(true),
    });
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      skipNow();
    }
  }

  introEl.addEventListener('click', skipNow);

  function resetIntroStyles() {
    introEl.hidden = false;
    introEl.style.opacity = '1';
    if (stageEl) {
      stageEl.style.opacity = '1';
      stageEl.style.transform = 'scale(1)';
    }
    const uvaGroup = introEl.querySelector('.vc-intro-uva-group');
    if (uvaGroup) uvaGroup.style.opacity = '1';
    if (glowEl) glowEl.style.opacity = '1';
    if (auraEl) {
      auraEl.style.opacity = '0';
      auraEl.style.transform = 'scale(0.86)';
    }
    if (heroEl) heroEl.style.transform = prefersReduced ? '' : 'scale(1.06)';
    introEl.querySelectorAll('.vc-intro-uva-fill').forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'scale(0.94)';
    });
    introEl.querySelectorAll('.vc-intro-uva-stroke').forEach((el) => {
      el.style.opacity = '1';
    });
  }

  function playIntro() {
    isFinished = false;
    document.body.classList.add('vc-intro-active', 'vc-intro-prep');
    document.addEventListener('keydown', onKeyDown);
    resetIntroStyles();
    const { ringRadius, maxRadius } = syncPortalGeometry();

    safetyTimer = setTimeout(() => {
      finishIntro(true);
    }, 3600);

    const anime = window.anime;
    if (!anime || prefersReduced) {
      setTimeout(() => {
        clearHeroPrep();
        if (anime) {
          anime.animate(introEl, {
            opacity: [1, 0],
            duration: 320,
            ease: 'out(3)',
            onComplete: () => finishIntro(true),
          });
        } else {
          introEl.style.transition = 'opacity 300ms ease';
          introEl.style.opacity = '0';
          setTimeout(() => finishIntro(true), 320);
        }
      }, prefersReduced ? 320 : 450);
      return;
    }

    const ringDrawable = anime.svg.createDrawable('.vc-intro-ring-draw');
    const uvaDrawables = anime.svg.createDrawable('.vc-intro-uva-stroke');

    const tl = anime.createTimeline({
      defaults: { ease: 'out(4)' },
      onComplete: () => finishIntro(false),
    });

    activeTimeline = tl;

    // 1. Anel circular oficial desenhado em degradê
    tl.add(
      ringDrawable,
      {
        draw: ['0 0', '0 1'],
        duration: 680,
        ease: 'inOut(3)',
      },
      0
    );

    // 2. Símbolo da Videira desenhado em paralelo
    tl.add(
      uvaDrawables,
      {
        draw: ['0 0', '0 1'],
        duration: 740,
        delay: anime.stagger(100),
        ease: 'out(3)',
      },
      90
    );

    // 3. Halo suave sincronizado ao fechamento do traço
    tl.add(
      '.vc-intro-aura',
      {
        opacity: [0, 0.65, 0.3],
        scale: [0.86, 1.08, 1.0],
        duration: 780,
        ease: 'out(3)',
      },
      360
    );

    // 4. Preenchimento sólido oficial (#4DBBB7 + degradê Roxo -> Azul -> Verde)
    tl.add(
      '.vc-intro-uva-fill',
      {
        opacity: [0, 1],
        scale: [0.94, 1],
        duration: 420,
        delay: anime.stagger(60),
        ease: 'out(3)',
      },
      540
    );

    tl.add(
      '.vc-intro-uva-stroke',
      {
        opacity: [1, 0],
        duration: 300,
        ease: 'out(2)',
      },
      720
    );

    // 5. Breve antecipação (recua sutilmente antes de disparar para frente)
    tl.add(
      '.vc-intro-stage',
      {
        scale: [1, 0.9],
        duration: 210,
        ease: 'inOut(3)',
      },
      1040
    );

    // 6. SAÍDA ESTILO LANDONORRIS: apaga os glows do fundo sólido e abre o
    //    portal circular na máscara SVG enquanto a logo vem GIGANTE para frente!
    tl.add(
      '.vc-intro-glow, .vc-intro-aura',
      {
        opacity: 0,
        duration: 260,
        ease: 'out(2)',
      },
      1180
    );

    // A uva interna dissolve rapidamente para a janela real da Hero brilhar por dentro
    tl.add(
      '.vc-intro-uva-group',
      {
        opacity: [1, 0],
        duration: 240,
        ease: 'out(2)',
      },
      1230
    );

    // O buraco da máscara SVG abre até cobrir todas as bordas da tela
    tl.add(
      '#vc-portal-hole',
      {
        r: [0, maxRadius],
        duration: 780,
        ease: 'cubicBezier(0.66, 0, 0.2, 1)',
      },
      1230
    );

    // Em sincronia exata, o anel/logo salta PARA FRENTE atravessando a câmera
    tl.add(
      '.vc-intro-stage',
      {
        scale: [0.9, maxRadius / Math.max(ringRadius, 1) * 1.15],
        duration: 780,
        ease: 'cubicBezier(0.66, 0, 0.2, 1)',
      },
      1230
    );

    // Fade sutil do anel apenas quando já está enorme fora da borda
    tl.add(
      '.vc-intro-stage',
      {
        opacity: [1, 0],
        duration: 260,
        ease: 'out(2)',
      },
      1680
    );

    // A Hero por baixo "pousa" vindo levemente de zoom 1.06 -> 1.0
    if (heroEl) {
      tl.add(
        heroEl,
        {
          scale: [1.06, 1],
          duration: 820,
          ease: 'out(4)',
        },
        1250
      );
    }
  }

  window.replayVideiraIntro = function () {
    if (activeTimeline && typeof activeTimeline.pause === 'function') {
      activeTimeline.pause();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    playIntro();
  };

  playIntro();
})();
