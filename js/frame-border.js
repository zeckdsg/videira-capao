/* ═══════════════════════════════════════════════════════════════════════════
 * FRAME BORDER — WebGL2 SDF Luminous Perimeter Engine (React Bits Pro style)
 * Compatível 100% com todos os navegadores/GPUs (premultipliedAlpha: true,
 * fundo dark navy #0C0F24 composto no próprio shader + escala normalizada por DPR)
 * ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const MAX_PULSES = 6;

  const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uDpr;
uniform float uRadius;
uniform float uTime;
uniform float uIntro;
uniform float uLineW;
uniform float uGrain;
uniform float uOpacity;
uniform vec2 uPointer;
uniform float uHover;
uniform vec4 uPulses[${MAX_PULSES}]; // x=originU, y=ageSec, z=active(0|1), w=unused

// Rounded box SDF (negativo dentro, 0 na borda, positivo fora)
float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p *= 2.04;
    a *= 0.5;
  }
  return v;
}

// Paleta oficial Videira Capão luminosa para fundo dark
vec3 videiraPalette(float t) {
  vec3 cGreen  = vec3(0.30, 0.76, 0.48); // #4CB270
  vec3 cTeal   = vec3(0.30, 0.80, 0.76); // #4DBBB7
  vec3 cBlue   = vec3(0.34, 0.69, 0.92); // #54A7DD
  vec3 cPurple = vec3(0.58, 0.30, 0.84); // Roxo Videira luminoso
  float x = fract(t) * 4.0;
  if (x < 1.0) return mix(cGreen, cTeal, smoothstep(0.0, 1.0, x));
  if (x < 2.0) return mix(cTeal, cBlue, smoothstep(0.0, 1.0, x - 1.0));
  if (x < 3.0) return mix(cBlue, cPurple, smoothstep(0.0, 1.0, x - 2.0));
  return mix(cPurple, cGreen, smoothstep(0.0, 1.0, x - 3.0));
}

float wrapDist(float a, float b) {
  float d = abs(a - b);
  return min(d, 1.0 - d);
}

void main() {
  vec2 px = vUv * uRes;
  vec2 halfSize = uRes * 0.5;
  vec2 p = px - halfSize;

  float dprSafe = max(uDpr, 1.0);
  float inset = 1.5 * dprSafe;
  float d = sdRoundedBox(p, halfSize - inset, max(4.0, uRadius - inset));

  // Tudo estritamente dentro da borda arredondada
  float insideMask = smoothstep(1.25 * dprSafe, -0.5 * dprSafe, d);
  if (insideMask <= 0.001) {
    fragColor = vec4(0.0);
    return;
  }

  // Fundo dark navy oficial (#0C0F24) composto diretamente no shader (imune a bugs de alpha)
  float topLight = exp(-pow(length((vUv - vec2(0.5, 0.96)) * vec2(1.05, 1.85)), 2.0));
  vec3 baseDark = mix(vec3(0.035, 0.043, 0.105), vec3(0.082, 0.102, 0.230), topLight);

  // Coordenada angular a partir do centro-topo (0 no topo, 0.5 na base)
  float ang = atan(p.x, p.y);
  float u = fract(ang / 6.28318530718);
  float sym = abs(ang) / 3.14159265359;

  // Intro: desenha simetricamente do centro-topo para a base
  float drawEdge = smoothstep(uIntro + 0.04, uIntro - 0.06, sym);
  float introTip = exp(-pow((sym - uIntro) * 18.0, 2.0))
    * smoothstep(0.99, 0.82, uIntro)
    * smoothstep(0.01, 0.08, uIntro);

  // Flowing noise orgânico ao longo do perímetro
  vec2 ringCoord = vec2(cos(ang), sin(ang));
  float flow1 = fbm(ringCoord * 2.4 + vec2(uTime * 0.42, -uTime * 0.28));
  float flow2 = fbm(ringCoord * 4.8 - vec2(uTime * 0.65, uTime * 0.36));
  float energy = 0.52 + 0.62 * flow1 + 0.34 * flow2;

  // Pulsos gêmeos empilháveis no clique
  float pulseBoost = 0.0;
  for (int i = 0; i < ${MAX_PULSES}; i++) {
    vec4 pl = uPulses[i];
    if (pl.z > 0.5) {
      float age = pl.y;
      float travel = age * 0.72;
      float fade = exp(-age * 1.55) * smoothstep(0.0, 0.05, age);
      float wA = exp(-pow(wrapDist(u, fract(pl.x + travel)) * 18.0, 2.0));
      float wB = exp(-pow(wrapDist(u, fract(pl.x - travel)) * 18.0, 2.0));
      pulseBoost += (wA + wB) * fade * 1.65;
    }
  }

  // Proximidade suave do cursor no hover
  float ptrDist = length(px - uPointer) / max(uRes.x, uRes.y);
  float ptrBoost = uHover * exp(-ptrDist * 4.5) * 0.55;

  // Cor oficial fluindo continuamente pela borda
  vec3 col = videiraPalette(u * 1.0 + uTime * 0.07 + flow1 * 0.22);
  vec3 hotWhite = vec3(0.92, 0.98, 1.0);

  // Distância em CSS pixels (consistente em 1x, 1.25x, 1.5x e 2x Retina!)
  float distCss = max(-d, 0.0) / dprSafe;
  float lineCss = max(1.2, uLineW / dprSafe);

  float crispLine = exp(-pow(abs(d) / max(1.3, uLineW), 1.45));
  float tightGlow = exp(-distCss / (16.0 + flow1 * 8.0)) * 0.52;
  float midGlow   = exp(-distCss / (58.0 + flow2 * 22.0)) * 0.24;
  float innerWash = exp(-distCss / 125.0) * 0.08;

  float totalEnergy = (energy + ptrBoost + pulseBoost) * drawEdge;
  float borderIntensity = clamp(
      crispLine * (1.0 + pulseBoost * 0.6 + ptrBoost * 0.35) * drawEdge
    + tightGlow * totalEnergy * 0.75
    + midGlow * (0.7 + 0.45 * flow1 + pulseBoost * 0.55) * smoothstep(0.15, 1.0, uIntro)
    + innerWash * smoothstep(0.25, 1.0, uIntro),
    0.0,
    1.2
  ) * uOpacity;

  vec3 lightCol = mix(col, hotWhite, clamp(crispLine * (0.32 + 0.24 * flow2 + 0.48 * pulseBoost + 0.65 * introTip), 0.0, 0.88));

  // Composição física limpa: centro sempre dark navy profundo, luz concentrada nas bordas
  vec3 outRgb = baseDark + lightCol * borderIntensity * 0.88;
  outRgb = mix(outRgb, lightCol, clamp(crispLine * drawEdge * uOpacity * 0.85, 0.0, 0.92));

  if (uGrain > 0.001) {
    float g = (hash21(px + fract(uTime * 17.0) * 100.0) - 0.5) * uGrain;
    outRgb += g * 0.35;
  }

  outRgb = clamp(outRgb, 0.0, 1.0);
  // Premultiplied alpha padrão WebGL (premultipliedAlpha: true)
  fragColor = vec4(outRgb * insideMask, insideMask);
}`;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function initFrameBorder(root) {
    const canvas = root.querySelector('.frame-border-canvas');
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) {
      root.classList.add('is-fallback');
      return;
    }

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const prog = gl.createProgram();
    if (!(vs && fs && prog)) {
      root.classList.add('is-fallback');
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'aPos');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      root.classList.add('is-fallback');
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const loc = {
      res: gl.getUniformLocation(prog, 'uRes'),
      dpr: gl.getUniformLocation(prog, 'uDpr'),
      radius: gl.getUniformLocation(prog, 'uRadius'),
      time: gl.getUniformLocation(prog, 'uTime'),
      intro: gl.getUniformLocation(prog, 'uIntro'),
      lineW: gl.getUniformLocation(prog, 'uLineW'),
      grain: gl.getUniformLocation(prog, 'uGrain'),
      opacity: gl.getUniformLocation(prog, 'uOpacity'),
      pointer: gl.getUniformLocation(prog, 'uPointer'),
      hover: gl.getUniformLocation(prog, 'uHover'),
      pulses: gl.getUniformLocation(prog, 'uPulses'),
    };

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const grain = Number(root.getAttribute('data-fb-grain') || 0.045);
    const lineWBase = Number(root.getAttribute('data-fb-line') || 2.4);
    const opacity = Number(root.getAttribute('data-fb-opacity') || 1);

    let dpr = 1;
    let w = 0;
    let h = 0;
    let radiusPx = 36;
    let onScreen = false;
    let raf = 0;
    let lastTs = 0;
    let flowTime = 0;
    let introProgress = reduced ? 1 : 0;
    let introStarted = reduced;
    let hoverTarget = 0;
    let hoverCur = 0;
    const pointer = { x: 0, y: 0 };

    // Ring buffer de pulsos empilháveis
    const pulses = Array.from({ length: MAX_PULSES }, () => ({ u: 0, age: 0, active: 0 }));
    let pulseCursor = 0;
    const pulseUniformData = new Float32Array(MAX_PULSES * 4);

    function resize() {
      const rect = root.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.round(rect.width * dpr);
      h = Math.round(rect.height * dpr);
      canvas.width = w;
      canvas.height = h;
      const cs = getComputedStyle(root);
      radiusPx = (parseFloat(cs.borderTopLeftRadius) || 36) * dpr;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(loc.res, w, h);
      gl.uniform1f(loc.dpr, dpr);
      gl.uniform1f(loc.radius, radiusPx);
      gl.uniform1f(loc.lineW, lineWBase * dpr);
      gl.uniform1f(loc.grain, grain);
      gl.uniform1f(loc.opacity, opacity);
      if (reduced) renderFrame(0);
    }

    function triggerPulse(clientX, clientY) {
      if (reduced) return;
      const rect = root.getBoundingClientRect();
      const x = clientX !== undefined ? clientX - rect.left : rect.width * 0.5;
      const y = clientY !== undefined ? clientY - rect.top : 0;
      const px = x - rect.width * 0.5;
      const py = rect.height * 0.5 - y;
      const ang = Math.atan2(px, py);
      let u = ang / (Math.PI * 2);
      u = u - Math.floor(u);

      pulses[pulseCursor] = { u, age: 0.001, active: 1 };
      pulseCursor = (pulseCursor + 1) % MAX_PULSES;
    }

    function renderFrame(dt) {
      if (!w || !h) return;
      hoverCur += (hoverTarget - hoverCur) * Math.min(1, dt * 7);
      const speedMult = 1 + hoverCur * 0.95;
      flowTime += dt * speedMult;

      if (introStarted && introProgress < 1) {
        introProgress = Math.min(1, introProgress + dt * 0.92);
      }
      const easedIntro = 1 - Math.pow(1 - introProgress, 3);

      for (let i = 0; i < MAX_PULSES; i++) {
        const pl = pulses[i];
        if (pl.active) {
          pl.age += dt;
          if (pl.age > 2.2) pl.active = 0;
        }
        pulseUniformData[i * 4 + 0] = pl.u;
        pulseUniformData[i * 4 + 1] = pl.age;
        pulseUniformData[i * 4 + 2] = pl.active;
        pulseUniformData[i * 4 + 3] = 0;
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(loc.time, flowTime);
      gl.uniform1f(loc.intro, easedIntro);
      gl.uniform2f(loc.pointer, pointer.x * dpr, (root.clientHeight - pointer.y) * dpr);
      gl.uniform1f(loc.hover, hoverCur);
      gl.uniform4fv(loc.pulses, pulseUniformData);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function loop(ts) {
      if (!onScreen || reduced) {
        raf = 0;
        lastTs = 0;
        return;
      }
      const dt = Math.min((ts - (lastTs || ts - 16)) / 1000, 0.05);
      lastTs = ts;
      renderFrame(dt);
      raf = requestAnimationFrame(loop);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(root);
    resize();

    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) {
          if (!introStarted) introStarted = true;
          if (reduced) {
            renderFrame(0);
          } else if (!raf) {
            raf = requestAnimationFrame(loop);
          }
        }
      },
      { threshold: 0.08 }
    );
    io.observe(root);

    root.addEventListener(
      'pointermove',
      (e) => {
        const rect = root.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        hoverTarget = 1;
      },
      { passive: true }
    );
    root.addEventListener('pointerleave', () => {
      hoverTarget = 0;
    });
    root.addEventListener('click', (e) => {
      triggerPulse(e.clientX, e.clientY);
    });

    root.frameBorder = {
      pulse: (x, y) => triggerPulse(x, y),
      replay: () => {
        introProgress = 0;
        introStarted = true;
      },
    };
  }

  document.querySelectorAll('[data-frame-border]').forEach(initFrameBorder);
})();
