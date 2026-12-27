/* Six equations as six doors, for the essay "A Very Slow Note".
   knock.json holds, for each equation, the running surplus of its point counts over every prime below ten million, laid out so
   that each e-fold of the primes takes the same time (160 samples), and the notes (zeros) that a program works out.
   Everything drawn or played comes from those numbers. The loudspeaker is a second-order high-pass filter at 80 Hz. */
(function () {
  'use strict';
  var root = document.getElementById('knock');
  if (!root || !window.fetch || !root.querySelector('canvas').getContext) return;

  var canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d'), out = root.querySelector('output');
  var doorBox = root.querySelector('[data-doors]'), modes = [].slice.call(root.querySelectorAll('button[data-mode]'));
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var EQ = ['y² + y = x³ − x² − 10x − 20', 'y² + y = x³ − x', 'y² + y = x³ + x² − 2x', 'y² + y = x³ − 7x + 6',
            'y² + xy = x³ − x² − 79x + 289', 'y² + y = x³ − x² − 929x − 10595'];
  var ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
  var LINE = '#68a0de', LEAN = '#d08a35', INK = '#e0e0e0', DIM = '#8b929e', RULE = 'rgba(133,140,152,0.38)';
  var LOW = -4.2, HIGH = 13.2, HEAD = 25, FOOT = 4;
  var data, heard, counted, mix = 0, goal = 0, chosen = -1, lit = null, hover = null, frame = 0, last = 0, audio = null, playing = null;

  function speaker(x, rate) {
    var w = 2 * Math.PI * 80 / rate, al = Math.sin(w) / Math.SQRT2, a0 = 1 + al, c = Math.cos(w);
    var b0 = (1 + c) / 2 / a0, b1 = -(1 + c) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    var y = new Float32Array(x.length), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (var i = 0; i < x.length; i++) {
      y[i] = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = y[i];
    }
    return y;
  }
  function size() {
    var r = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5);
    if (canvas.width !== Math.round(r.width * d) || canvas.height !== Math.round(r.height * d)) {
      canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
    }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { w: r.width, h: r.height, foot: 26, row: (r.height - 26) / 6 };
  }
  function xOf(i, s) { return 8 + (s.w - 16) * i / (counted[0].length - 1); }
  function yOf(v, k, s) { return (k + 1) * s.row - FOOT - (v - LOW) / (HIGH - LOW) * (s.row - HEAD - FOOT); }
  function at(k, i) { return counted[k][i] * (1 - mix) + heard[k][i] * mix; }

  function draw() {
    var s = size(), k, i, y, n = counted[0].length, small = s.w < 520;
    ctx.clearRect(0, 0, s.w, s.h);
    ctx.font = (small ? 12 : 13) + 'px Georgia, serif'; ctx.textBaseline = 'top';
    for (k = 0; k < 6; k++) {
      if (k === chosen) { ctx.fillStyle = 'rgba(133,140,152,0.13)'; ctx.fillRect(0, k * s.row, s.w, s.row); }
      ctx.strokeStyle = RULE; ctx.lineWidth = 1; ctx.beginPath();
      y = Math.round(yOf(0, k, s)) + 0.5; ctx.moveTo(8, y); ctx.lineTo(s.w - 8, y); ctx.stroke();
      var end = lit && lit.k === k ? Math.min(n, Math.round(lit.f * n)) : n;
      if (end < n) { ctx.globalAlpha = 0.28; trace(k, 0, n, s); ctx.globalAlpha = 1; }
      trace(k, 0, end, s);
      if (mix < 1 && data.doors[k].rank > 0) {          // the lean, where the counts say it is
        ctx.globalAlpha = 1 - mix; ctx.strokeStyle = LEAN; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.beginPath();
        y = yOf(2 * data.doors[k].half, k, s); ctx.moveTo(xOf(640, s), y); ctx.lineTo(s.w - 8, y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.fillText((k + 1) + '.  ' + EQ[k], 8, k * s.row + 6);
      ctx.textAlign = 'right'; ctx.fillStyle = DIM;
      ctx.fillText(mix > 0.5 ? 'lean gone' : 'lean ' + data.doors[k].half.toFixed(2).replace('-0.01', '−0.01'), s.w - 8, k * s.row + 6);
    }
    ctx.fillStyle = DIM; ctx.font = '12px Georgia, serif';
    var marks = small ? [[10, '10'], [1e3, '1,000'], [1e5, '100,000'], [1e7, '10 million']]
                      : [[2, '2'], [10, '10'], [100, '100'], [1e3, '1,000'], [1e4, '10,000'], [1e5, '100,000'], [1e6, '1 million'], [1e7, '10 million']];
    marks.forEach(function (m) {
      var x = xOf(Math.min(n - 1, Math.log(m[0]) * data.unit), s);
      ctx.textAlign = m[0] === 1e7 ? 'right' : 'center'; ctx.fillText(m[1], x, s.h - 18);
    });
    if (hover) {
      ctx.strokeStyle = RULE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hover.x, hover.k * s.row); ctx.lineTo(hover.x, (hover.k + 1) * s.row); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hover.x, yOf(at(hover.k, hover.i), hover.k, s), 4, 0, 7); ctx.fill();
    }
  }
  function trace(k, from, to, s) {
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.beginPath();
    for (var i = from; i < to; i++) { var x = xOf(i, s), y = yOf(at(k, i), k, s); if (i === from) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
  }
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000), busy = false; last = now;
    if (mix !== goal) { mix += Math.sign(goal - mix) * dt / 0.8; if (Math.abs(goal - mix) < dt / 0.8) mix = goal; busy = mix !== goal; }
    if (lit) { lit.f += dt / lit.t; if (lit.f >= 1) lit = null; busy = true; }
    draw();
    frame = busy ? requestAnimationFrame(tick) : 0;
  }
  function wake() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }

  function sound(x, gain) {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) { out.textContent = 'This browser has no sound here. The two recordings are under the picture.'; return; }
    if (!audio) audio = new A();
    if (audio.resume) audio.resume();
    if (playing) { try { playing.stop(); } catch (e) { /* already over */ } }
    var b = audio.createBuffer(1, x.length, data.rate), c = b.getChannelData(0);
    for (var i = 0; i < x.length; i++) c[i] = Math.max(-1, Math.min(1, x[i] * gain));
    playing = audio.createBufferSource(); playing.buffer = b; playing.connect(audio.destination); playing.start();
  }
  function knock(k) {
    var x = Float32Array.from(counted[k]), L = Math.round(x.length * 0.18), top = 0;
    x.forEach(function (v) { top = Math.max(top, Math.abs(v)); });
    for (var i = 0; i < L; i++) x[x.length - L + i] *= 0.5 + 0.5 * Math.cos(Math.PI * i / L);
    sound(x, 0.95 / top); pick(k);           // as loud as it will go: at the fifth door the lean takes most of the room

    if (!(still && still.matches)) { lit = { k: k, f: 0, t: 0.7 }; }
    out.textContent = ORD[k] + ' door, a knock of ' + Math.round(1000 * x.length / data.rate) + ' thousandths of a second. ' +
      (k === 5 ? 'No lean, and one very slow note.' : 'The counts say its lean is ' + data.doors[k].half.toFixed(2) + '.');
    wake();
  }
  function ring(k) {
    var n = Math.round(3 * data.rate), x = new Float32Array(n), f = data.rate / data.unit;
    data.doors[k].notes.forEach(function (g) {
      var a = 0.3 / Math.sqrt(0.25 + g * g);
      for (var i = 0; i < n; i++) x[i] += a * Math.sin(g * f * i / data.rate);
    });
    for (var i = 0; i < n; i++) x[i] *= Math.exp(-i / data.rate / 0.8) * Math.min(1, i / 200) * Math.min(1, (n - i) / 2000);
    sound(x, 1); pick(k);
    var hz = data.doors[k].notes.map(function (g) { return Math.round(g * f / 2 / Math.PI); });
    out.textContent = ORD[k] + ' door, ringing: ' + hz.length + ' notes from ' + hz[0] + ' to ' + hz[hz.length - 1] + ' Hz' +
      (data.doors[k].rank ? ', and ' + ['', 'one', 'two', 'three', 'four'][data.doors[k].rank] + ' at 0 Hz that you can’t hear.' : '.');
    wake();
  }
  function pick(k) {
    chosen = k;
    [].forEach.call(doorBox.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(+b.dataset.door === k)); });
  }
  function place(e) {
    var r = canvas.getBoundingClientRect(), s = size(), k = Math.floor((e.clientY - r.top) / s.row);
    if (k < 0 || k > 5) return null;
    var i = Math.round((e.clientX - r.left - 8) / (s.w - 16) * (counted[0].length - 1));
    i = Math.max(0, Math.min(counted[0].length - 1, i));
    return { k: k, i: i, x: xOf(i, s) };
  }

  fetch(root.dataset.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    data = d;
    counted = d.doors.map(function (o) { return Float32Array.from(o.trace, function (v) { return v / d.scale; }); });
    heard = counted.map(function (x) { return speaker(x, d.rate); });
    for (var k = 0; k < 6; k++) (function (k) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.door = k; b.textContent = 'Door ' + (k + 1); b.setAttribute('aria-label', 'Knock on door ' + (k + 1)); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { knock(k); }); doorBox.appendChild(b);
    })(k);
    root.querySelector('[data-ring]').addEventListener('click', function () { ring(chosen < 0 ? 0 : chosen); });
    modes.forEach(function (b) {
      b.addEventListener('click', function () {
        goal = b.dataset.mode === 'heard' ? 1 : 0; if (still && still.matches) mix = goal;
        modes.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        out.textContent = goal ? 'What a small loudspeaker makes of the same six lines. The leans are gone.' : 'What the counting gave.';
        wake();
      });
    });
    canvas.addEventListener('click', function (e) { var p = place(e); if (p) knock(p.k); });
    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      hover = place(e);
      if (hover) out.textContent = ORD[hover.k] + ' door, primes up to ' + Math.round(Math.exp(hover.i / d.unit)).toLocaleString('en-US') + ': ' +
        (at(hover.k, hover.i) / 2).toFixed(2).replace('-', '−') + '.';
      wake();
    });
    canvas.addEventListener('pointerleave', function () { hover = null; wake(); });
    window.addEventListener('resize', wake);
    root.querySelector('.knock-plain').hidden = true; root.querySelector('.knock-body').hidden = false;
    out.textContent = 'Knock on a door, or on its line.';
    draw();
  }).catch(function () { /* the plain recordings stay */ });
})();
