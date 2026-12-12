/* Controle de Caixa para ME e MEI — JavaScript puro, sem biblioteca, sem servidor.
   Os lançamentos ficam só no localStorage deste navegador. Valores em centavos (inteiros), para a conta nunca ter erro de arredondamento. */
(function () {
  'use strict';
  var doc = document;
  var KEY = 'controle-caixa-me-mei:v1';
  var MAX_CENTS = 99999999999;   // R$ 999.999.999,99

  var CATS = {
    entrada: [['vendas', 'Vendas'], ['servicos', 'Serviços'], ['outros', 'Outros']],
    saida: [['fornecedor', 'Fornecedor'], ['aluguel', 'Aluguel'], ['das', 'DAS'], ['prolabore', 'Pró-labore'], ['outros', 'Outros']]
  };
  var TIPO_NOME = { entrada: 'Entrada', saida: 'Saída' };
  function catName(tipo, key) {
    var l = CATS[tipo] || [];
    for (var i = 0; i < l.length; i++) { if (l[i][0] === key) { return l[i][1]; } }
    return key;
  }
  function isDono(e) { return e.type === 'saida' && e.cat === 'prolabore'; }

  var $ = function (id) { return doc.getElementById(id); };
  var el = {
    mes: $('mes'), ant: $('mes-ant'), prox: $('mes-prox'),
    totIn: $('tot-in'), totOut: $('tot-out'), totEmp: $('tot-emp'), totDono: $('tot-dono'), totSobra: $('tot-sobra'), sobraBox: $('tot-sobra-box'),
    form: $('form'), id: $('f-id'), data: $('f-data'), cat: $('f-cat'), desc: $('f-desc'), valor: $('f-valor'), submit: $('f-submit'), cancel: $('f-cancel'),
    eData: $('e-data'), eDesc: $('e-desc'), eValor: $('e-valor'), hintCat: $('hint-cat'), status: $('status'), formT: $('form-t'),
    chart: $('chart'), chartEmpty: $('chart-empty'), rows: $('rows'), table: $('table'), empty: $('empty'), emptyDemo: $('empty-demo'), demo: $('demo'),
    listMes: $('list-mes'), listT: $('list-t'), csv: $('csv'), count: $('count'), wipe: $('wipe'), dlg: $('wipe-dlg'), warn: $('storage-warn')
  };

  /* ---------- dinheiro e datas ---------- */
  var BRL = typeof Intl !== 'undefined' ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }) : null;
  function fmt(cents) {
    var neg = cents < 0, a = Math.abs(cents);
    var s = BRL ? BRL.format(a / 100) : 'R$\u00a0' + (a / 100).toFixed(2).replace('.', ',');
    return (neg ? '\u2212' : '') + s;   // o espaço entre R$ e o número é não separável: o valor não quebra de linha
  }
  // lê "1.234,56", "1234,56", "1234.56", "12,5", "R$ 10"; devolve centavos inteiros ou null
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
  function validDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) { return false; }
    var y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10), t = new Date(Date.UTC(y, m - 1, d));
    return y >= 2000 && y <= 2100 && t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
  }
  function todayISO() { var t = new Date(); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var MES_FMT = typeof Intl !== 'undefined' ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : null;
  function monthLabel(ym) {
    var lab = MES_FMT ? MES_FMT.format(new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1))) : '';
    return lab || (MESES[+ym.slice(5, 7) - 1] + ' de ' + ym.slice(0, 4));
  }
  function shiftMonth(ym, d) { var n = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1) + d; return Math.floor(n / 12) + '-' + pad((n % 12) + 1); }
  function brDate(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }

  /* ---------- armazenamento (só neste navegador) ---------- */
  var entries = [], canSave = true, view = todayISO().slice(0, 7), confirmId = null, editingId = null;
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function cleanEntry(e) {
    if (!e || typeof e !== 'object') { return null; }
    var t = e.type === 'entrada' || e.type === 'saida' ? e.type : null;
    if (!t || typeof e.date !== 'string' || !validDate(e.date)) { return null; }
    var ok = false; CATS[t].forEach(function (c) { if (c[0] === e.cat) { ok = true; } });
    if (!ok || typeof e.cents !== 'number' || Math.floor(e.cents) !== e.cents || e.cents < 1 || e.cents > MAX_CENTS) { return null; }
    return { id: typeof e.id === 'string' && e.id ? e.id : newId(), date: e.date, type: t, cat: e.cat, desc: String(e.desc || '').slice(0, 80), cents: e.cents };
  }
  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) { return; }
      var data = JSON.parse(raw), list = data && Array.isArray(data.entries) ? data.entries : [];
      entries = list.map(cleanEntry).filter(Boolean);
      if (entries.length !== list.length) { warn('Alguns lançamentos salvos estavam com defeito e foram ignorados.'); }
    } catch (err) {
      if (window.localStorage && window.localStorage.getItem(KEY)) { warn('Os dados salvos neste navegador não puderam ser lidos e foram ignorados. Eles só serão trocados quando você lançar algo novo.'); }
    }
  }
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify({ v: 1, entries: entries })); return true; }
    catch (err) { warn('Este navegador não deixa salvar dados. O que você lançar some quando fechar a página. Exporte o CSV antes de sair.'); return false; }
  }
  function warn(t) { el.warn.textContent = t; el.warn.hidden = false; }
  try { window.localStorage.setItem(KEY + ':teste', '1'); window.localStorage.removeItem(KEY + ':teste'); }
  catch (err) { canSave = false; warn('Este navegador não deixa salvar dados. O que você lançar some quando fechar a página. Exporte o CSV antes de sair.'); }
  if (canSave) { load(); }

  /* ---------- contas do mês ---------- */
  function ofMonth(ym) {
    return entries.filter(function (e) { return e.date.slice(0, 7) === ym; }).sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.id < b.id ? 1 : -1);
    });
  }
  function totals(list) {
    var t = { ent: 0, emp: 0, dono: 0 };
    list.forEach(function (e) { if (e.type === 'entrada') { t.ent += e.cents; } else if (isDono(e)) { t.dono += e.cents; } else { t.emp += e.cents; } });
    t.out = t.emp + t.dono; t.sobra = t.ent - t.out;
    return t;
  }

  /* ---------- meses no seletor ---------- */
  function renderMonths() {
    var set = {}; set[view] = 1; set[todayISO().slice(0, 7)] = 1;
    entries.forEach(function (e) { set[e.date.slice(0, 7)] = 1; });
    var list = Object.keys(set).sort().reverse();
    el.mes.textContent = '';
    list.forEach(function (ym) { var o = doc.createElement('option'); o.value = ym; o.textContent = monthLabel(ym); el.mes.appendChild(o); });
    el.mes.value = view;
  }

  /* ---------- tela ---------- */
  function node(tag, cls, text) { var n = doc.createElement(tag); if (cls) { n.className = cls; } if (text != null) { n.textContent = text; } return n; }

  function renderTotals(t) {
    el.totIn.textContent = fmt(t.ent); el.totOut.textContent = fmt(t.out);
    el.totEmp.textContent = fmt(t.emp); el.totDono.textContent = fmt(t.dono);
    el.totSobra.textContent = fmt(t.sobra);
    var s = el.sobraBox.querySelector('.tot__s');
    s.textContent = t.sobra < 0 ? 'Saiu mais do que entrou neste mês' : 'Entradas menos saídas';
  }

  function barGroup(title, tipo, list, max, extraCls) {
    var by = {};
    list.forEach(function (e) { if (e.type === tipo) { by[e.cat] = (by[e.cat] || 0) + e.cents; } });
    var keys = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; });
    if (!keys.length) { return null; }
    var wrap = node('div'), h = node('h3', null, title), bars = node('div', 'bars ' + (extraCls || ''));
    h.id = 'g-' + tipo; bars.setAttribute('role', 'list'); bars.setAttribute('aria-labelledby', h.id);
    keys.forEach(function (k) {
      var row = node('div', 'bar__row' + (tipo === 'saida' && k === 'prolabore' ? ' bar__row--dono' : '')); row.setAttribute('role', 'listitem');
      var name = catName(tipo, k) + (tipo === 'saida' && k === 'prolabore' ? ' (dono)' : '');
      row.appendChild(node('span', 'bar__name', name));
      var track = node('span', 'bar__track'), fill = node('span', 'bar__fill');
      fill.style.width = 'max(3px, calc((100% - 8.5rem) * ' + (by[k] / max).toFixed(4) + '))'; fill.setAttribute('aria-hidden', 'true');
      track.appendChild(fill); track.appendChild(node('span', 'bar__val', fmt(by[k]))); row.appendChild(track); bars.appendChild(row);
    });
    wrap.appendChild(h); wrap.appendChild(bars);
    return wrap;
  }
  function renderChart(list) {
    el.chart.textContent = '';
    el.chartEmpty.hidden = list.length > 0;
    if (!list.length) { return; }
    var sums = {}; list.forEach(function (e) { var k = e.type + e.cat; sums[k] = (sums[k] || 0) + e.cents; });
    var max = 0; Object.keys(sums).forEach(function (k) { if (sums[k] > max) { max = sums[k]; } });
    var g1 = barGroup('Entradas', 'entrada', list, max), g2 = barGroup('Saídas', 'saida', list, max, 'bars--out');
    if (g1) { el.chart.appendChild(g1); } if (g2) { el.chart.appendChild(g2); }
    if (list.some(isDono)) { el.chart.appendChild(node('p', 'legend-dono', 'Barra listrada: retirada do dono (pró-labore), separada das despesas da empresa.')); }
  }

  function renderRows(list) {
    el.rows.textContent = '';
    el.table.hidden = list.length === 0;
    el.empty.hidden = list.length !== 0;
    el.emptyDemo.hidden = entries.length !== 0;
    list.forEach(function (e) {
      var tr = node('tr', (e.type === 'saida' ? 'is-out ' : '') + (isDono(e) ? 'is-dono' : ''));
      tr.setAttribute('data-id', e.id);
      var d = node('td', null, brDate(e.date)); d.setAttribute('data-k', 'data');
      var ds = node('td', null, e.desc); ds.setAttribute('data-k', 'desc');
      var c = node('td', null, TIPO_NOME[e.type] + ': ' + catName(e.type, e.cat)); c.setAttribute('data-k', 'cat');
      if (isDono(e)) { c.appendChild(node('span', 'tag', 'Retirada do dono')); }
      var v = node('td', 'num', fmt(e.cents)); v.setAttribute('data-k', 'valor');
      var a = node('td'); a.setAttribute('data-k', 'acoes'); var box = node('div', 'row-actions');
      if (confirmId === e.id) {
        var yes = node('button', 'link link--del', 'Confirmar exclusão'); yes.type = 'button'; yes.setAttribute('data-act', 'del-yes'); yes.setAttribute('aria-label', 'Confirmar exclusão de ' + e.desc);
        var no = node('button', 'link', 'Cancelar'); no.type = 'button'; no.setAttribute('data-act', 'del-no');
        box.appendChild(yes); box.appendChild(no);
      } else {
        var ed = node('button', 'link', 'Editar'); ed.type = 'button'; ed.setAttribute('data-act', 'edit'); ed.setAttribute('aria-label', 'Editar ' + e.desc);
        var del = node('button', 'link link--del', 'Excluir'); del.type = 'button'; del.setAttribute('data-act', 'del'); del.setAttribute('aria-label', 'Excluir ' + e.desc);
        box.appendChild(ed); box.appendChild(del);
      }
      a.appendChild(box); tr.appendChild(d); tr.appendChild(ds); tr.appendChild(c); tr.appendChild(v); tr.appendChild(a); el.rows.appendChild(tr);
    });
  }

  function render() {
    renderMonths();
    var list = ofMonth(view);
    renderTotals(totals(list)); renderChart(list); renderRows(list);
    el.listMes.textContent = monthLabel(view);
    el.count.textContent = entries.length + (entries.length === 1 ? ' lançamento salvo' : ' lançamentos salvos') + ' neste aparelho.';
    el.csv.disabled = false;
  }

  /* ---------- formulário ---------- */
  function tipoAtual() { var r = el.form.querySelector('input[name="tipo"]:checked'); return r ? r.value : 'entrada'; }
  function fillCats(keep) {
    var tipo = tipoAtual(); el.cat.textContent = '';
    CATS[tipo].forEach(function (c) { var o = doc.createElement('option'); o.value = c[0]; o.textContent = c[1]; el.cat.appendChild(o); });
    if (keep) { el.cat.value = keep; }
    el.hintCat.hidden = !(tipo === 'saida' && el.cat.value === 'prolabore');
  }
  function say(t) { el.status.textContent = ''; window.setTimeout(function () { el.status.textContent = t; }, 30); }
  function err(input, box, msg) { box.textContent = msg; box.hidden = false; input.setAttribute('aria-invalid', 'true'); }
  function clearErr() {
    [[el.data, el.eData], [el.desc, el.eDesc], [el.valor, el.eValor]].forEach(function (p) { p[1].hidden = true; p[1].textContent = ''; p[0].removeAttribute('aria-invalid'); });
  }
  function resetForm() {
    editingId = null; el.id.value = ''; el.desc.value = ''; el.valor.value = ''; el.data.value = el.data.value || todayISO();
    el.formT.textContent = 'Novo lançamento'; el.submit.textContent = 'Adicionar lançamento'; el.cancel.hidden = true; clearErr();
  }

  el.form.addEventListener('change', function (ev) {
    if (ev.target.name === 'tipo') { fillCats(); }
    if (ev.target === el.cat) { el.hintCat.hidden = !(tipoAtual() === 'saida' && el.cat.value === 'prolabore'); }
  });
  el.form.addEventListener('submit', function (ev) {
    ev.preventDefault(); clearErr();
    var date = el.data.value.trim(), desc = el.desc.value.trim().replace(/\s+/g, ' '), cents = parseMoney(el.valor.value), bad = null;
    if (!validDate(date)) { err(el.data, el.eData, 'Informe uma data válida.'); bad = bad || el.data; }
    if (!desc) { err(el.desc, el.eDesc, 'Escreva uma descrição.'); bad = bad || el.desc; }
    if (cents === null || cents < 1) { err(el.valor, el.eValor, 'Informe um valor entre R$ 0,01 e R$ 999.999.999,99, como 1.250,00.'); bad = bad || el.valor; }
    if (bad) { bad.focus(); return; }
    var rec = { id: editingId || newId(), date: date, type: tipoAtual(), cat: el.cat.value, desc: desc, cents: cents }, msg;
    if (editingId) {
      entries = entries.map(function (e) { return e.id === editingId ? rec : e; }); msg = 'Lançamento alterado.';
    } else { entries.push(rec); msg = 'Lançamento adicionado.'; }
    if (canSave) { save(); }
    view = date.slice(0, 7); confirmId = null;
    var keepDate = el.data.value; resetForm(); el.data.value = keepDate;
    render(); say(msg + ' Mês mostrado: ' + monthLabel(view) + '.'); el.desc.focus();
  });
  el.cancel.addEventListener('click', function () { resetForm(); say('Edição cancelada.'); });

  /* ---------- lista: editar e excluir ---------- */
  el.rows.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-act]'); if (!b) { return; }
    var tr = b.closest('tr'), id = tr.getAttribute('data-id'), act = b.getAttribute('data-act');
    var e = entries.filter(function (x) { return x.id === id; })[0]; if (!e) { return; }
    if (act === 'edit') {
      editingId = id; el.id.value = id; clearErr();
      el.form.querySelector('input[name="tipo"][value="' + e.type + '"]').checked = true; fillCats(e.cat);
      el.data.value = e.date; el.desc.value = e.desc; el.valor.value = (e.cents / 100).toFixed(2).replace('.', ',');
      el.formT.textContent = 'Editar lançamento'; el.submit.textContent = 'Salvar alteração'; el.cancel.hidden = false;
      el.data.scrollIntoView({ block: 'center' }); el.desc.focus(); say('Editando: ' + e.desc + '.');
    } else if (act === 'del') {
      confirmId = id; render(); var y = el.rows.querySelector('[data-act="del-yes"]'); if (y) { y.focus(); }
    } else if (act === 'del-no') {
      confirmId = null; render(); var again = el.rows.querySelector('tr[data-id="' + id + '"] [data-act="del"]'); if (again) { again.focus(); }
    } else if (act === 'del-yes') {
      entries = entries.filter(function (x) { return x.id !== id; }); confirmId = null;
      if (editingId === id) { resetForm(); }
      if (canSave) { save(); }
      render(); say('Lançamento excluído.'); el.listT.setAttribute('tabindex', '-1'); el.listT.focus();
    }
  });

  /* ---------- mês ---------- */
  el.mes.addEventListener('change', function () { view = el.mes.value; confirmId = null; render(); });
  el.ant.addEventListener('click', function () { view = shiftMonth(view, -1); confirmId = null; render(); });
  el.prox.addEventListener('click', function () { view = shiftMonth(view, 1); confirmId = null; render(); });

  /* ---------- CSV do mês filtrado (separador ";" e vírgula decimal, como as planilhas em português esperam) ---------- */
  function cell(s) {
    s = String(s);
    if (/^[=+\-@\t\r]/.test(s)) { s = "'" + s; }          // evita que a planilha trate texto como fórmula
    return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvText(list) {
    var rows = [['Data', 'Descrição', 'Tipo', 'Categoria', 'Grupo', 'Valor']];
    list.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.id < b.id ? -1 : 1); }).forEach(function (e) {
      rows.push([brDate(e.date), e.desc, TIPO_NOME[e.type], catName(e.type, e.cat), e.type === 'entrada' ? 'Empresa' : isDono(e) ? 'Retirada do dono' : 'Empresa', (e.cents / 100).toFixed(2).replace('.', ',')]);
    });
    return '﻿' + rows.map(function (r) { return r.map(cell).join(';'); }).join('\r\n') + '\r\n';
  }
  el.csv.addEventListener('click', function () {
    var list = ofMonth(view);
    if (!list.length) { say('Não há lançamentos em ' + monthLabel(view) + ' para exportar.'); return; }
    var blob = new Blob([csvText(list)], { type: 'text/csv;charset=utf-8' }), url = URL.createObjectURL(blob), a = doc.createElement('a');
    a.href = url; a.download = 'caixa-' + view + '.csv'; doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    say('CSV de ' + monthLabel(view) + ' exportado.');
  });

  /* ---------- apagar tudo ---------- */
  el.wipe.addEventListener('click', function () {
    if (typeof el.dlg.showModal === 'function') { el.dlg.showModal(); $('wipe-no').focus(); }
    else if (window.confirm('Apagar todos os dados deste navegador? Não dá para desfazer.')) { wipeAll(); }
  });
  $('wipe-yes').addEventListener('click', wipeAll);   // apaga na hora do clique (o evento 'close' do diálogo chega depois)
  function wipeAll() {
    entries = []; confirmId = null; resetForm();
    try { window.localStorage.removeItem(KEY); } catch (err2) { /* sem armazenamento: nada a remover */ }
    render(); say('Todos os dados foram apagados deste navegador.'); el.wipe.focus();
  }

  /* ---------- exemplo fictício (só aparece quando não há nenhum lançamento) ---------- */
  el.demo.addEventListener('click', function () {
    var ym = view, d = function (n) { return ym + '-' + pad(n); };
    [['entrada', 'vendas', 'Exemplo: vendas da semana', 3200, 3], ['entrada', 'vendas', 'Exemplo: venda para cliente fictício', 1650, 12],
     ['entrada', 'servicos', 'Exemplo: serviço de instalação', 1200, 9], ['entrada', 'outros', 'Exemplo: reembolso de frete', 150, 20],
     ['saida', 'fornecedor', 'Exemplo: compra de mercadoria', 1320, 5], ['saida', 'aluguel', 'Exemplo: aluguel da sala', 900, 10],
     ['saida', 'das', 'Exemplo: DAS (valor fictício)', 75, 20], ['saida', 'prolabore', 'Exemplo: retirada do dono', 2500, 28]].forEach(function (x) {
      entries.push({ id: newId(), date: d(x[4]), type: x[0], cat: x[1], desc: x[2], cents: x[3] * 100 });
    });
    if (canSave) { save(); }
    render(); say('Dados de exemplo (fictícios) carregados em ' + monthLabel(view) + '. Apague quando quiser.');
  });

  /* ---------- início ---------- */
  el.data.value = todayISO(); fillCats(); render();
})();
