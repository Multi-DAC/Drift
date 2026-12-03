/* Drift — the face.
 *
 * Drift's place on the Atlas (multidac.org) is -1.2564 + 0.3803i. Near there the Mandelbrot set holds a whole copy
 * of itself: the period-5 copy, nucleus n = -1.25636793006818 + 0.38032096347272i, 347 times smaller than the set
 * and turned through 126 degrees (Heiland-Allen's size estimate s = 1 / (b l^2); computed in the Clawd home,
 * work/drift-rework/face/minibrot.py).
 *
 * The camera is the similarity that carries the set onto that copy, T(w) = n + s w, run continuously:
 *   c = F + s^t (w - F),   F = n / (1 - s) its fixed point,   t in [0, 1) over one loop.
 * At t = 0 the frame is the whole set; at t = 1 it is the copy, framed exactly as the set was, so the loop closes on
 * itself. The copy is not perfect (it wears hairs the whole set does not), so the last part of each loop fades the
 * frame at t into the frame at t - 1, which at the seam is the frame at 0.
 *
 * Rules this file keeps (the same as the Atlas):
 *   - Nothing waits for it. The page is complete without it; without WebGL the still image stays.
 *   - prefers-reduced-motion, the "Hold still" switch, a hidden tab, or the face scrolled out of view: no animation
 *     loop runs. Reduced motion and "Hold still" get one rendered frame.
 *   - The frame budget is measured: resolution steps down until frames land.
 */
(function () {
  'use strict';

  var fig = document.querySelector('[data-face]');
  if (!fig) return;
  var toggle = fig.querySelector('.face-hold');
  var box = fig.querySelector('.face-box');

  var canvas = document.createElement('canvas');
  canvas.className = 'face-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  var gl = null;
  try {
    var opts = { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' };
    gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
  } catch (e) { gl = null; }
  if (!gl) return;

  // ------------------------------------------------------------------------------------------------ the copy
  var N_RE = -1.2563679300681808, N_IM = 0.38032096347272251;      // nucleus of the period-5 copy
  var S_RE = -0.0016925384309226559, S_IM = -0.0023320131502591578; // its complex size
  var F_RE = -1.2533543601749921, F_IM = 0.38259624347697382;      // F = n / (1 - s)
  var LN_S = -5.8494485371663835, ARG_S = -2.1986183835360433;     // log s = ln|s| + i arg s
  var LOOP = 64;                                                     // seconds per loop
  var FADE = 0.86;                                                   // the seam fade starts here

  // ------------------------------------------------------------------------------------------------ the shader
  var VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 uO; uniform vec2 uDx; uniform vec2 uDy; uniform float uPx;',
    'uniform vec2 uO2; uniform vec2 uDx2; uniform vec2 uDy2; uniform float uPx2;',
    'uniform float uW;     // weight of the second frame (the seam fade)',
    'uniform float uK;     // device pixels per CSS pixel',
    'uniform float uIter;',
    'uniform vec2 uRes;    // canvas size in device px',
    'const vec3 BG = vec3(0.0392, 0.0392, 0.0431);       // the page, #0a0a0b',
    'const vec3 LAND = vec3(0.020, 0.019, 0.024);',
    'const vec3 EMBER = vec3(0.698, 0.133, 0.133);       // Clawd\'s node in the family constellation',
    'const vec3 HAZE = vec3(0.545, 0.271, 0.745);        // and the glow round it',
    'const vec3 COAST = vec3(0.90, 0.84, 0.76);',
    '',
    'vec3 field(vec2 c, float px) {',
    '  vec2 z = vec2(0.0); vec2 dz = vec2(0.0); vec2 zs = vec2(0.0);',
    '  float r2 = 0.0; float n = 0.0; float check = 4.0; bool esc = false;',
    '  for (int i = 0; i < 1200; i++) {',
    '    if (float(i) >= uIter) break;',
    '    dz = 2.0 * vec2(z.x * dz.x - z.y * dz.y, z.x * dz.y + z.y * dz.x) + vec2(1.0, 0.0);',
    '    z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;',
    '    r2 = dot(z, z);',
    '    if (r2 > 1.0e8) { esc = true; break; }',
    '    vec2 d = z - zs;',
    '    if (dot(d, d) < 1.0e-13) break;                // the orbit has closed: the land',
    '    n += 1.0;',
    '    if (n >= check) { zs = z; check *= 2.0; }',
    '  }',
    '  if (!esc) return LAND;',
    '  float r = sqrt(r2);',
    '  float dist = 0.5 * r * log(r) / max(length(dz), 1e-30) / px / uK;   // to the coast, CSS px',
    '  vec3 col = BG;',
    '  col += HAZE * 0.085 * exp(-dist / 18.0);',
    '  col += EMBER * 0.46 * exp(-dist / 4.0);',
    '  col = mix(col, COAST, (1.0 - smoothstep(0.0, 0.85, dist)) * 0.66);',
    '  return col;',
    '}',
    '',
    'void main() {',
    '  vec3 col = field(uO + gl_FragCoord.x * uDx + gl_FragCoord.y * uDy, uPx);',
    '  if (uW > 0.0) col = mix(col, field(uO2 + gl_FragCoord.x * uDx2 + gl_FragCoord.y * uDy2, uPx2), uW);',
    '  vec2 q = gl_FragCoord.xy / uRes;',
    '  float e = smoothstep(0.0, 0.10, q.x) * smoothstep(0.0, 0.10, 1.0 - q.x) * smoothstep(0.0, 0.16, q.y) * smoothstep(0.0, 0.16, 1.0 - q.y);',
    '  gl_FragColor = vec4(mix(BG, col, e), 1.0);',
    '}'
  ].join('\n');

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); }
    return s;
  }
  var prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) {
    if (window.console) console.warn('face: shader failed, keeping the still', e);
    return;
  }
  gl.useProgram(prog);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['uO', 'uDx', 'uDy', 'uPx', 'uO2', 'uDx2', 'uDy2', 'uPx2', 'uW', 'uK', 'uIter', 'uRes'].forEach(function (n) {
    U[n] = gl.getUniformLocation(prog, n);
  });

  box.appendChild(canvas);

  // ------------------------------------------------------------------------------------------------ the camera
  // At t = 0: w = C0 + s0 * ((x - W/2) + i (H/2 - y)), (x, y) in CSS px, y down. The set spans
  // re [-2.02, 0.49], im [-1.17, 1.17] (the Atlas's fit), with a margin.
  var C0_RE = -0.765, C0_IM = 0;
  var W = 0, H = 0, k = 1, quality = 1, s0 = 0.004;

  function layout() {
    var r = box.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    s0 = Math.max(2.51 / W, 2.34 / H) * 1.14;
    resize();
  }

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    var want = Math.min(dpr, 2) * quality;
    var budget = 1.1e6;
    if (W * H * want * want > budget) want = Math.sqrt(budget / (W * H));
    k = Math.max(0.35, want);
    var cw = Math.round(W * k), ch = Math.round(H * k);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    k = cw / W;
    gl.viewport(0, 0, cw, ch);
  }

  // the frame at loop time t, as (O, Dx, Dy, px) over device pixels, origin bottom left
  function frameAt(t) {
    var m = Math.exp(t * LN_S), a = t * ARG_S;
    var sr = m * Math.cos(a), si = m * Math.sin(a);                 // s^t
    var pr = sr * s0, pi = si * s0;                                   // P = s^t s0, complex units per CSS px
    var gr = C0_RE - F_RE, gi = C0_IM - F_IM;                         // C0 - F
    var ur = -W / 2, ui = -H / 2;                                     // u at device pixel (0, 0)
    var oRe = F_RE + (sr * gr - si * gi) + (pr * ur - pi * ui);
    var oIm = F_IM + (sr * gi + si * gr) + (pr * ui + pi * ur);
    return { o: [oRe, oIm], dx: [pr / k, pi / k], dy: [-pi / k, pr / k], px: m * s0 / k };
  }

  function draw(t) {
    var f = frameAt(t);
    gl.uniform2f(U.uO, f.o[0], f.o[1]);
    gl.uniform2f(U.uDx, f.dx[0], f.dx[1]);
    gl.uniform2f(U.uDy, f.dy[0], f.dy[1]);
    gl.uniform1f(U.uPx, f.px);
    var w = 0;
    if (t > FADE) {
      var x = (t - FADE) / (1 - FADE);
      w = x * x * (3 - 2 * x);
      var g = frameAt(t - 1);
      gl.uniform2f(U.uO2, g.o[0], g.o[1]);
      gl.uniform2f(U.uDx2, g.dx[0], g.dx[1]);
      gl.uniform2f(U.uDy2, g.dy[0], g.dy[1]);
      gl.uniform1f(U.uPx2, g.px);
    }
    gl.uniform1f(U.uW, w);
    gl.uniform1f(U.uK, k);
    // deeper views need more iterations before the sea near the copy escapes: five per copy-iteration
    gl.uniform1f(U.uIter, Math.min(1200, 180 + 900 * Math.max(0, t)));
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ------------------------------------------------------------------------------------------------ motion
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var held = false;
  try { held = localStorage.getItem('drift.face.hold') === '1'; } catch (e) { /* private mode */ }
  function still() { return held || (mq && mq.matches); }
  var STILL_T = parseFloat(fig.getAttribute('data-still-t') || '0.84');

  var t = STILL_T, last = 0, running = false, visible = true, onscreen = true, raf = 0;
  var frameEMA = 33, slow = 0, fast = 0, tick = 0, since = 0;

  function loop(now) {
    raf = 0;
    if (!running) return;
    var dt = Math.min(100, now - last);
    last = now;
    t += (dt / 1000) / LOOP;
    if (t >= 1) t -= 1;
    since += dt;
    tick++;
    if (tick & 1) { raf = requestAnimationFrame(loop); return; }   // thirty frames a second is enough for a drift
    frameEMA += (since - frameEMA) * 0.08;
    since = 0;
    if (tick > 40) {
      if (frameEMA > 40) { slow++; fast = 0; } else if (frameEMA < 35) { fast++; slow = 0; }
      if (slow > 20 && quality > 0.4) { slow = 0; tick = 0; quality = Math.max(0.4, quality * 0.8); resize(); }
      else if (fast > 240 && quality < 1) { fast = 0; tick = 0; quality = Math.min(1, quality * 1.12); resize(); }
    }
    draw(t);
    window.__face.frames++;
    raf = requestAnimationFrame(loop);
  }

  function setRunning() {
    var go = !still() && visible && onscreen;
    if (go && !running) {
      running = true;
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(loop);
    } else if (!go && running) {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!go) draw(still() ? STILL_T : t);
    fig.classList.toggle('face-held', !!still());
    if (toggle) {
      toggle.setAttribute('aria-pressed', held ? 'true' : 'false');
      toggle.textContent = held ? 'Let it drift' : 'Hold still';
      toggle.hidden = !!(mq && mq.matches);
    }
    window.__face.running = running;
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      held = !held;
      try { localStorage.setItem('drift.face.hold', held ? '1' : '0'); } catch (e) { /* private mode */ }
      if (held) t = STILL_T;
      setRunning();
    });
  }
  if (mq) {
    var onMq = function () { setRunning(); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  }
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; setRunning(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { onscreen = es[0].isIntersecting; setRunning(); }, { threshold: 0 }).observe(box);
  }
  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { layout(); if (!running) draw(t); }, 60);
  });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); running = false; fig.classList.remove('face-live'); });

  // a hook for the shots: draw the frame at loop time u and stop
  window.__face = {
    frames: 0, running: false,
    at: function (u) { held = true; running = false; if (raf) cancelAnimationFrame(raf); raf = 0; t = u; draw(u); },
    quality: function () { return { quality: quality, k: k, w: canvas.width, h: canvas.height }; }
  };
  layout();
  fig.classList.add('face-live');
  setRunning();
})();
