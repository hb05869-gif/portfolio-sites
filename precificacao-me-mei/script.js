/* Precificação para ME e MEI — JavaScript puro, sem biblioteca, sem servidor.
   Dinheiro em centavos inteiros e taxas em pontos-base (1% = 100), para a conta não ter erro de arredondamento.
   Preço sugerido = (custo + custo fixo + frete) / (1 − taxa − comissão − margem), arredondado para cima ao centavo.
   O último cálculo fica só no localStorage deste navegador. As taxas pré-preenchidas são EXEMPLOS fictícios. */
(function () {
  'use strict';
  var doc = document;
  var KEY = 'precificacao-me-mei:v1';
  var MAX_CENTS = 99999999999;   // R$ 999.999.999,99

  var EXEMPLO = { nome: 'Camiseta estampada (exemplo)', custo: '35,00', fixo: '3,00', margem: '30', frete: '12,00', canal: 'direta', meio: 'pix', parc: '3', com: '16', pratico: '',
    r: { pix: '0', debito: '1,5', credito: '3,5', parcelado: '5,5' } };
  var VAZIO = { nome: '', custo: '', fixo: '', margem: '', frete: '', canal: 'direta', meio: 'pix', parc: '3', com: '', pratico: '',
    r: { pix: '0', debito: '1,5', credito: '3,5', parcelado: '5,5' } };
  var MEIOS = { pix: 'Pix', debito: 'Débito', credito: 'Crédito à vista', parcelado: 'Crédito parcelado' };

  var $ = function (id) { return doc.getElementById(id); };
  var F = { nome: $('f-nome'), custo: $('f-custo'), fixo: $('f-fixo'), margem: $('f-margem'), frete: $('f-frete'), meio: $('f-meio'), parc: $('f-parc'), com: $('f-com'), pratico: $('f-pratico') };
  var R = { pix: $('r-pix'), debito: $('r-debito'), credito: $('r-credito'), parcelado: $('r-parcelado') };
  var ERR = { custo: $('e-custo'), fixo: $('e-fixo'), margem: $('e-margem'), frete: $('e-frete'), com: $('e-com'), pratico: $('e-pratico'), pix: $('e-r-pix'), debito: $('e-r-debito'), credito: $('e-r-credito'), parcelado: $('e-r-parcelado') };
  var canais = doc.getElementsByName('canal');
  var boxMeio = $('box-meio'), boxParc = $('box-parc'), boxCom = $('box-com'), ratesBox = $('rates-box');
  var out = { kMargem: $('k-margem'), preco: $('r-preco'), sub: $('r-sub'), alert: $('r-alert'), lucro: $('r-lucro'), kLucro: $('k-lucro'), margem: $('r-margem'), basis: $('r-basis'), bar: $('r-bar'), split: $('r-split'), cmp: $('cmp-rows') };
  var statusEl = $('status'), warn = $('storage-warn'), peek = $('peek'), peekV = $('peek-v');
  var copyBtn = $('copiar'), copyStatus = $('copy-status'), exBtn = $('exemplo');

  /* ---------- números ---------- */
  var BRL = typeof Intl !== 'undefined' ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }) : null;
  function fmt(c) {
    var neg = c < 0, a = Math.abs(c);
    var s = BRL ? BRL.format(a / 100) : 'R$ ' + (a / 100).toFixed(2).replace('.', ',');
    return (neg ? '−' : '') + s;
  }
  // lê "1.234,56", "1234,56", "1234.56", "R$ 10"; devolve centavos inteiros ou null
  function parseMoney(raw) {
    var s = String(raw || '').replace(/R\$/gi, '').replace(/\s/g, '');
    if (!s || /[^0-9.,]/.test(s)) { return null; }
    var lastC = s.lastIndexOf(','), lastD = s.lastIndexOf('.'), intPart, frac = '';
    if (lastC >= 0 && lastD >= 0) {
      var p = Math.max(lastC, lastD);
      intPart = s.slice(0, p).replace(/[.,]/g, ''); frac = s.slice(p + 1);
    } else if (lastC >= 0) {
      if (s.indexOf(',') !== lastC) { return null; }
      intPart = s.slice(0, lastC); frac = s.slice(lastC + 1);
    } else if (lastD >= 0) {
      if (/^\d{1,3}(\.\d{3})+$/.test(s)) { intPart = s.replace(/\./g, ''); }
      else { if (s.indexOf('.') !== lastD) { return null; } intPart = s.slice(0, lastD); frac = s.slice(lastD + 1); }
    } else { intPart = s; }
    if (!/^\d*$/.test(intPart) || !/^\d{0,2}$/.test(frac)) { return null; }
    if (intPart === '' && frac === '') { return null; }
    if (intPart.length > 10) { return null; }
    var cents = Number(intPart || '0') * 100 + Number((frac + '00').slice(0, 2));
    return cents > MAX_CENTS ? null : cents;
  }
  // lê "3,5", "3.5", "12", "12%"; devolve pontos-base (0 a 10000) ou null
  function parsePct(raw) {
    var s = String(raw || '').replace(/%/g, '').replace(/\s/g, '');
    if (!/^\d{1,3}([.,]\d{1,2})?$/.test(s)) { return null; }
    var parts = s.replace(',', '.').split('.'), bp = Number(parts[0]) * 100 + Number(((parts[1] || '') + '00').slice(0, 2));
    return bp > 10000 ? null : bp;
  }
  function pctTxt(bp) { return (bp / 100).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + '%'; }
  function pct1(num, den) {
    var val = Math.round(num * 1000 / den) / 10;
    var neg = val < 0;
    return (neg ? '−' : '') + Math.abs(val).toFixed(1).replace('.', ',') + '%';
  }
  function ceilDiv(a, b) { return Math.floor((a + b - 1) / b); }
  function fee(price, bp) { return Math.round(price * bp / 10000); }

  /* ---------- a conta ---------- */
  // base = custo + fixo + frete (centavos); taxaBp e comBp somados; devolve o preço em centavos ou null se inviável
  function precoSugerido(base, taxaBp, comBp, margemBp) {
    var d = 10000 - taxaBp - comBp - margemBp;
    if (d <= 0 || base <= 0) { return null; }
    return ceilDiv(base * 10000, d);
  }
  function lucroNoPreco(price, base, taxaBp, comBp) { return price - base - fee(price, taxaBp) - fee(price, comBp); }
  window.Precificacao = { precoSugerido: precoSugerido, lucroNoPreco: lucroNoPreco, parseMoney: parseMoney, parsePct: parsePct };

  /* ---------- armazenamento (só neste navegador) ---------- */
  var canSave = true;
  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) { return null; }
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object' || !o.r || typeof o.r !== 'object') { return null; }
      var s = {};
      ['nome', 'custo', 'fixo', 'margem', 'frete', 'com', 'pratico'].forEach(function (k) { s[k] = typeof o[k] === 'string' ? o[k].slice(0, 60) : ''; });
      s.canal = o.canal === 'mkt' ? 'mkt' : 'direta';
      s.meio = MEIOS[o.meio] ? o.meio : 'pix';
      s.parc = /^(?:[2-9]|1[0-2])$/.test(String(o.parc)) ? String(o.parc) : '3';
      s.r = {}; Object.keys(MEIOS).forEach(function (k) { s.r[k] = typeof o.r[k] === 'string' ? o.r[k].slice(0, 12) : VAZIO.r[k]; });
      return s;
    } catch (e) { canSave = false; return null; }
  }
  function save(extra) {
    try {
      var data = read();
      if (extra && extra.cleared) { data.cleared = true; }
      window.localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) { canSave = false; warn.hidden = false; return false; }
  }

  /* ---------- formulário <-> estado ---------- */
  function canal() { for (var i = 0; i < canais.length; i++) { if (canais[i].checked) { return canais[i].value; } } return 'direta'; }
  function read() {
    var s = { nome: F.nome.value, custo: F.custo.value, fixo: F.fixo.value, margem: F.margem.value, frete: F.frete.value, canal: canal(), meio: F.meio.value, parc: F.parc.value, com: F.com.value, pratico: F.pratico.value, r: {} };
    Object.keys(R).forEach(function (k) { s.r[k] = R[k].value; });
    return s;
  }
  function write(s) {
    ['nome', 'custo', 'fixo', 'margem', 'frete', 'com', 'pratico'].forEach(function (k) { F[k].value = s[k]; });
    for (var i = 0; i < canais.length; i++) { canais[i].checked = canais[i].value === s.canal; }
    F.meio.value = s.meio; F.parc.value = s.parc;
    Object.keys(R).forEach(function (k) { R[k].value = s.r[k]; });
  }
  (function fillParc() {
    for (var n = 2; n <= 12; n++) { var o = doc.createElement('option'); o.value = String(n); o.textContent = n + 'x'; F.parc.appendChild(o); }
  })();

  /* ---------- validação e leitura dos números ---------- */
  var MSG_MONEY = 'Valor inválido. Use só números, de R$ 0,00 a R$ 999.999.999,99, como 35,00.';
  var MSG_PCT = 'Use um número de 0 a 100, como 12,5.';
  function setErr(key, input, msg) {
    var e = ERR[key];
    if (msg) {
      if (e.textContent !== msg) { e.textContent = msg; }
      e.hidden = false;
      input.setAttribute('aria-invalid', 'true');
    } else {
      if (e.textContent !== '') { e.textContent = ''; }
      e.hidden = true;
      input.removeAttribute('aria-invalid');
    }
  }
  // devolve {v: número|null (vazio), bad: bool}
  function field(key, input, kind) {
    var raw = input.value.trim();
    if (raw === '') { setErr(key, input, ''); return { v: null, bad: false }; }
    var v = kind === 'pct' ? parsePct(raw) : parseMoney(raw);
    if (v === null) {
      setErr(key, input, kind === 'pct' ? MSG_PCT : MSG_MONEY);
      if (!firstBad) {
        firstBad = (input.labels && input.labels[0] ? input.labels[0].textContent : key).replace(/\s*\(opcional\)\s*/, '').trim();
        firstBadInput = input;
      }
      return { v: null, bad: true };
    }
    setErr(key, input, ''); return { v: v, bad: false };
  }

  /* ---------- tela ---------- */
  var COR = { custo: '#1E1B5C', fixo: '#4B47A6', frete: '#9391CC', taxa: '#FFC21A', com: '#E07B00', lucro: 'repeating-linear-gradient(45deg,#1E1B5C 0 2px,#FFFFFF 2px 6px)' };
  function row(sw, label, cents, price, cls) {
    var tr = doc.createElement('tr'); if (cls) { tr.className = cls; }
    var a = doc.createElement('td'), wrap = doc.createElement('span'); wrap.className = 'split__item';
    var s = doc.createElement('span'); s.className = 'sw'; s.style.background = sw; s.setAttribute('aria-hidden', 'true');
    wrap.appendChild(s); wrap.appendChild(doc.createTextNode(label)); a.appendChild(wrap);
    var b = doc.createElement('td'); b.className = 'num'; b.textContent = fmt(cents);
    var c = doc.createElement('td'); c.className = 'num'; c.textContent = price > 0 ? pct1(cents, price) : '—';
    tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); return tr;
  }
  function reset() {
    peekV.textContent = '—'; out.preco.textContent = '—'; out.lucro.textContent = '—'; out.margem.textContent = '—'; out.lucro.classList.remove('neg');
    out.basis.textContent = ''; out.bar.textContent = ''; out.split.textContent = ''; out.cmp.textContent = '';
    copyBtn.disabled = true; lastSummary = '';
  }
  function setAlert(msg) { out.alert.textContent = msg || ''; out.alert.hidden = !msg; }

  var firstBad = null, firstBadInput = null, lastSummary = '';
  function render() { renderCore(); announce(); }
  var liveEl = $('live'), liveTimer = null;
  // um resumo curto para leitor de tela, depois de uma pausa na digitação (a tela inteira não é região ativa)
  function announce() {
    if (liveTimer) { window.clearTimeout(liveTimer); }
    liveTimer = window.setTimeout(function () {
      var ok = out.preco.textContent !== '—';
      liveEl.textContent = ok ? 'Preço sugerido ' + out.preco.textContent + '. ' + out.kLucro.textContent + ' ' + out.lucro.textContent + ', ' + out.kMargem.textContent.toLowerCase() + ' ' + out.margem.textContent + '.' : out.sub.textContent;
    }, 450);
  }
  function renderCore() {
    firstBad = null; firstBadInput = null;
    var s = read(), direta = s.canal === 'direta';
    boxMeio.hidden = !direta; boxParc.hidden = !(direta && s.meio === 'parcelado'); boxCom.hidden = direta;
    exBtn.hidden = !(s.custo.trim() === '' && s.fixo.trim() === '' && s.margem.trim() === '' && s.frete.trim() === '');

    var custo = field('custo', F.custo, 'money'), fixo = field('fixo', F.fixo, 'money'), frete = field('frete', F.frete, 'money');
    var margem = field('margem', F.margem, 'pct'), com = field('com', F.com, 'pct'), pratico = field('pratico', F.pratico, 'money');
    var rates = {}, ratesBad = false;
    Object.keys(R).forEach(function (k) { var f = field(k, R[k], 'pct'); rates[k] = f.v; if (f.bad) { ratesBad = true; } });
    if (ratesBad) { ratesBox.open = true; }
    var anyBad = custo.bad || fixo.bad || frete.bad || margem.bad || com.bad || pratico.bad || ratesBad;

    reset(); setAlert('');
    if (anyBad) { out.sub.textContent = 'Corrija este campo: ' + firstBad + '.'; return; }
    var base = (custo.v || 0) + (fixo.v || 0) + (frete.v || 0);
    var anyCostFilled = custo.v !== null || fixo.v !== null || frete.v !== null;
    if (!anyCostFilled || margem.v === null) { out.sub.textContent = 'Preencha o custo e a margem.'; return; }
    if (base <= 0) { out.sub.textContent = 'Informe pelo menos um custo (produto, custo fixo ou frete) maior que zero.'; return; }

    var taxaBp = 0, comBp = 0, rotulo;
    if (direta) {
      if (rates[s.meio] === null) { out.sub.textContent = 'Preencha a taxa de ' + MEIOS[s.meio] + ' (pode ser 0).'; return; }
      taxaBp = rates[s.meio]; rotulo = MEIOS[s.meio];
    } else {
      if (com.v === null) { out.sub.textContent = 'Preencha a comissão do marketplace (pode ser 0).'; return; }
      comBp = com.v; rotulo = 'Marketplace';
    }
    var price = precoSugerido(base, taxaBp, comBp, margem.v);
    if (price === null) {
      out.sub.textContent = 'Sem preço possível com esses números.';
      setAlert('Taxas, comissão e margem somam ' + pctTxt(taxaBp + comBp + margem.v) + ' do preço. Para o cálculo fechar, a soma tem de ficar abaixo de 100%. Reduza a margem ou as taxas.');
      renderCmp(base, margem.v, rates, com, direta);
      return;
    }
    if (price > MAX_CENTS) {
      out.sub.textContent = 'Preço acima do limite da calculadora.';
      setAlert('Com esses valores, o preço sugerido passa do limite de R$ 999.999.999,99. Reduza o custo ou a margem.');
      renderCmp(base, margem.v, rates, com, direta);
      return;
    }
    out.preco.textContent = fmt(price); peekV.textContent = fmt(price);
    var sub = direta ? rotulo + ', taxa de ' + pctTxt(taxaBp) : 'Marketplace, comissão de ' + pctTxt(comBp);
    if (direta && s.meio === 'parcelado') { sub += '. Cerca de ' + s.parc + '× de ' + fmt(Math.ceil(price / Number(s.parc))); }
    out.sub.textContent = sub;

    var usado = pratico.v !== null && pratico.v > 0 ? pratico.v : price;
    var lucro = lucroNoPreco(usado, base, taxaBp, comBp);
    out.kLucro.textContent = usado === price ? 'Lucro por venda' : 'Lucro por venda a ' + fmt(usado);
    out.kMargem.textContent = usado === price ? 'Margem real' : 'Margem real a ' + fmt(usado);
    out.lucro.textContent = fmt(lucro); out.lucro.classList.toggle('neg', lucro < 0);
    out.margem.textContent = pct1(lucro, usado);
    out.basis.textContent = (usado === price ? 'Calculado no preço sugerido' : 'Calculado no preço que você cobra hoje (' + fmt(usado) + ')') + ', depois de taxa, comissão e frete e antes de impostos.';
    copyBtn.disabled = false;
    lastSummary = (s.nome.trim() ? s.nome.trim() + ' — ' : '') + 'Preço sugerido: ' + fmt(price) + ' (' + sub + '). ' + out.kLucro.textContent + ': ' + fmt(lucro) + ' (' + out.kMargem.textContent.toLowerCase() + ': ' + pct1(lucro, usado) + ').';
    if (lucro < 0) { setAlert('No preço de ' + fmt(usado) + ' você perde ' + fmt(-lucro) + ' por venda. O preço sugerido acima mantém a margem desejada.'); }

    // divisão do preço
    var parts = [['custo', 'Custo do produto', custo.v || 0], ['fixo', 'Custo fixo por venda', fixo.v || 0], ['frete', 'Frete', frete.v || 0]];
    if (direta) { parts.push(['taxa', 'Taxa do meio de pagamento (' + pctTxt(taxaBp) + ')', fee(usado, taxaBp)]); } else { parts.push(['com', 'Comissão do marketplace (' + pctTxt(comBp) + ')', fee(usado, comBp)]); }
    var total = 0;
    parts.forEach(function (p) { total += p[2]; });
    parts.forEach(function (p) {
      out.split.appendChild(row(COR[p[0]], p[1], p[2], usado));
      if (p[2] > 0) { var i = doc.createElement('i'); i.style.background = COR[p[0]]; i.style.width = (p[2] * 100 / Math.max(usado, total)) + '%'; out.bar.appendChild(i); }
    });
    out.split.appendChild(row(COR.lucro, lucro < 0 ? 'Prejuízo' : 'Lucro', lucro, usado, 'lucro'));
    if (lucro > 0) { var l = doc.createElement('i'); l.style.background = COR.lucro; l.style.flex = '1 1 0'; out.bar.appendChild(l); }
    renderCmp(base, margem.v, rates, com, direta);
  }

  function renderCmp(base, margemBp, rates, com, direta) {
    out.cmp.textContent = '';
    var linhas = [['pix', 'Pix', rates.pix, 0], ['debito', 'Débito', rates.debito, 0], ['credito', 'Crédito à vista', rates.credito, 0], ['parcelado', 'Crédito parcelado', rates.parcelado, 0], ['mkt', 'Marketplace', 0, com.v]];
    var pixTaxa = rates.pix, pixPrice = pixTaxa === null ? null : precoSugerido(base, pixTaxa, 0, margemBp);
    if (pixPrice !== null && pixPrice > MAX_CENTS) { pixPrice = null; }
    linhas.forEach(function (l) {
      var tr = doc.createElement('tr'); if (l[0] === 'pix') { tr.className = 'pix'; }
      var th = doc.createElement('th'); th.scope = 'row'; th.textContent = l[1]; tr.appendChild(th);
      function td(lab, node, cls) { var c = doc.createElement('td'); c.setAttribute('data-l', lab); if (cls) { c.className = cls; } if (typeof node === 'string') { c.textContent = node; } else { c.appendChild(node); } tr.appendChild(c); return c; }
      var taxaBp = l[2], comBp = l[3];
      if (l[0] === 'mkt' ? comBp === null : taxaBp === null) {
        var faltaTxt = l[0] === 'mkt'
          ? (direta ? 'Selecione Marketplace para informar a comissão' : 'Informe a comissão acima')
          : 'Informe a taxa em “Taxas por meio de pagamento”';
        td('Taxa', 'Informe', 'num'); td('Preço para manter a margem', faltaTxt, 'num'); td('Se cobrar o mesmo preço do Pix', '—', 'num');
        out.cmp.appendChild(tr); return;
      }
      var p = precoSugerido(base, taxaBp, comBp, margemBp);
      td('Taxa', pctTxt(l[0] === 'mkt' ? comBp : taxaBp) + (l[0] === 'mkt' ? ' (comissão)' : ''), 'num');
      if (p === null) { td('Preço para manter a margem', 'Inviável: taxa e margem somam 100% ou mais', 'num'); td('Se cobrar o mesmo preço do Pix', '—', 'num'); out.cmp.appendChild(tr); return; }
      if (p > MAX_CENTS) { td('Preço para manter a margem', 'Acima do limite (R$ 999.999.999,99)', 'num'); td('Se cobrar o mesmo preço do Pix', '—', 'num'); out.cmp.appendChild(tr); return; }
      td('Preço para manter a margem', fmt(p), 'num');
      if (pixPrice === null) { td('Se cobrar o mesmo preço do Pix', '—', 'num'); }
      else {
        var lu = lucroNoPreco(pixPrice, base, taxaBp, comBp), box = doc.createElement('span');
        box.textContent = fmt(lu); var sm = doc.createElement('small'); sm.textContent = 'margem real ' + pct1(lu, pixPrice);
        var wrap = doc.createElement('span'); wrap.appendChild(box); wrap.appendChild(sm); if (lu < 0) { box.className = 'neg'; }
        td('Se cobrar o mesmo preço do Pix', wrap, 'num');
      }
      out.cmp.appendChild(tr);
    });
  }

  /* ---------- eventos ---------- */
  var saveTimer = null, undoBtn = $('undo'), prevState = null;
  function clearUndo() { if (prevState) { prevState = null; undoBtn.hidden = true; } }
  function onInput() { clearUndo(); render(); if (saveTimer) { window.clearTimeout(saveTimer); } saveTimer = window.setTimeout(function () { save(); }, 300); }
  function onChange() { clearUndo(); render(); if (saveTimer) { window.clearTimeout(saveTimer); } if (save()) { statusEl.textContent = 'Salvo neste aparelho.'; } else { statusEl.textContent = 'Não foi possível salvar neste navegador.'; } }
  $('form').addEventListener('input', onInput);
  $('form').addEventListener('change', onChange);
  $('form').addEventListener('submit', function (e) { e.preventDefault(); if (firstBadInput) { firstBadInput.focus(); } });
  $('limpar').addEventListener('click', function () {
    prevState = read(); write(VAZIO); save({ cleared: true }); render();
    statusEl.textContent = 'Cálculo limpo neste aparelho.';
    undoBtn.hidden = false; undoBtn.focus();
  });
  undoBtn.addEventListener('click', function () {
    if (!prevState) { return; }
    write(prevState); prevState = null; undoBtn.hidden = true; render(); save();
    statusEl.textContent = 'Cálculo restaurado.'; F.custo.focus();
  });
  exBtn.addEventListener('click', function () {
    clearUndo(); write(EXEMPLO); save(); render();
    statusEl.textContent = 'Exemplo fictício carregado.'; F.custo.focus();
  });
  copyBtn.addEventListener('click', function () {
    if (!lastSummary) { return; }
    function done(ok) { copyStatus.textContent = ok ? 'Resultado copiado.' : 'Não foi possível copiar automaticamente.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastSummary).then(function () { done(true); }, function () { done(false); });
    } else {
      try {
        var ta = doc.createElement('textarea'); ta.value = lastSummary; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        doc.body.appendChild(ta); ta.select(); var ok = doc.execCommand('copy'); doc.body.removeChild(ta); done(ok);
      } catch (e) { done(false); }
    }
  });

  // a faixa do celular só aparece quando o cartão do preço está fora da tela
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { peek.hidden = es[0].isIntersecting; }).observe($('tag'));
  }

  var saved = load();
  if (!canSave) { warn.hidden = false; }
  write(saved || EXEMPLO);
  render();
})();
