/* Vitrine do Henrique Magalhães — o corredor (canvas), a inclinação dos cards, o aparecer ao rolar e a linha do tempo (a quarta dimensão).
   JavaScript puro, sem biblioteca. Tudo funciona sem ele (a página só perde o movimento); com "reduzir movimento" o corredor fica parado. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var mq = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false, addEventListener: function () {} }; };
  var reduceQ = mq('(prefers-reduced-motion: reduce)');
  var reduced = reduceQ.matches;
  var fine = mq('(hover: hover) and (pointer: fine)').matches;
  if (reduceQ.addEventListener) { reduceQ.addEventListener('change', function () { reduced = reduceQ.matches; if (reduced) { stopLoop(); S.intro = 1; drawOnce(); } else { startLoop(); } }); }

  /* ====================== o corredor ====================== */
  // Portas em arco que fogem para um ponto de luz, com um anel fino em volta dele (a luz que se curva num buraco negro, só como ideia). Cada
  // "dimensão" (jogos, ferramentas, sites, tempo) pinta o corredor de uma cor. Rolar a página anda pelo corredor; o mouse mexe o ponto de fuga.
  var cv = doc.getElementById('corredor'), g = cv && cv.getContext ? cv.getContext('2d') : null;
  var W = 0, H = 0, DPR = 1, vx = 0, vy = 0, low = false, raf = 0, last = 0, ema = 1 / 60, slow = 0;
  var S = { t: 0, travel: 0, sc: 0, mx: 0, my: 0, px: 0, py: 0, dim: 0, dimT: 0, intro: 0, lastMove: -99, cor: -1 };
  var DIMS = [
    { a: [241, 199, 107], b: [143, 123, 255] },   // jogos: ouro e violeta
    { a: [157, 180, 255], b: [111, 227, 255] },   // ferramentas: gelo
    { a: [255, 157, 122], b: [255, 120, 170] },   // sites: brasa
    { a: [185, 168, 255], b: [241, 199, 107] }    // tempo: violeta e ouro
  ];
  function mixDim(key) {
    var f = clamp(S.dim, 0, DIMS.length - 1), i = Math.floor(f), j = Math.min(DIMS.length - 1, i + 1), k = f - i;
    var a = DIMS[i][key], b = DIMS[j][key];
    return [Math.round(lerp(a[0], b[0], k)), Math.round(lerp(a[1], b[1], k)), Math.round(lerp(a[2], b[2], k))];
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function resize() {
    if (!cv || !g) { return; }
    W = window.innerWidth; H = window.innerHeight;
    DPR = low ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    var wide = W >= 900;
    vx = wide ? W * 0.69 : W * 0.5;
    vy = wide ? H * 0.46 : H * 0.3;
    if (reduced || !raf) { drawOnce(); }
  }

  var NF = 16;
  function draw() {
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.clearRect(0, 0, W, H);
    var m = Math.min(W, H), ca = mixDim('a'), cb = mixDim('b');
    var cx = vx + S.px * W * 0.035, cy = vy + S.py * H * 0.025;     // ponto de fuga, levado pelo mouse
    var intro = S.intro, ie = 1 - Math.pow(1 - intro, 3);

    // luz de fundo
    var bg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.85);
    bg.addColorStop(0, rgba(ca, 0.30 * ie)); bg.addColorStop(0.28, 'rgba(34,24,78,' + (0.5 * ie).toFixed(3) + ')'); bg.addColorStop(1, 'rgba(6,6,12,0)');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // raios do chão e das paredes
    var baseH = H * 1.15, fl = cy + baseH * 0.34, hw = baseH * 0.36;
    g.lineWidth = 1.2; g.strokeStyle = rgba(ca, 0.22 * ie);
    g.beginPath();
    g.moveTo(cx, cy); g.lineTo(cx - hw * 3.2, cy + (fl - cy) * 3.2);
    g.moveTo(cx, cy); g.lineTo(cx + hw * 3.2, cy + (fl - cy) * 3.2);
    if (!low) { g.moveTo(cx, cy); g.lineTo(cx - hw * 3.2, cy - baseH * 0.66 * 3.2 * 0.7); g.moveTo(cx, cy); g.lineTo(cx + hw * 3.2, cy - baseH * 0.66 * 3.2 * 0.7); }
    g.stroke();

    // portas em arco, da mais longe para a mais perto
    var pos = S.travel * 3.2 + S.sc * 3.2, base = Math.floor(pos), frac = pos - base;
    g.lineJoin = 'round';
    for (var i = NF - 1; i >= 0; i--) {
      var u = i - frac, s = Math.exp(-0.30 * u);
      if (s > 1.9) { continue; }
      var hF = baseH * s, wF = hF * 0.7, r = wF / 2, top = cy - hF * 0.66, flo = cy + hF * 0.34;
      var q = i / (NF - 1);
      var vis = clamp(intro * 1.5 - (1 - q), 0, 1);
      var aNear = s > 1 ? clamp(1 - (s - 1) / 0.8, 0, 1) : 1, aFar = clamp(s * 16, 0, 1);
      var alpha = aNear * aFar * vis * (0.22 + 0.5 * (1 - Math.min(1, s)));
      if (alpha < 0.02) { continue; }
      var col = ((i + base) % 3 === 0) ? cb : ca;
      g.strokeStyle = rgba(col, alpha);
      g.lineWidth = Math.max(1, 3.4 * Math.pow(s, 0.7) + 0.5);
      g.beginPath();
      g.moveTo(cx - wF / 2, flo); g.lineTo(cx - wF / 2, top + r); g.arc(cx, top + r, r, Math.PI, 0); g.lineTo(cx + wF / 2, flo);
      g.stroke();
      g.strokeStyle = rgba(ca, alpha * 0.55); g.lineWidth = 1;   // linha do chão ligando a porta à próxima
      g.beginPath(); g.moveTo(cx - wF / 2, flo); g.lineTo(cx + wF / 2, flo); g.stroke();
    }

    // poeira que se afasta do ponto de luz (parece nascer dele)
    var n = low ? 26 : 60;
    g.fillStyle = 'rgba(244,239,227,1)';
    for (var k = 0; k < n; k++) {
      var ang = hash(k + 1) * Math.PI * 2, rr = (hash(k + 90) + (S.travel + S.sc) * (0.25 + 0.5 * hash(k + 40))) % 1;
      var d = rr * rr * Math.max(W, H) * 0.75 * ie;
      g.globalAlpha = rr * 0.55 * ie;
      var sz = 0.7 + 1.9 * rr;
      g.fillRect(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.8, sz, sz);
    }
    g.globalAlpha = 1;

    // o ponto de luz: halo, disco escuro e o anel fino (a luz que dá a volta)
    var pulse = 1 + (reduced ? 0 : 0.03 * Math.sin(S.t * 1.3));
    var R = m * 0.17 * ie * pulse;
    var gl = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.9);
    gl.addColorStop(0, rgba(ca, 0.95 * ie)); gl.addColorStop(0.18, rgba(ca, 0.5 * ie)); gl.addColorStop(1, rgba(ca, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, R * 1.9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#06060c'; g.beginPath(); g.arc(cx, cy, m * 0.034 * ie, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(cx, cy); g.rotate(-0.11);
    g.strokeStyle = rgba([255, 244, 214], 0.9 * ie); g.lineWidth = 2;
    g.beginPath(); g.ellipse(0, 0, m * 0.118 * ie, m * 0.03 * ie, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = rgba(ca, 0.32 * ie); g.lineWidth = 6;
    g.beginPath(); g.ellipse(0, 0, m * 0.125 * ie, m * 0.036 * ie, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = rgba([255, 244, 214], 0.55 * ie); g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(0, 0, m * 0.07 * ie, m * 0.07 * ie, 0, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
    g.beginPath(); g.ellipse(0, 0, m * 0.07 * ie, m * 0.07 * ie, 0, Math.PI * 0.12, Math.PI * 0.88); g.stroke();
    g.restore();
  }
  function drawOnce() { if (g && W) { draw(); } }

  function setCor() { // o corredor fica forte no topo e mais quieto embaixo, para o texto respirar
    var y = window.pageYOffset || 0, k = clamp(1 - y / (H * 0.85), 0, 1), v = +(0.22 + 0.78 * k).toFixed(3);
    if (v !== S.cor) { S.cor = v; root.style.setProperty('--cor', String(v)); }
  }

  // Movimento automático por mais de 5 s precisa poder parar (diretriz de acessibilidade): sem interação por 5 s o corredor congela no último quadro e
  // acorda sozinho com rolagem, mouse, toque ou teclado. Com "reduzir movimento" ele já nasce parado.
  var lastAct = window.performance && performance.now ? performance.now() : 0;
  function wake() { lastAct = performance.now(); if (!reduced) { startLoop(); } }
  function frame(ts) {
    raf = window.requestAnimationFrame(frame);
    if (S.intro >= 1 && performance.now() - lastAct > 5000) { stopLoop(); return; }
    if (!last) { last = ts; }
    var raw = (ts - last) / 1000, dt = Math.min(raw, 0.05);
    last = ts;
    S.t += dt;
    S.intro = Math.min(1, S.intro + dt / 2.6);
    // mouse (no celular o ponto de fuga balança sozinho)
    var idle = S.t - S.lastMove > 4;
    var tx = idle ? Math.sin(S.t * 0.33) * 0.55 : S.mx, ty = idle ? Math.cos(S.t * 0.25) * 0.4 : S.my;
    S.px += (tx - S.px) * Math.min(1, dt * 3); S.py += (ty - S.py) * Math.min(1, dt * 3);
    S.travel += dt * 0.05;
    var target = (window.pageYOffset || 0) / Math.max(H, 1) * 0.9;   // rolar a página anda pelo corredor
    S.sc += (target - S.sc) * Math.min(1, dt * 5);
    S.dim += (S.dimT - S.dim) * Math.min(1, dt * 2.4);
    setCor();
    draw();
    // aparelho lento: baixa a resolução e a poeira
    if (!low && raw > 0 && raw < 0.5) { ema = ema * 0.94 + raw * 0.06; slow = ema > 0.03 ? slow + 1 : 0; if (slow > 70) { low = true; resize(); } }
  }
  function startLoop() { if (!raf && g && !reduced) { last = 0; raf = window.requestAnimationFrame(frame); } }
  function stopLoop() { if (raf) { window.cancelAnimationFrame(raf); raf = 0; } }

  if (g) {
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') { return; }
      S.mx = e.clientX / Math.max(W, 1) * 2 - 1; S.my = e.clientY / Math.max(H, 1) * 2 - 1; S.lastMove = S.t;
    }, { passive: true });
    if (reduced) { S.intro = 1; S.travel = 0.37; drawOnce(); setCor(); window.addEventListener('scroll', setCor, { passive: true }); } else { startLoop(); }
    ['scroll', 'pointermove', 'pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, wake, { passive: true }); });
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) { stopLoop(); } else { startLoop(); } });
  }

  /* ====================== dimensões: o corredor muda de cor conforme a sala ====================== */
  var rooms = Array.prototype.slice.call(doc.querySelectorAll('.room'));
  var roomDim = 0;
  function setDim(d) { S.dimT = d; if (reduced) { S.dim = d; drawOnce(); } }
  if ('IntersectionObserver' in window) {
    var roomIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { roomDim = Number(e.target.getAttribute('data-dim')) || 0; setDim(roomDim); } });
    }, { rootMargin: '-45% 0px -45% 0px' });
    rooms.forEach(function (r) { roomIO.observe(r); });
    var heroIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { roomDim = 0; setDim(0); } }); }, { threshold: 0.5 });
    var hero = doc.getElementById('topo'); if (hero) { heroIO.observe(hero); }
  }
  Array.prototype.forEach.call(doc.querySelectorAll('.bar__list a'), function (a) {
    var d = Number(a.getAttribute('data-dim')) || 0;
    var on = function () { setDim(d); }, off = function () { setDim(roomDim); };
    a.addEventListener('pointerenter', on); a.addEventListener('focus', on); a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
  });

  /* ====================== cards: inclinação em 3D (só com mouse) ====================== */
  var cards = Array.prototype.slice.call(doc.querySelectorAll('.card'));
  if (fine && !reduced) {
    cards.forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((x - 0.5) * 7).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((0.5 - y) * 5).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        c.style.setProperty('--tx', ((0.5 - x) * 12).toFixed(1) + 'px'); c.style.setProperty('--ty', ((0.5 - y) * 8).toFixed(1) + 'px');
      });
      c.addEventListener('pointerleave', function () {
        ['--rx', '--ry', '--tx', '--ty'].forEach(function (p) { c.style.removeProperty(p); });
      });
    });
  }

  /* ====================== aparecer ao rolar ====================== */
  var reveals = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add('in'); }); }

  /* ====================== tempo: a quarta dimensão ====================== */
  var listEl = doc.getElementById('tl-list'), stack = doc.getElementById('tl-stack'), range = doc.getElementById('tl-range');
  var out = doc.getElementById('tl-out'), txt = doc.getElementById('tl-text'), openA = doc.getElementById('tl-open');
  if (listEl && stack && range && out && txt && openA) {
    var items = Array.prototype.map.call(listEl.children, function (li) {
      var st = li.querySelector('strong'), name = (st ? st.textContent : '').replace(/\.\s*$/, '');
      return { img: li.getAttribute('data-img'), w: li.getAttribute('data-w'), h: li.getAttribute('data-h'), href: li.getAttribute('data-href'), name: name, text: li.textContent.replace(st ? st.textContent : '', '').trim() };
    });
    var els = items.map(function (it, i) {
      var li = doc.createElement('li'), im = doc.createElement('img');
      li.className = 'tl__item'; im.src = it.img; im.alt = ''; im.width = Number(it.w); im.height = Number(it.h); im.loading = 'lazy'; im.decoding = 'async';
      li.appendChild(im); stack.appendChild(li);
      li.addEventListener('click', function () { select(i); });
      return li;
    });
    var sel = items.length - 1;
    var render = function () {
      els.forEach(function (el, i) {
        var r = i - sel, a = Math.abs(r);
        el.style.transform = reduced ? (a ? 'scale(.9)' : 'none') : 'translate3d(' + (r * 34) + '%,0,' + (-a * 130) + 'px) rotateY(' + (-r * 15) + 'deg) scale(' + (1 - a * 0.03) + ')';
        el.style.opacity = a > 3 ? '0' : String(a === 0 ? 1 : Math.max(0.12, 0.72 - a * 0.2));
        el.style.zIndex = String(50 - a);
        el.style.pointerEvents = a > 3 ? 'none' : '';
        el.style.cursor = a ? 'pointer' : 'default';
      });
    };
    function select(i, quiet) {
      sel = clamp(i, 0, items.length - 1);
      var it = items[sel], label = (sel + 1) + ' de ' + items.length + ': ' + it.name;
      range.value = String(sel + 1);
      range.setAttribute('aria-valuetext', 'Passo ' + label);
      out.textContent = label; txt.textContent = it.text;
      openA.href = it.href; openA.textContent = 'Abrir ' + it.name;
      if (quiet) { out.setAttribute('aria-live', 'off'); } else { out.setAttribute('aria-live', 'polite'); }
      render();
    }
    range.addEventListener('input', function () { select(Number(range.value) - 1); });
    select(items.length - 1, true);
    // quando a sala aparece, a linha do tempo "viaja" do primeiro ao último projeto uma vez (parada se o aparelho pede menos movimento)
    var tl = doc.getElementById('tl');
    if (tl && 'IntersectionObserver' in window && !reduced) {
      var played = false, tIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting || played) { return; }
          played = true; tIO.disconnect();
          var i = 0; select(0, true);
          var timer = window.setInterval(function () {
            i++; select(i, true);
            if (i >= items.length - 1) { window.clearInterval(timer); select(i); }
          }, 320);
          range.addEventListener('pointerdown', function () { window.clearInterval(timer); }, { once: true });
          range.addEventListener('keydown', function () { window.clearInterval(timer); }, { once: true });
        });
      }, { threshold: 0.45 });
      tIO.observe(tl);
    }
  }
})();
