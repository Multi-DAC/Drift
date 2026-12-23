/* Nineteen years of the Willamette at Portland, one row a year, for the essay "Never Once Backwards".
   The sound and the picture come from the same readings (USGS 14211720); how they were made is in the essay's last lines.
   One second of sound is 1e7 seconds of river. */
(function () {
  'use strict';
  var root = document.getElementById('willamette');
  if (!root || !root.querySelector('canvas').getContext || !window.fetch) return;
  var SPEED = 1e7, START = Date.UTC(2008, 0, 1), DAY = 864e5, PST = 8 * 36e5;
  var ROW = 32, TOP = 58, LEFT = 46, FOOT = 26, SEA = '104,160,222', UP = '208,138,53', GROUND = '#111215', INK = '#a5abb6';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d'), still = document.createElement('canvas');
  var play = root.querySelector('[data-play]'), kinds = [].slice.call(root.querySelectorAll('[data-kind]'));
  var where = root.querySelector('input[type=range]'), out = root.querySelector('output');
  var sound = { readings: root.querySelector('audio[data-of=readings]'), averages: root.querySelector('audio[data-of=averages]') };
  var years, days, kind = 'readings', at = 0, hover = null, frame = 0, W = 0, H = 0, R = 1;

  function perK() { return ROW / 1000; }                                   // pixels for a hundred cubic feet a second
  function x(i) { return LEFT + i * (W - LEFT - 4) / 366; }
  function base(k) { return TOP + k * ROW; }
  function thousands(n) { return (n < 0 ? '\u2212' : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, ','); }
  function spot(t) {                                                       // seconds of sound -> row and day
    var d = new Date(START + t * SPEED * 1000 - PST), k = Math.max(0, d.getUTCFullYear() - 2008);
    return { row: Math.min(k, years.length - 1), day: d.getUTCFullYear() < 2008 ? 0 : Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY) };
  }
  function seconds(row, day) { return Math.max(0, (Date.UTC(2008 + row, 0, 1) + (day + 0.5) * DAY + PST - START) / 1000 / SPEED); }

  function under(c, y, height, have, s, w) {                               // the pale water below the day's lowest: one shape, so no seams
    var i; c.beginPath();
    for (i = 0; i < have.length; i++) if (have[i] !== null) c.rect(x(i), y - height(i) * s, w + 0.3, height(i) * s);
    c.fillStyle = 'rgba(17,18,21,0.6)'; c.fill(); c.fillStyle = 'rgba(' + SEA + ',0.24)'; c.fill();
  }
  function paint() {                                                       // the picture without the playhead
    var c = still.getContext('2d'), s = perK(), w = (W - LEFT - 4) / 366, k, i, y, lo, hi, av;
    still.width = canvas.width; still.height = canvas.height; c.setTransform(R, 0, 0, R, 0, 0);
    c.fillStyle = GROUND; c.fillRect(0, 0, W, H);
    c.font = '12px "Courier New", monospace'; c.textBaseline = 'middle';
    for (k = 0; k < years.length; k++) {
      y = base(k); lo = days[years[k]][0]; hi = days[years[k]][1]; av = days[years[k]][2];
      c.fillStyle = INK; c.textAlign = 'left'; c.fillText(years[k], 6, y);
      c.fillStyle = 'rgba(133,140,152,0.35)'; c.fillRect(LEFT, y, W - LEFT - 4, 0.5);
      if (kind === 'averages') {
        under(c, y, function (i) { return av[i] / 100; }, av, s, w);
        c.strokeStyle = 'rgb(' + SEA + ')'; c.lineWidth = 1.5; c.lineJoin = 'round'; c.beginPath();
        for (i = 0; i < av.length; i++) if (av[i] !== null) { if (i && av[i - 1] !== null) c.lineTo(x(i + 0.5), y - av[i] / 100 * s); else c.moveTo(x(i + 0.5), y - av[i] / 100 * s); }
        c.stroke(); continue;
      }
      under(c, y, function (i) { return Math.max(0, lo[i]); }, lo, s, w);
      for (i = 0; i < lo.length; i++) {
        if (lo[i] === null) continue;
        var b = Math.max(0, lo[i]);
        c.fillStyle = 'rgb(' + SEA + ')'; c.fillRect(x(i), y - hi[i] * s, w + 0.3, Math.max(1, (hi[i] - b) * s));
        if (lo[i] < 0) { c.fillStyle = 'rgb(' + UP + ')'; c.fillRect(x(i), y, w + 0.3, -lo[i] * s); }
      }
    }
    c.fillStyle = INK; c.textBaseline = 'alphabetic';
    [['Jan', 0], ['Apr', 91], ['Jul', 182], ['Oct', 274]].forEach(function (m) { c.fillText(m[0], x(m[1]), H - 7); });
  }
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(still, 0, 0); ctx.setTransform(R, 0, 0, R, 0, 0);
    mark(spot(at), '#f1f1f1', 1.5); if (hover) mark(hover, 'rgba(241,241,241,0.55)', 1);
  }
  function mark(p, colour, wide) {
    var X = x(p.day + 0.5), y = base(p.row); ctx.fillStyle = colour; ctx.fillRect(X - wide / 2, y - ROW * 0.62, wide, ROW * 1.12);
    if (wide > 1) { ctx.beginPath(); ctx.arc(X, y - ROW * 0.62, 3, 0, 7); ctx.fill(); }
  }
  function say(p) {
    var y = years[p.row], Y = days[y], d = new Date(Date.UTC(+y, 0, 1) + p.day * DAY), name = d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + y, a = Y[2][p.day], lo = Y[0][p.day], hi = Y[1][p.day];
    if (kind === 'averages') out.textContent = name + '. ' + (a == null ? 'Not on file.' : 'Average ' + thousands(a) + '.');
    else out.textContent = name + '. ' + (lo == null ? 'Too few readings on file.' : 'Between ' + thousands(lo * 100) + ' and ' + thousands(hi * 100) + (a == null ? '.' : ', average ' + thousands(a) + '.'));
  }
  function size() {
    var w = root.querySelector('.river-body').clientWidth, r = Math.min(3, window.devicePixelRatio || 1);
    if (!w || (w === W && r === R)) return;
    W = w; R = r; H = TOP + (years.length - 1) * ROW + FOOT + 16; canvas.style.height = H + 'px'; canvas.width = Math.round(W * R); canvas.height = Math.round(H * R); paint(); draw();
  }
  function show() { where.value = at; where.setAttribute('aria-valuetext', String(2008 + spot(at).row)); draw(); say(hover || spot(at)); }
  function loop() { if (sound[kind].readyState) at = sound[kind].currentTime; show(); frame = sound[kind].paused ? 0 : requestAnimationFrame(loop); }
  function stopped() { play.textContent = 'Play the minute'; root.dataset.state = 'still'; cancelAnimationFrame(frame); frame = 0; }
  function start() {
    var s = sound[kind]; if (at >= 59.8) at = 0;
    if (s.readyState) s.currentTime = at;
    else { s.currentTime = at; s.addEventListener('loadedmetadata', function () { if (Math.abs(s.currentTime - at) > 0.5) s.currentTime = at; }, { once: true }); }
    var p = s.play(); play.textContent = 'Stop'; root.dataset.state = 'playing';
    if (p && p.catch) p.catch(function (e) { if (e.name !== 'AbortError') { stopped(); out.textContent = 'The sound would not start here.'; } });
    if (!frame) frame = requestAnimationFrame(loop);
  }
  function halt() { sound[kind].pause(); stopped(); }
  function seek(t) { at = Math.max(0, Math.min(59.88, t)); if (!sound[kind].paused) sound[kind].currentTime = at; show(); }

  play.addEventListener('click', function () { if (sound[kind].paused) start(); else halt(); });
  kinds.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.kind === kind) return;
      var on = !sound[kind].paused; if (on) { at = sound[kind].currentTime; sound[kind].pause(); }
      kind = b.dataset.kind; kinds.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      paint(); show(); if (on) start();
    });
  });
  where.addEventListener('input', function () { seek(+where.value); });
  Object.keys(sound).forEach(function (k) { sound[k].addEventListener('ended', function () { at = 0; stopped(); show(); }); });
  function find(e) {
    var b = canvas.getBoundingClientRect(), row = Math.max(0, Math.min(years.length - 1, Math.round((e.clientY - b.top - TOP) / ROW)));
    return { row: row, day: Math.max(0, Math.min(days[years[row]][0].length - 1, Math.floor((e.clientX - b.left - LEFT) / (W - LEFT - 4) * 366))) };
  }
  canvas.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { hover = find(e); show(); } });
  canvas.addEventListener('pointerleave', function () { hover = null; show(); });
  canvas.addEventListener('click', function (e) { var p = find(e); seek(seconds(p.row, p.day)); });

  fetch(root.dataset.days).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
    days = j.years; years = Object.keys(days).sort();
    root.querySelector('.river-body').hidden = false; root.querySelector('.river-plain').hidden = true;
    size(); show(); window.addEventListener('resize', function () { size(); }); stopped();
  }).catch(function () { /* the two plain players stay */ });
})();
