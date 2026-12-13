/* Mudou: QR Code dinâmico (projeto de teste fictício)
   Tudo roda no navegador. O redirecionamento e as estatísticas são SIMULADOS:
   o link curto qr.exemplo.com não existe e nenhum dado sai desta página. */
(function () {
  'use strict';

  var STORAGE_KEY = 'mudou-qr:v1';
  var SHORT_HOST = 'qr.exemplo.com';
  var ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // sem letras que se confundem (i, l, o, 0, 1)
  var MAX_HISTORY = 50;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var EXAMPLES = {
    site: 'https://exemplo.com.br',
    whatsapp: 'https://wa.me/5565999999999?text=Oi%2C%20vim%20pelo%20QR%20Code',
    cardapio: 'https://exemplo.com.br/cardapio'
  };

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    form: $('form-conteudo'), content: $('in-content'), contentErr: $('content-err'),
    panelDest: $('panel-destino'), shortLink: $('short-link'),
    formDest: $('form-destino'), dest: $('in-dest'), destHint: $('dest-hint'), destErr: $('dest-err'),
    history: $('history'),
    fg: $('in-fg'), bg: $('in-bg'), size: $('in-size'), outSize: $('out-size'),
    center: $('in-center'), centerText: $('in-center-text'), centerTextField: $('center-text-field'),
    styleWarn: $('style-warn'),
    qr: $('qr'), qrEmpty: $('qr-empty'), qrFrame: $('qr-frame'),
    status: $('status'), encoded: $('encoded'), encodedValue: $('encoded-value'),
    btnDownload: $('btn-download'), btnReset: $('btn-reset'),
    statsSection: $('stats'), statsBody: $('stats-body'), statsTotal: $('stats-total'),
    bars: $('bars'), btnScan: $('btn-scan'), scanLive: $('scan-live'), scanSim: $('scan-sim'),
    dlNote: $('dl-note'), outFg: $('out-fg'), outBg: $('out-bg'), copyShort: $('btn-copy-short'), tickerPause: $('ticker-pause'), demoFail: $('demo-fail'),
    demoQr: $('demo-qr'), ticker: $('ticker'), tickerNext: $('ticker-next'), tickerLive: $('ticker-live')
  };

  /* ---------- estado ---------- */
  var defaults = function () {
    return { code: null, mode: 'static', destination: '', history: [], extraScans: 0,
      style: { fg: '#0a1022', bg: '#ffffff', size: 320, center: 'none', centerText: 'QR' } };
  };
  var state = load();

  function load() {
    var base = defaults();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return base;
      base.code = typeof s.code === 'string' ? s.code : null;
      base.mode = s.mode === 'dynamic' ? 'dynamic' : 'static';
      base.destination = typeof s.destination === 'string' ? s.destination : '';
      base.history = Array.isArray(s.history) ? s.history.slice(0, MAX_HISTORY) : [];
      base.extraScans = Number(s.extraScans) || 0;
      if (s.style) {
        var st = s.style;
        if (/^#[0-9a-f]{6}$/i.test(st.fg)) base.style.fg = st.fg;
        if (/^#[0-9a-f]{6}$/i.test(st.bg)) base.style.bg = st.bg;
        if (Number(st.size) >= 160 && Number(st.size) <= 640) base.style.size = Number(st.size);
        if (['none', 'logo', 'text'].indexOf(st.center) !== -1) base.style.center = st.center;
        if (typeof st.centerText === 'string') base.style.centerText = st.centerText.slice(0, 4);
      }
      if (!base.code || !base.destination) { base.code = null; base.destination = ''; base.history = []; }
    } catch (e) { /* sem localStorage: segue sem salvar */ }
    return base;
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignora */ }
  }

  /* ---------- utilidades ---------- */
  function newCode() {
    var out = '', i, buf = new Uint32Array(6);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(buf);
    else for (i = 0; i < 6; i++) buf[i] = Math.floor(Math.random() * 4294967295);
    for (i = 0; i < 6; i++) out += ALPHABET.charAt(buf[i] % ALPHABET.length);
    return out;
  }
  function shortPath() { return SHORT_HOST + '/' + state.code; }
  function encodedText() { return state.mode === 'dynamic' ? 'https://' + shortPath() : state.destination; }

  // "exemplo.com.br/loja" vira "https://exemplo.com.br/loja"; texto comum fica como está
  function normalize(value) {
    var v = value.trim();
    if (!v) return '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return v;
    if (/^[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(v)) return 'https://' + v;
    return v;
  }
  function isWebUrl(v) {
    if (!/^https?:\/\/\S+$/i.test(v)) return false;
    try { var u = new URL(v); return /^https?:$/.test(u.protocol) && (u.hostname.indexOf('.') > 0 || u.hostname === 'localhost'); }
    catch (e) { return false; }
  }

  // Valida o que vai dentro do QR. Devolve '' se está certo ou a mensagem de erro (com acento e dizendo o que fazer).
  var BLOCKED = /^(javascript|data|vbscript|file|blob|about)$/i;
  var ALLOWED = /^(https?|mailto|tel|sms|smsto|wifi|geo)$/i;
  function checkTarget(value, mode) {
    var compact = value.replace(/[\u0000- \u007f-\u009f]/g, '');
    var m = /^([a-z][a-z0-9+.-]*):/i.exec(compact);
    if (m && BLOCKED.test(m[1])) return 'Esse tipo de link (' + m[1].toLowerCase() + ':) pode executar código e não é aceito. Use um endereço de site, começando com https://.';
    if (mode === 'dynamic') {
      if (!isWebUrl(value)) return 'No QR dinâmico o destino precisa ser um endereço de site, por exemplo https://seusite.com.br. Para texto livre, escolha o tipo estático.';
      return '';
    }
    if (m && !ALLOWED.test(m[1]) && !/\s/.test(value)) {   // uma palavra só com "algo:" no começo: quase sempre erro de digitação
      return 'Não reconheci "' + m[1] + ':" no começo. Para um site, comece com https://. Se for só um texto, escreva sem os dois pontos.';
    }
    if (/^https?:/i.test(compact) && !isWebUrl(value)) return 'Esse endereço de site está incompleto. Confira se ele tem o formato https://seusite.com.br.';
    return '';
  }

  function fmtDate(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  function setStatus(msg, kind) {
    els.status.textContent = msg;
    els.status.className = 'status' + (kind ? ' is-' + kind : '');
  }
  function lum(hex) {
    var c = [1, 3, 5].map(function (i) {
      var v = parseInt(hex.substr(i, 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  /* ---------- desenho do QR ----------
     Gera os módulos com qrcode.js (correção de erro H), alinha ao pixel,
     deixa 4 módulos de respiro e, se pedido, desenha o centro (só visual). */
  function libReady() { return typeof window.QRCode === 'function'; }

  function drawQR(canvas, opts) {
    var size = opts.size, ctx = canvas.getContext('2d');
    var probe = new QRCode(document.createElement('div'), { text: opts.text, width: 64, height: 64, correctLevel: QRCode.CorrectLevel.H });
    var n = probe._oQRCode.getModuleCount();
    var unit = Math.max(1, Math.floor(size / (n + 8)));
    var inner = unit * n;
    var holder = document.createElement('div');
    new QRCode(holder, { text: opts.text, width: inner, height: inner, colorDark: opts.fg, colorLight: opts.bg, correctLevel: QRCode.CorrectLevel.H });
    var src = holder.querySelector('canvas');
    var off = Math.floor((size - inner) / 2);

    canvas.width = size; canvas.height = size;
    ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, src.width, src.height, off, off, inner, inner);

    if (opts.center && opts.center !== 'none') drawCenter(ctx, size, opts);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawCenter(ctx, size, opts) {
    var box = Math.round(size * 0.2);          // 4% da área: seguro para correção H
    var x = Math.round((size - box) / 2), y = x, pad = Math.round(box * 0.1);
    ctx.fillStyle = opts.bg; roundRect(ctx, x - pad, y - pad, box + pad * 2, box + pad * 2, box * 0.22); ctx.fill();
    if (opts.center === 'logo') {
      // marca: um "finder" de QR em miniatura
      ctx.fillStyle = opts.fg; roundRect(ctx, x, y, box, box, box * 0.22); ctx.fill();
      ctx.fillStyle = opts.bg; roundRect(ctx, x + box * 0.2, y + box * 0.2, box * 0.6, box * 0.6, box * 0.12); ctx.fill();
      ctx.fillStyle = opts.fg; roundRect(ctx, x + box * 0.35, y + box * 0.35, box * 0.3, box * 0.3, box * 0.06); ctx.fill();
    } else if (opts.center === 'text' && opts.centerText) {
      var t = opts.centerText.toUpperCase().slice(0, 4);
      var fs = box * (t.length > 2 ? 0.5 : 0.7);
      ctx.fillStyle = opts.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 ' + fs + 'px "Unbounded", "Arial Black", sans-serif';
      ctx.fillText(t, size / 2, size / 2 + fs * 0.04, box);
    }
  }

  /* ---------- tela ---------- */
  function renderQR() {
    if (!state.code) return false;
    if (!libReady()) {
      setStatus('A biblioteca de QR não carregou. Recarregue a página.', 'error');
      return false;
    }
    try {
      drawQR(els.qr, { text: encodedText(), size: state.style.size, fg: state.style.fg, bg: state.style.bg, center: state.style.center, centerText: state.style.centerText });
    } catch (e) {
      var tooBig = encodedText().length > 900;
      setStatus(tooBig ? 'Esse texto é grande demais para caber em um QR. Use um link ou texto mais curto.'
                       : 'Não foi possível desenhar o QR com esse conteúdo. Tente de novo ou use um texto mais curto.', 'error');
      return false;
    }
    els.qr.hidden = false; els.qrEmpty.hidden = true;
    els.qr.setAttribute('aria-label', state.mode === 'dynamic'
      ? 'QR Code dinâmico que aponta para o link curto ' + shortPath()
      : 'QR Code estático com o destino ' + state.destination);
    els.encoded.hidden = false; els.encodedValue.textContent = encodedText();
    return true;
  }

  function renderHistory() {
    els.history.textContent = '';
    state.history.forEach(function (h) {
      var li = document.createElement('li');
      var time = document.createElement('time'); time.dateTime = new Date(h.at).toISOString(); time.textContent = fmtDate(h.at);
      var span = document.createElement('span');
      span.textContent = h.from === null ? 'Criado com o destino ' + h.to : 'Destino anterior: ' + h.from + '. Novo destino: ' + h.to;
      li.append(time, span);
      els.history.appendChild(li);
    });
  }

  function seededRandom(seed) {
    var a = 0;
    for (var i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function weekData() {
    var rnd = seededRandom(state.code), days = [], i;
    for (i = 0; i < 7; i++) days.push(8 + Math.floor(rnd() * 48));
    days[6] += state.extraScans; // simulações do usuário entram no dia de hoje
    return days;
  }
  function renderStats() {
    var dynamic = !!(state.code && state.mode === 'dynamic');
    els.statsSection.hidden = !dynamic;
    els.statsBody.hidden = !dynamic;
    if (!dynamic) return;
    var days = weekData(), max = Math.max.apply(null, days), total = days.reduce(function (a, b) { return a + b; }, 0);
    els.statsTotal.textContent = total;
    els.bars.textContent = '';
    days.forEach(function (v, i) {
      var d = new Date(); d.setDate(d.getDate() - (6 - i));
      var li = document.createElement('li');
      var n = document.createElement('span'); n.className = 'n'; n.textContent = v;
      var bar = document.createElement('span'); bar.className = 'bar'; bar.style.setProperty('--h', Math.max(6, Math.round(v / max * 100)) + '%');
      var lab = document.createElement('span'); lab.textContent = i === 6 ? 'hoje' : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
      li.append(n, bar, lab);
      els.bars.appendChild(li);
    });
  }

  function renderAll() {
    var has = !!state.code;
    els.panelDest.hidden = !has;
    els.btnDownload.disabled = !has;
    els.btnReset.disabled = !has;
    if (!has) { els.qr.hidden = true; els.qrEmpty.hidden = false; els.encoded.hidden = true; }
    else {
      els.shortLink.textContent = shortPath();
      els.dest.value = state.destination;
      var dyn = state.mode === 'dynamic';
      els.destHint.textContent = dyn
        ? 'Editar o destino não muda o QR. Ele continua apontando para o link curto.'
        : 'Atenção: no QR estático, editar o destino muda o desenho. O QR impresso antes deixa de servir.';
      els.shortLink.parentElement.hidden = !dyn;
      renderHistory();
      renderQR();
    }
    renderDlNote();
    renderStats();
    syncStyleInputs();
    checkContrast();
  }

  function renderDlNote() {
    var dyn = state.mode === 'dynamic';
    els.dlNote.textContent = !state.code ? '' : dyn
      ? 'Este PNG é de demonstração: o link curto qr.exemplo.com não existe e o QR não abre nada no celular. Para um QR que abra no celular, escolha o tipo Estático.'
      : '';
  }
  function revealQR() {
    var r = els.qrFrame.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= window.innerHeight) return;
    els.qrFrame.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    els.qrFrame.focus({ preventScroll: true });
  }
  function syncStyleInputs() {
    var s = state.style;
    els.fg.value = s.fg; els.bg.value = s.bg; els.size.value = s.size;
    els.outFg.textContent = s.fg; els.outBg.textContent = s.bg;
    els.outSize.textContent = s.size + '\u00a0px';
    els.center.value = s.center; els.centerText.value = s.centerText;
    els.centerTextField.hidden = s.center !== 'text';
    var radio = document.querySelector('input[name="mode"][value="' + state.mode + '"]');
    if (radio) radio.checked = true;
  }
  function checkContrast() {
    var s = state.style, msg = '';
    if (lum(s.fg) > lum(s.bg)) msg = 'QR invertido (módulos mais claros que o fundo). Vários leitores não conseguem ler. Prefira módulos escuros em fundo claro.';
    else if (contrast(s.fg, s.bg) < 4) msg = 'Contraste baixo entre as duas cores. O QR pode falhar na leitura, principalmente impresso.';
    els.styleWarn.textContent = msg;
  }

  /* ---------- ações ---------- */
  function generate(raw, source) {
    var value = normalize(raw);
    els.contentErr.textContent = '';
    if (!value) {
      els.contentErr.textContent = 'Escreva um link ou um texto para gerar o QR.';
      els.content.focus();
      return false;
    }
    var bad = checkTarget(value, state.mode);
    if (bad) { els.contentErr.textContent = bad; els.content.focus(); return false; }
    if (!libReady()) {
      setStatus('A biblioteca de QR não carregou. Recarregue a página.', 'error');
      return false;
    }
    var previous = { code: state.code, destination: state.destination, history: state.history, extra: state.extraScans };
    state.code = newCode(); state.destination = value; state.extraScans = 0;
    state.history = [{ at: Date.now(), from: null, to: value }];
    if (!renderQR()) { // texto grande demais: volta ao estado anterior
      state.code = previous.code; state.destination = previous.destination; state.history = previous.history; state.extraScans = previous.extra;
      if (state.code) renderQR();
      return false;
    }
    els.content.value = value;
    save(); renderAll(); revealQR();
    setStatus(state.mode === 'dynamic'
      ? 'QR dinâmico gerado. Ele aponta para ' + shortPath() + ' e o destino é ' + value + '.'
      : 'QR estático gerado com o destino ' + value + '.', 'ok');
    return true;
  }

  function saveDestination(raw) {
    var value = normalize(raw);
    els.destErr.textContent = '';
    if (!value) { els.destErr.textContent = 'O destino não pode ficar vazio.'; els.dest.focus(); return; }
    var bad = checkTarget(value, state.mode);
    if (bad) { els.destErr.textContent = bad; els.dest.focus(); return; }
    if (value === state.destination) { setStatus('O destino já é esse. Nada mudou.'); els.dest.value = value; return; }
    var from = state.destination;
    state.destination = value;
    state.history.unshift({ at: Date.now(), from: from, to: value });
    state.history = state.history.slice(0, MAX_HISTORY);
    if (!renderQR()) { // não coube: desfaz
      state.destination = from; state.history.shift(); renderQR(); return;
    }
    save(); renderHistory(); els.dest.value = value; renderStats();
    if (state.mode === 'dynamic') {
      setStatus('Destino atualizado para ' + value + '. O QR continua exatamente igual.', 'ok');
    } else {
      setStatus('Destino atualizado. No QR estático o desenho mudou: o QR impresso antes não abre mais o novo destino.', 'ok');
    }
  }

  function download() {
    if (!state.code || els.qr.hidden) return;
    els.qr.toBlob(function (blob) {
      if (!blob) { setStatus('Não foi possível criar o PNG. Tente gerar o QR de novo.', 'error'); return; }
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'qr-' + state.code + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      setStatus('PNG baixado: qr-' + state.code + '.png (' + state.style.size + ' px).' + (state.mode === 'dynamic' ? ' Lembrete: o link curto é fictício e este QR não abre nada no celular. Para um QR que funcione, use o tipo Estático.' : ''), 'ok');
    }, 'image/png');
  }

  function simulateScan() {
    if (!state.code || state.mode !== 'dynamic') return;
    state.extraScans += 1; save(); renderStats();
    var msg = 'Escaneamento simulado: ' + shortPath() + ' redirecionaria para ' + state.destination + '.';
    els.scanSim.textContent = msg; els.scanLive.textContent = msg;
  }

  // "Começar de novo" apaga dados: pede um segundo clique no próprio botão, sem janela do navegador
  var resetTimer = null;
  function disarmReset() {
    clearTimeout(resetTimer); resetTimer = null;
    els.btnReset.textContent = 'Começar de novo'; els.btnReset.classList.remove('is-armed');
  }
  function reset() {
    if (!resetTimer) {
      els.btnReset.textContent = 'Apagar QR e histórico? Clique de novo';
      els.btnReset.classList.add('is-armed');
      setStatus('Clique de novo em “Apagar QR e histórico” para confirmar. Esc cancela.');
      resetTimer = setTimeout(disarmReset, 5000);
      return;
    }
    disarmReset();
    var keep = state.style; state = defaults(); state.style = keep;
    save(); els.content.value = ''; els.scanSim.textContent = '';
    renderAll(); setStatus('QR apagado. Escreva um novo link para começar.');
    els.content.focus();
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && resetTimer) { disarmReset(); setStatus('Nada foi apagado.'); } });
  els.btnReset.addEventListener('blur', function () { if (resetTimer) disarmReset(); });

  /* ---------- eventos ---------- */
  els.form.addEventListener('submit', function (e) {
    e.preventDefault();
    var m = document.querySelector('input[name="mode"]:checked');
    state.mode = m && m.value === 'dynamic' ? 'dynamic' : 'static';
    generate(els.content.value);
  });
  els.content.addEventListener('input', function () { els.contentErr.textContent = ''; });
  els.dest.addEventListener('input', function () { els.destErr.textContent = ''; });

  // os exemplos só preenchem o campo: gerar tem um caminho só, o botão "Gerar QR"
  Array.prototype.forEach.call(document.querySelectorAll('[data-example]'), function (b) {
    b.addEventListener('click', function () {
      els.content.value = EXAMPLES[b.getAttribute('data-example')];
      els.contentErr.textContent = '';
      els.content.focus();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('input[name="mode"]'), function (r) {
    r.addEventListener('change', function () {
      if (r.value === 'dynamic' && state.code && checkTarget(state.destination, 'dynamic')) {
        document.querySelector('input[name="mode"][value="static"]').checked = true;
        setStatus('Não dá para trocar para dinâmico: o destino atual não é um endereço de site. Mude o destino para https://… primeiro.', 'error');
        return;
      }
      state.mode = r.value;
      if (!state.code) return;
      save(); renderAll();
      setStatus(state.mode === 'dynamic'
        ? 'Tipo dinâmico: o QR agora guarda o link curto ' + shortPath() + '.'
        : 'Tipo estático: o QR agora guarda o destino direto e o desenho mudou.', 'ok');
    });
  });

  els.formDest.addEventListener('submit', function (e) { e.preventDefault(); saveDestination(els.dest.value); });

  function styleChanged() { save(); checkContrast(); if (state.code) renderQR(); }
  els.fg.addEventListener('input', function () { state.style.fg = els.fg.value; els.outFg.textContent = els.fg.value; styleChanged(); });
  els.bg.addEventListener('input', function () { state.style.bg = els.bg.value; els.outBg.textContent = els.bg.value; styleChanged(); });
  els.size.addEventListener('input', function () { state.style.size = Number(els.size.value); els.outSize.textContent = els.size.value + '\u00a0px'; styleChanged(); });
  els.center.addEventListener('change', function () { state.style.center = els.center.value; els.centerTextField.hidden = els.center.value !== 'text'; styleChanged(); });
  els.centerText.addEventListener('input', function () { state.style.centerText = els.centerText.value.slice(0, 4); styleChanged(); });

  els.btnDownload.addEventListener('click', download);
  els.btnReset.addEventListener('click', reset);
  els.btnScan.addEventListener('click', simulateScan);

  // copiar o link curto
  els.copyShort.addEventListener('click', function () {
    var text = 'https://' + shortPath();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { setStatus('Link curto copiado: ' + text + ' (fictício, não abre nada).', 'ok'); },
        function () { setStatus('Não deu para copiar. O link curto é ' + text + '.', 'error'); });
    } else setStatus('Não deu para copiar. O link curto é ' + text + '.', 'error');
  });

  /* ---------- demo do topo: o QR não muda, o destino sim ---------- */
  var DEMO_DESTS = ['cardapio.exemplo.com.br', 'promo-natal.exemplo.com.br', 'wa.me/5565999999999', 'exemplo.com.br/agenda'];
  var demoIdx = 0;
  function showDemoDest(manual) {
    els.ticker.textContent = DEMO_DESTS[demoIdx];
    els.ticker.classList.remove('is-swap');
    if (!reduceMotion) { void els.ticker.offsetWidth; els.ticker.classList.add('is-swap'); }
    if (manual) els.tickerLive.textContent = 'O destino agora é ' + DEMO_DESTS[demoIdx] + '. O QR continua igual.';
  }
  var tickerTimer = null;
  function startTicker() {
    if (reduceMotion || tickerTimer) return;
    tickerTimer = setInterval(function () { demoIdx = (demoIdx + 1) % DEMO_DESTS.length; showDemoDest(false); }, 3200);
  }
  function stopTicker() { if (tickerTimer) { clearInterval(tickerTimer); tickerTimer = null; } }
  function setTickerPaused(paused) {
    els.tickerPause.setAttribute('aria-pressed', String(paused));
    els.tickerPause.textContent = paused ? 'Retomar a troca automática' : 'Pausar a troca automática';
    if (paused) stopTicker(); else startTicker();
  }
  els.tickerNext.addEventListener('click', function () {
    demoIdx = (demoIdx + 1) % DEMO_DESTS.length; showDemoDest(true);
    if (tickerTimer) setTickerPaused(true);   // quem troca na mão não quer a troca sozinha por cima
  });
  els.tickerPause.addEventListener('click', function () { setTickerPaused(els.tickerPause.getAttribute('aria-pressed') !== 'true'); });
  if (reduceMotion) els.tickerPause.hidden = true; else startTicker();

  /* ---------- início ---------- */
  function init() {
    renderAll();
    if (libReady()) {
      try { drawQR(els.demoQr, { text: 'https://' + SHORT_HOST + '/demo42', size: 300, fg: '#0a1022', bg: '#eef2ff', center: 'logo' }); } catch (e) { /* ignora */ }
      try { drawQR($('qr-ghost'), { text: 'https://' + SHORT_HOST + '/exemplo', size: 240, fg: '#8d97c4', bg: '#eef2ff' }); } catch (e) { /* ignora */ }
      if (state.code) setStatus('QR recuperado do seu navegador. Edite o destino ou baixe o PNG.');
    } else {
      els.demoQr.hidden = true; els.demoFail.hidden = false;
      setStatus('A biblioteca de QR não carregou. Recarregue a página; a página abre, mas o QR só aparece com a biblioteca.', 'error');
    }
    showDemoDest(false);
    // redesenha quando as fontes terminarem de carregar (o texto do centro usa a fonte de título)
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { if (state.code && state.style.center === 'text') renderQR(); });
    }
  }
  // o script da biblioteca é "defer" e vem antes deste, mas o "load" garante a ordem em qualquer caso
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
})();
