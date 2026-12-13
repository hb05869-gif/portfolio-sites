/* Orçamento Pronto: gerador de orçamento e proposta para ME e MEI.
   JavaScript puro, sem biblioteca e sem servidor. Dinheiro em centavos inteiros (BigInt): nada de ponto flutuante nas contas.
   Quantidade com até 3 casas, valor com até 2, desconto % com até 2. Arredondamento: meio centavo sobe.
   Os dados ficam só no localStorage deste navegador. */
(function () {
  'use strict';

  var KEY = 'orcamento-pronto-v1', KEY_LIST = 'orcamento-pronto-saved-v1', MAX_ITEMS = 50, MAX_SAVED = 12;
  var doc = document;
  var $ = function (id) { return doc.getElementById(id); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) { e.className = cls; }
    if (text != null) { e.textContent = text; }
    return e;
  }
  function uid() { return 'i' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function newItem(d, q, u) { return { id: uid(), desc: d || '', qty: q || '', unit: u || '', t: {} }; }
  function blank() {
    return { emissor: '', contato: '', cliente: '', numero: '', data: today(), items: [newItem()], dtipo: 'pct', dval: '',
      prazo: '', validade: '', pagto: '', obs: '' };
  }

  // O que o exemplo preenche de fictício. O selo "Exemplo fictício" vale enquanto qualquer um destes ainda estiver na proposta,
  // então trocar só o nome não esconde o resto (contato .invalid, prazo de exemplo...).
  var EX = { emissor: 'Estúdio Exemplo (fictício)', contato: 'contato@exemplo.invalid', cliente: 'Cliente Exemplo (fictício)',
    obs: 'Valores e condições de exemplo, inventados para demonstrar a ferramenta.' };
  function exampleLeft(st) {
    var out = [];
    if (st.emissor === EX.emissor) { out.push('nome'); }
    if (st.contato === EX.contato) { out.push('contato'); }
    if (st.cliente === EX.cliente) { out.push('cliente'); }
    if (/^exemplo:/i.test(st.prazo)) { out.push('prazo'); }
    if (/^exemplo:/i.test(st.validade)) { out.push('validade'); }
    if (/^exemplo:/i.test(st.pagto)) { out.push('pagamento'); }
    if (st.obs === EX.obs) { out.push('observações'); }
    return out;
  }

  var state = blank();

  /* ---------- números ---------- */
  // Lê "1.234,56", "1234,56", "2,5", "1.5" e devolve o valor multiplicado por 10^casas, como BigInt.
  function parseDec(raw, maxDec) {
    var s = String(raw).replace(/R\$/gi, '').replace(/%/g, '').replace(/\s/g, '');
    if (s === '') { return { empty: true }; }
    if (s.charAt(0) === '-') { return { err: 'neg' }; }
    if (!/^[0-9.,]+$/.test(s)) { return { err: 'chars' }; }
    var ip, fp = '', ci = s.indexOf(',');
    if (ci >= 0) {
      if (s.indexOf(',', ci + 1) >= 0) { return { err: 'fmt' }; }
      ip = s.slice(0, ci); fp = s.slice(ci + 1);
      if (ip.indexOf('.') >= 0) {
        if (!/^\d{1,3}(\.\d{3})+$/.test(ip)) { return { err: 'fmt' }; }
        ip = ip.replace(/\./g, '');
      }
      if (fp.indexOf('.') >= 0) { return { err: 'fmt' }; }
    } else if (s.indexOf('.') >= 0) {
      var parts = s.split('.');
      if (parts.length === 2 && parts[1].length >= 1 && parts[1].length <= maxDec && parts[1].length !== 3) { ip = parts[0]; fp = parts[1]; }
      else if (/^\d{1,3}(\.\d{3})+$/.test(s)) { ip = s.replace(/\./g, ''); }
      else { return { err: 'fmt' }; }
    } else { ip = s; }
    if (ip === '') { ip = '0'; }
    if (!/^\d+$/.test(ip) || (fp !== '' && !/^\d+$/.test(fp))) { return { err: 'fmt' }; }
    if (fp.length > maxDec) { return { err: 'dec' }; }
    while (fp.length < maxDec) { fp += '0'; }
    return { v: BigInt(ip + fp) };
  }
  function group(ip) { return ip.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function fmtMoney(c) {
    var neg = c < 0n; if (neg) { c = -c; }
    var s = c.toString(); while (s.length < 3) { s = '0' + s; }
    return (neg ? '-' : '') + 'R$ ' + group(s.slice(0, -2)) + ',' + s.slice(-2);
  }
  function fmtScaled(v, dec) { // 2500n, 3 -> "2,5"
    var s = v.toString(); while (s.length <= dec) { s = '0' + s; }
    var ip = s.slice(0, s.length - dec), fp = s.slice(s.length - dec).replace(/0+$/, '');
    return group(ip) + (fp ? ',' + fp : '');
  }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }

  var MSG = {
    blankQ: 'Informe a quantidade.', blankU: 'Informe o valor unitário.',
    zero: 'A quantidade precisa ser maior que zero.', neg: 'Use um número sem sinal de menos.',
    chars: 'Use só números e vírgula, como 2,5.', fmt: 'Número inválido. Use vírgula nos decimais, como 2,5.',
    decQ: 'Use até 3 casas depois da vírgula.', decU: 'Use até 2 casas depois da vírgula.',
    maxQ: 'Quantidade acima de 99.999,999.', maxU: 'Valor acima de R$ 9.999.999,99.',
    pctmax: 'A porcentagem não pode passar de 100.', decP: 'Use até 2 casas depois da vírgula.'
  };

  /* ---------- cálculo ---------- */
  function compute(st) {
    var lines = [], sub = 0n, bad = 0, ok = 0;
    st.items.forEach(function (it, idx) {
      var d = it.desc.trim(), q = parseDec(it.qty, 3), u = parseDec(it.unit, 2);
      var L = { id: it.id, idx: idx, desc: d, empty: !d && q.empty && u.empty, q: null, u: null, total: null, eq: null, eu: null };
      if (!L.empty) {
        if (q.empty) { L.eq = 'blankQ'; } else if (q.err) { L.eq = q.err === 'dec' ? 'decQ' : q.err; }
        else if (q.v === 0n) { L.eq = 'zero'; } else if (q.v > 99999999n) { L.eq = 'maxQ'; } else { L.q = q.v; }
        if (u.empty) { L.eu = 'blankU'; } else if (u.err) { L.eu = u.err === 'dec' ? 'decU' : u.err; }
        else if (u.v > 999999999n) { L.eu = 'maxU'; } else { L.u = u.v; }
        if (L.q !== null && L.u !== null) { L.total = (L.q * L.u + 500n) / 1000n; sub += L.total; ok++; } else { bad++; }
      }
      lines.push(L);
    });
    var disc = 0n, derr = null, pct = null, dp = parseDec(st.dval, 2);
    if (!dp.empty) {
      if (dp.err) { derr = dp.err === 'dec' ? 'decP' : dp.err; }
      else if (st.dtipo === 'pct') {
        if (dp.v > 10000n) { derr = 'pctmax'; } else { pct = dp.v; disc = (sub * dp.v + 5000n) / 10000n; }
      } else if (dp.v > sub) { derr = 'brlmax'; } else { disc = dp.v; }
    }
    return { lines: lines, sub: sub, disc: disc, pct: pct, derr: derr, total: sub - disc, ok: ok, bad: bad };
  }

  /* ---------- texto do WhatsApp ---------- */
  function plain(s) { return s.replace(/ /g, ' '); }
  function waText(st, c) {
    var out = [], head = '*Proposta' + (st.numero.trim() ? ' nº ' + st.numero.trim() : '') + '*';
    if (st.emissor.trim()) { head += ' — ' + st.emissor.trim(); }
    out.push(head);
    if (st.cliente.trim()) { out.push('Para: ' + st.cliente.trim()); }
    if (fmtDate(st.data)) { out.push('Data: ' + fmtDate(st.data)); }
    if (exampleLeft(st).length) { out.push('(Exemplo fictício, não é uma proposta real.)'); }
    var n = 0, items = [];
    c.lines.forEach(function (L) {
      if (L.total === null) { return; }
      n++;
      items.push(n + '. ' + (L.desc || 'Item ' + (L.idx + 1)) + ': ' + fmtScaled(L.q, 3) + ' × ' + plain(fmtMoney(L.u)) + ' = ' + plain(fmtMoney(L.total)));
    });
    if (items.length) { out.push('', '*Itens*'); out = out.concat(items); }
    out.push('');
    if (c.disc > 0n) {
      out.push('Subtotal: ' + plain(fmtMoney(c.sub)));
      out.push('Desconto' + (c.pct !== null ? ' (' + fmtScaled(c.pct, 2) + '%)' : '') + ': − ' + plain(fmtMoney(c.disc)));
    }
    out.push('*Total: ' + plain(fmtMoney(c.total)) + '*');
    var cond = [];
    if (st.prazo.trim()) { cond.push('Prazo de entrega: ' + st.prazo.trim()); }
    if (st.validade.trim()) { cond.push('Validade: ' + st.validade.trim()); }
    if (st.pagto.trim()) { cond.push('Pagamento: ' + st.pagto.trim()); }
    if (st.obs.trim()) { cond.push('Observações: ' + st.obs.trim()); }
    if (cond.length) { out.push('', cond.join('\n')); }
    if (st.contato.trim()) { out.push('', 'Contato: ' + st.contato.trim()); }
    return out.join('\n');
  }

  /* ---------- folha (prévia) ---------- */
  function ph(text) { return el('span', 'ph', text); }
  function renderSheet(c) {
    var sh = $('sheet'); sh.textContent = '';
    sh.appendChild(el('div', 'sheet__band'));
    var inn = el('div', 'sheet__in'); sh.appendChild(inn);
    var left = exampleLeft(state);
    if (left.length) { inn.appendChild(el('p', 'sheet__flag', 'Exemplo fictício: ainda há dados de exemplo nesta proposta (' + left.join(', ') + '). Troque antes de enviar.')); }

    var head = el('header', 'sh__head');
    var from = el('div', 'sh__from');
    var who = el('p', 'sh__who'); if (state.emissor.trim()) { who.textContent = state.emissor.trim(); } else { who.appendChild(ph('Seu nome ou empresa')); }
    from.appendChild(who);
    if (state.contato.trim()) { from.appendChild(el('p', 'sh__contact', state.contato.trim())); }
    var meta = el('div', 'sh__meta');
    var t = el('h3', 'sh__title', 'Proposta' + (state.numero.trim() ? ' nº ' + state.numero.trim() : '')); t.id = 'sh-title';
    meta.appendChild(t);
    if (fmtDate(state.data)) { meta.appendChild(el('p', 'sh__date', 'Emitida em ' + fmtDate(state.data))); }
    head.appendChild(from); head.appendChild(meta); inn.appendChild(head);

    var to = el('p', 'sh__to'); to.appendChild(el('span', 'sh__lbl', 'Para'));
    if (state.cliente.trim()) { to.appendChild(el('strong', null, state.cliente.trim())); } else { to.appendChild(ph('Nome do cliente')); }
    inn.appendChild(to);

    var tb = el('table', 'sh__tab');
    var cap = el('caption', 'sr', 'Itens da proposta'); tb.appendChild(cap);
    var th = el('thead'), tr = el('tr');
    ['Descrição', 'Qtd.', 'Valor unit.', 'Subtotal'].forEach(function (h, i) { var x = el('th', i ? 'num' : null, h); x.scope = 'col'; tr.appendChild(x); });
    th.appendChild(tr); tb.appendChild(th);
    var body = el('tbody'), shown = 0;
    c.lines.forEach(function (L) {
      if (L.total === null) { return; }
      shown++;
      var r = el('tr');
      r.appendChild(el('td', 'd', L.desc || 'Item ' + (L.idx + 1)));
      var q = el('td', 'num q', fmtScaled(L.q, 3)); q.setAttribute('data-l', 'Qtd.');
      var u = el('td', 'num u', fmtMoney(L.u)); u.setAttribute('data-l', 'Valor unit.');
      var s = el('td', 'num s', fmtMoney(L.total)); s.setAttribute('data-l', 'Subtotal');
      r.appendChild(q); r.appendChild(u); r.appendChild(s); body.appendChild(r);
    });
    if (!shown) {
      var er = el('tr', 'sh__none'), ec = el('td'); ec.colSpan = 4; ec.appendChild(ph('Os itens aparecem aqui quando você preencher quantidade e valor.')); er.appendChild(ec); body.appendChild(er);
    }
    tb.appendChild(body); inn.appendChild(tb);

    var tot = el('dl', 'sh__tot');
    function row(k, v, cls) { var w = el('div', cls || null); w.appendChild(el('dt', null, k)); w.appendChild(el('dd', null, v)); tot.appendChild(w); }
    if (c.disc > 0n) {
      row('Subtotal', fmtMoney(c.sub));
      row('Desconto' + (c.pct !== null ? ' (' + fmtScaled(c.pct, 2) + '%)' : ''), '− ' + fmtMoney(c.disc), 'sh__disc');
    }
    row('Total', fmtMoney(c.total), 'sh__grand');
    inn.appendChild(tot);

    var cond = el('dl', 'sh__cond'), nc = 0;
    function crow(k, v) { if (!v.trim()) { return; } nc++; var w = el('div'); w.appendChild(el('dt', null, k)); w.appendChild(el('dd', null, v.trim())); cond.appendChild(w); }
    crow('Prazo de entrega', state.prazo); crow('Validade da proposta', state.validade); crow('Forma de pagamento', state.pagto);
    if (nc) { inn.appendChild(cond); }
    if (state.obs.trim()) {
      var ob = el('section', 'sh__obs'); ob.appendChild(el('h4', null, 'Observações')); ob.appendChild(el('p', null, state.obs.trim())); inn.appendChild(ob);
    }
  }

  /* ---------- itens (formulário) ---------- */
  function errField(id, input, p, code) {
    var msg = code ? 'Erro: ' + MSG[code] : '';
    // só troca o texto quando muda, para o leitor de tela não repetir a mensagem a cada tecla
    if (p.textContent !== msg) { p.textContent = msg; }
    if (msg) { input.setAttribute('aria-invalid', 'true'); } else { input.removeAttribute('aria-invalid'); }
  }
  function buildItem(it, n) {
    var li = el('li', 'item'); li.setAttribute('data-id', it.id);
    var fs = el('fieldset', 'item__set'); li.appendChild(fs);
    fs.appendChild(el('legend', 'item__n', 'Item ' + n));
    var g = el('div', 'item__grid'); fs.appendChild(g);
    function field(cls, lab, key, attrs, described, tag) {
      var f = el('div', 'field ' + cls), id = key + '-' + it.id;
      var l = el('label', null, lab); l.htmlFor = id;
      var i = el(tag || 'input'); i.id = id;
      if (!tag) { i.type = 'text'; }
      i.setAttribute('data-k', key); i.spellcheck = tag === 'textarea'; i.value = it[key === 'd' ? 'desc' : key === 'q' ? 'qty' : 'unit'];
      Object.keys(attrs).forEach(function (a) { i.setAttribute(a, attrs[a]); });
      f.appendChild(l); f.appendChild(i);
      if (described) { i.setAttribute('aria-describedby', 'e' + id); }
      return f;
    }
    g.appendChild(field('item__d', 'Descrição', 'd', { maxlength: '120', rows: '1' }, false, 'textarea'));
    g.appendChild(field('item__q', 'Quantidade', 'q', { inputmode: 'decimal', maxlength: '14', placeholder: '1' }, true));
    g.appendChild(field('item__u', 'Valor (R$)', 'u', { inputmode: 'decimal', maxlength: '18', placeholder: '0,00' }, true));
    var sb = el('div', 'item__s'); sb.appendChild(el('span', 'item__slbl', 'Subtotal'));
    var o = el('output', 'item__sv', '—'); o.id = 's-' + it.id; o.setAttribute('for', 'q-' + it.id + ' u-' + it.id); sb.appendChild(o); g.appendChild(sb);
    var errs = el('div', 'item__errs');
    ['q', 'u'].forEach(function (k) { var p = el('p', 'err'); p.id = 'e' + k + '-' + it.id; p.setAttribute('aria-live', 'polite'); errs.appendChild(p); });
    g.appendChild(errs);
    var acts = el('div', 'item__acts');
    var dup = el('button', 'iconbtn'); dup.type = 'button'; dup.setAttribute('data-dup', it.id); dup.setAttribute('aria-label', 'Duplicar item ' + n); dup.disabled = state.items.length >= MAX_ITEMS;
    dup.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
    var rm = el('button', 'iconbtn iconbtn--rm'); rm.type = 'button'; rm.setAttribute('data-rm', it.id); rm.setAttribute('aria-label', 'Remover item ' + n);
    rm.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/></svg>';
    acts.appendChild(dup); acts.appendChild(rm);
    g.appendChild(acts);
    return li;
  }
  function renderItems() {
    var ol = $('items'); ol.textContent = '';
    state.items.forEach(function (it, i) { ol.appendChild(buildItem(it, i + 1)); });
    $('btn-add').disabled = state.items.length >= MAX_ITEMS;
  }

  /* ---------- atualização ---------- */
  var liveTimer = 0, lastLive = '', saveTimer = 0, armed = '';
  function update() {
    armed = '';
    var c = compute(state);
    state.items.forEach(function (it, i) {
      var L = c.lines[i], li = $('items').children[i]; if (!li) { return; }
      var q = $('q-' + it.id), u = $('u-' + it.id);
      errField('q', q, $('eq-' + it.id), L.eq && (L.eq.indexOf('blank') === 0 && !it.t.q ? null : L.eq));
      errField('u', u, $('eu-' + it.id), L.eu && (L.eu.indexOf('blank') === 0 && !it.t.u ? null : L.eu));
      $('s-' + it.id).textContent = L.total !== null ? fmtMoney(L.total) : '—';
    });
    var dv = $('f-dval'), de = $('e-dval');
    var dmsg = c.derr ? 'Erro: ' + (c.derr === 'brlmax' ? 'O desconto passa do subtotal (' + fmtMoney(c.sub) + '). Ele não foi aplicado.' : (MSG[c.derr] || '') + ' O desconto não foi aplicado.') : '';
    if (de.textContent !== dmsg) { de.textContent = dmsg; }
    if (c.derr) { dv.setAttribute('aria-invalid', 'true'); } else { dv.removeAttribute('aria-invalid'); }
    renderSheet(c);
    $('wa-text').value = waText(state, c);
    $('dock-total').textContent = fmtMoney(c.total);
    var hb = $('hintbar'), msgs = [];
    if (!c.ok) { msgs.push(c.bad ? 'Complete ou corrija o item para a proposta ter total.' : 'Preencha quantidade e valor de pelo menos um item para a proposta ter total.'); }
    if (c.bad && c.ok) { msgs.push(c.bad + (c.bad === 1 ? ' item incompleto ou com erro ficou' : ' itens incompletos ou com erro ficaram') + ' fora do total.'); }
    if (c.derr) { msgs.push('O desconto não foi aplicado: veja o aviso no campo Desconto.'); }
    var hmsg = msgs.join(' '); if (hb.textContent !== hmsg) { hb.textContent = hmsg; }
    window.clearTimeout(liveTimer);
    liveTimer = window.setTimeout(function () {
      var s = 'Total ' + plain(fmtMoney(c.total)) + ', ' + c.ok + (c.ok === 1 ? ' item.' : ' itens.');
      if (s !== lastLive) { lastLive = s; $('live').textContent = s; }
    }, 450);
    window.clearTimeout(saveTimer); saveTimer = window.setTimeout(save, 250);
    stick();
  }

  // A prévia fica à vista enquanto o formulário rola. Quando a folha passa da altura da tela,
  // só a barra de ações (Imprimir/WhatsApp) fica presa no topo para nunca sair da tela.
  var wide = window.matchMedia ? window.matchMedia('(min-width: 62.5em)') : { matches: false };
  var stickRaf = 0;
  function stick() {
    if (stickRaf) { return; }
    stickRaf = window.requestAnimationFrame(function () {
      stickRaf = 0;
      var pv = $('previa');
      pv.style.top = '';
      if (!wide.matches) { pv.classList.remove('preview--tall'); return; }
      pv.classList.toggle('preview--tall', pv.offsetHeight > window.innerHeight - 32);
    });
  }
  window.addEventListener('resize', stick);

  /* ---------- guardar e recuperar (só neste navegador) ---------- */
  function save() {
    var s = $('saved');
    try {
      var copy = JSON.parse(JSON.stringify(state)); copy.items.forEach(function (i) { delete i.t; });
      window.localStorage.setItem(KEY, JSON.stringify(copy));
      var d = new Date(); s.classList.remove('saved--warn'); s.textContent = 'Salvo neste aparelho às ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '.';
    } catch (e) { s.classList.add('saved--warn'); s.textContent = 'Este navegador não deixou salvar. O orçamento some ao fechar a página.'; }
  }
  // grava na hora ao sair da página, sem esperar o atraso de 250 ms
  window.addEventListener('pagehide', save);
  doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'hidden') { save(); } });
  function load() {
    try {
      var raw = window.localStorage.getItem(KEY); if (!raw) { return false; }
      var d = JSON.parse(raw), s = blank();
      ['emissor', 'contato', 'cliente', 'numero', 'data', 'dval', 'prazo', 'validade', 'pagto', 'obs'].forEach(function (k) { if (typeof d[k] === 'string') { s[k] = d[k].slice(0, 600); } });
      s.dtipo = d.dtipo === 'brl' ? 'brl' : 'pct';
      if (Array.isArray(d.items) && d.items.length) {
        s.items = d.items.slice(0, MAX_ITEMS).map(function (i) { return newItem(String(i.desc || '').slice(0, 120), String(i.qty || '').slice(0, 12), String(i.unit || '').slice(0, 14)); });
      }
      state = s; return true;
    } catch (e) { return false; }
  }

  /* ---------- orçamentos salvos localmente ---------- */
  var savedList = [];
  function loadSavedList() {
    try {
      var raw = window.localStorage.getItem(KEY_LIST);
      var arr = raw ? JSON.parse(raw) : [];
      savedList = Array.isArray(arr) ? arr.slice(0, MAX_SAVED) : [];
    } catch (e) { savedList = []; }
    renderSavedList();
  }
  function persistSavedList() {
    try { window.localStorage.setItem(KEY_LIST, JSON.stringify(savedList)); } catch (e) { /* sem espaço */ }
    renderSavedList();
  }
  function renderSavedList() {
    var box = $('savedlist'), ul = $('savedlist-ul'), sum = $('savedlist-sum');
    if (!box || !ul || !sum) { return; }
    box.hidden = savedList.length === 0;
    sum.textContent = 'Orçamentos salvos (' + savedList.length + ')';
    ul.textContent = '';
    savedList.forEach(function (entry) {
      var li = el('li', 'savedlist__item');
      var meta = el('div', 'savedlist__meta');
      meta.appendChild(el('span', 'savedlist__name', entry.label));
      meta.appendChild(el('span', 'savedlist__sub', entry.total + ' · ' + entry.when));
      var btns = el('div', 'savedlist__btns');
      var openBtn = el('button', 'btn btn--ghost', 'Abrir'); openBtn.type = 'button'; openBtn.setAttribute('data-open-saved', entry.id);
      var delBtn = el('button', 'btn btn--ghost', 'Excluir'); delBtn.type = 'button'; delBtn.setAttribute('data-del-saved', entry.id);
      btns.appendChild(openBtn); btns.appendChild(delBtn);
      li.appendChild(meta); li.appendChild(btns); ul.appendChild(li);
    });
  }

  /* ---------- avisos e desfazer ---------- */
  var undoSnap = null, toastTimer = 0, toastHasUndo = false;
  function showUndo() { $('btn-undo').hidden = !undoSnap; }
  function clearUndo() {
    if (!undoSnap) { return; }
    undoSnap = null;
    showUndo();
    $('toast-undo').hidden = true;
    if (toastHasUndo) { closeToast(); }
  }
  function startToastTimer() {
    window.clearTimeout(toastTimer);
    if (toastHasUndo || $('toast').hidden) { return; }
    toastTimer = window.setTimeout(closeToast, 6000);
  }
  function toast(msg, undo) {
    window.clearTimeout(toastTimer);
    $('toast-text').textContent = ''; $('toast').hidden = false;
    window.setTimeout(function () { $('toast-text').textContent = msg; }, 60);
    if (undo) { undoSnap = undo; toastHasUndo = true; } else { toastHasUndo = false; }
    $('toast-undo').hidden = !undo; showUndo();
    startToastTimer();
  }
  function snap() { var c = JSON.parse(JSON.stringify(state)); return c; }
  function restore(c) {
    c.items = c.items.map(function (i) { i.t = {}; return i; });
    state = c; fillForm(); renderItems(); update();
  }

  /* ---------- formulário <-> estado ---------- */
  var MAP = { 'f-emissor': 'emissor', 'f-contato': 'contato', 'f-cliente': 'cliente', 'f-numero': 'numero', 'f-data': 'data', 'f-dtipo': 'dtipo', 'f-dval': 'dval', 'f-prazo': 'prazo', 'f-validade': 'validade', 'f-pagto': 'pagto', 'f-obs': 'obs' };
  function fillForm() { Object.keys(MAP).forEach(function (id) { $(id).value = state[MAP[id]]; }); }

  function init() {
    var had = load();
    loadSavedList();
    fillForm(); renderItems(); update();
    if (had) {
      var any = state.emissor || state.cliente || state.items.some(function (i) { return i.desc || i.qty || i.unit; });
      if (any) { toast('Último orçamento recuperado deste aparelho.'); }
    }
  }

  $('formulario').addEventListener('input', function (e) {
    var t = e.target, id = t.id;
    clearUndo();
    if (MAP[id]) { state[MAP[id]] = t.value; if (id === 'f-dtipo') { $('f-dval').placeholder = t.value === 'pct' ? '0' : '0,00'; } update(); return; }
    var k = t.getAttribute('data-k'); if (!k) { return; }
    var li = t.closest('.item'); var it = state.items.filter(function (x) { return x.id === li.getAttribute('data-id'); })[0];
    if (k === 'd') { it.desc = t.value; } else if (k === 'q') { it.qty = t.value; } else { it.unit = t.value; }
    update();
  });
  $('formulario').addEventListener('focusout', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k || k === 'd') { return; }
    var li = e.target.closest('.item'); var it = state.items.filter(function (x) { return x.id === li.getAttribute('data-id'); })[0];
    if (it && !it.t[k]) { it.t[k] = true; update(); }
  });
  $('formulario').addEventListener('click', function (e) {
    var dup = e.target.closest('[data-dup]');
    if (dup) {
      if (state.items.length >= MAX_ITEMS) { return; }
      clearUndo();
      var did = dup.getAttribute('data-dup'), didx = state.items.map(function (x) { return x.id; }).indexOf(did);
      if (didx < 0) { return; }
      var src = state.items[didx], copy = newItem(src.desc, src.qty, src.unit);
      state.items.splice(didx + 1, 0, copy);
      renderItems(); update();
      var df = $('d-' + copy.id); if (df) { df.focus(); }
      toast('Item ' + (didx + 1) + ' duplicado.');
      return;
    }
    var openS = e.target.closest('[data-open-saved]');
    if (openS) {
      var sid = openS.getAttribute('data-open-saved');
      var found = savedList.filter(function (x) { return x.id === sid; })[0];
      if (!found) { return; }
      var beforeOpen = snap();
      restore(JSON.parse(JSON.stringify(found.data)));
      toast('Orçamento "' + found.label + '" carregado.', beforeOpen);
      return;
    }
    var delS = e.target.closest('[data-del-saved]');
    if (delS) {
      var xid = delS.getAttribute('data-del-saved');
      savedList = savedList.filter(function (x) { return x.id !== xid; });
      persistSavedList();
      toast('Cópia removida da lista.');
      return;
    }
    var b = e.target.closest('[data-rm]'); if (!b) { return; }
    var id = b.getAttribute('data-rm'), idx = state.items.map(function (x) { return x.id; }).indexOf(id), before = snap();
    if (state.items.length === 1) { state.items[0] = newItem(); } else { state.items.splice(idx, 1); }
    renderItems(); update();
    var rows = $('items').children, target = rows[Math.min(idx, rows.length - 1)];
    var f = target && target.querySelector('textarea, input'); if (f) { f.focus(); }
    toast('Item ' + (idx + 1) + ' removido.', before);
  });
  // Enter nunca envia o formulário; no valor do último item ele adiciona outro item e vai para a descrição.
  $('formulario').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') { return; }
    e.preventDefault();
    if (e.target.getAttribute('data-k') === 'u' && state.items.length < MAX_ITEMS) {
      var li = e.target.closest('.item');
      if (li === $('items').lastElementChild) { $('btn-add').click(); }
    }
  });

  $('btn-add').addEventListener('click', function () {
    if (state.items.length >= MAX_ITEMS) { return; }
    clearUndo();
    var it = newItem(); state.items.push(it); renderItems(); update();
    $('d-' + it.id).focus();
  });
  $('btn-salvar-copia').addEventListener('click', function () {
    var c = compute(state);
    var lbl = (state.cliente.trim() || 'Sem cliente') + (state.numero.trim() ? ' · nº ' + state.numero.trim() : '');
    var d = new Date();
    var when = pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    var copyData = snap(); copyData.items.forEach(function (i) { delete i.t; });
    savedList.unshift({ id: uid(), label: lbl, total: plain(fmtMoney(c.total)), when: when, data: copyData });
    if (savedList.length > MAX_SAVED) { savedList = savedList.slice(0, MAX_SAVED); }
    persistSavedList();
    $('savedlist').open = true;
    toast('Cópia salva em "Orçamentos salvos".');
  });
  $('btn-limpar').addEventListener('click', function () {
    var before = snap(); state = blank(); fillForm(); renderItems(); update();
    toast('Orçamento limpo.', before);
  });
  $('btn-exemplo').addEventListener('click', function () {
    var before = snap();
    state = blank();
    state.emissor = EX.emissor; state.contato = EX.contato; state.cliente = EX.cliente; state.numero = '001';
    state.items = [newItem('Manutenção mensal do site', '1', '450,00'), newItem('Página extra', '3', '120,00'), newItem('Hora de suporte', '2,5', '80,00')];
    state.dtipo = 'pct'; state.dval = '10';
    state.prazo = 'Exemplo: 5 dias úteis após a confirmação'; state.validade = 'Exemplo: 7 dias a partir da emissão';
    state.pagto = 'Exemplo: Pix na aprovação'; state.obs = EX.obs;
    fillForm(); renderItems(); update();
    toast('Exemplo fictício carregado.', before);
  });
  function doUndo() {
    if (!undoSnap) { return; }
    var s = undoSnap; undoSnap = null; toastHasUndo = false; restore(s); toast('Desfeito.'); showUndo();
  }
  $('toast-undo').addEventListener('click', doUndo);
  $('btn-undo').addEventListener('click', doUndo);
  function closeToast() { window.clearTimeout(toastTimer); toastHasUndo = false; $('toast').hidden = true; }
  $('toast-close').addEventListener('click', closeToast);
  $('toast').addEventListener('mouseenter', function () { window.clearTimeout(toastTimer); });
  $('toast').addEventListener('mouseleave', startToastTimer);
  $('toast').addEventListener('focusin', function () { window.clearTimeout(toastTimer); });
  $('toast').addEventListener('focusout', startToastTimer);
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('toast').hidden) { closeToast(); } });

  /* ---------- imprimir e copiar ---------- */
  var oldTitle = doc.title;
  window.addEventListener('beforeprint', function () {
    oldTitle = doc.title;
    doc.title = 'Proposta' + (state.numero.trim() ? ' ' + state.numero.trim() : '') + (state.cliente.trim() ? ' - ' + state.cliente.trim() : '');
  });
  window.addEventListener('afterprint', function () { doc.title = oldTitle; });
  // Item com erro fica fora da folha e do total: o primeiro toque avisa, o segundo segue assim mesmo.
  function guard(kind) {
    var c = compute(state);
    if (c.bad && armed !== kind) {
      armed = kind;
      toast(c.bad + (c.bad === 1 ? ' item com erro fica' : ' itens com erro ficam') + ' fora da proposta. Corrija, ou use o botão de novo para seguir assim mesmo.');
      return false;
    }
    armed = ''; return true;
  }
  $('btn-print').addEventListener('click', function () { if (guard('print')) { window.print(); } });

  function fallbackCopy(text) {
    var ta = el('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    doc.body.appendChild(ta); ta.select();
    var ok = false; try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(ta); return ok;
  }
  $('btn-copy').addEventListener('click', function () {
    if (!guard('copy')) { return; }
    var text = $('wa-text').value;
    function done(ok) {
      if (ok) { toast('Texto copiado. Cole na conversa do WhatsApp.'); }
      else { $('wa').open = true; toast('Não foi possível copiar sozinho. O texto está aberto abaixo: selecione e copie.'); $('wa-text').focus(); $('wa-text').select(); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); }); }
    else { done(fallbackCopy(text)); }
  });

  init();
})();
