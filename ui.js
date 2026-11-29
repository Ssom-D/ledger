/* UI 기반: 화면 전환, 시트, 토스트, 확인창, 기간 선택 */
var UI = (function () {
  var h = U.h, raw = U.raw;
  var views = {};           /* name -> {render(params)->html, mount(root,params), tab} */
  var stack = [];           /* [{name, params, scroll}] */
  var app, screenEl, tabbar;

  function register(name, def) { views[name] = def; }
  function current() { return stack[stack.length - 1]; }

  function render() {
    var cur = current(); if (!cur) return;
    var def = views[cur.name]; if (!def) return;
    screenEl.innerHTML = def.render(cur.params || {});
    if (def.mount) def.mount(screenEl, cur.params || {});
    var tab = def.tab || cur.name;
    U.els('.tab', tabbar).forEach(function (t) { t.classList.toggle('on', t.dataset.tab === tab); });
    U.el('#fab').hidden = !!def.noFab;
    window.scrollTo(0, cur.scroll || 0);
  }
  function go(name, params) {
    closeSheet();
    if (current()) current().scroll = window.scrollY;
    var def = views[name]; if (!def) return;
    if (def.root) { stack = [{ name: name, params: params }]; }
    else stack.push({ name: name, params: params });
    render();
  }
  function back() {
    closeSheet();
    if (stack.length > 1) stack.pop(); else stack = [{ name: 'home' }];
    render();
  }
  function refresh() { if (current()) current().scroll = window.scrollY; render(); }
  function replaceParams(p) { if (current()) current().params = Object.assign({}, current().params || {}, p); }

  /* ---------- 시트 ---------- */
  var sheetStack = [];
  function sheet(html, opts) {
    opts = opts || {};
    var scrim = document.createElement('div'); scrim.className = 'scrim';
    scrim.innerHTML = '<div class="sheet" role="dialog">' + (opts.noGrab ? '' : '<div class="grab"></div>') + html + '</div>';
    scrim.addEventListener('click', function (e) { if (e.target === scrim && !opts.sticky) closeSheet(scrim); });
    document.body.appendChild(scrim);
    sheetStack.push({ el: scrim, onClose: opts.onClose });
    document.body.style.overflow = 'hidden';
    if (opts.mount) opts.mount(scrim.firstChild, scrim);
    return scrim;
  }
  function closeSheet(which) {
    if (!sheetStack.length) return;
    var idx = which ? sheetStack.findIndex(function (s) { return s.el === which; }) : sheetStack.length - 1;
    if (idx < 0) return;
    var s = sheetStack.splice(idx, 1)[0];
    if (s.el.parentNode) s.el.parentNode.removeChild(s.el);
    if (s.onClose) s.onClose();
    if (!sheetStack.length) document.body.style.overflow = '';
  }
  function closeAllSheets() { while (sheetStack.length) closeSheet(); }

  /* ---------- 토스트 / 확인 / 입력 ---------- */
  var toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2000);
  }
  function confirm(msg, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var done = false;
      var s = sheet(h`<p style="margin:4px 0 0;font-size:15px;font-weight:600">${opts.title || '확인'}</p><p class="hint" style="font-size:13.5px;color:var(--ink-2)">${msg}</p>
        <div class="confirm-actions"><button class="save small secondary" data-r="0">${opts.cancel || '취소'}</button><button class="save small ${opts.danger ? '' : ''}" data-r="1" style="${opts.danger ? 'background:var(--expense)' : ''}">${opts.ok || '확인'}</button></div>`,
        { onClose: function () { if (!done) { done = true; resolve(false); } } });
      s.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (!b) return; done = true; resolve(b.dataset.r === '1'); closeSheet(s); });
    });
  }
  function promptText(title, value, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var done = false;
      var s = sheet(h`<p style="margin:4px 0 10px;font-size:15px;font-weight:600">${title}</p>
        <input id="pTxt" type="${opts.type || 'text'}" inputmode="${opts.inputmode || 'text'}" value="${value == null ? '' : value}" placeholder="${opts.placeholder || ''}" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:12px;font-size:16px;outline:none;background:var(--surface)${opts.mono ? ';font-family:var(--mono);text-align:right' : ''}">
        ${opts.hint ? raw('<p class="hint">' + U.esc(opts.hint) + '</p>') : ''}
        <div class="confirm-actions"><button class="save small secondary" data-r="0">취소</button><button class="save small" data-r="1">${opts.ok || '확인'}</button></div>`,
        { onClose: function () { if (!done) { done = true; resolve(null); } }, mount: function (root) { var i = U.el('#pTxt', root); setTimeout(function () { i.focus(); i.select(); }, 60); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { done = true; resolve(i.value); closeSheet(s); } }); } });
      s.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (!b) return; done = true; resolve(b.dataset.r === '1' ? U.el('#pTxt', s).value : null); closeSheet(s); });
    });
  }
  function promptNumber(title, value, opts) {
    return promptText(title, value == null ? '' : value, Object.assign({ inputmode: 'decimal', mono: true }, opts || {})).then(function (v) { return v == null ? null : U.parseNum(v); });
  }
  /* 목록에서 하나 고르기: items [{value,label,sub}] */
  function pick(title, items, value) {
    return new Promise(function (resolve) {
      var done = false;
      var s = sheet(h`<p style="margin:4px 0 6px;font-size:15px;font-weight:600">${title}</p><div class="card list" style="padding:0 4px">${raw(items.map(function (it) {
        return h`<div class="srow tap" data-v="${it.value}"><div>${it.label}${it.sub ? raw('<div class="d">' + U.esc(it.sub) + '</div>') : ''}</div>${it.value === value ? raw('<span class="ok">✓</span>') : ''}</div>`;
      }).join(''))}</div>`, { onClose: function () { if (!done) { done = true; resolve(null); } } });
      s.addEventListener('click', function (e) { var r = e.target.closest('[data-v]'); if (!r) return; done = true; resolve(r.dataset.v); closeSheet(s); });
    });
  }

  /* ---------- 기간 선택 (연 · 월) ---------- */
  var per = null; /* {y,m} 홈/내역/통계가 공유 */
  function getPeriod() { if (!per) per = M.currentPeriod(); return per; }
  function setPeriod(p) { per = p; }
  function periodLabel(p) { return U.monthLabel(p.y, p.m); }
  function monthPicker(onPick, yearMode) {
    var cur = getPeriod(), py = cur.y, now = M.currentPeriod();
    var s = sheet('<div class="pick-year"><button id="pyPrev" aria-label="이전 해">‹</button><span id="pyLabel"></span><button id="pyNext" aria-label="다음 해">›</button></div><div class="pick-months" id="pickMonths"></div><div class="pick-foot"><button class="ghost" id="pickToday">이번 달로</button></div>',
      { mount: function (root) {
        function draw() {
          U.el('#pyLabel', root).textContent = py + '년';
          var pm = U.el('#pickMonths', root); pm.innerHTML = '';
          if (yearMode) { var b = document.createElement('button'); b.textContent = py + '년 전체'; b.style.gridColumn = '1/-1'; b.className = py === cur.y ? 'on' : ''; b.addEventListener('click', function () { onPick({ y: py, m: cur.m }); closeSheet(s); }); pm.appendChild(b); return; }
          for (var m = 1; m <= 12; m++) (function (mm) {
            var b = document.createElement('button'); b.textContent = mm + '월';
            if (py === cur.y && mm === cur.m) b.className = 'on'; else if (py > now.y || (py === now.y && mm > now.m)) b.className = 'future';
            b.addEventListener('click', function () { onPick({ y: py, m: mm }); closeSheet(s); });
            pm.appendChild(b);
          })(m);
        }
        draw();
        U.el('#pyPrev', root).addEventListener('click', function () { py--; draw(); });
        U.el('#pyNext', root).addEventListener('click', function () { py++; draw(); });
        U.el('#pickToday', root).addEventListener('click', function () { onPick(M.currentPeriod()); closeSheet(s); });
      } });
  }
  function monthNav(id, yearMode) {
    var p = getPeriod();
    return h`<div class="monthnav" id="${id}"><button data-nav="-1" aria-label="이전">‹</button><button class="plabel" data-nav="pick">${yearMode ? p.y + '년' : periodLabel(p)}</button><button data-nav="1" aria-label="다음">›</button></div>`;
  }
  function bindMonthNav(root, onChange, yearMode) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-nav]'); if (!b) return;
      if (b.dataset.nav === 'pick') { monthPicker(function (p) { setPeriod(p); onChange(); }, yearMode); return; }
      var n = parseInt(b.dataset.nav, 10), p = getPeriod();
      setPeriod(yearMode ? { y: p.y + n, m: p.m } : M.shiftPeriod(p, n)); onChange();
    });
  }

  /* ---------- 공용 조각 ---------- */
  function icon(name) {
    var P = {
      home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
      list: '<path d="M4 6h16M4 12h16M4 18h10"/>',
      asset: '<path d="M3 10h18M5 10v9h14v-9M12 3l9 7H3z"/>',
      stats: '<path d="M4 20h16M6 16l4-5 4 3 5-7"/>',
      more: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
    };
    return '<svg viewBox="0 0 24 24">' + P[name] + '</svg>';
  }
  function subhead(title, backTo, action) {
    return h`<div class="subhead"><button class="back" data-act="back" aria-label="뒤로">‹</button><h1>${title}</h1>${action ? raw('<button class="act" data-act="' + action.act + '">' + U.esc(action.label) + '</button>') : ''}</div>`;
  }
  function txRow(t) {
    var ic, n, m, a, cls = '';
    var memo = t.memo || '';
    if (t.type === 'exp') { ic = M.catIcon(t.catId); n = memo || M.catLabel(t.catId); m = M.catLabel(t.catId) + ' · ' + M.methodLabel(t.acctId, t.methodId); a = '-' + U.fmt(t.amount); cls = 'exp'; }
    else if (t.type === 'inc') { ic = M.catIcon(t.catId); n = memo || M.catLabel(t.catId); m = M.catLabel(t.catId) + ' · ' + M.methodLabel(t.acctId, null); a = '+' + U.fmt(t.amount); cls = 'inc'; }
    else if (t.type === 'stock') { var s = M.stock(t.stock.stockId) || { name: '삭제된 종목', currency: 'KRW' }; ic = '📈'; n = memo || (s.name + ' ' + (t.stock.action === 'buy' ? '매수' : '매도')); m = (t.stock.action === 'buy' ? '매수' : '매도') + ' ' + t.stock.qty + '주 × ' + U.fmtFx(t.stock.price, s.currency) + (t.stock.rate ? ' @' + U.fmt(t.stock.rate) : '') + ' · ' + M.methodLabel(t.acctId); a = '↔ ' + U.fmt(t.amount); cls = 'transfer'; }
    else { var f = M.acct(t.fromId), to = M.acct(t.toId); ic = t.repay ? '🤝' : (t.splitId ? '🤝' : '↔️'); n = memo || '이체'; m = (f ? f.name : '?') + ' → ' + (to ? to.name : '?'); a = '↔ ' + U.fmt(t.amount); cls = 'transfer'; }
    if (t.fx && t.fx.amount) m += ' · ' + U.fmtFx(t.fx.amount, t.fx.currency) + (t.fx.rate ? ' @' + U.fmt(t.fx.rate * (U.CUR[t.fx.currency] || {}).per || t.fx.rate) : '');
    if (t.recurringId) m += ' · 반복';
    return h`<div class="tx ${cls === 'transfer' ? 'transfer' : ''}" data-tx="${t.id}"><div class="ic">${ic}</div><div class="t"><div class="n">${n}</div><div class="m">${m}</div></div><div class="a num ${cls === 'transfer' ? '' : cls}">${a}</div></div>`;
  }
  function txList(list, opts) {
    opts = opts || {};
    if (!list.length) return '<p class="empty">' + U.esc(opts.empty || '내역이 없습니다') + '</p>';
    var out = '', day = null, buf = [];
    function flush() {
      if (!buf.length) return;
      var ex = 0, inc = 0; buf.forEach(function (t) { if (t.type === 'exp') ex += t.amount; else if (t.type === 'inc') inc += t.amount; });
      var tot = ex > inc ? '<span class="num exp">-' + U.fmt(ex - inc) + '</span>' : inc > ex ? '<span class="num inc">+' + U.fmt(inc - ex) + '</span>' : '';
      out += '<div class="daysep"><span>' + U.esc(U.dateLabel(day)) + '</span>' + tot + '</div>' + buf.map(txRow).join('');
      buf = [];
    }
    list.forEach(function (t) { if (t.date !== day) { flush(); day = t.date; } buf.push(t); });
    flush();
    return out;
  }

  function init() {
    app = U.el('#app'); screenEl = U.el('#screen'); tabbar = U.el('#tabbar');
    tabbar.innerHTML = [['home', '홈'], ['list', '내역'], ['asset', '자산'], ['stats', '통계'], ['more', '설정']].map(function (t) { return '<button class="tab" data-tab="' + t[0] + '">' + icon(t[0]) + t[1] + '</button>'; }).join('');
    tabbar.addEventListener('click', function (e) { var b = e.target.closest('.tab'); if (b) go(b.dataset.tab); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
    screenEl.addEventListener('click', function (e) { var b = e.target.closest('[data-act="back"]'); if (b) back(); });
  }

  return { register: register, go: go, back: back, render: render, refresh: refresh, current: current, replaceParams: replaceParams, sheet: sheet, closeSheet: closeSheet, closeAllSheets: closeAllSheets, toast: toast, confirm: confirm, promptText: promptText, promptNumber: promptNumber, pick: pick, getPeriod: getPeriod, setPeriod: setPeriod, periodLabel: periodLabel, monthNav: monthNav, bindMonthNav: bindMonthNav, monthPicker: monthPicker, subhead: subhead, txRow: txRow, txList: txList, init: init, _views: views };
})();
