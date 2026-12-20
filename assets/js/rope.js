/* A stretched rope with a shock absorber at one point, for the essay "Only Arriving".
   The rope is cut into points and time into ticks so that a pulse moves one point per tick. Then, for an ideal rope,
       new = left neighbour + right neighbour - (own height one tick ago)
   is exact, and the point that holds the damper obeys
       new = (left + right - (1 - b) * own height one tick ago) / (1 + b),
   where b is the damper's strength over twice the rope's impedance. Nothing below knows what the answer should be:
   the shares are measured from the rope's energy at the end, and from the work done on the damper. */
(function () {
  'use strict';
  var root = document.getElementById('rope');
  if (!root || !root.querySelector('canvas').getContext) return;

  var HALF = 700, VIEW = 300, N = 2 * HALF + 1, C = HALF;   // points simulated, points shown either side
  var W = 120, START = 140, TICKS = 500, PER_SECOND = 115;
  var UP = [232, 170, 92], DOWN = [104, 160, 222], GROUND = [17, 18, 21];

  var canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  var out = root.querySelector('output'), live = root.querySelector('.rope-live');
  var grip = root.querySelector('[name=grip]'), late = root.querySelector('[name=late]');
  var gripOut = root.querySelector('.grip-value'), lateOut = root.querySelector('.late-value');
  var buttons = [].slice.call(root.querySelectorAll('button[data-send]'));
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  var map = document.createElement('canvas');
  map.width = 2 * VIEW + 1; map.height = TICKS;
  var mctx = map.getContext('2d');

  var kind = 'one', u, old, b, tick, sent, taken, frame = 0, last = 0, owed = 0, shapes;

  function bump() {
    var p = new Float64Array(W + 1);
    for (var i = 0; i <= W; i++) p[i] = Math.pow(Math.sin(Math.PI * i / W), 2);
    return p;
  }
  function scribble() {
    var p = bump(), top = 0, i, k, s, waves = [];
    for (k = 1; k <= 5; k++) waves.push([k, (Math.random() - 0.5) / Math.sqrt(k), Math.random() * 2 * Math.PI]);
    for (i = 0; i <= W; i++) {
      for (s = 0, k = 0; k < waves.length; k++) s += waves[k][1] * Math.sin(2 * Math.PI * waves[k][0] * i / W + waves[k][2]);
      p[i] *= s; top = Math.max(top, Math.abs(p[i]));
    }
    for (i = 0; i <= W; i++) p[i] /= top || 1;
    return p;
  }
  function choose() {                      // what the left sends, what the right sends (null: nothing)
    var p;
    if (kind === 'one') return [bump(), null];
    if (kind === 'alike') return [bump(), bump()];
    if (kind === 'opposite') return [bump(), bump().map(function (x) { return -x; })];
    if (kind === 'scribble') { p = scribble(); return [p, p]; }
    return [scribble(), scribble()];
  }
  function energy(from, to) {
    var e = 0, i;
    for (i = from; i <= to; i++) e += (u[i] - old[i]) * (u[i] - old[i]) * ((i === from && from > 0) || (i === to && to < N - 1) ? 0.5 : 1);
    for (i = from; i < to; i++) e += (u[i + 1] - u[i]) * (old[i + 1] - old[i]);
    return e / 2;
  }
  function reset() {
    var lag = Math.round(late.value * W / 100), i;
    u = new Float64Array(N); old = new Float64Array(N);
    b = +grip.value; tick = 0; taken = 0; owed = 0; last = 0;
    for (i = 0; i <= W; i++) {
      if (shapes[0]) { u[C - START - i] += shapes[0][i]; old[C - START - i - 1] += shapes[0][i]; }
      if (shapes[1]) { u[C + START + lag + i] += shapes[1][i]; old[C + START + lag + i + 1] += shapes[1][i]; }
    }
    sent = energy(0, N - 1);
    mctx.fillStyle = 'rgb(' + GROUND + ')'; mctx.fillRect(0, 0, map.width, map.height);
  }
  function step() {
    var next = new Float64Array(N), i, v;
    for (i = 1; i < N - 1; i++) next[i] = u[i - 1] + u[i + 1] - old[i];
    next[C] = (u[C - 1] + u[C + 1] - (1 - b) * old[C]) / (1 + b);
    v = (next[C] - old[C]) / 2;            // the damper's speed; its work this tick is 2 b v^2
    taken += 2 * b * v * v;
    var row = mctx.createImageData(map.width, 1), j, a, hue;
    for (j = 0; j < map.width; j++) {
      a = u[C - VIEW + j]; hue = a > 0 ? UP : DOWN; a = 1 - Math.exp(-1.9 * Math.abs(a));   // heights run up to 2
      for (i = 0; i < 3; i++) row.data[4 * j + i] = GROUND[i] + (hue[i] - GROUND[i]) * a;
      row.data[4 * j + 3] = 255;
    }
    mctx.putImageData(row, 0, tick);
    old = u; u = next; tick++;
  }
  function size() {
    var r = Math.min(3, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) {
      canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
    }
    ctx.setTransform(r, 0, 0, r, 0, 0);
    return [w, h];
  }
  function draw() {
    var s = size(), w = s[0], h = s[1], rope = Math.round(h * 0.46), mid = rope * 0.49, amp = rope * 0.23, i, x, y;
    ctx.fillStyle = 'rgb(' + GROUND + ')'; ctx.fillRect(0, 0, w, h);
    // the damper: a fixed cylinder, and a rod from the rope into it
    x = w / 2; y = mid - u[C] * amp;
    ctx.strokeStyle = '#858c98'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 9, rope - 24, 18, 22);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, rope - 13 - u[C] * 4.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 7, rope - 13 - u[C] * 4.5); ctx.lineTo(x + 7, rope - 13 - u[C] * 4.5); ctx.stroke();
    // the rope
    ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.beginPath();
    for (i = 0; i <= 2 * VIEW; i++) {
      var px = i * w / (2 * VIEW), py = mid - u[C - VIEW + i] * amp;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill();
    // what has happened so far, time running downwards
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(map, 0, rope + 8, w, h - rope - 8);
    ctx.strokeStyle = 'rgba(133,140,152,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, rope + 8); ctx.lineTo(x, rope + 8 + (h - rope - 8) * tick / TICKS); ctx.stroke();
  }
  function pct(e) {                        // whole numbers, or one decimal where rounding would show
    var p = 100 * e / sent;
    return (Math.abs(p - Math.round(p)) < 0.05 ? String(Math.abs(Math.round(p))) : p.toFixed(1)) + '%';
  }
  function report() {
    var left = energy(0, C), right = energy(C, N - 1);
    root.dataset.taken = (taken / sent).toFixed(6);
    root.dataset.left = (left / sent).toFixed(6);
    root.dataset.right = (right / sent).toFixed(6);
    root.dataset.state = 'done';
    out.textContent = 'Taken by the damper ' + pct(taken) + '. Going out on the left ' + pct(left) + ', on the right ' + pct(right) + '.';
    live.textContent = '';
  }
  function loop(now) {
    if (!last) last = now;
    owed += Math.min(80, now - last) * PER_SECOND / 1000; last = now;
    while (owed >= 1 && tick < TICKS) { step(); owed -= 1; }
    draw();
    live.textContent = 'Taken so far ' + Math.round(100 * taken / sent) + '%.';
    if (tick < TICKS) frame = requestAnimationFrame(loop); else { frame = 0; report(); }
  }
  function go(animate) {
    cancelAnimationFrame(frame); frame = 0;
    buttons.forEach(function (k) { k.setAttribute('aria-pressed', String(k.dataset.send === kind)); });
    gripOut.textContent = (+grip.value).toFixed(2) + (+grip.value === 1 ? ' (tuned)' : +grip.value === 0 ? ' (no damper)' : '');
    lateOut.textContent = late.value + '%' + (+late.value ? ' of its length' : '');
    late.disabled = kind === 'one';
    reset();
    if (animate && !(still && still.matches)) { root.dataset.state = 'running'; out.textContent = ''; frame = requestAnimationFrame(loop); return; }
    while (tick < TICKS) step();
    draw(); report();
  }
  buttons.forEach(function (k) {
    k.addEventListener('click', function () { kind = k.dataset.send; shapes = choose(); go(true); });
  });
  [grip, late].forEach(function (s) { s.addEventListener('input', function () { go(false); }); });
  window.addEventListener('resize', function () { if (u) draw(); });

  root.querySelector('.rope-body').hidden = false;
  shapes = choose(); go(false);
})();
