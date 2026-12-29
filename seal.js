// Zeichnet geprägte Wachssiegel: Höhenfeld berechnen, dann beleuchten.
(function () {
  const WAX = { bordeaux: [100, 15, 36], pflaume: [66, 38, 92], mahagoni: [104, 66, 44], sand: [196, 166, 128],
    mitternacht: [34, 38, 82], onyx: [38, 32, 38], gold: [158, 116, 52], leer: [74, 14, 31] };
  const line = (c, p) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); };
  const cut = (c, f) => { c.globalCompositeOperation = 'destination-out'; f(); c.globalCompositeOperation = 'source-over'; };
  const E = {
    funke(c) { c.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? .2 : (i % 4 ? .5 : .92), a = i * Math.PI / 8; c[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, -Math.cos(a) * r); } c.closePath(); c.fill(); },
    key(c) { c.beginPath(); c.arc(0, -.5, .31, 0, 7); c.stroke(); line(c, [[0, -.19], [0, .85]]); c.moveTo(0, .8); c.lineTo(.34, .8); c.moveTo(0, .5); c.lineTo(.26, .5); c.stroke(); },
    anker(c) { c.beginPath(); c.arc(0, -.7, .16, 0, 7); c.stroke(); line(c, [[0, -.54], [0, .8]]); c.moveTo(-.34, -.28); c.lineTo(.34, -.28); c.moveTo(-.7, .2); c.quadraticCurveTo(-.6, .8, 0, .82); c.quadraticCurveTo(.6, .8, .7, .2); c.stroke(); },
    turm(c) { line(c, [[-.42, .8], [-.36, -.3], [-.52, -.3], [-.52, -.8], [-.26, -.8], [-.26, -.58], [-.13, -.58], [-.13, -.8], [.13, -.8], [.13, -.58], [.26, -.58], [.26, -.8], [.52, -.8], [.52, -.3], [.36, -.3], [.42, .8]]); c.closePath(); c.fill(); cut(c, () => { c.beginPath(); c.arc(0, .42, .14, Math.PI, 0); c.lineTo(.14, .82); c.lineTo(-.14, .82); c.fill(); c.fillRect(-.05, -.16, .1, .26); }); },
    berg(c) { line(c, [[-.9, .6], [-.18, -.7], [.2, -.02], [.42, -.36], [.92, .6]]); c.closePath(); c.stroke(); line(c, [[-.44, -.22], [-.2, -.02], [-.02, -.26], [.08, -.2]]); c.stroke(); },
    lorbeer(c) { for (const s of [-1, 1]) { c.beginPath(); c.arc(0, -.05, .72, Math.PI / 2, Math.PI / 2 + s * 2.3, s < 0); c.stroke(); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + s * (.35 + i * .37); for (const o of [.56, .88]) { c.save(); c.translate(Math.cos(a) * o, -.05 + Math.sin(a) * o); c.rotate(a + s * (o < .7 ? 2.2 : .95)); c.beginPath(); c.ellipse(0, 0, .17, .07, 0, 0, 7); c.fill(); c.restore(); } } } },
    krone(c) { line(c, [[-.62, .4], [-.8, -.42], [-.36, -.02], [0, -.66], [.36, -.02], [.8, -.42], [.62, .4]]); c.closePath(); c.fill(); c.fillRect(-.62, .52, 1.24, .16); for (const p of [[-.8, -.52], [0, -.78], [.8, -.52]]) { c.beginPath(); c.arc(...p, .1, 0, 7); c.fill(); } },
    mond(c) { c.beginPath(); c.arc(-.05, 0, .78, 0, 7); c.fill(); cut(c, () => { c.beginPath(); c.arc(.28, -.14, .66, 0, 7); c.fill(); }); c.save(); c.translate(.42, -.14); c.scale(.3, .3); E.funke(c); c.restore(); },
    sonne(c) { c.beginPath(); c.arc(0, 0, .36, 0, 7); c.fill(); for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); line(c, [[-.1, -.48], [0, i % 2 ? -.74 : -.96], [.1, -.48]]); c.fill(); c.restore(); } },
    flamme(c) { c.beginPath(); c.moveTo(.05, -.95); c.bezierCurveTo(.1, -.4, .68, -.2, .6, .35); c.bezierCurveTo(.52, .95, -.52, .95, -.6, .35); c.bezierCurveTo(-.64, 0, -.4, -.15, -.32, -.42); c.bezierCurveTo(-.2, -.3, -.16, -.2, -.14, -.08); c.bezierCurveTo(.06, -.3, .1, -.6, .05, -.95); c.fill(); cut(c, () => { c.beginPath(); c.moveTo(.04, .1); c.bezierCurveTo(.3, .4, .26, .72, 0, .72); c.bezierCurveTo(-.28, .72, -.26, .42, .04, .1); c.fill(); }); },
    diamant(c) { line(c, [[-.5, -.55], [.5, -.55], [.85, -.12], [0, .8], [-.85, -.12]]); c.closePath(); c.stroke(); line(c, [[-.85, -.12], [.85, -.12]]); c.stroke(); line(c, [[-.5, -.55], [-.28, -.12], [0, .8], [.28, -.12], [.5, -.55]]); c.stroke(); line(c, [[-.28, -.12], [0, -.55], [.28, -.12]]); c.stroke(); },
    schwert(c) { line(c, [[0, -.95], [.12, -.76], [.12, .3], [-.12, .3], [-.12, -.76]]); c.closePath(); c.fill(); c.fillRect(-.46, .32, .92, .13); c.fillRect(-.07, .45, .14, .3); c.beginPath(); c.arc(0, .84, .13, 0, 7); c.fill(); }
  };
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function blur(src, W, r) { // zwei Durchgänge Box-Blur, weil Safari ctx.filter nicht überall kennt
    let a = src;
    for (let p = 0; p < 4; p++) {
      const o = new Float32Array(W * W), dx = p % 2 ? W : 1, dy = p % 2 ? 1 : W, n = 2 * r + 1;
      for (let j = 0; j < W; j++) { let s = 0; const b = j * dy;
        for (let i = -r; i < W + r; i++) { if (i + r < W) s += a[b + (i + r) * dx]; if (i - r - 1 >= 0) s -= a[b + (i - r - 1) * dx]; if (i >= 0 && i < W) o[b + i * dx] = s / n; } }
      a = o;
    }
    return a;
  }
  const cache = new Map();
  function make(e, wax, W, lock) {
    const id = [e, wax, W, lock].join(); if (cache.has(id)) return cache.get(id);
    const cv = document.createElement('canvas'); cv.width = cv.height = W;
    const col = WAX[wax] || WAX.bordeaux, sd = [...e].reduce((a, c) => a + c.charCodeAt(0), 0) % 13 + 1, R = W * .44;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.save(); g.translate(W / 2, W / 2); g.scale(R * .44, R * .44); g.lineWidth = .13; g.lineCap = g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = '#fff';
    if (E[e]) E[e](g);
    else { g.scale(.01, .01); g.font = (e.length > 1 ? 125 : 175) + 'px Marcellus, serif'; g.textAlign = 'center'; g.fillText(e, 0, e.length > 1 ? 44 : 60); }
    g.restore();
    const px = g.getImageData(0, 0, W, W).data, raw = new Float32Array(W * W); for (let i = 0; i < raw.length; i++) raw[i] = px[i * 4 + 3] / 255;
    const em = blur(raw, W, Math.max(1, Math.round(R * .009))), H = new Float32Array(W * W), A = new Float32Array(W * W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const dx = x - W / 2, dy = y - W / 2, r = Math.hypot(dx, dy), n = r / R, i = y * W + x;
      if (n > 1.09) continue;
      if (lock) { H[i] = -R * .05 * (1 - ss(.86, .93, n)) + R * .022 * em[i]; A[i] = 1 - ss(.95, .99, n); continue; }
      const t = Math.atan2(dy, dx), d = R * (1 + .035 * Math.sin(3 * t + sd) + .026 * Math.sin(5 * t + sd * 2.3) + .014 * Math.sin(9 * t + sd * 4)) - r, u = Math.min(1, Math.max(0, d / (R * .2)));
      A[i] = Math.min(1, Math.max(0, d / 2));
      H[i] = R * .13 * Math.sqrt(1 - (1 - u) ** 2) - R * .075 * (1 - ss(.68, .75, n)) + R * .018 * (ss(.585, .6, n) - ss(.625, .64, n)) + R * .045 * em[i];
    }
    const im = g.createImageData(W, W), l = Math.hypot(.5, .62, .6), lx = -.5 / l, ly = -.62 / l, lz = .6 / l, hl = Math.hypot(lx, ly, lz + 1);
    for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (!A[i]) continue;
      const nx = (H[i - 1] - H[i + 1]) * .8, ny = (H[i - W] - H[i + W]) * .8, nl = Math.sqrt(nx * nx + ny * ny + 1);
      const k = .3 + 1.12 * Math.max(0, (nx * lx + ny * ly + lz) / nl), sp = Math.max(0, (nx * lx + ny * ly + lz + 1) / nl / hl);
      const s = lock ? 0 : Math.pow(sp, 38) * 66 + Math.pow(sp, 7) * 12;
      im.data[i * 4] = col[0] * k + s; im.data[i * 4 + 1] = col[1] * k + s * .86; im.data[i * 4 + 2] = col[2] * k + s * .82; im.data[i * 4 + 3] = A[i] * 255;
    }
    g.putImageData(im, 0, 0);
    if (cache.size > 40) cache.delete(cache.keys().next().value);
    cache.set(id, cv); return cv;
  }
  const px = s => Math.round(s * Math.min(3, Math.max(2, window.devicePixelRatio || 2)));
  function draw(cv) {
    const { e, w, s, l } = cv.dataset, W = px(+s), src = make(e, w, W, l || '');
    cv.width = cv.height = W; cv.getContext('2d').drawImage(src, 0, 0); cv.dataset.ok = 1;
  }
  // Schon berechnete Siegel sofort zeigen, neue nacheinander, damit die Oberfläche flüssig bleibt
  function paint(root) {
    const todo = [];
    for (const cv of root.querySelectorAll('canvas[data-e]:not([data-ok])')) {
      const { e, w, s, l } = cv.dataset; cache.has([e, w, px(+s), l || ''].join()) ? draw(cv) : todo.push(cv);
    }
    (function next() { const cv = todo.shift(); if (!cv) return; if (cv.isConnected) draw(cv); setTimeout(next, 0); })();
  }
  window.Seal = { paint, WAX, crests: Object.keys(E) };
})();
