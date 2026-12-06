/* Corrida Neon — pista pseudo-3D em canvas, JavaScript puro, sem biblioteca. */
(function () {
  'use strict';

  /* ========== utilidades ========== */
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var fmt = function (n) { return Math.floor(n).toLocaleString('pt-BR'); };

  function store(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) { /* modo privado ou bloqueado: o jogo funciona sem salvar */ }
    return null;
  }

  var K_BEST = 'corrida-neon:recorde';
  var K_CALM = 'corrida-neon:calmo';
  var K_SOUND = 'corrida-neon:som';

  /* ========== elementos ========== */
  var canvas = $('tela');
  var ctx = canvas.getContext('2d');
  var stage = $('palco');
  var elScore = $('pontos'), elBest = $('recorde'), elSpeed = $('velocidade');
  var elLevel = $('nivel'), elNitro = $('nitro');
  var ovStart = $('ov-inicio'), ovPause = $('ov-pausa'), ovOver = $('ov-fim');
  var btnStart = $('btn-iniciar'), btnResume = $('btn-continuar'), btnAgain = $('btn-reiniciar');
  var btnLeft = $('btn-esq'), btnRight = $('btn-dir');
  var btnNitro = $('btn-nitro');
  var btnPause = $('btn-pausa'), btnPauseTxt = $('btn-pausa-txt');
  var optCalm = $('opt-calmo'), optSound = $('opt-som');
  var elAnnounce = $('anuncio');

  /* ========== preferências ========== */
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(motionQuery && motionQuery.matches);

  var best = parseInt(store(K_BEST), 10) || 0;
  var calmStored = store(K_CALM);
  var calm = calmStored === null ? reduced : calmStored === '1';
  var sound = store(K_SOUND) !== '0'; /* ligado por padrão; só desliga se o jogador desligou */

  /* ========== constantes do jogo ========== */
  var LANES = 3;
  var D_FAR = 20;       // distância em que as barreiras nascem (horizonte)
  var PLAYER_D = 1.25;  // profundidade do carro (1 = borda inferior da tela)
  var COLORS = {
    mint: '#3dffd4', coral: '#ff3d7f', amber: '#ffc933',
    road: '#0a1222', road2: '#0e1a31', grid: '61,255,212'
  };

  var MODES = {
    normal: { vMin: 5.5, vMax: 12, rate: 0.075, gapMax: 1.15, gapMin: 0.66 },
    calm:   { vMin: 4.4, vMax: 8.5, rate: 0.045, gapMax: 1.35, gapMin: 0.9 }
  };

  /* ========== estado ========== */
  var state = 'ready'; // ready | running | paused | crashing | over
  var W = 0, H = 0, DPR = 1, HY = 0;
  var t = 0, dist = 0, score = 0, v = 0, spawnTimer = 0;
  var px = 1, targetLane = 1;
  var objs = [], parts = [];
  var prevFree = 1;
  var shake = 0, flash = 0, crashTimer = 0;
  var lastMilestone = 0, hudTimer = 0, lastFrame = 0;
  var level = 1, combo = 0, comboTimer = 0, nitro = 50, nitroOn = false, nearMisses = 0;
  var bg = null, skyline = [];

  /* ========== áudio (opcional, desligado por padrão) ========== */
  var actx = null;
  function audio() {
    if (!actx) {
      try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
    }
    if (actx && actx.state === 'suspended') { actx.resume(); }
    return actx;
  }
  function beep(f1, f2, dur, type, vol) {
    if (!sound) return;
    var a = audio();
    if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), now = a.currentTime;
    o.type = type || 'square';
    o.frequency.setValueAtTime(f1, now);
    o.frequency.exponentialRampToValueAtTime(Math.max(f2, 1), now + dur);
    g.gain.setValueAtTime(vol || 0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  }

  var engineOsc = null, engineGain = null;
  function engineStart() {
    if (!sound || engineOsc) return;
    var a = audio(); if (!a) return;
    engineOsc = a.createOscillator(); engineGain = a.createGain();
    engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 70;
    engineGain.gain.value = 0.035;
    engineOsc.connect(engineGain); engineGain.connect(a.destination);
    engineOsc.start();
  }
  function engineStop() {
    if (engineOsc) { try { engineOsc.stop(); } catch (e) {} engineOsc = null; engineGain = null; }
  }
  function engineUpdate() {
    if (engineOsc) { engineOsc.frequency.value = 55 + v * 9 + (nitroOn ? 45 : 0); }
  }

  /* ========== avisos para leitor de tela ========== */
  function announce(msg) {
    elAnnounce.textContent = '';
    window.setTimeout(function () { elAnnounce.textContent = msg; }, 30);
  }

  /* ========== tamanho e fundo ========== */
  function resize() {
    var r = stage.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    HY = Math.round(H * (W < H ? 0.33 : 0.38));
    buildBackground();
    if (state !== 'running' && state !== 'crashing') { draw(); }
  }

  function seeded(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function buildBackground() {
    var c = document.createElement('canvas');
    c.width = Math.round(W * DPR); c.height = Math.round(HY * DPR);
    var g = c.getContext('2d');
    g.scale(DPR, DPR);

    var sky = g.createLinearGradient(0, 0, 0, HY);
    sky.addColorStop(0, '#02040b');
    sky.addColorStop(0.55, '#0a2142');
    sky.addColorStop(1, '#1b3d6b');
    g.fillStyle = sky; g.fillRect(0, 0, W, HY);

    // estrelas fixas
    g.fillStyle = 'rgba(233,242,255,.8)';
    for (var s = 0; s < 46; s++) {
      g.fillRect(seeded(s) * W, seeded(s + 90) * HY * 0.62, 1.4, 1.4);
    }

    // sol listrado
    var R = Math.min(W * 0.26, HY * 0.78);
    var cx = W / 2, cy = HY - R * 0.12;
    var sun = g.createLinearGradient(0, cy - R, 0, cy + R);
    sun.addColorStop(0, COLORS.amber);
    sun.addColorStop(1, COLORS.coral);
    g.save();
    g.beginPath(); g.rect(0, 0, W, HY); g.clip();
    g.shadowColor = 'rgba(255,61,127,.55)'; g.shadowBlur = R * 0.5 * DPR;
    g.fillStyle = sun;
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#1b3d6b';
    for (var i = 0; i < 6; i++) {
      var yy = cy + R * (0.02 + i * 0.16);
      g.fillRect(cx - R, yy, R * 2, R * (0.015 + i * 0.012));
    }
    g.restore();

    // horizonte de prédios
    skyline = [];
    var x = -10, n = 0;
    while (x < W + 10) {
      var bw = 14 + seeded(n + 5) * 34;
      var bh = HY * (0.1 + seeded(n + 40) * 0.26);
      skyline.push({ x: x, w: bw, h: bh, k: n });
      x += bw + 2 + seeded(n + 70) * 6; n++;
    }
    g.fillStyle = '#050b19';
    skyline.forEach(function (b) { g.fillRect(b.x, HY - b.h, b.w, b.h + 1); });
    g.fillStyle = 'rgba(255,201,51,.75)';
    skyline.forEach(function (b) {
      for (var wy = HY - b.h + 5; wy < HY - 4; wy += 9) {
        for (var wx = b.x + 3; wx < b.x + b.w - 4; wx += 7) {
          if (seeded(b.k * 31 + wx + wy) > 0.86) { g.fillRect(wx, wy, 2.4, 3.2); }
        }
      }
    });
    bg = c;
  }

  /* ========== projeção ========== */
  function roadHalf() { return W * 0.56; }
  function laneW() { return roadHalf() * 2 / LANES; }
  function proj(d) { return 1 / d; }
  function yAt(d) { return HY + (H - HY) * proj(d); }
  function xAt(lane, d) { return W / 2 + (lane - 1) * laneW() * proj(d); }

  /* ========== lógica ========== */
  function mode() { return calm ? MODES.calm : MODES.normal; }

  function resetGame() {
    t = 0; dist = 0; score = 0; spawnTimer = 0.6;
    px = 1; targetLane = 1; objs = []; parts = [];
    prevFree = 1; shake = 0; flash = 0; crashTimer = 0; lastMilestone = 0;
    level = 1; combo = 0; comboTimer = 0; nitro = 50; nitroOn = false; nearMisses = 0;
    v = mode().vMin;
    updateHud(true);
  }

  function spawnRow() {
    var m = mode();
    var level = clamp((v - m.vMin) / (m.vMax - m.vMin), 0, 1);
    var blocked = (level > 0.3 && Math.random() < 0.28 + level * 0.3) ? 2 : 1;

    // a faixa livre fica a no máximo 1 faixa da anterior: sempre dá tempo de chegar nela
    var options = [];
    for (var i = 0; i < LANES; i++) { if (Math.abs(i - prevFree) <= 1) options.push(i); }
    var free = options[Math.floor(Math.random() * options.length)];
    prevFree = free;

    var others = [];
    for (var j = 0; j < LANES; j++) { if (j !== free) others.push(j); }
    // com 2 barreiras, as duas faixas fora da livre; com 1, sorteia uma delas
    var toBlock = blocked === 2 ? others : [others[Math.floor(Math.random() * others.length)]];
    toBlock.forEach(function (l) { var isCar = Math.random() < 0.35; objs.push({ type: isCar ? 'car' : 'bar', lane: l, d: D_FAR, speed: isCar ? 2.2 + Math.random() * 1.2 : 0, passed: false }); });

    // losango numa faixa sem barreira
    if (Math.random() < 0.38) {
      var open = [];
      for (var k = 0; k < LANES; k++) { if (toBlock.indexOf(k) === -1) open.push(k); }
      objs.push({ type: 'gem', lane: open[Math.floor(Math.random() * open.length)], d: D_FAR + 0.8, got: false });
    }
  }

  function burst(x, y, color, n, power) {
    if (reduced) { n = Math.min(n, 6); }
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = (0.4 + Math.random()) * power;
      parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - power * 0.3, life: 0.6 + Math.random() * 0.4, max: 1, c: color, sz: 2 + Math.random() * 4 });
    }
  }

  function update(dt) {
    var m = mode();

    if (state === 'running') {
      t += dt;
      var newLevel = 1 + Math.floor(score / 1500);
      if (newLevel > level) { level = newLevel; announce('Nível ' + level + '. A pista ficou mais rápida.'); beep(659, 988, 0.16, 'square', 0.18); }
      if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) { combo = 0; } }
      var boosting = nitroOn && nitro > 0;
      if (boosting) { nitro = Math.max(0, nitro - dt * 34); }
      v = Math.min(m.vMax + Math.min(2, (level - 1) * 0.4), m.vMin + t * m.rate) * (boosting ? 1.45 : 1);
      dist += v * dt;
      score += v * dt * 10 * (boosting ? 2 : 1);
      engineUpdate();
      if (boosting && !reduced) { burst(xAt(px, PLAYER_D), yAt(PLAYER_D), COLORS.coral, 2, 90); }

      px += (targetLane - px) * Math.min(1, dt * 16);

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnRow();
        var level = clamp((v - m.vMin) / (m.vMax - m.vMin), 0, 1);
        spawnTimer = lerp(m.gapMax, m.gapMin, level);
      }

      for (var i = objs.length - 1; i >= 0; i--) {
        var o = objs[i];
        o.d -= (v - (o.speed || 0)) * dt;
        if (!o.passed && o.d < PLAYER_D && (o.type === 'bar' || o.type === 'car')) {
          o.passed = true;
          var laneDiff = Math.abs(o.lane - px);
          if (laneDiff >= 0.62 && laneDiff < 1.25) { nearMisses++; score += 25; beep(1175, 1568, 0.08, 'triangle', 0.12); }
        }
        if (o.d > PLAYER_D - 0.5 && o.d < PLAYER_D + 0.2 && Math.abs(o.lane - px) < 0.62) {
          if (o.type === 'bar' || o.type === 'car') { crash(); break; }
          if (o.type === 'gem' && !o.got) {
            o.got = true; combo = Math.min(5, combo + 1); comboTimer = 6; score += 50 * combo; nitro = Math.min(100, nitro + 25);
            burst(xAt(px, PLAYER_D), yAt(PLAYER_D) - laneW() * proj(PLAYER_D) * 0.3, COLORS.amber, 14, 160);
            beep(880, 1480, 0.16, 'square', 0.18);
          }
        }
        if (o.d < 0.55 || o.got && o.d < PLAYER_D - 0.4) { objs.splice(i, 1); }
      }

      var ms = Math.floor(score / 1000);
      if (ms > lastMilestone) { lastMilestone = ms; announce(fmt(ms * 1000) + ' pontos'); }
    } else if (state === 'crashing') {
      crashTimer -= dt;
      v *= Math.max(0, 1 - dt * 3.2);
      dist += v * dt;
      for (var j = objs.length - 1; j >= 0; j--) {
        objs[j].d -= v * dt;
        if (objs[j].d < 0.55) { objs.splice(j, 1); }
      }
      if (crashTimer <= 0) { endGame(); }
    } else if (state === 'ready' && !reduced) {
      dist += 2.2 * dt; // pista andando devagar atrás da tela inicial
    }

    // partículas e efeitos
    for (var p = parts.length - 1; p >= 0; p--) {
      var q = parts[p];
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt;
      if (q.life <= 0) { parts.splice(p, 1); }
    }
    shake = Math.max(0, shake - dt * 2.4);
    flash = Math.max(0, flash - dt * 3.2);
  }

  function crash() {
    engineStop();
    state = 'crashing';
    crashTimer = 0.85;
    var x = xAt(px, PLAYER_D), y = yAt(PLAYER_D);
    burst(x, y - 20, COLORS.coral, 36, 260);
    burst(x, y - 20, COLORS.mint, 18, 200);
    if (!reduced) { shake = 1; flash = 0.9; }
    beep(220, 40, 0.6, 'sawtooth', 0.28);
  }

  function endGame() {
    state = 'over';
    var final = Math.floor(score);
    var isNew = final > best;
    if (isNew) { best = final; store(K_BEST, String(best)); }
    updateHud(true);
    $('fim-pontos').textContent = fmt(final);
    var rec = $('fim-recorde');
    rec.textContent = isNew ? 'Novo recorde!' : 'Seu recorde: ' + fmt(best) + ' pontos';
    rec.className = 'overlay__record' + (isNew ? ' is-new' : '');
    showOverlay(ovOver, btnAgain);
    setPauseButton(false);
    announce('Fim da corrida. Você fez ' + fmt(final) + ' pontos. ' + (isNew ? 'Novo recorde!' : 'Seu recorde é ' + fmt(best) + '.'));
  }

  /* ========== controle de estado / telas ========== */
  function hideAll() { ovStart.hidden = true; ovPause.hidden = true; ovOver.hidden = true; }
  function showOverlay(el, focusEl) {
    hideAll(); el.hidden = false;
    if (focusEl) { window.setTimeout(function () { focusEl.focus({ preventScroll: true }); }, 0); }
  }
  function setPauseButton(running) {
    btnPauseTxt.textContent = state === 'paused' ? 'Continuar' : 'Pausar';
    btnPause.disabled = !running && state !== 'paused';
  }

  function startGame() {
    resetGame();
    state = 'running';
    hideAll();
    if (document.activeElement && document.activeElement !== document.body) { document.activeElement.blur(); }
    setPauseButton(true);
    announce('Corrida começou. Setas ou A e D trocam de faixa.');
    if (sound) { audio(); beep(523, 784, 0.14, 'square', 0.18); engineStart(); }
  }
  function pauseGame() {
    if (state !== 'running') return;
    engineStop();
    state = 'paused';
    showOverlay(ovPause, btnResume);
    setPauseButton(true);
    draw();
    announce('Jogo pausado.');
  }
  function resumeGame() {
    if (state !== 'paused') return;
    state = 'running';
    hideAll();
    if (document.activeElement && document.activeElement !== document.body) { document.activeElement.blur(); }
    setPauseButton(true);
    lastFrame = 0;
    announce('Jogo retomado.');
    engineStart();
  }
  function togglePause() { if (state === 'running') { pauseGame(); } else if (state === 'paused') { resumeGame(); } }

  function moveLane(dir) {
    if (state !== 'running') return;
    var n = clamp(targetLane + dir, 0, LANES - 1);
    if (n !== targetLane) { targetLane = n; beep(300, 380, 0.07, 'triangle', 0.14); }
  }

  /* ========== HUD ========== */
  function updateHud(force) {
    if (!force) { hudTimer -= 1; if (hudTimer > 0) return; }
    hudTimer = 6;
    elScore.textContent = fmt(score);
    elBest.textContent = fmt(best);
    elSpeed.textContent = String(Math.round(v * 22));
    if (elLevel) { elLevel.textContent = String(level); }
    if (elNitro) { elNitro.textContent = Math.round(nitro) + '%'; }
  }

  /* ========== desenho ========== */
  function glow(color, blur) { ctx.shadowColor = color; ctx.shadowBlur = blur * DPR; }
  function noGlow() { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var sx = shake > 0 ? (Math.random() - 0.5) * 14 * shake : 0;
    var sy = shake > 0 ? (Math.random() - 0.5) * 10 * shake : 0;
    ctx.save();
    ctx.translate(sx, sy);

    // céu, sol e prédios (pré-renderizados), levemente deslocados pela direção
    if (bg) { ctx.drawImage(bg, -10 + (1 - px) * 8, 0, W + 20, HY); }

    // chão
    var gr = ctx.createLinearGradient(0, HY, 0, H);
    gr.addColorStop(0, '#07111f'); gr.addColorStop(1, '#030710');
    ctx.fillStyle = gr; ctx.fillRect(-20, HY, W + 40, H - HY + 20);

    drawGrid();
    drawRoad();

    // objetos do mais longe ao mais perto
    var list = objs.slice().sort(function (a, b) { return b.d - a.d; });
    for (var i = 0; i < list.length; i++) { drawObj(list[i]); }

    drawPlayer();
    drawParts();
    ctx.restore();

    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (flash * 0.35) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  function drawGrid() {
    // linhas horizontais do chão, correndo com a pista
    var off = dist % 1.6;
    ctx.lineWidth = 1.5;
    for (var n = 0; n < 24; n++) {
      var d = 1 + n * 1.6 - off;
      if (d < 1 || d > D_FAR) continue;
      var y = yAt(d);
      var a = 0.5 * (1 - (d - 1) / D_FAR);
      ctx.strokeStyle = 'rgba(' + COLORS.grid + ',' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // linhas que fogem para o ponto de fuga
    ctx.strokeStyle = 'rgba(' + COLORS.grid + ',.28)';
    for (var k = -9; k <= 9; k++) {
      ctx.beginPath(); ctx.moveTo(W / 2 + k * laneW() * proj(D_FAR), HY); ctx.lineTo(W / 2 + k * laneW(), H); ctx.stroke();
    }
  }

  function quad(x1, y1, x2, y2, x3, y3, x4, y4) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath();
  }

  function drawRoad() {
    var lw = laneW(), cx = W / 2;
    var nearHalf = lw * 1.5, farHalf = lw * 1.5 * proj(D_FAR);
    var g = ctx.createLinearGradient(0, HY, 0, H);
    g.addColorStop(0, COLORS.road); g.addColorStop(1, COLORS.road2);
    ctx.fillStyle = g;
    quad(cx - farHalf, HY, cx + farHalf, HY, cx + nearHalf, H, cx - nearHalf, H);
    ctx.fill();

    // bordas neon
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.mint;
    glow(COLORS.mint, 12);
    ctx.beginPath(); ctx.moveTo(cx - farHalf, HY); ctx.lineTo(cx - nearHalf, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + farHalf, HY); ctx.lineTo(cx + nearHalf, H); ctx.stroke();
    noGlow();

    // faixas tracejadas que correm
    var off = dist % 2;
    ctx.fillStyle = 'rgba(233,242,255,.85)';
    for (var s = 0; s < 14; s++) {
      var d1 = 1 + s * 2 - off, d2 = d1 + 0.9;
      if (d2 < 1 || d1 > D_FAR) continue;
      d1 = Math.max(d1, 1);
      [-0.5, 0.5].forEach(function (b) {
        var w1 = 0.035 * lw * proj(d1), w2 = 0.035 * lw * proj(d2);
        var x1 = cx + b * lw * proj(d1), x2 = cx + b * lw * proj(d2);
        quad(x1 - w1, yAt(d1), x1 + w1, yAt(d1), x2 + w2, yAt(d2), x2 - w2, yAt(d2));
        ctx.fill();
      });
    }
  }

  function drawObj(o) {
    if (o.d < 0.55) { return; }
    var p = proj(o.d), s = laneW() * p;
    var cx = xAt(o.lane, o.d), y = yAt(o.d);
    if (o.d > D_FAR - 1) { ctx.globalAlpha = clamp((D_FAR - o.d) , 0, 1); }

    if (o.type === 'bar') {
      var w = s * 0.78, h = s * 0.5;
      glow(COLORS.coral, 14);
      ctx.fillStyle = '#2b0b1c';
      ctx.fillRect(cx - w / 2, y - h, w, h);
      noGlow();
      ctx.save();
      ctx.beginPath(); ctx.rect(cx - w / 2, y - h, w, h); ctx.clip();
      ctx.strokeStyle = COLORS.coral; ctx.lineWidth = Math.max(2, s * 0.09);
      for (var x = -h; x < w + h; x += s * 0.2) {
        ctx.beginPath(); ctx.moveTo(cx - w / 2 + x, y); ctx.lineTo(cx - w / 2 + x + h, y - h); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = COLORS.coral; ctx.lineWidth = Math.max(2, s * 0.05);
      glow(COLORS.coral, 10);
      ctx.strokeRect(cx - w / 2, y - h, w, h);
      noGlow();
    } else if (o.type === 'car') {
      var cw = s * 0.62, ch = s * 0.3;
      ctx.save(); ctx.translate(cx, y);
      glow(COLORS.amber, 12);
      ctx.fillStyle = '#3a2405'; ctx.strokeStyle = COLORS.amber; ctx.lineWidth = Math.max(2, s * 0.035);
      ctx.beginPath();
      ctx.moveTo(-cw / 2, 0); ctx.lineTo(-cw / 2 + cw * 0.05, -ch * 0.55);
      ctx.lineTo(-cw * 0.34, -ch * 0.62); ctx.lineTo(-cw * 0.25, -ch * 1.12);
      ctx.lineTo(cw * 0.25, -ch * 1.12); ctx.lineTo(cw * 0.34, -ch * 0.62);
      ctx.lineTo(cw / 2 - cw * 0.05, -ch * 0.55); ctx.lineTo(cw / 2, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke(); noGlow();
      ctx.fillStyle = '#140d02'; ctx.fillRect(-cw * 0.21, -ch * 1.02, cw * 0.42, ch * 0.38);
      glow(COLORS.coral, 10); ctx.fillStyle = COLORS.coral;
      ctx.fillRect(-cw * 0.45, -ch * 0.4, cw * 0.24, ch * 0.17);
      ctx.fillRect(cw * 0.21, -ch * 0.4, cw * 0.24, ch * 0.17); noGlow();
      ctx.fillStyle = '#02060c';
      ctx.fillRect(-cw * 0.52, -ch * 0.2, cw * 0.1, ch * 0.26);
      ctx.fillRect(cw * 0.42, -ch * 0.2, cw * 0.1, ch * 0.26);
      ctx.restore();
    } else if (!o.got) {
      var bob = reduced ? 0 : Math.sin(t * 4 + o.lane) * s * 0.04;
      var r = s * 0.2, gy = y - s * 0.34 + bob;
      glow(COLORS.amber, 16);
      ctx.fillStyle = COLORS.amber;
      ctx.beginPath(); ctx.moveTo(cx, gy - r * 1.25); ctx.lineTo(cx + r, gy); ctx.lineTo(cx, gy + r * 1.25); ctx.lineTo(cx - r, gy); ctx.closePath(); ctx.fill();
      noGlow();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.moveTo(cx, gy - r * 0.75); ctx.lineTo(cx + r * 0.32, gy); ctx.lineTo(cx, gy + r * 0.2); ctx.lineTo(cx - r * 0.32, gy); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    if (state === 'crashing' || state === 'over') { return; }
    var p = proj(PLAYER_D), s = laneW() * p;
    var cx = xAt(px, PLAYER_D), y = yAt(PLAYER_D);
    var tilt = clamp((targetLane - px) * 0.16, -0.25, 0.25);

    // brilho no asfalto
    var gl = ctx.createRadialGradient(cx, y, 0, cx, y, s * 0.7);
    gl.addColorStop(0, 'rgba(61,255,212,.4)'); gl.addColorStop(1, 'rgba(61,255,212,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.ellipse(cx, y, s * 0.7, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(cx, y);
    ctx.rotate(tilt);
    var w = s * 0.62, h = s * 0.3;

    // corpo
    glow(COLORS.mint, 16);
    ctx.fillStyle = '#0c3b34';
    ctx.strokeStyle = COLORS.mint; ctx.lineWidth = Math.max(2, s * 0.035);
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2 + w * 0.05, -h * 0.55);
    ctx.lineTo(-w * 0.34, -h * 0.62); ctx.lineTo(-w * 0.25, -h * 1.12);
    ctx.lineTo(w * 0.25, -h * 1.12); ctx.lineTo(w * 0.34, -h * 0.62);
    ctx.lineTo(w / 2 - w * 0.05, -h * 0.55); ctx.lineTo(w / 2, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    noGlow();

    // vidro traseiro
    ctx.fillStyle = '#06121c';
    ctx.fillRect(-w * 0.21, -h * 1.02, w * 0.42, h * 0.38);

    // lanternas
    glow(COLORS.coral, 12);
    ctx.fillStyle = COLORS.coral;
    ctx.fillRect(-w * 0.45, -h * 0.4, w * 0.24, h * 0.17);
    ctx.fillRect(w * 0.21, -h * 0.4, w * 0.24, h * 0.17);
    noGlow();

    // pneus
    ctx.fillStyle = '#02060c';
    ctx.fillRect(-w * 0.52, -h * 0.2, w * 0.1, h * 0.26);
    ctx.fillRect(w * 0.42, -h * 0.2, w * 0.1, h * 0.26);
    ctx.restore();
  }

  function drawParts() {
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      ctx.globalAlpha = clamp(q.life / 0.5, 0, 1);
      ctx.fillStyle = q.c;
      ctx.fillRect(q.x, q.y, q.sz, q.sz);
    }
    ctx.globalAlpha = 1;
  }

  /* ========== laço principal ========== */
  function frame(ts) {
    if (!lastFrame) { lastFrame = ts; }
    var dt = Math.min((ts - lastFrame) / 1000, 1 / 30);
    lastFrame = ts;
    if (state === 'running' || state === 'crashing' || (state === 'ready' && !reduced) || parts.length || shake > 0 || flash > 0) {
      update(dt);
      draw();
      if (state === 'running') { updateHud(false); }
    }
    window.requestAnimationFrame(frame);
  }

  /* ========== entrada: teclado ========== */
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    var onControl = e.target && e.target.closest && e.target.closest('button, a, input, select, textarea');

    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { if (state === 'running') { e.preventDefault(); if (!e.repeat) moveLane(-1); } return; }
    if (k === 'ArrowRight' || k === 'd' || k === 'D') { if (state === 'running') { e.preventDefault(); if (!e.repeat) moveLane(1); } return; }
    if (k === 'Shift' || k === 'ArrowUp' || k === 'w' || k === 'W') { if (state === 'running') { e.preventDefault(); nitroOn = true; } return; }
    if (k === 'p' || k === 'P' || k === 'Escape') { if (state === 'running' || state === 'paused') { e.preventDefault(); togglePause(); } return; }
    if ((k === ' ' || k === 'Spacebar') && !onControl) {
      e.preventDefault();
      if (e.repeat) return;
      if (state === 'ready' || state === 'over') { startGame(); } else { togglePause(); }
    }
  });

  document.addEventListener('keyup', function (e) {
    if (e.key === 'Shift' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { nitroOn = false; }
  });

  /* ========== entrada: toque e mouse no palco ========== */
  var touch = null;
  canvas.addEventListener('pointerdown', function (e) {
    if (state !== 'running') return;
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!touch || touch.id !== e.pointerId) return;
    var dx = e.clientX - touch.x;
    if (Math.abs(dx) > 28) { moveLane(dx > 0 ? 1 : -1); touch.x = e.clientX; touch.moved = true; }
  });
  function endTouch(e) {
    if (!touch || touch.id !== e.pointerId) return;
    if (!touch.moved && e.type === 'pointerup') {
      var r = canvas.getBoundingClientRect();
      moveLane(e.clientX - r.left < r.width / 2 ? -1 : 1);
    }
    touch = null;
  }
  canvas.addEventListener('pointerup', endTouch);
  canvas.addEventListener('pointercancel', endTouch);

  /* ========== entrada: botões ========== */
  function padButton(btn, dir) {
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); moveLane(dir); });
    btn.addEventListener('click', function (e) { if (e.detail === 0) { moveLane(dir); } }); // teclado
  }
  padButton(btnLeft, -1);
  padButton(btnRight, 1);

  if (btnNitro) {
    btnNitro.addEventListener('pointerdown', function (e) { e.preventDefault(); nitroOn = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      btnNitro.addEventListener(ev, function () { nitroOn = false; });
    });
    btnNitro.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btnNitro.addEventListener('selectstart', function (e) { e.preventDefault(); });
  }

  btnStart.addEventListener('click', startGame);
  btnAgain.addEventListener('click', startGame);
  btnResume.addEventListener('click', resumeGame);
  btnPause.addEventListener('click', togglePause);

  function syncOptions() {
    optCalm.setAttribute('aria-pressed', String(calm));
    optCalm.textContent = 'Modo calmo: ' + (calm ? 'ligado' : 'desligado');
    optSound.setAttribute('aria-pressed', String(sound));
    optSound.textContent = 'Som: ' + (sound ? 'ligado' : 'desligado');
  }
  optCalm.addEventListener('click', function () {
    calm = !calm; store(K_CALM, calm ? '1' : '0'); syncOptions();
    if (state === 'ready' || state === 'over') { v = mode().vMin; updateHud(true); }
    announce('Modo calmo ' + (calm ? 'ligado. Vale na próxima corrida.' : 'desligado. Vale na próxima corrida.'));
    if (state === 'running') { pauseGame(); }
  });
  optSound.addEventListener('click', function () {
    sound = !sound; store(K_SOUND, sound ? '1' : '0'); syncOptions();
    if (sound) { audio(); beep(660, 990, 0.14, 'square', 0.2); if (state === 'running') { engineStart(); } } else { engineStop(); }
  });

  /* ========== pausa automática ========== */
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pauseGame(); } });
  window.addEventListener('blur', function () { pauseGame(); });

  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener('change', function () { reduced = motionQuery.matches; });
  }
  if ('ResizeObserver' in window) { new ResizeObserver(resize).observe(stage); } else { window.addEventListener('resize', resize); }

  /* ========== início ========== */
  if (reduced) { $('aviso-reduzir').hidden = false; }
  v = mode().vMin;
  syncOptions();
  setPauseButton(false);
  updateHud(true);
  resize();
  window.requestAnimationFrame(frame);
}());
