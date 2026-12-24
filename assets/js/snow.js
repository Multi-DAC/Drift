/* Random bytes falling until a chosen word stands in them by chance, for the essay "A Blot of Mustard".
   A worker draws 32-bit numbers from sfc32 (Chris Doty-Humphrey's small fast generator), seeded by the browser's own
   source of randomness, reads them as a stream of bytes, and compares the word at every byte, not only at every fourth.
   Nothing is planted: the rows shown at the end are the bytes that really came before and after the word. */
(function () {
  'use strict';
  var root = document.getElementById('snow');
  if (!root || !window.Worker || !window.Blob || !window.crypto) return;

  var FILM = 1531917681, COLS = 40, ROWS = 11, MID = 5;
  var form = root.querySelector('form'), input = root.querySelector('input'), go = root.querySelector('button');
  var pane = root.querySelector('pre'), out = root.querySelector('output'), live = root.querySelector('.snow-live');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var worker = null, word = '', fallen = 0, rows = [], timer = 0, next = null;

  function job() {
    var state = new Int32Array(4);
    function fill(buf, i, end) {                 // sfc32; its four numbers are kept in local variables while it runs, for speed
      var a = state[0], b = state[1], c = state[2], d = state[3], t;
      for (; i < end; i++) {
        t = (a + b | 0) + d | 0;
        d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0;
        buf[i] = t;
      }
      state[0] = a; state[1] = b; state[2] = c; state[3] = d;
    }
    function scan(buf, i, end, mask, key) {      // the first number from which the word may begin at one of its four bytes
      var x = buf[i], y;
      for (; i < end; i++) {
        y = buf[i + 1];
        if ((x & mask) === key || ((x >>> 8 | y << 24) & mask) === key || ((x >>> 16 | y << 16) & mask) === key || ((x >>> 24 | y << 8) & mask) === key) return i;
        x = y;
      }
      return -1;
    }
    onmessage = function (e) {
      var w = e.data.word, L = w.length, s = e.data.seed, i;
      var N = 1 << 22, buf = new Int32Array(N + 256), bytes = new Uint8Array(buf.buffer), KEEP = 256, total = 0;
      state[0] = s[0]; state[1] = s[1]; state[2] = s[2]; state[3] = 1; fill(buf, 0, 20);
      var n = Math.min(L, 4), mask = n === 4 ? -1 : (1 << 8 * n) - 1, key = 0;
      for (i = 0; i < n; i++) key |= w.charCodeAt(i) << 8 * i;
      fill(buf, 0, KEEP);
      // The first KEEP numbers of the buffer are the end of the piece before, so a word may lie across the seam.
      // A word is looked for from byte 512 up to 512 bytes before the end; the next piece begins looking just there.
      var from = 128, to = N + KEEP - 128;
      function piece() {
        var i = from, q, k, hit = -1;
        fill(buf, KEEP, N + KEEP);
        while (hit < 0 && (i = scan(buf, i, to, mask, key)) >= 0) {
          for (q = 4 * i; q < 4 * i + 4 && hit < 0; q++) {
            for (k = 0; k < L && bytes[q + k] === w.charCodeAt(k); k++);
            if (k === L) hit = q;
          }
          i++;
        }
        if (hit >= 0) { postMessage({ found: true, fallen: total + hit - 4 * from + L, near: bytes.slice(hit - 400, hit + 400) }); return; }
        total += 4 * (to - from);
        postMessage({ fallen: total, near: bytes.slice(2048, 2048 + 240) });
        buf.copyWithin(0, N, N + KEEP);
        setTimeout(piece, 0);
      }
      piece();
    };
  }

  function letters(b, i) {                       // small letters and capitals as they are, everything else is snow
    var s = '', k, v;
    for (k = 0; k < COLS; k++) { v = b[i + k]; s += v > 96 && v < 123 || v > 64 && v < 91 ? String.fromCharCode(v) : v & 1 ? '·' : ' '; }
    return s;
  }
  function many(n) {
    var u = n >= 1e12 ? [1e12, 'trillion'] : n >= 1e9 ? [1e9, 'billion'] : n >= 1e6 ? [1e6, 'million'] : null;
    return u ? (n / u[0]).toFixed(n / u[0] < 10 ? 1 : 0) + ' ' + u[1] : Math.round(n).toLocaleString('en');
  }
  function films(n) {
    var f = n / FILM;
    return f < 0.01 ? 'less than a hundredth of the film' : f < 0.95 ? 'about ' + Math.max(1, Math.round(f * 100)) + '% of the film' : f < 1.05 ? 'one whole film' : (f < 10 ? f.toFixed(1) : Math.round(f).toLocaleString('en')) + ' films';
  }
  function stop() {
    if (worker) worker.terminate();
    worker = null; clearInterval(timer); go.textContent = 'Let it snow'; live.textContent = '';
  }
  function fall() {
    live.textContent = many(fallen) + ' bytes so far, ' + films(fallen) + '.';
    if (!next || still && still.matches) return;
    rows.unshift(letters(next, Math.floor(Math.random() * 200))); rows.length = Math.min(rows.length, ROWS);
    pane.textContent = rows.join('\n');
  }
  function show(b) {                             // the word sits at byte 400 of the 800 kept
    var left = Math.floor((COLS - word.length) / 2), r, line, em;
    pane.textContent = '';
    for (r = 0; r < ROWS; r++) {
      line = letters(b, 400 - left + (r - MID) * COLS);
      if (r === MID) {
        em = document.createElement('b'); em.textContent = word;
        pane.appendChild(document.createTextNode(line.slice(0, left))); pane.appendChild(em); pane.appendChild(document.createTextNode(line.slice(left + word.length) + '\n'));
      } else pane.appendChild(document.createTextNode(line + (r < ROWS - 1 ? '\n' : '')));
    }
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (worker) { stop(); out.textContent = 'Stopped after ' + many(fallen) + ' bytes, ' + films(fallen) + ', without “' + word + '”.'; return; }
    word = input.value.trim().toLowerCase();
    if (!/^[a-z]{1,5}$/.test(word)) { out.textContent = 'One to five plain letters, please.'; input.focus(); return; }
    var url = URL.createObjectURL(new Blob(['(' + job + ')()'], { type: 'text/javascript' }));
    worker = new Worker(url); URL.revokeObjectURL(url);
    fallen = 0; rows = []; next = null; pane.textContent = ''; go.textContent = 'Stop';
    out.textContent = 'Looking for “' + word + '”. On average it takes ' + many(Math.pow(256, word.length)) + ' bytes, ' + films(Math.pow(256, word.length)) + '.' + (word.length === 5 ? ' Five letters can take a quarter of an hour or much more.' : '');
    worker.onmessage = function (m) {
      fallen = m.data.fallen; next = m.data.near;
      if (!m.data.found) return;
      stop(); show(m.data.near);
      out.textContent = '“' + word + '” turned up after ' + many(fallen) + ' bytes, ' + films(fallen) + '.';
    };
    worker.onerror = function () { stop(); out.textContent = 'This browser would not let it snow.'; };
    worker.postMessage({ word: word, seed: crypto.getRandomValues(new Uint32Array(3)) });
    timer = setInterval(fall, 220);
  });
  root.querySelector('.snow-body').hidden = false;
})();
