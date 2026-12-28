/* A gun barrel to play, for the essay "The Same Bench".
   barrel-notes.mp3 holds the notes 2 to 17 of the barrel's series, 1.6 s apart, made by the model described at the end of the essay.
   Thumb off (far end open) gives the even ones, thumb on (or the breech plug) the odd ones. The curve in the barrel is the pressure of the standing wave. */
(function () {
  'use strict';
  var root = document.getElementById('barrel');
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!root || !window.fetch || !AC) return;
  var canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d'), out = root.querySelector('output');
  var breaths = root.querySelector('[data-breaths]'), thumbBtn = root.querySelector('[data-thumb]'), plugBtn = root.querySelector('[data-plug]');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STEP = 1.6, thumb = false, plug = false, note = 0, began = 0, audio = null, buffer = null, voice = null, frame = 0, tried = {};
  var LINE = '#68a0de', LEAN = '#d08a35', INK = '#e0e0e0', DIM = '#8b929e', IRON = '#555c68';

  function closed() { return thumb || plug; }
  function draw() {
    var r = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5), w = r.width, h = r.height, i;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    var x0 = 14, x1 = w - 40, mid = 52, a = 24, age = (performance.now() - began) / 1000, loud = note ? Math.max(0, 1 - age / 1.4) : 0;
    ctx.strokeStyle = IRON; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, mid - a - 5); ctx.lineTo(x1, mid - a - 5); ctx.moveTo(x0, mid + a + 5); ctx.lineTo(x1, mid + a + 5); ctx.stroke();
    if (closed()) {
      ctx.fillStyle = plug ? IRON : LEAN;
      if (plug) { ctx.fillRect(x1 - 4, mid - a - 7, 16, 2 * a + 14); ctx.fillRect(x1 + 12, mid - 9, 14, 18); }
      else { ctx.beginPath(); ctx.ellipse(x1 + 9, mid, 11, a + 7, 0, 0, 7); ctx.fill(); }
    }
    if (note) {
      var k = note * Math.PI / 2 / (x1 - x0), swing = still ? 1 : Math.cos(age * 9);          // drawn slowly; the air does it hundreds of times a second
      ctx.globalAlpha = 0.25 + 0.75 * loud; ctx.strokeStyle = LINE; ctx.lineWidth = 2;
      [swing, -swing].forEach(function (s, q) {
        ctx.globalAlpha = (0.25 + 0.75 * loud) * (q ? 0.35 : 1); ctx.beginPath();
        for (i = 0; i <= 300; i++) { var x = x0 + (x1 - x0) * i / 300, y = mid - s * (a - 3) * Math.sin(k * (x - x0)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    var gap = (w - 28) / 16, base = h - 24;                                                 // the ladder: which notes there are now
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.font = (w < 460 ? 11 : 13) + 'px Georgia, serif';
    for (i = 2; i <= 17; i++) {
      var here = (i % 2 === 1) === closed(), cx = 14 + gap * (i - 1.5);
      ctx.fillStyle = i === note && loud ? INK : here ? LINE : 'rgba(133,140,152,0.22)';
      ctx.fillRect(cx - gap * 0.3, base - 4 - i * 1.9, gap * 0.6, 4 + i * 1.9);
      ctx.fillStyle = here ? INK : DIM; ctx.globalAlpha = here ? 1 : 0.5; ctx.fillText(i, cx, base + 5); ctx.globalAlpha = 1;
    }
  }
  function run() { draw(); if (note && performance.now() - began < 1500 && !still) frame = requestAnimationFrame(run); else frame = 0; }
  function wake() { if (!frame) frame = requestAnimationFrame(run); }
  function take(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw r.status; return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (ok, no) { audio.decodeAudioData(b, ok, no); }); });
  }
  function load() {
    if (!audio) audio = new AC();
    if (audio.state === 'suspended') audio.resume();
    if (!buffer) buffer = take(root.dataset.src).catch(function () { return take(root.dataset.src.replace('.mp3', '.m4a')); });   // one Firefox build I tried won't decode the mp3
    return buffer;
  }
  function blow(b) {
    var m = 2 * b + (closed() ? 1 : 0);
    load().then(function (buf) {
      var g = audio.createGain(), s = audio.createBufferSource(), t = audio.currentTime;
      if (voice) { voice.g.gain.cancelScheduledValues(t); voice.g.gain.setTargetAtTime(0, t, 0.02); voice.s.stop(t + 0.2); }
      s.buffer = buf; s.connect(g); g.connect(audio.destination); g.gain.setValueAtTime(1, t); s.start(t, (m - 2) * STEP + 0.09, 1.48); voice = { g: g, s: s };
      note = m; began = performance.now(); tried[m] = true; wake();
      out.textContent = (plug ? 'Plug in' : thumb ? 'Thumb on' : 'Thumb off') + ', breath ' + b + ': note ' + m + '.';
    }).catch(function () { buffer = null; out.textContent = 'The sound didn’t load. Try again, or use the players below.'; });
  }
  function set() {
    thumbBtn.setAttribute('aria-pressed', String(thumb)); thumbBtn.disabled = plug; plugBtn.textContent = plug ? 'Take the plug out' : 'Put the plug in';
    note = 0; wake();
  }
  for (var b = 1; b <= 8; b++) (function (b) {
    var e = document.createElement('button'); e.type = 'button'; e.textContent = b; e.setAttribute('aria-label', 'Breath ' + b + ' of 8'); e.addEventListener('click', function () { blow(b); }); breaths.appendChild(e);
  })(b);
  thumbBtn.addEventListener('click', function () { thumb = !thumb; set(); out.textContent = thumb ? 'Thumb on the far end. Now the odd notes are there.' : 'Thumb off. Now the even notes are there.'; });
  plugBtn.addEventListener('click', function () { plug = !plug; if (plug) thumb = false; set(); out.textContent = plug ? 'That’s a gun now. Only the odd notes are left.' : 'It’s a pipe again.'; });
  root.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '8') blow(+e.key); else if ((e.key === 't' || e.key === 'T') && !plug) thumbBtn.click();
  });
  window.addEventListener('resize', wake);
  root.querySelector('.barrel-body').hidden = false; root.querySelector('.barrel-plain').hidden = true; set(); draw();
})();
