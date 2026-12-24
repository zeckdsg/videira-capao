/* ═══════════════════════════════════════════════════════════════════════════
 * KOKONUT UI — LENTICULAR CARD (WebGL2 Port for Vanilla HTML/JS)
 * Original author: @dorianbaffier (MIT License · https://kokonutui.com)
 * Exact WebGL2 #version 300 es ribbed lenticular shader + spring physics
 * ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const MAX_FRAMES = 5;
  const TURN = 24;
  const LEAN = 12;
  const ROOM = 1.1;
  const INTRO_MS = 2600;

  const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 vUv;
out vec4 o;
uniform sampler2DArray uPrints;
uniform vec2 uSize;
uniform float uRib;
uniform float uCount;
uniform float uView;
uniform vec2 uTilt;
uniform float uReady;

vec3 print(float frame, vec2 uv, float shift) {
  vec2 p = (uv - 0.5) / ${ROOM.toFixed(2)} + 0.5;
  p.x += shift;
  return texture(uPrints, vec3(p, frame)).rgb;
}

void main() {
  float x = vUv.x * uSize.x;
  float lens = floor(x / uRib);
  float s = fract(x / uRib) * 2.0 - 1.0;
  float mid = (lens + 0.5) * uRib / uSize.x;

  float view = uView + (mid - 0.5) * 0.5 + (vUv.y - 0.5) * 0.07;
  view = clamp(view, 0.0, uCount - 1.0);
  float base = min(floor(view), uCount - 2.0);
  float t = view - base;
  float blend = smoothstep(0.36, 0.64, t + s * 0.13);
  float ghost = 1.0 - abs(blend * 2.0 - 1.0);

  vec2 uv = vec2(mix(vUv.x, mid + s * uRib * 0.18 / uSize.x, 0.45), vUv.y);
  float off = uRib / uSize.x * (0.1 + ghost * 0.9);
  float shiftA = (t) * 0.045;
  float shiftB = (t - 1.0) * 0.045;
  vec3 a = vec3(
    print(base, uv + vec2(off, 0.0), shiftA).r,
    print(base, uv, shiftA).g,
    print(base, uv - vec2(off, 0.0), shiftA).b);
  vec3 b = vec3(
    print(base + 1.0, uv + vec2(off, 0.0), shiftB).r,
    print(base + 1.0, uv, shiftB).g,
    print(base + 1.0, uv - vec2(off, 0.0), shiftB).b);
  vec3 col = mix(a, b, blend);
  col = mix(col, vec3(dot(col, vec3(0.33))) * 0.9 + 0.1, ghost * 0.16);

  vec3 n = normalize(vec3(s * 0.62, 0.0, 1.0));
  vec3 eye = normalize(vec3((0.5 - vUv.x) * 0.5, (vUv.y - 0.5) * 0.6, 1.6));
  vec3 lamp = normalize(vec3(-0.35 - uTilt.x * 1.5, 0.55 + uTilt.y * 1.1, 1.1));
  vec3 h = normalize(eye + lamp);
  float along = exp(-pow((h.y - n.y) * 3.4, 2.0));
  float across = pow(max(dot(normalize(vec3(h.x, 0.0, h.z)), n), 0.0), 220.0);
  float band = exp(-pow((vUv.x - 0.5 + uTilt.x * 0.95 - (vUv.y - 0.5) * 0.16) * 3.3, 2.0));
  col += vec3(1.0, 0.99, 0.96) * across * along * (0.08 + 0.42 * band);
  float groove = smoothstep(0.72, 1.0, abs(s));
  col *= 1.0 - groove * 0.2;
  col += band * 0.035;

  o = vec4(col, 1.0) * uReady;
}`;

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    });
  }

  function makePrint({ image, frame, width, height, scale, family }) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.scale(scale, scale);
    ctx.fillStyle = '#141830';
    ctx.fillRect(0, 0, width, height);

    if (image && image.naturalWidth && image.naturalHeight) {
      const fit = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const w = image.naturalWidth * fit;
      const h = image.naturalHeight * fit;
      const fx = typeof frame.fx === 'number' ? frame.fx : 0.5;
      const fy = typeof frame.fy === 'number' ? frame.fy : 0.35;
      const dx = (width - w) * fx;
      const dy = (height - h) * fy;
      ctx.drawImage(image, dx, dy, w, h);
    }

    const shade = ctx.createLinearGradient(0, height * 0.44, 0, height);
    shade.addColorStop(0, 'rgba(12, 15, 32, 0)');
    shade.addColorStop(0.58, 'rgba(12, 15, 32, 0.45)');
    shade.addColorStop(1, 'rgba(12, 15, 32, 0.84)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, height * 0.44, width, height * 0.56);

    const left = width * 0.1;
    const maxW = width * 0.8;
    let big = Math.min(44, width * 0.12);
    const small = Math.max(12, Math.min(17, width * 0.048));

    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `600 ${small}px ${family}`;
    if (frame.detail) {
      ctx.fillText(frame.detail, left, height * 0.905, maxW);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${big}px ${family}`;
    while (ctx.measureText(frame.title).width > maxW && big > 18) {
      big -= 1.5;
      ctx.font = `800 ${big}px ${family}`;
    }
    ctx.fillText(
      frame.title,
      left,
      height * 0.905 - (frame.detail ? small * 1.55 : 0),
      maxW
    );

    return canvas;
  }

  function initLenticularCard(root) {
    let frames = [];
    try {
      frames = JSON.parse(root.getAttribute('data-lenticular-frames') || '[]').slice(0, MAX_FRAMES);
    } catch (_) {
      return;
    }
    if (frames.length < 2) return;

    const rib = Number(root.getAttribute('data-lenticular-rib') || 4);
    const defaultAttr = root.getAttribute('data-lenticular-default');
    const first =
      defaultAttr !== null && defaultAttr !== ''
        ? Math.min(frames.length - 1, Math.max(0, Number(defaultAttr)))
        : Math.floor((frames.length - 1) / 2);
    const href = root.getAttribute('data-lenticular-href') || '';
    const last = frames.length - 1;

    const arrowSvg =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>';

    const controlsHtml = frames
      .map(
        (f, i) =>
          `<button type="button" class="lenticular-tab" role="radio" aria-checked="${i === first}" tabindex="${i === first ? 0 : -1}" title="${f.title}" data-frame-idx="${i}">${f.tab || f.title}</button>`
      )
      .join('');

    const badgeHtml = href
      ? `<a href="${href}" class="lenticular-open-badge" aria-label="Abrir ${frames[first].title}">${arrowSvg}</a>`
      : '';

    root.insertAdjacentHTML(
      'afterbegin',
      `<div class="lenticular-stage"${href ? ` data-href="${href}"` : ''}>
        <div class="lenticular-shadow" aria-hidden="true"></div>
        <div class="lenticular-body">
          <canvas class="lenticular-canvas" role="img" aria-label="${frames.map((f) => f.title).join(', ')}"></canvas>
          <img class="lenticular-fallback" src="${frames[first].src}" alt="${frames[first].title}" loading="lazy">
          ${badgeHtml}
          <span class="lenticular-edge" aria-hidden="true"></span>
        </div>
      </div>
      <div class="lenticular-controls" role="radiogroup" aria-label="Selecionar foto">
        <span class="lenticular-marker" aria-hidden="true" style="width:calc((100% - 8px) / ${frames.length});transform:translateX(${first * 100}%);"></span>
        ${controlsHtml}
      </div>`
    );

    const stage = root.querySelector('.lenticular-stage');
    const body = root.querySelector('.lenticular-body');
    const shadow = root.querySelector('.lenticular-shadow');
    const canvas = root.querySelector('.lenticular-canvas');
    const marker = root.querySelector('.lenticular-marker');
    const controls = root.querySelector('.lenticular-controls');
    const tabs = Array.from(root.querySelectorAll('.lenticular-tab'));
    const fallbackImg = root.querySelector('.lenticular-fallback');

    let current = first;
    function setActiveTab(idx) {
      current = idx;
      tabs.forEach((btn, i) => {
        btn.setAttribute('aria-checked', String(i === idx));
        btn.tabIndex = i === idx ? 0 : -1;
      });
      if (fallbackImg && root.classList.contains('is-fallback')) {
        fallbackImg.src = frames[idx].src;
        fallbackImg.alt = frames[idx].title;
        marker.style.transform = `translateX(${idx * 100}%)`;
      }
    }

    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
    if (!gl) {
      root.classList.add('is-fallback');
      tabs.forEach((btn, i) => btn.addEventListener('click', () => setActiveTab(i)));
      return;
    }

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!(vertex && fragment && program)) {
      root.classList.add('is-fallback');
      return;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'aPos');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      root.classList.add('is-fallback');
      return;
    }
    gl.useProgram(program);

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const at = (name) => gl.getUniformLocation(program, name);
    const loc = {
      size: at('uSize'),
      rib: at('uRib'),
      view: at('uView'),
      tilt: at('uTilt'),
      ready: at('uReady'),
    };
    gl.uniform1f(at('uCount'), frames.length);

    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now = { view: first, lean: 0 };
    const to = { view: first, lean: 0 };
    const speed = { view: 0, lean: 0 };
    let images = [];
    let prints = null;
    let ready = 0;
    let intro = still ? -1 : 0;
    let raf = 0;
    let before = 0;
    let onScreen = false;
    let shown = first;

    function paint() {
      const side = last > 0 ? (now.view / last) * 2 - 1 : 0;
      const turn = still ? 0 : side * TURN;
      const lean = still ? 0 : now.lean * LEAN;
      body.style.transform = `rotateX(${lean.toFixed(2)}deg) rotateY(${turn.toFixed(2)}deg)`;
      shadow.style.transform = `translate(${(-side * 14).toFixed(1)}px, ${(18 + now.lean * 8).toFixed(1)}px)`;
      marker.style.transform = `translateX(${(Math.min(last, Math.max(0, now.view)) * 100).toFixed(1)}%)`;
      gl.uniform1f(loc.view, now.view);
      gl.uniform2f(loc.tilt, side * 0.42, now.lean * 0.2);
      gl.uniform1f(loc.ready, ready);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const near = Math.round(Math.min(last, Math.max(0, now.view)));
      if (near !== shown) {
        shown = near;
        setActiveTab(near);
      }
    }

    function playIntro(dt) {
      intro += dt * 1000;
      const t = Math.min(1, intro / INTRO_MS);
      const swing = Math.sin(t * Math.PI * 2) * (1 - t * 0.25);
      to.view = first + swing * (last / 2) * 1.05;
      if (t === 1) {
        intro = -1;
        to.view = first;
      }
    }

    function tick(time) {
      raf = 0;
      const dt = Math.min((time - (before || time - 16)) / 1000, 1 / 24);
      before = time;
      if (intro >= 0 && prints) playIntro(dt);
      for (const key of ['view', 'lean']) {
        const steps = 4;
        for (let i = 0; i < steps; i++) {
          speed[key] += ((to[key] - now[key]) * 120 - speed[key] * 17) * (dt / steps);
          now[key] += speed[key] * (dt / steps);
        }
      }
      if (prints) ready = Math.min(1, ready + dt * 3.5);
      paint();
      const busy =
        Math.abs(to.view - now.view) + Math.abs(to.lean - now.lean) > 0.0008 ||
        Math.abs(speed.view) + Math.abs(speed.lean) > 0.002 ||
        intro >= 0 ||
        (prints && ready < 1);
      if (busy && onScreen) {
        raf = requestAnimationFrame(tick);
      } else {
        before = 0;
      }
    }

    function wake() {
      if (still) {
        Object.assign(now, to);
        ready = prints ? 1 : 0;
        paint();
      } else if (!raf && onScreen) {
        raf = requestAnimationFrame(tick);
      }
    }

    function aim(pose) {
      intro = -1;
      Object.assign(to, pose);
      wake();
    }

    function reprint() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w < 2 || h < 2 || images.length === 0) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const family = getComputedStyle(root).fontFamily || 'Montserrat, sans-serif';
      if (prints) gl.deleteTexture(prints);
      prints = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, prints);
      const pw = Math.round(w * scale);
      const ph = Math.round(h * scale);
      gl.texStorage3D(
        gl.TEXTURE_2D_ARRAY,
        Math.floor(Math.log2(Math.max(pw, ph))) + 1,
        gl.RGBA8,
        pw,
        ph,
        frames.length
      );
      frames.forEach((item, i) => {
        const print = makePrint({
          image: images[i],
          frame: item,
          width: pw / scale,
          height: ph / scale,
          scale,
          family,
        });
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, pw, ph, 1, gl.RGBA, gl.UNSIGNED_BYTE, print);
      });
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      wake();
    }

    function resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w < 2 || h < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(loc.size, canvas.width, canvas.height);
      gl.uniform1f(loc.rib, Math.max(3, Math.round(rib * dpr)));
      reprint();
      paint();
    }

    Promise.all([
      ...frames.map((item) => loadImage(item.src).catch(() => null)),
      document.fonts ? document.fonts.ready : Promise.resolve(),
    ]).then((loaded) => {
      images = loaded.slice(0, frames.length);
      reprint();
    });

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) wake();
    });
    io.observe(root);

    // Interações: mouse tilt, touch drag, click-to-navigate, radio tabs & setas
    let drag = null;
    let movedDist = 0;

    stage.addEventListener('pointerdown', (e) => {
      movedDist = 0;
      if (e.pointerType !== 'mouse') {
        stage.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, view: current };
      }
    });

    stage.addEventListener('pointermove', (e) => {
      const box = stage.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width;
      const y = (e.clientY - box.top) / box.height;
      if (e.pointerType === 'mouse') {
        const span = Math.min(1, Math.max(0, (x - 0.08) / 0.84));
        aim({ view: span * last, lean: 1 - y * 2 });
      } else if (drag) {
        movedDist = Math.max(movedDist, Math.abs(e.clientX - drag.x));
        const moved = (e.clientX - drag.x) / box.width;
        const view = drag.view + moved * last * 1.3;
        aim({ view: Math.min(last + 0.2, Math.max(-0.2, view)) });
      }
    });

    function rest() {
      drag = null;
      aim({ view: current, lean: 0 });
    }
    stage.addEventListener('pointerleave', rest);
    stage.addEventListener('pointercancel', rest);
    stage.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse') rest();
    });

    if (href) {
      stage.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        if (movedDist > 10) return;
        window.location.href = href;
      });
    }

    tabs.forEach((btn, i) => {
      btn.addEventListener('click', () => aim({ view: i, lean: 0 }));
    });

    controls.addEventListener('keydown', (e) => {
      const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!by) return;
      e.preventDefault();
      const next = Math.min(last, Math.max(0, current + by));
      aim({ view: next, lean: 0 });
      if (tabs[next]) tabs[next].focus();
    });
  }

  document.querySelectorAll('[data-lenticular-frames]').forEach(initLenticularCard);
})();
