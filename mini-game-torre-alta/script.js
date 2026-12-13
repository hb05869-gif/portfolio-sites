/* Torre Alta — empilhe andares pendurados num guindaste, ao entardecer. Canvas 2D, JavaScript puro, sem imagens nem bibliotecas. */
(function () {
  'use strict';

  /* ========== utilidades ========== */
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var noop = function () {};
  var TAU = Math.PI * 2;
  var fmt = function (n) { return Math.floor(n).toLocaleString('pt-BR'); };

  function store(key, value) {
    try {
      if (value === undefined) { return window.localStorage.getItem(key); }
      window.localStorage.setItem(key, value);
    } catch (e) { /* armazenamento bloqueado: o jogo segue sem salvar */ }
    return null;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function rgb(a) { return 'rgb(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ')'; }
  function mix(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
  function shade(h, amt) { var c = hex(h); return rgb(amt >= 0 ? mix(c, [255, 255, 255], amt) : mix(c, [0, 0, 0], -amt)); }

  /* ========== ganchos de teste (não aparecem na interface) ==========
     ?seed=N (nuvens e janelas), ?manual=1 (o relógio só avança por advanceTime(ms)), ?start=N (começa com N andares perfeitos). */
  var qs = window.location.search;
  var seedMatch = /[?&]seed=(\d+)/.exec(qs);
  var rv = mulberry32(seedMatch ? parseInt(seedMatch[1], 10) : 20261208); // sorteio só visual: o jogo em si não sorteia nada
  var manualClock = /[?&]manual=1/.test(qs);
  var startMatch = /[?&]start=(\d+)/.exec(qs);
  var startFloors = startMatch ? clamp(parseInt(startMatch[1], 10), 0, 300) : 0;

  var K_BEST = 'torre-alta:recorde', K_CALM = 'torre-alta:calmo', K_SOUND = 'torre-alta:som', K_FX = 'torre-alta:efeitos';

  /* ========== elementos ========== */
  var stage = $('palco'), canvas = $('tela'), ctx = canvas.getContext('2d');
  var elFloors = $('andares'), elScore = $('pontos'), elBest = $('recorde'), elSeq = $('seq'), elSeqChip = $('seq-chip');
  var ovStart = $('ov-inicio'), ovPause = $('ov-pausa'), ovOver = $('ov-fim');
  var btnStart = $('btn-iniciar'), btnResume = $('btn-continuar'), btnAgain = $('btn-reiniciar');
  var btnPause = $('btn-pausa'), btnMute = $('btn-mudo'), btnFs = $('btn-tela');
  var optCalm = $('opt-calmo'), optSound = $('opt-som'), optFx = $('opt-fx');
  var elHint = $('dica'), elAnnounce = $('anuncio'), elPauseWhy = $('pausa-motivo'), elPauseInfo = $('pausa-detalhes');
  var root = document.documentElement;
  var elHud = document.querySelector('.hud'), hudB = 0;

  /* ========== preferências ========== */
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var osReduced = !!(motionQuery && motionQuery.matches);
  var fxStored = store(K_FX);
  var reduced = fxStored === null ? osReduced : fxStored === '1';
  var calmStored = store(K_CALM);
  var calm = calmStored === null ? osReduced : calmStored === '1';
  var sound = store(K_SOUND) !== '0';
  var best = parseInt(store(K_BEST), 10) || 0;

  /* ========== regras do jogo ========== */
  var LW = 360;            // largura do canteiro de obras (unidades do mundo); o cenário passa dos lados
  var BH = 26;             // altura de um andar
  var BASE_W = 170;        // largura do térreo e teto de largura recuperada
  var HOVER = BH * 0.9;    // o andar pendurado paira um pouco acima da torre
  var DROP_T = 0.09;       // tempo da queda curta até a torre
  var MIN_VIS_H = 520;     // altura mínima de mundo sempre visível
  var MODES = {
    normal: { base: 150, slope: 6.5, cap: 340, tol: 5, grow: 4, growStep: 2 },
    calm:   { base: 105, slope: 3.5, cap: 215, tol: 8, grow: 6, growStep: 2.5 }
  };
  function mode() { return calm ? MODES.calm : MODES.normal; }
  function speedFor(n) { var m = mode(); return Math.min(m.cap, m.base + m.slope * n); }
  var PTS_FLOOR = 10, PTS_PERFECT = 25, PERFECT_CAP = 5;

  var PAL = ['#c98b6b', '#d8b48a', '#b9705a', '#8f9bab', '#d9c7a8', '#a35d4f', '#7f8f86', '#c9a27a'];

  /* ========== estado ========== */
  var state = 'ready';   // ready | running | countdown | paused | dying | over
  var T = 0;             // relógio visual (nunca para, exceto com a aba escondida)
  var tower, cur, falling, parts, floats, bannerT, bannerText;
  var score, floors, perfects, streak, bestStreak;
  var camY, trauma, countdownT, dyingT, pauseReason, overReason;
  var hintShown, dropsThisRun, newRecord;
  var uid = 1;

  function topBlock() { return tower[tower.length - 1]; }
  function tri(p) { p = p - Math.floor(p); return p < 0.5 ? p * 2 : 2 - p * 2; }
  function curX() { return (LW - cur.w) * tri(cur.ph); }

  /* ========== cenário (gerado uma vez) ========== */
  var skyline = [[], []], stars = [], clouds = [], birds = [];
  (function buildScenery() {
    for (var L = 0; L < 2; L++) {
      var x = -620, list = skyline[L];
      while (x < 980) {
        var w = (L === 0 ? 26 : 34) + rv() * (L === 0 ? 40 : 56), h = (L === 0 ? 40 : 28) + rv() * (L === 0 ? 120 : 90);
        var wins = [];
        for (var wy = 10; wy < h - 6; wy += 11) { for (var wx = 5; wx < w - 7; wx += 10) { if (rv() < 0.34) { wins.push({ x: wx, y: wy, w: rv() < 0.12 ? 0 : 1 }); } } }
        list.push({ x: x, w: w, h: h, wins: wins, ant: rv() < 0.22 });
        x += w + rv() * 5;
      }
    }
    for (var i = 0; i < 90; i++) { stars.push({ x: -400 + rv() * 1160, y: rv(), s: 0.7 + rv() * 1.3, p: rv() * TAU }); }
    for (var c = 0; c < 8; c++) { clouds.push({ x: -420 + rv() * 1200, y: 40 + rv() * 330, w: 70 + rv() * 120, h: 12 + rv() * 14, v: 3 + rv() * 6, a: 0.18 + rv() * 0.2 }); }
  }());

  var SKY_A = [[0, hex('#2f3c56')], [0.42, hex('#8a5a56')], [0.76, hex('#df8954')], [1, hex('#f7c67e')]];
  var SKY_B = [[0, hex('#121a30')], [0.42, hex('#24304c')], [0.76, hex('#4f415e')], [1, hex('#966364')]];

  /* ========== áudio sintetizado ========== */
  var AC = null, master = null, noiseBuf = null;
  function ensureAudio() {
    if (AC) { return AC; }
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) { return null; }
    try {
      AC = new Ctor();
      master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.4, AC.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
    } catch (e) { AC = null; }
    return AC;
  }
  function unlockAudio() { if (!sound) { return; } var a = ensureAudio(); if (a && a.state === 'suspended') { a.resume().catch(noop); } }
  function tone(f1, f2, dur, type, vol, delay) {
    if (!sound || !AC || AC.state !== 'running') { return; }
    var t0 = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f1, t0);
    if (f2 && f2 !== f1) { o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur); }
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
    o.onended = function () { try { g.disconnect(); } catch (e) { /* já solto */ } };
  }
  function thud(vol, cutoff) {
    if (!sound || !AC || AC.state !== 'running') { return; }
    var t0 = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = cutoff || 500;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + 0.2);
    s.onended = function () { try { g.disconnect(); f.disconnect(); } catch (e) { /* já solto */ } };
  }
  function sfx(name, n) {
    if (name === 'place') { tone(170, 85, 0.14, 'triangle', 0.5); thud(0.35, 700); }
    else if (name === 'cut') { tone(150, 70, 0.16, 'triangle', 0.45); thud(0.5, 900); tone(320, 140, 0.2, 'sawtooth', 0.08, 0.04); }
    else if (name === 'perfect') { var base = 520 * Math.pow(2, Math.min(n, 8) * 2 / 12); tone(base, base, 0.28, 'sine', 0.32); tone(base * 1.5, base * 1.5, 0.34, 'sine', 0.22, 0.07); tone(170, 85, 0.12, 'triangle', 0.35); }
    else if (name === 'miss') { tone(300, 70, 0.55, 'sawtooth', 0.2); thud(0.5, 600); }
    else if (name === 'over') { tone(392, 392, 0.2, 'triangle', 0.3, 0.2); tone(330, 330, 0.2, 'triangle', 0.3, 0.4); tone(262, 262, 0.5, 'triangle', 0.34, 0.6); }
    else if (name === 'mile') { tone(660, 660, 0.18, 'sine', 0.25); tone(880, 880, 0.18, 'sine', 0.25, 0.12); tone(1175, 1175, 0.3, 'sine', 0.25, 0.24); }
    else if (name === 'count') { tone(520, 520, 0.1, 'sine', 0.25); }
  }

  function announce(msg) {
    elAnnounce.textContent = '';
    window.setTimeout(function () { elAnnounce.textContent = msg; }, 30);
  }

  /* ========== tamanho ========== */
  var cw = 0, ch = 0, DPR = 1, S = 1, LHvis = MIN_VIS_H;
  function resize() {
    var r = stage.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) { return; }
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    cw = r.width; ch = r.height;
    canvas.width = Math.round(cw * DPR); canvas.height = Math.round(ch * DPR);
    S = Math.min(ch / MIN_VIS_H, cw / LW);
    LHvis = ch / S;
    measureHud(); if (stage.classList.contains('has-overlay')) { measureOpts(); }
    if (tower) { render(); }
  }
  function measureHud() { // a lança do guindaste fica sempre abaixo do placar
    var hr = elHud.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    hudB = Math.max(0, hr.bottom - sr.top) + 12;
  }
  function X(x) { return cw / 2 + (x - LW / 2) * S; }
  function Y(y) { return ch - (y - camY) * S; }

  /* ========== torre ========== */
  function makeWins(b, p) {
    var n = Math.max(0, Math.floor((b.w - 10) / 14));
    var x0 = (b.w - (n * 14 - 6)) / 2, litProb = 0.5 + 0.38 * p;
    b.wins = [];
    for (var i = 0; i < n; i++) { b.wins.push({ dx: x0 + i * 14, on: T + 0.2 + rv() * 1.8, lit: rv() < litProb }); }
  }
  function makeBlock(x, w, idx, landed) {
    var col = idx === 0 ? '#8b7a72' : PAL[(idx * 3 + 1) % PAL.length];
    var b = { id: uid++, x: x, w: w, idx: idx, col: col, c1: shade(col, 0.16), c2: shade(col, -0.14), c3: shade(col, 0.3), landAt: landed ? -1 : T + DROP_T, perfect: false, shine: 0, wins: [] };
    makeWins(b, clamp(idx * BH / (BH * 50), 0, 1));
    return b;
  }

  function resetRun() {
    tower = [makeBlock((LW - BASE_W) / 2, BASE_W, 0, true)];
    falling = []; parts = []; floats = []; bannerT = 0; bannerText = '';
    score = 0; floors = 0; perfects = 0; streak = 0; bestStreak = 0;
    trauma = 0; dyingT = 0; countdownT = 0; pauseReason = ''; overReason = '';
    hintShown = false; dropsThisRun = 0; newRecord = false;
    for (var i = 0; i < startFloors; i++) { // teste: andares perfeitos para ver torre alta e velocidade
      tower.push(makeBlock(topBlock().x, topBlock().w, tower.length, true)); floors++; score += PTS_FLOOR;
    }
    camY = -46;
    spawnBlock();
    camY = camTarget();
    updateHud(true);
  }

  function spawnBlock() {
    var t = topBlock();
    cur = { w: t.w, ph: (floors % 2) ? 0.5 : 0, idx: tower.length };
  }
  function camTarget() { return Math.max(-46, tower.length * BH - 0.34 * LHvis); } // no começo a câmera deixa ver um pedaço da rua

  /* ========== jogada ========== */
  function addDust(x, y, n, col) {
    if (reduced) { n = Math.min(n, 3); }
    for (var i = 0; i < n; i++) {
      var a = -Math.PI * (0.1 + 0.8 * Math.random());
      parts.push({ x: x, y: y, vx: Math.cos(a) * (30 + Math.random() * 80), vy: -Math.sin(a) * (30 + Math.random() * 90), life: 0.45 + Math.random() * 0.4, max: 0.85, c: col, s: 1.6 + Math.random() * 2.4 });
    }
    if (parts.length > 120) { parts.splice(0, parts.length - 120); }
  }
  function floatText(text, x, y, col) { floats.push({ text: text, x: x, y: y, t: 0, c: col }); if (floats.length > 4) { floats.shift(); } }

  function drop() {
    if (state !== 'running' || !cur) { return; }
    var m = mode(), t = topBlock(), x = curX(), w = cur.w, y = tower.length * BH;
    var overlap = Math.min(x + w, t.x + t.w) - Math.max(x, t.x);
    dropsThisRun++;
    if (!hintShown) { hintShown = true; elHint.classList.add('is-off'); }

    if (overlap < 1.5) { // errou: o andar cai inteiro
      var side = (x + w / 2 < t.x + t.w / 2) ? 'esquerda' : 'direita';
      overReason = 'O andar passou direto para a ' + side + ' e caiu fora da torre.';
      var lost = { id: uid++, x: x, y: y + HOVER, w: w, vy: 0, rot: 0, vr: (x + w / 2 < t.x + t.w / 2 ? -1 : 1) * 1.4, col: PAL[(tower.length * 3 + 1) % PAL.length], life: 2.2, full: true };
      falling.push(lost); cur = null; streak = 0;
      state = 'dying'; dyingT = 1.1; trauma = reduced ? 0 : 0.7;
      sfx('miss');
      announce(overReason + ' Fim da obra: ' + floors + ' andares.');
      stage.classList.remove('is-playing');
      return;
    }

    var perfect = Math.abs(x - t.x) <= m.tol;
    var nb;
    if (perfect) {
      streak++; perfects++; bestStreak = Math.max(bestStreak, streak);
      var grow = m.grow + m.growStep * Math.min(streak - 1, 3);
      var nw = Math.min(BASE_W, w + grow), nx = t.x - (nw - w) / 2;
      nb = makeBlock(nx, nw, tower.length, false); nb.perfect = true; nb.shine = 1;
      var bonus = PTS_PERFECT * Math.min(streak, PERFECT_CAP);
      score += PTS_FLOOR + bonus;
      floatText(streak > 1 ? 'PERFEITO x' + streak : 'PERFEITO', LW / 2, y + BH * 1.6, '#ffd98a');
      addDust(nx + nw / 2, y, 10, '#ffd98a');
      sfx('perfect', streak);
      if (streak >= 2) { announce('Perfeito! Sequência de ' + streak + '. Mais ' + bonus + ' pontos.'); } else { announce('Perfeito!'); }
      trauma = reduced ? 0 : Math.max(trauma, 0.12);
    } else {
      var L = Math.max(x, t.x), R = Math.min(x + w, t.x + t.w);
      nb = makeBlock(L, R - L, tower.length, false);
      streak = 0;
      score += PTS_FLOOR;
      // a sobra despenca
      var ox = x < t.x ? x : t.x + t.w, ow = x < t.x ? t.x - x : (x + w) - (t.x + t.w);
      falling.push({ id: uid++, x: ox, y: y + HOVER, w: ow, vy: 0, rot: 0, vr: (x < t.x ? -1 : 1) * (0.8 + Math.random() * 1.2), col: PAL[(tower.length * 3 + 1) % PAL.length], life: 2.2, full: false, edge: x < t.x ? 1 : 0 });
      addDust(L + (R - L) / 2, y, 6, '#d8c8b4');
      sfx('cut');
      trauma = reduced ? 0 : Math.max(trauma, 0.3);
    }
    tower.push(nb); floors++;
    if (floors % 5 === 0) { announce('Andar ' + floors + '.'); }
    if (floors % 10 === 0) { bannerText = 'Andar ' + floors; bannerT = 2; sfx('mile'); }
    if (!perfect) { sfx('place'); }
    spawnBlock();
    updateHud(false);
  }

  /* ========== atualização ========== */
  function update(dt) {
    T += dt;
    if (state === 'running') {
      if (cur) { cur.ph += speedFor(floors) * dt / (2 * Math.max(40, LW - cur.w)); }
    } else if (state === 'countdown') {
      var before = Math.ceil(countdownT / 0.8);
      countdownT -= dt;
      var after = Math.ceil(countdownT / 0.8);
      if (after !== before && after > 0) { sfx('count'); }
      if (countdownT <= 0) { state = 'running'; stage.classList.add('is-playing'); }
    } else if (state === 'dying') {
      dyingT -= dt;
      if (dyingT <= 0) { endGame(); }
    }
    // peças que caem
    for (var i = falling.length - 1; i >= 0; i--) {
      var f = falling[i];
      f.vy += 900 * dt; f.y -= f.vy * dt; f.rot += (reduced ? 0 : f.vr) * dt; f.life -= dt;
      if (f.life <= 0 || Y(f.y) > ch + 80 * S) { falling.splice(i, 1); }
    }
    for (var p = parts.length - 1; p >= 0; p--) {
      var q = parts[p];
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 380 * dt;
      if (q.life <= 0) { parts.splice(p, 1); }
    }
    for (var u = floats.length - 1; u >= 0; u--) { floats[u].t += dt; if (floats[u].t > 1.2) { floats.splice(u, 1); } }
    for (var k = 0; k < tower.length; k++) { if (tower[k].shine > 0) { tower[k].shine = Math.max(0, tower[k].shine - dt * 1.6); } }
    if (bannerT > 0) { bannerT -= dt; }
    trauma = Math.max(0, trauma - dt * 1.6);
    // câmera sobe com a torre
    var tgt = camTarget();
    if (state !== 'paused') { camY += (tgt - camY) * Math.min(1, dt * (reduced ? 8 : 3.2)); if (Math.abs(tgt - camY) < 0.05) { camY = tgt; } }
    // nuvens e pássaros
    if (!reduced && state !== 'paused') {
      for (var c = 0; c < clouds.length; c++) { clouds[c].x += clouds[c].v * dt; if (clouds[c].x > 780) { clouds[c].x = -460; } }
      for (var b = birds.length - 1; b >= 0; b--) { birds[b].x += birds[b].v * dt; if (birds[b].x > 900) { birds.splice(b, 1); } }
      if (birds.length < 2 && Math.random() < dt * 0.04) { birds.push({ x: -460, y: 80 + Math.random() * 240, v: 26 + Math.random() * 20, p: Math.random() * TAU }); }
    }
  }

  /* ========== desenho ========== */
  function drawSky() {
    var p = clamp(camY / (BH * 50), 0, 1);
    var g = ctx.createLinearGradient(0, 0, 0, ch);
    for (var i = 0; i < SKY_A.length; i++) { g.addColorStop(SKY_A[i][0], rgb(mix(SKY_A[i][1], SKY_B[i][1], p))); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    // estrelas aparecem aos poucos, só no alto
    var sa = clamp((p - 0.3) * 1.6, 0, 0.9);
    if (sa > 0.02) {
      ctx.fillStyle = '#fff4e0';
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s], tw = reduced ? 0.8 : 0.55 + 0.45 * Math.sin(T * 1.4 + st.p);
        ctx.globalAlpha = sa * tw * (1 - st.y * 0.6);
        ctx.fillRect(X(st.x), st.y * ch * 0.62, st.s, st.s);
      }
      ctx.globalAlpha = 1;
    }
    // sol baixo que se põe conforme a torre sobe
    var sx = X(LW / 2 + 120), sy = Y(150 + camY * 0.82) , sr = 44 * Math.max(S, 0.8);
    if (sy - sr < ch) {
      var halo = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3.4);
      halo.addColorStop(0, 'rgba(255,196,120,.5)'); halo.addColorStop(1, 'rgba(255,196,120,0)');
      ctx.fillStyle = halo; ctx.fillRect(sx - sr * 3.4, sy - sr * 3.4, sr * 6.8, sr * 6.8);
      var sg = ctx.createLinearGradient(0, sy - sr, 0, sy + sr);
      sg.addColorStop(0, '#ffe6b0'); sg.addColorStop(0.6, '#ffae5c'); sg.addColorStop(1, '#e66a3c');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
    }
    // nuvens (três bolas sobrepostas, bem suaves)
    for (var c = 0; c < clouds.length; c++) {
      var cl = clouds[c], cy = Y(cl.y * 3 + camY * 0.72 + 80);
      if (cy < -40 || cy > ch + 40) { continue; }
      ctx.fillStyle = 'rgba(255,214,190,' + (cl.a * 0.8 * (1 - p * 0.55)).toFixed(3) + ')';
      var cx = X(cl.x), cwid = cl.w * S * 0.5, chh = cl.h * S * 0.55;
      ctx.beginPath(); ctx.ellipse(cx, cy, cwid, chh, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx - cwid * 0.45, cy + chh * 0.25, cwid * 0.55, chh * 0.7, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + cwid * 0.5, cy - chh * 0.25, cwid * 0.5, chh * 0.85, 0, 0, TAU); ctx.fill();
    }
    // pássaros
    ctx.strokeStyle = 'rgba(46,30,52,.7)'; ctx.lineWidth = Math.max(1.2, S * 1.4); ctx.lineCap = 'round';
    for (var b = 0; b < birds.length; b++) {
      var bd = birds[b], by = Y(bd.y * 3 + camY * 0.72 + 80), bx = X(bd.x), fl = Math.sin(T * 8 + bd.p) * 3 * S;
      ctx.beginPath(); ctx.moveTo(bx - 7 * S, by - fl); ctx.lineTo(bx, by + 2 * S); ctx.lineTo(bx + 7 * S, by - fl); ctx.stroke();
    }
  }

  function drawSkyline(layer, par, fill, edge, winCol, alpha) {
    var base = ch + camY * S * par; // as camadas de trás descem mais devagar que o chão (paralaxe) e se escondem atrás da rua
    if (base - 260 * S > ch) { return; }
    var list = skyline[layer];
    for (var i = 0; i < list.length; i++) {
      var b = list[i], bx = X(b.x), bw = b.w * S;
      if (bx + bw < -4 || bx > cw + 4) { continue; }
      var top = base - b.h * S;
      ctx.fillStyle = fill; ctx.fillRect(bx, top, bw + 0.6, ch - top + 2);
      ctx.fillStyle = edge; ctx.fillRect(bx, top, bw + 0.6, Math.max(1, S * 1.2));
      if (b.ant) { ctx.fillRect(bx + bw / 2 - 0.5 * S, top - 12 * S, Math.max(1, S), 12 * S); }
      ctx.fillStyle = winCol;
      for (var w = 0; w < b.wins.length; w++) { var wn = b.wins[w]; if (wn.w) { continue; } ctx.fillRect(bx + wn.x * S, top + wn.y * S, 3 * S, 4 * S); }
    }
    if (alpha) { ctx.globalAlpha = 1; }
  }

  function drawGround() {
    var gy = Y(0);
    if (gy > ch + 2) { return; }
    var g = ctx.createLinearGradient(0, gy, 0, Math.min(ch, gy + 90 * S));
    g.addColorStop(0, '#3a2f3a'); g.addColorStop(1, '#1d1620');
    ctx.fillStyle = g; ctx.fillRect(0, gy, cw, ch - gy + 2);
    ctx.fillStyle = '#6a5a60'; ctx.fillRect(0, gy, cw, Math.max(2, 5 * S)); // calçada
    // postes de luz
    var xs = [-280, -140, 500, 640];
    for (var i = 0; i < xs.length; i++) {
      var px = X(xs[i]);
      if (px < -20 || px > cw + 20) { continue; }
      ctx.fillStyle = '#241b27'; ctx.fillRect(px - S, gy - 46 * S, 2 * S, 46 * S);
      ctx.fillRect(px - S, gy - 46 * S, 9 * S, 2 * S);
      ctx.fillStyle = 'rgba(255,208,130,.35)'; ctx.beginPath(); ctx.arc(px + 8 * S, gy - 43 * S, 7 * S, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd896'; ctx.beginPath(); ctx.arc(px + 8 * S, gy - 43 * S, 2.6 * S, 0, TAU); ctx.fill();
    }
  }

  function drawBlock(b, yDraw) {
    var x0 = X(b.x), w = b.w * S, y1 = Y(yDraw + BH), h = BH * S;
    if (y1 > ch + 4 || y1 + h < -4) { return; }
    var g = ctx.createLinearGradient(0, y1, 0, y1 + h);
    g.addColorStop(0, b.c1); g.addColorStop(1, b.c2);
    ctx.fillStyle = g; ctx.fillRect(x0, y1, w, h);
    // sombra à direita e luz à esquerda
    var sg = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    sg.addColorStop(0, 'rgba(255,240,220,.14)'); sg.addColorStop(0.55, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(20,10,30,.2)');
    ctx.fillStyle = sg; ctx.fillRect(x0, y1, w, h);
    // cornija e base
    ctx.fillStyle = b.c3; ctx.fillRect(x0 - S * 1.2, y1, w + S * 2.4, Math.max(2, 3.4 * S));
    ctx.fillStyle = 'rgba(30,15,30,.28)'; ctx.fillRect(x0, y1 + h - Math.max(1, 1.6 * S), w, Math.max(1, 1.6 * S));
    if (b.idx === 0) { drawLobby(b, x0, y1, w, h); }
    else {
      // janelas: escuras de dia, acendem uma a uma
      for (var i = 0; i < b.wins.length; i++) {
        var wn = b.wins[i], wx = x0 + wn.dx * S, wy = y1 + 9 * S, ww = 8 * S, wh = 9.5 * S;
        ctx.fillStyle = 'rgba(36,26,50,.9)'; ctx.fillRect(wx - S * 0.8, wy - S * 0.8, ww + S * 1.6, wh + S * 1.6);
        var on = wn.lit ? clamp((T - wn.on) / 0.35, 0, 1) : 0;
        if (on > 0) {
          ctx.fillStyle = 'rgba(255,205,125,' + (0.28 * on).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(wx + ww / 2, wy + wh / 2, 9 * S, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,214,140,' + on.toFixed(3) + ')'; ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = 'rgba(255,246,214,' + (0.7 * on).toFixed(3) + ')'; ctx.fillRect(wx, wy, ww, Math.max(1, 2.2 * S));
        } else {
          var gg = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
          gg.addColorStop(0, '#6d7fa4'); gg.addColorStop(1, '#2d3558');
          ctx.fillStyle = gg; ctx.fillRect(wx, wy, ww, wh);
        }
        ctx.fillStyle = 'rgba(30,15,30,.4)'; ctx.fillRect(wx - S, wy + wh + S * 0.8, ww + S * 2, Math.max(1, 1.6 * S)); // peitoril
      }
    }
    if (b === topBlock() && b.idx > 0 && yDraw === b.idx * BH) { // telhado do último andar: caixa d'água e antena com luz de aviso
      var tx = x0 + w * 0.22, ty = y1 - 7 * S;
      ctx.fillStyle = shade(b.col, -0.25); ctx.fillRect(tx, ty, 11 * S, 7 * S);
      ctx.fillStyle = shade(b.col, 0.1); ctx.fillRect(tx, ty, 11 * S, Math.max(1, 1.6 * S));
      var ax = x0 + w * 0.7;
      ctx.fillStyle = '#2a1f33'; ctx.fillRect(ax - 0.5 * S, y1 - 18 * S, Math.max(1, S), 18 * S);
      var blink = reduced || Math.sin(T * 3.2) > -0.2;
      ctx.fillStyle = blink ? '#ff6a4a' : '#7a2e2a'; ctx.beginPath(); ctx.arc(ax, y1 - 18 * S, Math.max(1.6, 2 * S), 0, TAU); ctx.fill();
    }
    if (b.shine > 0 && !reduced) { // brilho que varre o andar perfeito
      var k = 1 - b.shine, bx = x0 + (k * 1.6 - 0.3) * w;
      var sh = ctx.createLinearGradient(bx - w * 0.25, 0, bx + w * 0.25, 0);
      sh.addColorStop(0, 'rgba(255,240,200,0)'); sh.addColorStop(0.5, 'rgba(255,240,200,' + (0.5 * b.shine).toFixed(3) + ')'); sh.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y1, w, h); ctx.clip(); ctx.fillStyle = sh; ctx.fillRect(x0, y1, w, h); ctx.restore();
    } else if (b.shine > 0) { ctx.fillStyle = 'rgba(255,240,200,' + (0.25 * b.shine).toFixed(3) + ')'; ctx.fillRect(x0, y1, w, h); }
  }

  function drawLobby(b, x0, y1, w, h) { // térreo: porta em arco e toldo
    var dw = 22 * S, dx = x0 + w / 2 - dw / 2;
    ctx.fillStyle = '#2a1f33'; ctx.fillRect(dx, y1 + h * 0.32, dw, h * 0.68);
    ctx.beginPath(); ctx.arc(dx + dw / 2, y1 + h * 0.32, dw / 2, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,205,125,.85)'; ctx.fillRect(dx + 3 * S, y1 + h * 0.42, dw / 2 - 4 * S, h * 0.5); ctx.fillRect(dx + dw / 2 + S, y1 + h * 0.42, dw / 2 - 4 * S, h * 0.5);
    ctx.fillStyle = '#b84a24'; ctx.fillRect(dx - 6 * S, y1 + h * 0.2, dw + 12 * S, 4 * S);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(dx - 6 * S, y1 + h * 0.2 + 4 * S, dw + 12 * S, 1.5 * S);
    for (var i = 0; i < 2; i++) { // janelas laterais
      var wx = i ? x0 + w - 34 * S : x0 + 14 * S;
      ctx.fillStyle = 'rgba(36,26,50,.9)'; ctx.fillRect(wx, y1 + h * 0.3, 20 * S, h * 0.4);
      ctx.fillStyle = 'rgba(255,205,125,.7)'; ctx.fillRect(wx + S, y1 + h * 0.3 + S, 18 * S, h * 0.4 - 2 * S);
    }
  }

  function drawCrane() {
    var jy = Math.max(ch * 0.1, hudB);
    var xl = X(-26), xr = X(LW + 26), th = Math.max(5, 7 * S);
    // mastro (só quando a tela é larga o bastante para mostrar)
    if (cw / S > LW + 70) {
      var mx = X(LW + 20), mw = 12 * S;
      ctx.fillStyle = 'rgba(184,74,36,.92)'; ctx.fillRect(mx, jy, mw, ch - jy);
      ctx.strokeStyle = 'rgba(42,31,51,.65)'; ctx.lineWidth = Math.max(1, S * 1.2); ctx.beginPath();
      var off = (camY * S * 0.5) % (24 * S);
      for (var yy = jy - 24 * S + off; yy < ch; yy += 24 * S) { ctx.moveTo(mx, yy); ctx.lineTo(mx + mw, yy + 24 * S); ctx.moveTo(mx + mw, yy); ctx.lineTo(mx, yy + 24 * S); }
      ctx.stroke();
    }
    // lança
    ctx.fillStyle = '#b84a24'; ctx.fillRect(xl, jy, xr - xl, th);
    ctx.fillStyle = 'rgba(255,230,200,.5)'; ctx.fillRect(xl, jy, xr - xl, Math.max(1, th * 0.25));
    ctx.fillStyle = '#2a1f33'; ctx.fillRect(xl - 2 * S, jy - 2 * S, 5 * S, th + 4 * S); ctx.fillRect(xr - 3 * S, jy - 2 * S, 5 * S, th + 4 * S); // batentes
    return { y: jy + th };
  }

  function drawGuides(crane) { // linhas de prumo: as bordas do andar de baixo, até a lança + marcas de cota a cada 5 andares
    var t = topBlock(), yTop = Y(tower.length * BH);
    ctx.strokeStyle = 'rgba(255,240,220,.38)'; ctx.lineWidth = Math.max(1, S * 1); ctx.setLineDash([5 * S, 5 * S]);
    ctx.beginPath();
    ctx.moveTo(X(t.x), yTop); ctx.lineTo(X(t.x), crane.y);
    ctx.moveTo(X(t.x + t.w), yTop); ctx.lineTo(X(t.x + t.w), crane.y);
    ctx.stroke(); ctx.setLineDash([]);
    // cotas arquitetônicas a cada 5 andares na lateral direita do canteiro
    var rx = Math.min(cw - 14, X(LW + 8));
    if (rx > X(LW - 12)) {
      ctx.fillStyle = 'rgba(248,237,220,.45)';
      ctx.strokeStyle = 'rgba(248,237,220,.28)';
      ctx.lineWidth = 1;
      ctx.font = '600 ' + Math.max(11, Math.round(11 * S)) + 'px system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      var minF = Math.max(5, Math.floor(camY / BH / 5) * 5);
      for (var fl = minF; fl <= minF + 35; fl += 5) {
        var fy = Y(fl * BH);
        if (fy < crane.y + 14 || fy > ch - 12) { continue; }
        ctx.beginPath(); ctx.moveTo(rx - 8, fy); ctx.lineTo(rx, fy); ctx.stroke();
        ctx.fillText(fl + 'º', rx - 11, fy);
      }
    }
  }

  function drawCurrent(crane) {
    if (!cur) { return; }
    var x = curX(), y = tower.length * BH + HOVER;
    var cx = X(x + cur.w / 2), top = Y(y + BH);
    // carrinho e cabo
    ctx.fillStyle = '#2a1f33'; ctx.fillRect(cx - 7 * S, crane.y - 1, 14 * S, 6 * S);
    ctx.strokeStyle = '#2a1f33'; ctx.lineWidth = Math.max(1.5, S * 1.4);
    ctx.beginPath(); ctx.moveTo(cx, crane.y + 4 * S); ctx.lineTo(cx, top - 6 * S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 9 * S, top); ctx.lineTo(cx, top - 7 * S); ctx.lineTo(cx + 9 * S, top); ctx.stroke(); // gancho em V
    var tmp = { x: x, w: cur.w, idx: cur.idx, col: PAL[(cur.idx * 3 + 1) % PAL.length], wins: curWins(x, cur.w), shine: 0 };
    tmp.c1 = shade(tmp.col, 0.16); tmp.c2 = shade(tmp.col, -0.14); tmp.c3 = shade(tmp.col, 0.3);
    drawBlock(tmp, y);
  }
  var curWinCache = null;
  function curWins(x, w) { // janelas do andar pendurado: escuras (ainda em obra)
    var n = Math.max(0, Math.floor((w - 10) / 14)), x0 = (w - (n * 14 - 6)) / 2, out = [];
    for (var i = 0; i < n; i++) { out.push({ dx: x0 + i * 14, on: 1e9, lit: false }); }
    return out;
  }

  function drawFalling() {
    for (var i = 0; i < falling.length; i++) {
      var f = falling[i], w = f.w * S, h = BH * S, cx = X(f.x + f.w / 2), cy = Y(f.y + BH / 2);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(f.rot);
      ctx.globalAlpha = clamp(f.life / 0.6, 0, 1);
      var g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, shade(f.col, 0.16)); g.addColorStop(1, shade(f.col, -0.14));
      ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = shade(f.col, 0.3); ctx.fillRect(-w / 2, -h / 2, w, Math.max(2, 3.4 * S));
      ctx.fillStyle = 'rgba(36,26,50,.85)';
      for (var k = 0; k < Math.floor((f.w - 10) / 14); k++) { ctx.fillRect(-w / 2 + (5 + k * 14) * S, -h / 2 + 9 * S, 8 * S, 9.5 * S); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawFx() {
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1); ctx.fillStyle = q.c;
      ctx.fillRect(X(q.x), Y(q.y), q.s * S, q.s * S);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (var f = 0; f < floats.length; f++) {
      var fl = floats[f], k = fl.t / 1.2, size = Math.max(15, 20 * Math.min(S, 1.5));
      ctx.globalAlpha = 1 - k * k; ctx.font = '700 ' + size + 'px ' + getComputedStyle(root).getPropertyValue('--display');
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(34,24,44,.85)';
      var fy = Y(fl.y) - (reduced ? 0 : k * 40);
      ctx.strokeText(fl.text, X(fl.x), fy); ctx.fillStyle = fl.c; ctx.fillText(fl.text, X(fl.x), fy);
    }
    ctx.globalAlpha = 1;
  }

  var displayFont = '';
  function banner() {
    if (bannerT <= 0 || state === 'over') { return; }
    var al = clamp(Math.min(bannerT / 0.3, (2 - bannerT) / 0.25), 0, 1), size = clamp(Math.min(cw * 0.1, ch * 0.08), 24, 54);
    ctx.globalAlpha = al; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 ' + size + 'px ' + displayFont; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(34,24,44,.85)'; ctx.strokeText(bannerText, cw / 2, ch * 0.3); ctx.fillStyle = '#ffd98a'; ctx.fillText(bannerText, cw / 2, ch * 0.3);
    ctx.globalAlpha = 1;
  }

  function render() {
    if (!ctx || cw < 2) { return; }
    if (!displayFont) { displayFont = getComputedStyle(root).getPropertyValue('--display') || 'Georgia, serif'; }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    var sh = reduced ? 0 : trauma * trauma, sx = sh * 7 * Math.sin(T * 61), sy = sh * 5 * Math.sin(T * 47);
    ctx.save(); ctx.translate(sx, sy);
    drawSky();
    var p = clamp(camY / (BH * 50), 0, 1);
    drawSkyline(0, 0.55, rgb(mix(hex('#7a514c'), hex('#292a46'), p)), 'rgba(255,196,134,.35)', 'rgba(255,214,148,.58)', 0);
    drawSkyline(1, 0.8, rgb(mix(hex('#4e3438'), hex('#1a1d32'), p)), 'rgba(244,168,110,.32)', 'rgba(255,204,132,.78)', 0);
    drawGround();
    var crane = drawCrane();
    if (cur && (state === 'running' || state === 'countdown' || state === 'paused')) { drawGuides(crane); }
    // andares: o que está caindo até a torre desce com a queda curta
    for (var i = 0; i < tower.length; i++) {
      var b = tower[i], fall = b.landAt > 0 ? clamp((b.landAt - T) / DROP_T, 0, 1) : 0;
      drawBlock(b, b.idx * BH + fall * HOVER);
    }
    drawCurrent(crane);
    drawFalling();
    drawFx();
    ctx.restore();
    // vinheta suave
    var vg = ctx.createRadialGradient(cw / 2, ch * 0.5, Math.min(cw, ch) * 0.45, cw / 2, ch * 0.5, Math.max(cw, ch) * 0.8);
    vg.addColorStop(0, 'rgba(20,10,30,0)'); vg.addColorStop(1, 'rgba(20,10,30,.28)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
    banner();
    if (state === 'countdown') {
      ctx.fillStyle = 'rgba(34,24,44,.45)'; ctx.fillRect(0, 0, cw, ch);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd98a'; ctx.font = '700 ' + clamp(Math.min(cw, ch) * 0.3, 60, 130) + 'px ' + displayFont;
      ctx.fillText(String(Math.max(1, Math.ceil(countdownT / 0.8))), cw / 2, ch * 0.45);
    }
  }

  /* ========== painel ========== */
  var hudCache = {};
  function setText(el, key, val) { if (hudCache[key] !== val) { hudCache[key] = val; el.textContent = val; } }
  function updateHud() {
    setText(elFloors, 'f', String(floors));
    setText(elScore, 's', fmt(score));
    setText(elBest, 'b', fmt(Math.max(best, score)));
    setText(elSeq, 'q', String(streak));
    var showSeq = streak >= 2;
    if (elSeqChip.hidden === showSeq) { elSeqChip.hidden = !showSeq; measureHud(); }
  }

  /* ========== telas e estados ========== */
  function hideAll() { ovStart.hidden = true; ovPause.hidden = true; ovOver.hidden = true; stage.classList.remove('has-overlay'); }
  function measureOpts() { // as opções ficam por cima da tela: o conteúdo da tela reserva o espaço delas
    var h = $('opts').getBoundingClientRect().height;
    if (h > 0) { stage.style.setProperty('--opts-h', Math.ceil(h) + 'px'); }
  }
  function showOverlay(el, focusEl) {
    hideAll(); el.hidden = false; stage.classList.add('has-overlay'); measureOpts();
    if (focusEl) { window.setTimeout(function () { focusEl.focus({ preventScroll: true }); }, 0); }
  }
  function setPauseButton() {
    var paused = state === 'paused';
    btnPause.classList.toggle('is-paused', paused);
    btnPause.setAttribute('aria-label', paused ? 'Continuar' : 'Pausar');
    btnPause.disabled = !(state === 'running' || state === 'paused' || state === 'countdown');
  }
  function blurActive() { var a = document.activeElement; if (a && a !== document.body && a.blur) { a.blur(); } }

  function startGame() {
    unlockAudio();
    resetRun();
    hideAll();
    if (touchMode) { setApp(true); }
    state = 'running'; stage.classList.add('is-playing');
    elHint.classList.remove('is-off');
    setPauseButton(); blurActive();
    announce('Obra começou. Toque na tela, clique ou aperte Espaço para soltar o andar.');
  }
  function pauseGame(why) {
    if (state !== 'running' && state !== 'countdown') { return; }
    state = 'paused'; pauseReason = why || ''; stage.classList.remove('is-playing');
    var msgs = { hidden: 'A obra pausou porque você saiu da aba.', blur: 'A obra pausou porque a janela perdeu o foco.', fs: 'A obra pausou porque a tela cheia fechou.', option: 'A obra pausou para você mudar a opção.', hold: '' };
    elPauseWhy.textContent = msgs[pauseReason] || ''; elPauseWhy.hidden = !msgs[pauseReason];
    elPauseInfo.textContent = floors + ' andares · ' + fmt(score) + ' pontos';
    showOverlay(ovPause, btnResume); setPauseButton();
  }
  function resumeGame() {
    if (state !== 'paused') { return; }
    unlockAudio(); hideAll(); state = 'countdown'; countdownT = 2.4; setPauseButton(); blurActive();
  }
  function togglePause() { if (state === 'running' || state === 'countdown') { pauseGame('hold'); } else if (state === 'paused') { resumeGame(); } }

  function endGame() {
    state = 'over';
    newRecord = score > best;
    if (newRecord) { best = score; store(K_BEST, String(best)); }
    $('fim-andares').textContent = String(floors);
    $('fim-pontos').textContent = fmt(score);
    $('fim-perfeitos').textContent = String(perfects);
    $('fim-seq').textContent = String(bestStreak);
    var motivoEl = $('fim-motivo');
    if (motivoEl) {
      motivoEl.textContent = overReason || 'O andar não encostou na torre e caiu inteiro.';
      motivoEl.hidden = false;
    }
    var rec = $('fim-recorde');
    rec.textContent = newRecord ? 'Recorde salvo: ' + fmt(best) + ' pontos' : 'Seu recorde: ' + fmt(best) + ' pontos';
    rec.classList.toggle('is-new', newRecord);
    $('ov-fim-t').textContent = newRecord ? 'Obra recorde!' : 'A torre parou';
    sfx('over');
    showOverlay(ovOver, btnAgain); setPauseButton(); updateHud(true);
    announce('Fim da obra. ' + floors + ' andares, ' + fmt(score) + ' pontos.' + (newRecord ? ' Novo recorde.' : ''));
    if (fsActive()) { /* na tela cheia o jogador vê o resultado sem sair dela */ }
  }

  /* ========== entrada ========== */
  var touchMode = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  if (touchMode) { root.classList.add('touch'); }
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function setApp(on) {
    root.classList.toggle('app', !!on);
    if (themeMeta) { themeMeta.setAttribute('content', on ? '#2a1f33' : '#f4eadc'); }
    window.setTimeout(resize, 0);
  }
  function noteTouch(e) { if (e && e.pointerType === 'touch' && !touchMode) { touchMode = true; root.classList.add('touch'); } }
  canvas.addEventListener('pointerdown', function (e) {
    noteTouch(e); unlockAudio();
    if (state === 'running') { e.preventDefault(); drop(); }
  });
  document.addEventListener('pointerdown', noteTouch, { capture: true, passive: true });

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) { return; }
    var k = e.key;
    if (k === ' ' || k === 'Spacebar' || k === 'ArrowDown' || k === 'Enter') {
      if (state === 'running') { e.preventDefault(); if (!e.repeat) { drop(); } }
      return;
    }
    if (k === 'p' || k === 'P' || k === 'Escape') { if (state === 'running' || state === 'countdown' || state === 'paused') { e.preventDefault(); togglePause(); } return; }
    if (k === 'f' || k === 'F') { toggleFs(); return; }
    if (k === 'm' || k === 'M') { toggleSound(); }
  });
  document.addEventListener('keyup', function (e) { if (state === 'running' && (e.key === ' ' || e.key === 'Spacebar')) { e.preventDefault(); } });

  btnStart.addEventListener('click', startGame);
  btnAgain.addEventListener('click', startGame);
  btnResume.addEventListener('click', resumeGame);
  btnPause.addEventListener('click', function () { togglePause(); });

  /* ========== tela cheia ========== */
  function fsActive() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  var fsSupported = !!(stage.requestFullscreen || stage.webkitRequestFullscreen);
  function toggleFs() {
    if (!fsSupported) { return; }
    var p;
    try {
      if (fsActive()) { p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
      else { p = (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage); }
      if (p && p.catch) { p.catch(noop); }
    } catch (e) { /* o navegador recusou */ }
  }
  function onFsChange() {
    var on = fsActive();
    btnFs.setAttribute('aria-pressed', on ? 'true' : 'false');
    btnFs.setAttribute('aria-label', on ? 'Sair da tela cheia' : 'Tela cheia');
    if (!on && (state === 'running' || state === 'countdown')) { pauseGame('fs'); }
    window.setTimeout(resize, 60);
  }
  if (fsSupported) { btnFs.hidden = false; btnFs.addEventListener('click', toggleFs); }
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);

  /* ========== opções ========== */
  function syncOptions() {
    optCalm.setAttribute('aria-pressed', calm ? 'true' : 'false'); optCalm.textContent = 'Modo calmo: ' + (calm ? 'ligado' : 'desligado');
    optSound.setAttribute('aria-pressed', sound ? 'true' : 'false'); optSound.textContent = 'Som: ' + (sound ? 'ligado' : 'desligado');
    optFx.setAttribute('aria-pressed', reduced ? 'true' : 'false'); optFx.textContent = 'Efeitos reduzidos: ' + (reduced ? 'ligados' : 'desligados');
    btnMute.setAttribute('aria-pressed', sound ? 'false' : 'true'); btnMute.setAttribute('aria-label', sound ? 'Silenciar o som' : 'Ligar o som');
    var rec = $('inicio-recorde');
    if (best > 0) { rec.hidden = false; rec.textContent = 'Seu recorde: ' + fmt(best) + ' pontos'; } else { rec.hidden = true; }
  }
  function toggleSound() { sound = !sound; store(K_SOUND, sound ? '1' : '0'); syncOptions(); if (sound) { unlockAudio(); } announce(sound ? 'Som ligado.' : 'Som desligado.'); }
  optSound.addEventListener('click', toggleSound);
  btnMute.addEventListener('click', toggleSound);
  optCalm.addEventListener('click', function () {
    calm = !calm; store(K_CALM, calm ? '1' : '0'); syncOptions();
    announce('Modo calmo ' + (calm ? 'ligado: guindaste mais lento e perfeito mais fácil.' : 'desligado.') + ' Vale a partir da próxima obra.');
  });
  optFx.addEventListener('click', function () {
    reduced = !reduced; fxStored = reduced ? '1' : '0'; store(K_FX, fxStored); syncOptions();
    if (reduced) { trauma = 0; }
    announce('Efeitos reduzidos ' + (reduced ? 'ligados.' : 'desligados.'));
  });
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) { document.addEventListener(ev, unlockAudio, { capture: true, passive: true }); });

  /* ========== pausa automática ========== */
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pauseGame('hidden'); } });
  window.addEventListener('blur', function () { pauseGame('blur'); });
  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener('change', function () { osReduced = motionQuery.matches; if (fxStored === null) { reduced = osReduced; syncOptions(); } });
  }
  if ('ResizeObserver' in window) { new ResizeObserver(resize).observe(stage); } else { window.addEventListener('resize', resize); }

  /* ========== laço principal ========== */
  var lastTs = 0;
  function frame(ts) {
    window.requestAnimationFrame(frame);
    if (manualClock) { return; }
    var dt = lastTs ? (ts - lastTs) / 1000 : 0.016;
    lastTs = ts;
    if (dt > 0.05) { dt = 0.05; }
    update(dt); render();
  }

  /* ========== ganchos de teste ========== */
  window.render_game_to_text = function () {
    var t = topBlock(), m = mode();
    return JSON.stringify({
      coords: 'mundo: x de 0 a ' + LW + ' (canteiro), y cresce para cima; andar = ' + BH,
      mode: state, floors: floors, score: score, best: best, perfects: perfects, streak: streak, bestStreak: bestStreak,
      speed: Math.round(speedFor(floors)), tolerance: m.tol, calm: calm, reduced: reduced, sound: sound,
      top: t ? { x: +t.x.toFixed(2), w: +t.w.toFixed(2) } : null,
      block: cur ? { x: +curX().toFixed(2), w: +cur.w.toFixed(2), phase: +(cur.ph - Math.floor(cur.ph)).toFixed(3) } : null,
      falling: falling.length, camY: +camY.toFixed(1),
      view: { w: Math.round(cw), h: Math.round(ch), scale: +S.toFixed(3), visH: Math.round(LHvis), app: root.classList.contains('app'), touch: touchMode, fullscreen: fsActive() },
      wins: { total: tower.reduce(function (a, b) { return a + b.wins.length; }, 0), lit: tower.reduce(function (a, b) { return a + b.wins.filter(function (w) { return w.lit && T >= w.on; }).length; }, 0) },
      t: +T.toFixed(2)
    });
  };
  window.advanceTime = function (ms) {
    var n = Math.max(1, Math.round(ms / (1000 / 60)));
    for (var i = 0; i < n; i++) { update(1 / 60); }
    render(); updateHud(false);
  };

  // teste: põe o andar pendurado numa posição exata (x do canto esquerdo) para soltar com precisão
  window.__torre = {
    setX: function (x) { if (cur) { cur.ph = clamp(x / Math.max(1, LW - cur.w), 0, 1) / 2; } },
    toClient: function (x, y) { var r = canvas.getBoundingClientRect(); return { x: r.left + X(x), y: r.top + Y(y) }; }
  };

  /* ========== início ========== */
  if (osReduced) { $('aviso-reduzir').hidden = false; }
  stage.classList.add('has-overlay');
  syncOptions();
  measureOpts();
  setPauseButton();
  resize();
  resetRun();
  render();
  window.requestAnimationFrame(frame);
}());
