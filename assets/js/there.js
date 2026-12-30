/* A question and its answer on a sheet that slides round a hidden circle, for the essay "There and Back".
   Units: minutes, and light-minutes. g = 1/sqrt(1 - sheet^2) is how fast a ripple gets along the sheet by the sheet's own clocks
   (Greene, Kabat, Levin and Porrati, arXiv:2208.09014). Seen by a pair drifting along the sheet at speed B, a ripple running ahead
   of them does (g - B)/(1 - B g), and one running back does (g + B)/(1 + B g). Nothing here forbids an early answer;
   the page measures when it lands. */
(function () {
  'use strict';
  var root = document.getElementById('there');
  if (!root || !root.querySelector('canvas').getContext) return;
  var D = 60, canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d'), out = root.querySelector('output');
  var sheet = root.querySelector('[name=sheet]'), drift = root.querySelector('[name=drift]');
  var sheetOut = root.querySelector('.sheet-value'), driftOut = root.querySelector('.drift-value');
  var buttons = [].slice.call(root.querySelectorAll('button[data-clock]'));
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var tilt = 0, goal = 0, frame = 0, last = 0;          // tilt 0: the pair's clocks. 1: the circle's clock.
  var ASK = '#e8aa5c', BACK = '#7fb0e6', DIM = '#858c98', TEXT = '#e0e0e0';

  function sums() {
    var b = +sheet.value, B = +drift.value, g = 1 / Math.sqrt(1 - b * b);
    var heard = D * (1 - B * g) / (g - B), back = heard + D * (1 + B * g) / (g + B);
    return { b: b, B: B, heard: heard, back: back };
  }
  function clock(m, fine) {                              // minutes after twelve, as a clock says it
    var s = fine ? Math.round(m * 60) : Math.round(m) * 60, h, two = function (n) { return (n < 10 ? '0' : '') + n; };
    s = (s + 43200) % 43200; h = Math.floor(s / 3600);
    return (h || 12) + ':' + two(Math.floor(s / 60) % 60) + (fine ? ':' + two(s % 60) : '');
  }
  function size() {
    var r = Math.min(3, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
    ctx.setTransform(r, 0, 0, r, 0, 0);
    return [w, h];
  }
  function draw() {
    var q = sums(), wh = size(), w = wh[0], h = wh[1], V = q.B * tilt, G = 1 / Math.sqrt(1 - V * V), i;
    // height is time: by the pair's clocks when tilt is 0, by the circle's clock when it is 1 (times G to include how slow theirs run)
    function high(x, t) { return G * (t + V * x); }
    var full = 1 / Math.sqrt(1 - q.B * q.B), end = full * q.back, noon = full * q.B * D;
    var t0 = (1 - tilt) * Math.min(-12, q.heard - 8) - tilt * 0.12 * end;
    var t1 = (1 - tilt) * Math.max(62, q.back + 4) + tilt * Math.max(1.12 * end, Math.min(1.1 * noon, 2 * end));
    var L = w < 480 ? 62 : 120, top = 34, foot = 22;
    function at(x, t) { return [L + x / D * (w - 2 * L), h - foot - (high(x, t) - t0) / (t1 - t0) * (h - top - foot)]; }
    function line(a, b, colour, wide, dash) {
      ctx.strokeStyle = colour; ctx.lineWidth = wide; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
    }
    function arrow(a, b, colour) {
      var n = Math.atan2(b[1] - a[1], b[0] - a[0]), e = [b[0] - 7 * Math.cos(n), b[1] - 7 * Math.sin(n)];
      line(a, e, colour, 2.5); ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(b[0] - 5 * Math.cos(n), b[1] - 5 * Math.sin(n));
      ctx.lineTo(b[0] - 17 * Math.cos(n - 0.32), b[1] - 17 * Math.sin(n - 0.32)); ctx.lineTo(b[0] - 17 * Math.cos(n + 0.32), b[1] - 17 * Math.sin(n + 0.32)); ctx.fill();
    }
    function say(text, x, y, colour, align) { ctx.fillStyle = colour; ctx.textAlign = align; ctx.fillText(text, x, y); }
    ctx.fillStyle = '#111215'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.beginPath(); ctx.rect(0, top - 12, w, h - top + 12); ctx.clip();
    line(at(-D, 0), at(2 * D, 0), 'rgba(133,140,152,0.55)', 1, [2, 5]);                       // their noon
    line(at(0, 0), at(D, D), 'rgba(224,224,224,0.35)', 1, [6, 6]);                            // light
    line(at(0, -400), at(0, 400), 'rgba(224,224,224,0.55)', 1.25); line(at(D, -400), at(D, 400), 'rgba(224,224,224,0.55)', 1.25);
    for (i = -16; i <= 16; i++) [0, D].forEach(function (x) {                                 // each clock, by quarters of an hour
      var p = at(x, 15 * i), r = i % 4 ? 3 : 6; line([p[0] - r, p[1]], [p[0] + r, p[1]], 'rgba(224,224,224,0.55)', 1);
    });
    ctx.restore();
    var a = at(0, 0), b = at(D, q.heard), c = at(0, q.back), fine = q.back < 5;
    arrow(a, b, ASK); arrow(b, c, BACK);
    [[a, ASK], [b, ASK], [c, BACK]].forEach(function (p) { ctx.fillStyle = p[1]; ctx.beginPath(); ctx.arc(p[0][0], p[0][1], 4.5, 0, 7); ctx.fill(); });
    ctx.font = (w < 480 ? 12 : 14) + 'px Georgia, serif'; ctx.textBaseline = 'middle';
    var gap = Math.max(0, 17 - Math.abs(a[1] - c[1])) / 2, up = c[1] <= a[1] ? 1 : -1;
    say(w < 480 ? '12:00' : 'asked 12:00', a[0] - 13, a[1] + gap * up, ASK, 'right');
    say((w < 480 ? '' : 'back ') + clock(q.back, fine), c[0] - 13, c[1] - gap * up, BACK, 'right');
    say((w < 480 ? '' : 'heard ') + clock(q.heard), b[0] + 13, b[1], ASK, 'left');
    say('you', L, 11, TEXT, 'center'); say('your friend', w - L, 11, TEXT, 'center');
  }
  function report() {
    var q = sums(), early = Math.round(-q.heard), fine = q.back < 5, s;
    sheetOut.textContent = q.b.toFixed(2) + ' of light'; driftOut.textContent = q.B.toFixed(2) + ' of light';
    s = 'You ask at 12:00. Your friend hears it at ' + clock(q.heard) + (early > 0 ? ', ' + early + (early === 1 ? ' minute' : ' minutes') + ' before you ask.' : '.');
    out.textContent = s + ' The answer is back with you at ' + clock(q.back, fine) + '.';
    root.dataset.heard = q.heard.toFixed(4); root.dataset.back = q.back.toFixed(4); root.dataset.tilt = tilt.toFixed(3);
  }
  function turn(now) {
    if (!last) last = now;
    var d = Math.min(60, now - last) / 900; last = now;
    tilt = goal > tilt ? Math.min(goal, tilt + d) : Math.max(goal, tilt - d);
    draw(); root.dataset.tilt = tilt.toFixed(3);
    if (tilt !== goal) frame = requestAnimationFrame(turn); else frame = 0;
  }
  buttons.forEach(function (k) {
    k.addEventListener('click', function () {
      goal = k.dataset.clock === 'circle' ? 1 : 0;
      buttons.forEach(function (j) { j.setAttribute('aria-pressed', String(j === k)); });
      cancelAnimationFrame(frame); last = 0;
      if (still && still.matches) { tilt = goal; draw(); root.dataset.tilt = tilt.toFixed(3); } else frame = requestAnimationFrame(turn);
    });
  });
  [sheet, drift].forEach(function (k) { k.addEventListener('input', function () { report(); draw(); }); });
  window.addEventListener('resize', draw);
  report(); draw();
}());
