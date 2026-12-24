/* ═══════════════════════════════════════════════════════════════════════════
 * TRILHO DO VENCEDOR — Motor da Roda Interativa (8 Etapas + Olhar do Personagem)
 * ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const STEPS = [
    {
      num: '01',
      short: ['CÉLULA'],
      badge: 'Passo 01',
      title: 'Célula',
      meta: 'Encontros semanais nas casas',
      desc: 'Tudo começa na comunhão. É na célula que você cria relacionamentos verdadeiros, compartilha a Palavra, ora junto e dá os primeiros passos como família.',
      img: 'assets/hero/hero-5.webp',
      color: '#4CB270',
    },
    {
      num: '02',
      short: ['ENCONTRO', 'COM DEUS'],
      badge: 'Passo 02',
      title: 'Encontro com Deus',
      meta: 'Imersão de fim de semana',
      desc: 'Um divisor de águas: dois dias para se desconectar da rotina, receber cura interior, renovar a fé e experimentar a presença de Deus de forma profunda.',
      img: 'assets/batismo/batismo-2.webp',
      color: '#4DBBB7',
    },
    {
      num: '03',
      short: ['CONSOLIDAÇÃO'],
      badge: 'Passo 03',
      title: 'Consolidação',
      meta: '7 Semanas',
      desc: 'Seus primeiros passos firmados na fé. Você caminha acompanhado durante 7 semanas, fundamentando sua nova vida em Cristo.',
      img: 'assets/hero/hero-2.webp',
      color: '#54A7DD',
    },
    {
      num: '04',
      short: ['CURSO DAS', 'ÁGUAS'],
      badge: 'Passo 04',
      title: 'Curso das Águas',
      meta: 'Preparação para o Batismo',
      desc: 'Um tempo prático de ensino sobre o significado bíblico do batismo nas águas, preparando o seu coração para esse marco público de fé.',
      img: 'assets/batismo/batismo-3.webp',
      color: '#54A7DD',
    },
    {
      num: '05',
      short: ['BATISMO'],
      badge: 'Passo 05',
      title: 'Batismo',
      meta: 'Marco de nova vida',
      desc: 'A celebração pública da sua decisão por Jesus: sepultando a velha natureza e nascendo para uma nova caminhada de propósito na Videira Capão.',
      img: 'assets/batismo/batismo-1.webp',
      color: '#4DBBB7',
    },
    {
      num: '06',
      short: ['MATURIDADE', 'NO ESPÍRITO'],
      badge: 'Passo 06 · CME',
      title: 'Curso de Maturidade no Espírito',
      meta: '4 Meses · Req: Consolidação',
      desc: "O famoso 'Cursão'. Aqui você aprende de forma clara e objetiva a ouvir a Palavra de Deus, ser guiado pelo Espírito Santo e fortalecer sua fé na prática.",
      img: 'assets/cursos/formatura-formei.webp',
      color: '#4CB270',
    },
    {
      num: '07',
      short: ['TREINAMENTO', 'DE LÍDERES'],
      badge: 'Passo 07 · CTL',
      title: 'Curso de Treinamento de Líderes',
      meta: '4 Meses · Req: CME',
      desc: 'Onde nascem os líderes. Treinamento prático para servir nas células e ministérios, edificando sua vida espiritual, familiar e ministerial.',
      img: 'assets/cursos/formatura-turma-confete.webp',
      color: '#54A7DD',
    },
    {
      num: '08',
      short: ['SEMINÁRIO'],
      badge: 'Passo 08',
      title: 'Seminário',
      meta: 'Formação Ministerial · Req: CTL',
      desc: 'O nível mais profundo do Trilho do Vencedor: teologia bíblica e desenvolvimento do chamado para formar ministros frutíferos no Reino de Deus.',
      img: 'assets/cursos/formatura-turma-palco.webp',
      color: '#5D267B',
    },
  ];

  const CX = 300;
  const CY = 300;
  const R_OUT = 266;
  const R_IN = 122;
  const R_GLOW = 278;
  const START_DEG = -135; // Passo 01 (Célula) no quadrante superior esquerdo, igual à arte oficial
  const SLICE_DEG = 45;

  const rad = (d) => (d * Math.PI) / 180;
  const pt = (r, deg) => [CX + r * Math.cos(rad(deg)), CY + r * Math.sin(rad(deg))];

  function wedgePath(a0, a1) {
    const [x0, y0] = pt(R_OUT, a0);
    const [x1, y1] = pt(R_OUT, a1);
    const [x2, y2] = pt(R_IN, a1);
    const [x3, y3] = pt(R_IN, a0);
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R_OUT} ${R_OUT} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)} A ${R_IN} ${R_IN} 0 0 0 ${x3.toFixed(2)} ${y3.toFixed(2)} Z`;
  }

  function arcPath(r, a0, a1) {
    const [x0, y0] = pt(r, a0);
    const [x1, y1] = pt(r, a1);
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }

  function init() {
    const mount = document.getElementById('trilho-wheel-mount');
    const panelBody = document.getElementById('trilho-panel-body');
    const dotsWrap = document.getElementById('trilho-dots');
    const prevBtn = document.getElementById('trilho-prev');
    const nextBtn = document.getElementById('trilho-next');
    if (!mount || !panelBody) return;

    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ── Monta o SVG da Roda + Personagem Central ─────────────────────────────
    let defs = `
      <radialGradient id="trilhoCenterGrad" cx="42%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="65%" stop-color="#eef4fb"/>
        <stop offset="100%" stop-color="#dfe9f5"/>
      </radialGradient>
      <linearGradient id="trilhoArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#4CB270"/>
        <stop offset="50%" stop-color="#54A7DD"/>
        <stop offset="100%" stop-color="#5D267B"/>
      </linearGradient>
      <radialGradient id="charSkinGrad" cx="38%" cy="30%" r="72%">
        <stop offset="0%" stop-color="#ffe6cf"/>
        <stop offset="58%" stop-color="#f5c39c"/>
        <stop offset="100%" stop-color="#d8986c"/>
      </radialGradient>
      <radialGradient id="charHairGrad" cx="35%" cy="22%" r="78%">
        <stop offset="0%" stop-color="#4e3930"/>
        <stop offset="55%" stop-color="#2f201a"/>
        <stop offset="100%" stop-color="#1b120e"/>
      </radialGradient>
      <radialGradient id="charShirtGrad" cx="35%" cy="22%" r="82%">
        <stop offset="0%" stop-color="#54A7DD"/>
        <stop offset="55%" stop-color="#2e4d88"/>
        <stop offset="100%" stop-color="#191D3B"/>
      </radialGradient>
      <radialGradient id="charEarGrad" cx="45%" cy="35%" r="70%">
        <stop offset="0%" stop-color="#f5c39c"/>
        <stop offset="100%" stop-color="#d29064"/>
      </radialGradient>
      <filter id="trilhoGlowFilter" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="4" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    `;

    let slicesHtml = '';
    STEPS.forEach((st, i) => {
      const a0 = START_DEG + i * SLICE_DEG;
      const a1 = a0 + SLICE_DEG;
      const mid = a0 + SLICE_DEG / 2;
      const pathD = wedgePath(a0, a1);
      const [lx, ly] = pt((R_IN + R_OUT) * 0.525, mid);
      const [ix, iy] = pt((R_IN + R_OUT) * 0.5, mid);

      defs += `<clipPath id="tw-clip-${i}"><path d="${pathD}"/></clipPath>`;

      const labelLines = st.short
        .map((line, li) => {
          const dy = li === 0 ? (st.short.length > 1 ? '-0.25em' : '0.35em') : '1.15em';
          return `<tspan x="${lx.toFixed(1)}" dy="${dy}">${line}</tspan>`;
        })
        .join('');

      slicesHtml += `
        <g class="trilho-slice${i === 0 ? ' is-active' : ''}" data-step="${i}" role="tab" tabindex="${i === 0 ? '0' : '-1'}" aria-selected="${i === 0 ? 'true' : 'false'}" aria-label="Passo ${st.num}: ${st.title}">
          <g clip-path="url(#tw-clip-${i})">
            <image class="slice-img" href="${st.img}" x="${(ix - 135).toFixed(1)}" y="${(iy - 135).toFixed(1)}" width="270" height="270" preserveAspectRatio="xMidYMid slice"/>
            <path class="slice-scrim" d="${pathD}"/>
          </g>
          <path class="slice-border" d="${pathD}"/>
          <text class="slice-num" x="${lx.toFixed(1)}" y="${(ly - (st.short.length > 1 ? 18 : 13)).toFixed(1)}" text-anchor="middle">${st.num}</text>
          <text class="slice-label" x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle">${labelLines}</text>
        </g>`;
    });

    const arcD = arcPath(R_GLOW, START_DEG + 2, START_DEG + SLICE_DEG - 2);

    mount.innerHTML = `
      <svg class="trilho-svg" viewBox="0 0 600 600" role="tablist" aria-label="Etapas do Trilho do Vencedor">
        <defs>${defs}</defs>

        <!-- Anel externo sutil -->
        <circle cx="${CX}" cy="${CY}" r="${R_GLOW}" fill="none" stroke="rgba(25,29,59,0.08)" stroke-width="6"/>

        <!-- Arco luminoso que gira para a etapa ativa -->
        <g class="trilho-glow-arc" id="trilho-glow-arc">
          <path d="${arcD}" fill="none" stroke="url(#trilhoArcGrad)" stroke-width="8" stroke-linecap="round" filter="url(#trilhoGlowFilter)"/>
        </g>

        <!-- 8 Fatias do Trilho -->
        <g id="trilho-slices">${slicesHtml}</g>

        <!-- Centro "VOCÊ" + Personagem 3D-shaded que olha para as etapas -->
        <circle class="trilho-center-ring" cx="${CX}" cy="${CY}" r="${R_IN + 4}"/>
        <circle class="trilho-center-inner" cx="${CX}" cy="${CY}" r="${R_IN - 4}"/>

        <!-- Ponteiro sutil na borda do centro indicando a direção do olhar -->
        <g class="trilho-char-pointer" id="trilho-char-pointer">
          <circle cx="${CX}" cy="${CY - (R_IN - 12)}" r="5" fill="url(#trilhoArcGrad)"/>
        </g>

        <!-- Sombra no chão do personagem -->
        <ellipse cx="300" cy="347" rx="34" ry="7" fill="rgba(25,29,59,0.14)"/>

        <!-- Bonequinho humano 3D-shaded -->
        <g class="trilho-char-body" id="trilho-char-body">
          <!-- Camiseta / ombros 3D -->
          <path d="M 262 344 C 262 318 278 308 300 308 C 322 308 338 318 338 344 C 338 348 332 350 300 350 C 268 350 262 348 262 344 Z" fill="url(#charShirtGrad)"/>
          <!-- Gola da camiseta -->
          <path d="M 287 310 Q 300 321 313 310" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2.5" stroke-linecap="round"/>
          <!-- Pescoço com sombra suave -->
          <rect x="291" y="298" width="18" height="16" rx="8" fill="#dfa278"/>
          <ellipse cx="300" cy="305" rx="9" ry="4" fill="rgba(130,68,36,0.22)"/>

          <!-- Cabeça humana (gira e inclina em direção à etapa) -->
          <g class="trilho-char-head" id="trilho-char-head">
            <!-- Cabelo traseiro (dá volume 3D) -->
            <circle cx="300" cy="268" r="37.5" fill="url(#charHairGrad)"/>
            <!-- Orelhas humanas -->
            <ellipse cx="264" cy="276" rx="6.5" ry="9" fill="url(#charEarGrad)"/>
            <ellipse cx="336" cy="276" rx="6.5" ry="9" fill="url(#charEarGrad)"/>
            <!-- Rosto / formato da cabeça 3D -->
            <rect x="266" y="241" width="68" height="65" rx="32" fill="url(#charSkinGrad)"/>
            <!-- Cabelo frontal estilizado com brilho -->
            <path d="M 264 270 C 263 246 279 233 301 233 C 322 233 337 245 336 270 C 332 258 322 251 310 251 C 299 251 290 257 278 258 C 271 259 267 264 264 270 Z" fill="url(#charHairGrad)"/>
            <path d="M 281 243 Q 297 237 314 242" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="3" stroke-linecap="round"/>

            <!-- Rosto (desloca em paralaxe 3D simulada na direção do olhar!) -->
            <g class="trilho-char-face" id="trilho-char-face">
              <!-- Sobrancelhas simpáticas -->
              <path d="M 281 264 Q 287 260.5 293 263.5" fill="none" stroke="#3a271f" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M 307 263.5 Q 313 260.5 319 264" fill="none" stroke="#3a271f" stroke-width="2.4" stroke-linecap="round"/>
              <!-- Olhos humanos com esclera + íris/pupila que acompanham o olhar -->
              <g class="trilho-eyelids">
                <ellipse cx="287" cy="274" rx="6.2" ry="6.8" fill="#ffffff"/>
                <ellipse cx="313" cy="274" rx="6.2" ry="6.8" fill="#ffffff"/>
                <g id="trilho-eyes">
                  <circle cx="287" cy="274.5" r="3.9" fill="#231c2b"/>
                  <circle cx="313" cy="274.5" r="3.9" fill="#231c2b"/>
                  <!-- Brilhos vivos nos olhos -->
                  <circle cx="288.4" cy="272.7" r="1.45" fill="#ffffff"/>
                  <circle cx="314.4" cy="272.7" r="1.45" fill="#ffffff"/>
                </g>
              </g>
              <!-- Bochechas rosadas sutis -->
              <ellipse cx="278" cy="283" rx="5.2" ry="2.8" fill="rgba(235,112,96,0.26)"/>
              <ellipse cx="322" cy="283" rx="5.2" ry="2.8" fill="rgba(235,112,96,0.26)"/>
              <!-- Nariz sutil 3D -->
              <path d="M 299 280 Q 300 284 302.5 282.5" fill="none" stroke="rgba(166,98,62,0.55)" stroke-width="2" stroke-linecap="round"/>
              <!-- Sorriso acolhedor -->
              <path id="trilho-mouth" d="M 292 291.5 Q 300 298.5 308 291.5" fill="none" stroke="#8a4430" stroke-width="2.5" stroke-linecap="round"/>
            </g>
          </g>
        </g>

        <!-- Rótulo VOCÊ abaixo do personagem -->
        <text class="trilho-voce-text" x="300" y="376" text-anchor="middle">VOCÊ</text>
      </svg>
    `;

    const svg = mount.querySelector('.trilho-svg');
    const slices = Array.from(mount.querySelectorAll('.trilho-slice'));
    const glowArc = document.getElementById('trilho-glow-arc');
    const pointerDot = document.getElementById('trilho-char-pointer');
    const headEl = document.getElementById('trilho-char-head');
    const faceEl = document.getElementById('trilho-char-face');
    const eyesEl = document.getElementById('trilho-eyes');

    // Cria os dots indicadores
    if (dotsWrap) {
      dotsWrap.innerHTML = STEPS.map(
        (st, i) =>
          `<button type="button" class="trilho-dot${i === 0 ? ' is-active' : ''}" data-dot="${i}" aria-label="Ir para ${st.title}"></button>`
      ).join('');
    }
    const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll('.trilho-dot')) : [];

    // ── Física suave de olhar do bonequinho ──────────────────────────────────
    let activeIdx = 0;
    let targetAngle = START_DEG + SLICE_DEG / 2; // aponta para a etapa 01 inicialmente
    let curLookX = Math.cos(rad(targetAngle));
    let curLookY = Math.sin(rad(targetAngle));
    let tgtLookX = curLookX;
    let tgtLookY = curLookY;
    let hoverTracking = false;
    let rafId = 0;

    function applyLook() {
      // Cabeça inclina suavemente + rosto faz paralaxe + olhos acompanham ainda mais
      const headX = curLookX * 4.5;
      const headY = curLookY * 3.2;
      const headRot = curLookX * 9.5;
      const faceX = curLookX * 5.2;
      const faceY = curLookY * 3.8;
      const eyeX = curLookX * 2.4;
      const eyeY = curLookY * 2.2;

      if (headEl) headEl.style.transform = `translate(${headX.toFixed(2)}px, ${headY.toFixed(2)}px) rotate(${headRot.toFixed(2)}deg)`;
      if (faceEl) faceEl.style.transform = `translate(${faceX.toFixed(2)}px, ${faceY.toFixed(2)}px)`;
      if (eyesEl) eyesEl.style.transform = `translate(${eyeX.toFixed(2)}px, ${eyeY.toFixed(2)}px)`;
    }

    function tickLook() {
      rafId = 0;
      const ease = 0.14;
      curLookX += (tgtLookX - curLookX) * ease;
      curLookY += (tgtLookY - curLookY) * ease;
      applyLook();
      if (Math.abs(tgtLookX - curLookX) + Math.abs(tgtLookY - curLookY) > 0.002) {
        rafId = requestAnimationFrame(tickLook);
      }
    }

    function lookAtAngle(deg) {
      tgtLookX = Math.cos(rad(deg));
      tgtLookY = Math.sin(rad(deg));
      if (reduced) {
        curLookX = tgtLookX;
        curLookY = tgtLookY;
        applyLook();
      } else if (!rafId) {
        rafId = requestAnimationFrame(tickLook);
      }
    }

    // ── Seleção de etapa ─────────────────────────────────────────────────────
    const badgeEl = document.getElementById('trilho-step-badge');
    const countEl = document.getElementById('trilho-step-count');
    const titleEl = document.getElementById('trilho-panel-title');
    const metaEl = document.getElementById('trilho-panel-meta');
    const descEl = document.getElementById('trilho-panel-desc');
    const thumbImg = document.getElementById('trilho-panel-img');

    function renderPanel(idx, animate) {
      const st = STEPS[idx];
      const fill = () => {
        if (badgeEl) {
          badgeEl.textContent = st.badge;
          badgeEl.style.color = st.color;
        }
        if (countEl) countEl.textContent = `${st.num} / 08`;
        if (titleEl) titleEl.textContent = st.title;
        if (metaEl) metaEl.textContent = st.meta;
        if (descEl) descEl.textContent = st.desc;
        if (thumbImg) {
          thumbImg.src = st.img;
          thumbImg.alt = `${st.title} · Trilho do Vencedor`;
        }
      };

      if (!animate || reduced) {
        fill();
        return;
      }
      panelBody.classList.add('is-swapping');
      setTimeout(() => {
        fill();
        panelBody.classList.remove('is-swapping');
      }, 150);
    }

    function selectStep(idx, animate = true) {
      activeIdx = (idx + STEPS.length) % STEPS.length;
      slices.forEach((el, i) => {
        const on = i === activeIdx;
        el.classList.toggle('is-active', on);
        el.setAttribute('aria-selected', on ? 'true' : 'false');
        el.setAttribute('tabindex', on ? '0' : '-1');
      });
      dots.forEach((d, i) => d.classList.toggle('is-active', i === activeIdx));

      const rotDeg = activeIdx * SLICE_DEG;
      if (glowArc) glowArc.style.transform = `rotate(${rotDeg}deg)`;

      const midDeg = START_DEG + rotDeg + SLICE_DEG / 2;
      if (pointerDot) pointerDot.style.transform = `rotate(${(midDeg + 90).toFixed(1)}deg)`;

      if (!hoverTracking) {
        targetAngle = midDeg;
        lookAtAngle(midDeg);
      }

      renderPanel(activeIdx, animate);
    }

    // Eventos nas fatias
    slices.forEach((el, i) => {
      el.addEventListener('click', () => {
        hoverTracking = false;
        selectStep(i, true);
      });
      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') {
          selectStep(i, true);
        }
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = (activeIdx + 1) % STEPS.length;
          selectStep(next, true);
          slices[next].focus();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = (activeIdx - 1 + STEPS.length) % STEPS.length;
          selectStep(prev, true);
          slices[prev].focus();
        }
      });
    });

    // Rastreamento contínuo do olhar pelo ponteiro sobre a roda
    if (svg && !reduced) {
      svg.addEventListener(
        'pointermove',
        (e) => {
          if (e.pointerType !== 'mouse') return;
          hoverTracking = true;
          const r = svg.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          const dist = Math.hypot(dx, dy);
          if (dist > 14) {
            const norm = Math.min(1, dist / (r.width * 0.35));
            tgtLookX = (dx / dist) * norm;
            tgtLookY = (dy / dist) * norm;
            if (!rafId) rafId = requestAnimationFrame(tickLook);
          }
        },
        { passive: true }
      );
      svg.addEventListener('pointerleave', () => {
        hoverTracking = false;
        const midDeg = START_DEG + activeIdx * SLICE_DEG + SLICE_DEG / 2;
        lookAtAngle(midDeg);
      });
    }

    dots.forEach((d, i) => d.addEventListener('click', () => { hoverTracking = false; selectStep(i, true); }));
    prevBtn && prevBtn.addEventListener('click', () => { hoverTracking = false; selectStep(activeIdx - 1, true); });
    nextBtn && nextBtn.addEventListener('click', () => { hoverTracking = false; selectStep(activeIdx + 1, true); });

    // Estado inicial (Passo 01 — Célula)
    selectStep(0, false);
    applyLook();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
