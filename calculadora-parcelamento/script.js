/* Quanto Sai: calculadora de parcelamento (projeto de teste fictício).
   Tudo roda no navegador. Os exemplos usam taxas fictícias. A conta não inclui tarifas, seguros nem IOF. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =====================================================
     1) MATEMÁTICA (funções puras, expostas para teste)
     ===================================================== */
  function round2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }

  // Tabela Price: P = PV × i ÷ (1 − (1 + i)^−n). Taxa zero: PV ÷ n.
  function pricePayment(pv, i, n) {
    if (i === 0) return pv / n;
    return pv * i / (1 - Math.pow(1 + i, -n));
  }

  // Taxa ao ano equivalente: (1 + i)^12 − 1
  function annualRate(i) { return Math.pow(1 + i, 12) - 1; }

  // Price: parcela arredondada ao centavo (é o que se paga) e tabela mês a mês
  function priceSchedule(pv, i, n) {
    var p = pricePayment(pv, i, n), pr = round2(p), saldo = pv, rows = [];
    for (var k = 1; k <= n; k++) {
      var j = saldo * i, am = p - j;
      saldo -= am;
      rows.push({ k: k, parcela: pr, juros: round2(j), amort: round2(am), saldo: saldo < 0.005 ? 0 : round2(saldo) });
    }
    // total = o que se paga (parcela arredondada × n). Sem juros, o total é o próprio valor (a última parcela absorve os centavos).
    var total = i === 0 ? pv : round2(pr * n);
    return { parcela: pr, total: total, juros: Math.max(0, round2(total - pv)), rows: rows };
  }

  // SAC: amortização fixa PV ÷ n; juros = saldo × i; parcela decrescente
  function sacSchedule(pv, i, n) {
    var am = pv / n, saldo = pv, rows = [], total = 0;
    for (var k = 1; k <= n; k++) {
      var j = saldo * i, parc = round2(am + j);
      total += parc;
      saldo -= am;
      rows.push({ k: k, parcela: parc, juros: round2(j), amort: round2(am), saldo: saldo < 0.005 ? 0 : round2(saldo) });
    }
    total = i === 0 ? pv : round2(total);
    return { primeira: rows[0].parcela, ultima: rows[n - 1].parcela, total: total, juros: Math.max(0, round2(total - pv)), rows: rows };
  }

  // Taxa escondida: acha i tal que a parcela Price de PV em n vezes seja igual a P (bisseção).
  // Retorna null quando as parcelas somam menos que o preço à vista (não há juros).
  function hiddenRate(pv, p, n) {
    if (p * n < pv - 1e-9) return null;
    if (Math.abs(p * n - pv) < 1e-9) return 0;
    var lo = 0, hi = 1, guard = 0;
    while (pricePayment(pv, hi, n) < p && guard++ < 40) hi *= 2;
    for (var it = 0; it < 200; it++) {
      var mid = (lo + hi) / 2;
      if (pricePayment(pv, mid, n) < p) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // Número no formato brasileiro estrito: "1.500,50" → 1500.5; "2,5" → 2.5; "5.5" → 5.5; "1.000" → 1000; rejeita "1,5.5" e "1.5.5"
  function parseNumber(str) {
    var s = String(str).replace(/R\$|%|\s/g, '');
    if (s === '') return null;
    if (s.indexOf(',') > -1) {
      var parts = s.split(',');
      if (parts.length !== 2) return NaN;
      var intPart = parts[0], decPart = parts[1];
      if (!/^\d+$/.test(decPart)) return NaN;
      if (/^\d{1,3}(\.\d{3})+$/.test(intPart)) intPart = intPart.replace(/\./g, '');
      else if (!/^\d+$/.test(intPart)) return NaN;
      return Number(intPart + '.' + decPart);
    }
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }

  window.Parcelamento = { pricePayment: pricePayment, annualRate: annualRate, priceSchedule: priceSchedule, sacSchedule: sacSchedule, hiddenRate: hiddenRate, parseNumber: parseNumber, round2: round2 };

  /* =====================================================
     2) FORMATAÇÃO
     ===================================================== */
  var brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  var money = function (v) { return brl.format(v); };
  var dec = function (v, d) { return v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var pct = function (v, d) { return dec(v, d === undefined ? 2 : d) + '%'; };
  var fmtAnnual = function (ano) { return (!isFinite(ano) || ano > 9999.99) ? '> 999.999% a.a.' : pct(ano * 100, 2); };
  var plain = function (s) { return s.replace(/\u00a0/g, ' '); };

  /* =====================================================
     3) CAMPOS (campo digitável + controle deslizante)
     ===================================================== */
  var $ = function (id) { return document.getElementById(id); };

  var FIELDS = {
    'a-valor':   { mode: 'price', min: 1, max: 1000000, kind: 'money', msg: 'Digite um valor entre R$ 1,00 e R$ 1.000.000,00. Ex.: 1.500,00.' },
    'a-taxa':    { mode: 'price', min: 0, max: 30, kind: 'rate', msg: 'Digite uma taxa entre 0% e 30% ao mês. Ex.: 2,5.' },
    'a-n':       { mode: 'price', min: 1, max: 48, kind: 'int', msg: 'Use um número inteiro de 1 a 48.' },
    'b-avista':  { mode: 'embed', min: 1, max: 1000000, kind: 'money', msg: 'Digite o preço à vista, entre R$ 1,00 e R$ 1.000.000,00.' },
    'b-parcela': { mode: 'embed', min: 0.01, max: 1000000, kind: 'money', msg: 'Digite o valor de cada parcela, acima de R$ 0,00.' },
    'b-n':       { mode: 'embed', min: 1, max: 48, kind: 'int', msg: 'Use um número inteiro de 1 a 48.' }
  };
  Object.keys(FIELDS).forEach(function (id) {
    var f = FIELDS[id];
    f.input = $(id); f.range = $(id + '-r'); f.err = $(id + '-err'); f.row = f.input.parentElement;
    f.rmin = Number(f.range.min); f.rmax = Number(f.range.max);
  });

  function fmtField(f, v) {
    if (f.kind === 'int') return String(v);
    return dec(v, 2);
  }
  function rangeValueText(f, v) {
    if (f.kind === 'money') return plain(money(v));
    if (f.kind === 'rate') return pct(v, 2) + ' ao mês';
    return v === 1 ? '1 parcela' : v + ' parcelas';
  }
  function paintRange(f) {
    var v = Number(f.range.value), p = (v - f.rmin) / (f.rmax - f.rmin) * 100;
    f.range.style.setProperty('--fill', Math.max(0, Math.min(100, p)) + '%');
    f.range.setAttribute('aria-valuetext', rangeValueText(f, v));
  }
  // lê o campo: { status: 'empty' | 'ok' | 'error', value }
  function readField(f) {
    var v = parseNumber(f.input.value);
    if (v === null) return { status: 'empty' };
    if (isNaN(v)) return { status: 'error' };
    if (v < f.min || v > f.max) return { status: 'error' };
    if (f.kind === 'int' && Math.floor(v) !== v) return { status: 'error' };
    return { status: 'ok', value: v };
  }
  function showFieldError(f, bad) {
    f.err.textContent = bad ? f.msg : '';
    if (bad) f.err.setAttribute('role', 'alert'); else f.err.removeAttribute('role');
    f.row.dataset.invalid = bad ? 'true' : 'false';
    if (bad) f.input.setAttribute('aria-invalid', 'true'); else f.input.removeAttribute('aria-invalid');
  }
  function setField(id, v, opts) {
    var f = FIELDS[id];
    f.input.value = v === null ? '' : fmtField(f, v);
    f.range.value = v === null ? f.range.defaultValue : Math.max(f.rmin, Math.min(f.rmax, v));
    paintRange(f); showFieldError(f, false);
    if (!opts || !opts.silent) update();
  }

  Object.keys(FIELDS).forEach(function (id) {
    var f = FIELDS[id];
    f.input.addEventListener('input', function () {
      var r = readField(f);
      showFieldError(f, r.status === 'error');
      if (r.status === 'ok') { f.range.value = Math.max(f.rmin, Math.min(f.rmax, r.value)); paintRange(f); }
      setExample(false); clearPresets(); update(); saveState();
    });
    f.input.addEventListener('blur', function () {
      var r = readField(f);
      if (r.status === 'ok') f.input.value = fmtField(f, r.value);
    });
    f.range.addEventListener('input', function () {
      var v = Number(f.range.value);
      f.input.value = fmtField(f, v); paintRange(f); showFieldError(f, false);
      setExample(false); clearPresets(); update(); saveState();
    });
  });

  /* =====================================================
     4) ABAS (padrão ARIA, com setas do teclado)
     ===================================================== */
  function setupTabs(list, onSelect) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        $(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
      if (onSelect) onSelect(tab);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') n = tabs[0];
        else if (e.key === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    return { select: select, tabs: tabs };
  }

  var mode = 'price';
  var modeTabs = setupTabs($('mode-tabs'), function (tab) {
    mode = tab.id === 'tab-embed' ? 'embed' : 'price';
    lastBig = NaN; // o número grande muda de unidade (R$ ou %): sem animação entre os dois
    clearPresets(); update(); saveState();
  });
  var sysTabs = setupTabs($('sys-tabs'));

  /* =====================================================
     5) RESULTADO E PERSISTÊNCIA
     ===================================================== */
  var coupon = $('coupon'), resBig = $('res-big'), resSub = $('res-sub'), resMsg = $('res-msg'), resLabel = $('res-label'), exampleBadge = $('example-badge');
  var lastResult = null, tweenId = 0, tweenTimer = 0, liveTimer = 0, lastBig = 0, ready = false, isExample = true; // ready: só anima depois do primeiro carregamento
  var STORE_KEY = 'quanto-sai:v1';

  function setExample(on) {
    isExample = !!on;
    if (exampleBadge) exampleBadge.hidden = !isExample;
  }

  function saveState() {
    if (!ready) return;
    try {
      var vals = {};
      Object.keys(FIELDS).forEach(function (id) { vals[id] = FIELDS[id].input.value; });
      window.localStorage.setItem(STORE_KEY, JSON.stringify({ mode: mode, vals: vals, isExample: isExample }));
    } catch (e) { /* armazenamento bloqueado */ }
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      if (!data || !data.vals) return false;
      mode = data.mode === 'embed' ? 'embed' : 'price';
      modeTabs.select($(mode === 'embed' ? 'tab-embed' : 'tab-price'), false);
      Object.keys(FIELDS).forEach(function (id) {
        var f = FIELDS[id];
        var v = data.vals[id];
        f.input.value = typeof v === 'string' ? v : '';
        var r = readField(f);
        showFieldError(f, r.status === 'error');
        if (r.status === 'ok') f.range.value = Math.max(f.rmin, Math.min(f.rmax, r.value));
        paintRange(f);
      });
      setExample(!!data.isExample);
      return true;
    } catch (e) {
      return false;
    }
  }

  function tween(el, from, to, fmt) {
    cancelAnimationFrame(tweenId); clearTimeout(tweenTimer);
    if (!ready || reduceMotion || from === to || !isFinite(from)) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 380;
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) tweenId = requestAnimationFrame(step); else el.textContent = fmt(to);
    })(t0);
    // garantia: mesmo se a aba estiver em segundo plano (sem quadros de animação), o valor final aparece
    tweenTimer = setTimeout(function () { cancelAnimationFrame(tweenId); el.textContent = fmt(to); }, dur + 80);
  }

  function setState(state, msg) {
    coupon.dataset.state = state;
    resMsg.hidden = !msg; resMsg.textContent = msg || '';
  }

  function paintDonut(pv, juros, total) {
    var jp = total > 0 ? Math.max(0, Math.min(100, juros / total * 100)) : 0;
    $('donut-juros').setAttribute('stroke-dasharray', jp.toFixed(2) + ' ' + (100 - jp).toFixed(2));
    $('lg-main').textContent = money(pv);
    $('lg-juros').textContent = money(juros);
    $('lg-pct').textContent = pct(jp, jp > 0 && jp < 10 ? 1 : 0) + ' do total vai de juros';
  }

  function emptyView(label, sub, state, msg) {
    cancelAnimationFrame(tweenId); clearTimeout(tweenTimer); clearTimeout(liveTimer);
    resLabel.textContent = label; resBig.textContent = mode === 'embed' ? '0,00%' : 'R$ 0,00'; lastBig = 0;
    resSub.textContent = sub;
    if (exampleBadge) exampleBadge.hidden = true;
    $('m1').textContent = money(0); $('m2').textContent = money(0); $('m3').textContent = pct(0);
    paintDonut(0, 0, 0);
    $('lg-pct').textContent = '0% do total vai de juros';
    setState(state, msg);
    $('res-live').textContent = msg || sub || '';
    lastResult = null;
    peekOff = true; peekToggle();
    renderCompare(null);
  }

  // barra fixa do celular: aparece só quando o cupom sai da tela
  var peekOff = true, couponInView = true;
  function isCouponVisible() {
    var r = coupon.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    return r.top < vh - 40 && r.bottom > 60;
  }
  function peekSet(a, av, b, bv) {
    $('peek-a').textContent = a; $('peek-av').textContent = av; $('peek-b').textContent = b; $('peek-bv').textContent = bv;
    peekOff = false; couponInView = isCouponVisible(); peekToggle();
  }
  function peekToggle() {
    var hide = peekOff || couponInView || window.innerWidth >= 992;
    var peekEl = $('peek');
    peekEl.classList.toggle('is-hidden', hide);
    peekEl.tabIndex = hide ? -1 : 0;
    peekEl.setAttribute('aria-hidden', hide ? 'true' : 'false');
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { couponInView = en[0].isIntersecting; peekToggle(); }, { threshold: 0.1 }).observe(coupon);
  }
  window.addEventListener('scroll', function () { couponInView = isCouponVisible(); peekToggle(); }, { passive: true });
  window.addEventListener('resize', function () { couponInView = isCouponVisible(); peekToggle(); }, { passive: true });
  $('peek').addEventListener('click', function () { $('coupon').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); });

  function update() {
    var ids = Object.keys(FIELDS).filter(function (id) { return FIELDS[id].mode === mode; });
    var reads = ids.map(function (id) { return readField(FIELDS[id]); });
    var embed = mode === 'embed';
    var label = embed ? 'Taxa escondida ao mês' : 'Parcela mensal';
    $('m1-label').textContent = embed ? 'Total parcelado' : 'Total pago';
    $('m2-label').textContent = embed ? 'Juros embutidos' : 'Total de juros';

    if (reads.some(function (r) { return r.status === 'error'; })) {
      emptyView(label, 'Há campos com erro.', 'invalid', 'Corrija os campos destacados em vermelho para ver o resultado.');
      return;
    }
    if (reads.some(function (r) { return r.status === 'empty'; })) {
      emptyView(label, 'Preencha os campos ao lado.', 'empty', '');
      return;
    }

    var pv, i, n, parcela, big, bigFmt, sub;
    if (!embed) {
      pv = reads[0].value; i = reads[1].value / 100; n = reads[2].value;
    } else {
      pv = reads[0].value; var p = reads[1].value; n = reads[2].value;
      i = hiddenRate(pv, p, n);
      if (i === null) {
        emptyView(label, 'Sem juros embutidos.', 'invalid', 'As parcelas somam ' + money(p * n) + ', menos que o preço à vista de ' + money(pv) + '. Confira os valores: neste caso o parcelado sai mais barato.');
        return;
      }
    }

    var price = priceSchedule(pv, i, n);
    var sac = sacSchedule(pv, i, n);
    var total = embed ? round2(reads[1].value * n) : price.total;
    var juros = round2(total - pv);
    var ano = annualRate(i);

    setState('ok', '');
    if (exampleBadge) exampleBadge.hidden = !isExample;
    resLabel.textContent = label;
    if (!embed) {
      big = price.parcela; bigFmt = money;
      sub = n === 1 ? 'Parcela única' : n + ' parcelas fixas' + (i === 0 ? ', sem juros' : '');
    } else {
      big = i * 100; bigFmt = function (v) { return pct(v, 2); };
      sub = i === 0 ? 'O parcelado não tem juros embutidos.' : 'É o juros que o parcelado esconde, em ' + n + ' parcelas.';
    }
    tween(resBig, lastBig, big, bigFmt); lastBig = big;
    resSub.textContent = sub;
    $('m1').textContent = money(total);
    $('m2').textContent = money(juros);
    $('m3').textContent = fmtAnnual(ano);
    paintDonut(pv, juros, total);

    peekSet(embed ? 'Taxa ao mês' : 'Parcela', embed ? pct(i * 100, 2) : money(price.parcela), embed ? 'Juros' : 'Total', embed ? money(juros) : money(total));
    lastResult = { mode: mode, pv: pv, i: i, n: n, parcela: embed ? reads[1].value : price.parcela, total: total, juros: juros, ano: ano };
    renderCompare({ pv: pv, i: i, n: n, price: price, sac: sac });

    // texto para leitor de tela: só o valor final, sem a animação
    clearTimeout(liveTimer);
    liveTimer = setTimeout(function () {
      $('res-live').textContent = embed
        ? 'Taxa escondida de ' + pct(i * 100, 2) + ' ao mês, ' + fmtAnnual(ano) + ' ao ano. Total parcelado ' + money(total) + ', com ' + money(juros) + ' de juros.'
        : 'Parcela de ' + money(price.parcela) + ', em ' + n + ' vezes. Total pago ' + money(total) + ', com ' + money(juros) + ' de juros. Taxa de ' + fmtAnnual(ano) + ' ao ano.';
    }, 500);
  }

  /* =====================================================
     6) PRICE x SAC
     ===================================================== */
  function fillRows(tbody, rows) {
    tbody.textContent = '';
    var frag = document.createDocumentFragment();
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      [String(r.k), money(r.parcela), money(r.juros), money(r.amort), money(r.saldo)].forEach(function (t, idx) {
        var td = document.createElement(idx === 0 ? 'th' : 'td');
        if (idx === 0) td.scope = 'row';
        td.textContent = t; tr.appendChild(td);
      });
      frag.appendChild(tr);
    });
    tbody.appendChild(frag);
  }

  function renderCompare(c) {
    var lead = $('cmp-lead');
    var ids = ['p-parcela', 'p-total', 'p-juros', 's-primeira', 's-ultima', 's-total', 's-juros'];
    if (!c) {
      lead.textContent = 'Preencha a calculadora acima para comparar.';
      ids.forEach(function (id) { $(id).textContent = '—'; });
      $('rows-price').textContent = ''; $('rows-sac').textContent = '';
      return;
    }
    $('p-parcela').textContent = money(c.price.parcela);
    $('p-total').textContent = money(c.price.total);
    $('p-juros').textContent = money(c.price.juros);
    $('s-primeira').textContent = money(c.sac.primeira);
    $('s-ultima').textContent = money(c.sac.ultima);
    $('s-total').textContent = money(c.sac.total);
    $('s-juros').textContent = money(c.sac.juros);
    fillRows($('rows-price'), c.price.rows);
    fillRows($('rows-sac'), c.sac.rows);

    var base = money(c.pv) + ' em ' + c.n + 'x a ' + pct(c.i * 100, 2) + ' ao mês';
    var diff = round2(c.price.juros - c.sac.juros), first = round2(c.sac.primeira - c.price.parcela);
    if (c.i === 0 || Math.abs(diff) < 0.01) lead.textContent = base + ': sem juros, as duas formas dão o mesmo total.';
    else if (c.n === 1) lead.textContent = base + ': com uma parcela só, Price e SAC são iguais.';
    else {
      lead.textContent = '';
      lead.append(base + ': a SAC paga ');
      var s = document.createElement('strong'); s.textContent = money(diff) + ' a menos de juros'; lead.append(s);
      lead.append(' que a Price, mas a primeira parcela é ' + money(first) + ' maior.');
    }
  }

  /* =====================================================
     7) POR QUE IMPORTA (3 cenários, mesma conta)
     ===================================================== */
  var CASES = [{ i: 0, nome: 'Sem juros' }, { i: 2, nome: 'Juros de 2% ao mês' }, { i: 5, nome: 'Juros de 5% ao mês' }];
  function renderCases() {
    var ul = $('cases'), pv = 3000, n = 12;
    CASES.forEach(function (c) {
      var s = priceSchedule(pv, c.i / 100, n), jp = s.total > 0 ? s.juros / s.total * 100 : 0;
      var li = document.createElement('li'); li.className = 'case';
      var h = document.createElement('h3'); h.textContent = c.nome;
      var big = document.createElement('p'); big.className = 'case__parcela';
      big.append(money(s.parcela)); var sm = document.createElement('small'); sm.textContent = ' por mês, ' + n + 'x'; big.append(sm);
      var bar = document.createElement('div'); bar.className = 'case__bar'; bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', pct(100 - jp, 0) + ' principal e ' + pct(jp, 0) + ' juros');
      var bp = document.createElement('i'); bp.className = 'p'; bp.style.width = (100 - jp) + '%';
      var bj = document.createElement('i'); bj.className = 'j'; bj.style.width = jp + '%';
      bar.append(bp, bj);
      var dl = document.createElement('dl'); dl.className = 'case__rows';
      [['Total pago', money(s.total), ''], ['Juros', money(s.juros), 'j']].forEach(function (r) {
        var d = document.createElement('div'); if (r[2]) d.className = r[2];
        var dt = document.createElement('dt'); dt.textContent = r[0]; var dd = document.createElement('dd'); dd.textContent = r[1];
        d.append(dt, dd); dl.appendChild(d);
      });
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--ghost'; b.textContent = 'Testar na calculadora';
      b.addEventListener('click', function () { applyPreset({ mode: 'price', valor: pv, taxa: c.i, n: n }); scrollToCalc(); });
      li.append(h, big, bar, dl, b); ul.appendChild(li);
    });
  }

  /* =====================================================
     8) EXEMPLOS, COPIAR, LIMPAR
     ===================================================== */
  var PRESETS = {
    mil:     { mode: 'price', valor: 1000, taxa: 2, n: 12 },
    cinco:   { mode: 'price', valor: 5000, taxa: 2, n: 24 },
    celular: { mode: 'price', valor: 2800, taxa: 3.5, n: 10 },   // taxa fictícia
    vista:   { mode: 'embed', avista: 1000, parcela: 110, n: 10 } // exemplo verificado: ≈ 1,77% ao mês
  };
  var chips = Array.prototype.slice.call(document.querySelectorAll('[data-preset]'));
  function clearPresets() { chips.forEach(function (c) { c.classList.remove('is-on'); c.removeAttribute('aria-pressed'); }); }
  function applyPreset(p, chip) {
    modeTabs.select($(p.mode === 'embed' ? 'tab-embed' : 'tab-price'), false);
    if (p.mode === 'embed') { setField('b-avista', p.avista, { silent: true }); setField('b-parcela', p.parcela, { silent: true }); setField('b-n', p.n, { silent: true }); }
    else { setField('a-valor', p.valor, { silent: true }); setField('a-taxa', p.taxa, { silent: true }); setField('a-n', p.n, { silent: true }); }
    setExample(true);
    update();
    clearPresets();
    if (chip) { chip.classList.add('is-on'); chip.setAttribute('aria-pressed', 'true'); }
    saveState();
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { applyPreset(PRESETS[c.dataset.preset], c); }); });

  function scrollToCalc() {
    $('calculadora').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    var first = mode === 'embed' ? $('b-avista') : $('a-valor');
    setTimeout(function () { first.focus({ preventScroll: true }); }, reduceMotion ? 0 : 450);
  }

  var statusEl = $('actions-status'), statusTimer = 0;
  function say(msg, err) {
    statusEl.textContent = msg; statusEl.classList.toggle('is-error', !!err);
    clearTimeout(statusTimer); statusTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function resultText() {
    var r = lastResult; if (!r) return '';
    if (r.mode === 'embed') {
      return plain('Juros embutidos: preço à vista ' + money(r.pv) + ' ou ' + r.n + ' parcelas de ' + money(r.parcela) + '.\n' +
        'Taxa escondida: ' + pct(r.i * 100, 2) + ' ao mês (' + fmtAnnual(r.ano) + ').\n' +
        'Total parcelado: ' + money(r.total) + ' | Juros: ' + money(r.juros) + '\n' +
        'Simulação pela Tabela Price. Não inclui tarifas, seguros nem IOF. Não é conselho de investimento.');
    }
    return plain('Parcelamento: ' + money(r.pv) + ' em ' + r.n + 'x a ' + pct(r.i * 100, 2) + ' ao mês (' + fmtAnnual(r.ano) + ').\n' +
      'Parcela: ' + money(r.parcela) + ' | Total pago: ' + money(r.total) + ' | Juros: ' + money(r.juros) + '\n' +
      'Simulação pela Tabela Price. Não inclui tarifas, seguros nem IOF. Não é conselho de investimento.');
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove(); return ok;
  }
  $('btn-copy').addEventListener('click', function () {
    var text = resultText();
    if (!text) { say('Preencha os campos para ter um resultado a copiar.', true); return; }
    var done = function () { say('Resultado copiado.'); };
    var fail = function () { if (fallbackCopy(text)) done(); else say('Não foi possível copiar. Selecione o resultado e copie à mão.', true); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fail); else fail();
  });

  $('btn-clear').addEventListener('click', function () {
    Object.keys(FIELDS).forEach(function (id) { setField(id, null, { silent: true }); });
    setExample(false); clearPresets(); update(); saveState();
    say('Campos limpos.');
    (mode === 'embed' ? $('b-avista') : $('a-valor')).focus();
  });

  /* =====================================================
     9) INÍCIO: restaura estado salvo ou carrega exemplo fictício verificado (R$ 10.000 em 24x a 2% ao mês = R$ 528,71)
     ===================================================== */
  if (!loadState()) {
    setField('a-valor', 10000, { silent: true }); setField('a-taxa', 2, { silent: true }); setField('a-n', 24, { silent: true });
    setField('b-avista', 1000, { silent: true }); setField('b-parcela', 110, { silent: true }); setField('b-n', 10, { silent: true });
    setExample(true);
  }
  renderCases();
  update();
  ready = true;
  $('res-live').textContent = '';

  // rolagem suave até as âncoras respeita prefers-reduced-motion via CSS (scroll-behavior)
})();
