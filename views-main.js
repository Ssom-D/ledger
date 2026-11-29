/* 주요 화면: 홈, 내역, 자산, 통계 */
(function () {
  var h = U.h, raw = U.raw, S = function () { return Store.get(); };

  /* ================= 홈 ================= */
  UI.register('home', {
    root: true,
    render: function (params) {
      var st = S(), p = UI.getPeriod(), per = M.periodOf(p.y, p.m), today = U.today();
      var bs = M.budgetStatus(per.from, per.to), sum = M.summary(per.from, per.to);
      var day = params.day && params.day >= per.from && params.day <= per.to ? params.day : (today >= per.from && today <= per.to ? today : per.from);
      var daily = M.dailyExpenses(per.from, per.to);
      /* 예산 */
      var brows = bs.rows.filter(function (r) { return !r.sub; }).slice(0, 6);
      var budgetHtml = brows.length ? '<div class="card budget-list">' + brows.map(function (r) {
        var warn = st.budgets.alert80 && !r.over && r.pct >= 80;
        return h`<div class="budget"><span class="name">${r.cat.icon ? r.cat.icon + ' ' : ''}${r.cat.name}${r.over ? raw(' <span class="pill exp">초과</span>') : warn ? raw(' <span class="pill warn">80%</span>') : ''}</span><span class="amt ${r.over ? 'exp' : ''}"><b class="num">${U.fmt(Math.abs(r.left))}</b> ${r.over ? '초과' : '남음'}<small class="num">${U.fmt(r.used)} / ${U.fmt(r.budget)}</small></span><div class="bar"><i class="${r.over ? 'over' : ''}" style="width:${r.pct}%"></i></div></div>`;
      }).join('') + '</div>' : '<div class="card"><p class="hint" style="margin:0">예산을 정하면 여기에 남은 금액이 보입니다. <a href="#" data-go="s-budget">예산 설정</a></p></div>';
      /* 달력 */
      var start = U.addDays(per.from, -U.dow(per.from)), end = U.addDays(per.to, 6 - U.dow(per.to)), cells = '', d = start;
      while (d <= end) {
        var inP = d >= per.from && d <= per.to, w = U.dow(d), amt = daily[d];
        cells += h`<button type="button" class="cell ${w === 0 ? 'sun' : w === 6 ? 'sat' : ''} ${!inP ? 'other' : ''} ${d > today ? 'future' : ''} ${d === day ? 'on' : ''} ${d === today ? 'today' : ''}" data-day="${d}"><span class="d">${parseInt(d.slice(8), 10)}</span>${inP && amt && st.settings.calendarAmounts ? raw('<span class="e num">' + U.compact(amt) + '</span>') : ''}</button>`;
        d = U.addDays(d, 1);
      }
      /* 선택한 날 */
      var dayTx = M.txs({ from: day, to: day }).filter(function (t) { return !(st.settings.hideIncomeHome && t.type === 'inc'); });
      var dayExp = U.sum(dayTx.filter(function (t) { return t.type === 'exp'; }), function (t) { return t.amount; });
      /* 일정 */
      var up = M.upcoming(14);
      var schedHtml = up.length ? '<div class="card sched">' + up.map(function (u) {
        var rec = u.rec, who = rec.type === 'tr' ? (M.acct(rec.fromId) || {}).name + ' → ' + (M.acct(rec.toId) || {}).name : (rec.catId ? M.catLabel(rec.catId) : '') + (rec.acctId ? ' · ' + M.methodLabel(rec.acctId, rec.methodId) : '');
        return h`<div class="row ${u.overdue ? 'overdue' : ''} tap" data-sched="${u.pending ? u.pending.id : ''}" data-rec="${rec.id}" data-date="${u.date}"><div><div style="font-weight:500">${rec.name}</div><div class="muted" style="font-size:12px">${U.shortDate(u.date)}${u.pending ? (u.overdue ? ' · 지났음 · 눌러서 입력' : ' · 오늘 · 눌러서 입력') : ' · 예정'} · ${who}</div></div><div style="text-align:right"><div class="num" style="font-weight:600;${rec.type === 'tr' ? 'color:var(--ink-2)' : ''}">${rec.type === 'tr' ? '↔ ' : rec.type === 'inc' ? '+' : '-'}${u.amount ? U.fmt(u.amount) : '금액 입력'}</div>${u.pending ? raw('<button class="ghost" data-skip="' + u.pending.id + '" style="padding:2px 6px;font-size:12px;color:var(--ink-3)">건너뛰기</button>') : ''}</div></div>`;
      }).join('') + '</div>' : '<div class="card"><p class="hint" style="margin:0">2주 안에 예정된 반복 항목이 없습니다.</p></div>';

      return h`<div class="topline">${raw(UI.monthNav('homeNav'))}<span class="sub">${per.from === U.ymd(p.y, p.m, 1) ? '' : U.shortDate(per.from) + ' ~ ' + U.shortDate(per.to)}</span></div>
        <div class="sec" style="margin-top:0"><div class="sec-h"><h2>이번 달 예산</h2><a href="#" data-go="stats" data-stat="expense">전체 보기</a></div>${raw(budgetHtml)}</div>
        <div class="summary"><div><span class="k">이번 달 지출</span><span class="v num exp">${U.fmt(sum.exp)}</span></div><div><span class="k">${bs.total.budget ? '남은 예산' : '지출 건수'}</span><span class="v num ${bs.total.over ? 'exp' : ''}">${bs.total.budget ? U.fmt(bs.total.left) : M.txs({ from: per.from, to: per.to, type: 'exp' }).length + '건'}</span></div></div>
        <div class="cal"><div class="dow">${raw(['일', '월', '화', '수', '목', '금', '토'].map(function (x, i) { return '<span class="' + (i === 0 ? 'sun' : i === 6 ? 'sat' : '') + '">' + x + '</span>'; }).join(''))}</div><div class="cells">${raw(cells)}</div></div>
        <div class="sec" style="margin-top:14px"><div class="sec-h"><h2>${U.dateLabel(day)}</h2><span class="sub num exp" style="font-size:13px;font-weight:600">${dayExp ? '-' + U.fmt(dayExp) : ''}</span></div>${raw(dayTx.length ? dayTx.map(UI.txRow).join('') : '<p class="hint" style="margin:0">이날 기록이 없습니다. 아래 + 로 추가하세요.</p>')}</div>
        <div class="sec"><div class="sec-h"><h2>다가오는 일정</h2><a href="#" data-go="s-repeats">반복 항목</a></div>${raw(schedHtml)}</div>`;
    },
    mount: function (root, params) {
      UI.bindMonthNav(U.el('#homeNav', root), function () { UI.replaceParams({ day: null }); UI.refresh(); });
      root.addEventListener('click', function (e) {
        var c = e.target.closest('.cell'); if (c) { UI.replaceParams({ day: c.dataset.day }); UI.refresh(); return; }
        var tx = e.target.closest('[data-tx]'); if (tx) { var t = U.by(S().transactions)[tx.dataset.tx]; if (t) TxSheet.open({ tx: t }); return; }
        var skip = e.target.closest('[data-skip]'); if (skip) { e.stopPropagation(); S().pending = S().pending.filter(function (p) { return p.id !== skip.dataset.skip; }); Store.save('pending'); UI.refresh(); return; }
        var sc = e.target.closest('[data-rec]'); if (sc) { openFromRec(sc.dataset.rec, sc.dataset.date, sc.dataset.sched); return; }
        var g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); UI.go(g.dataset.go, g.dataset.stat ? { tab: g.dataset.stat } : undefined); }
      });
    }
  });
  function openFromRec(recId, date, pendingId) {
    var rec = U.by(S().recurring)[recId]; if (!rec) return;
    var preset = { date: date, memo: rec.name, amount: M.suggestedAmount(rec) || null, recurringId: rec.id, pendingId: pendingId || null };
    if (rec.type === 'tr') { preset.fromId = rec.fromId; preset.toId = rec.toId; } else { preset.acctId = rec.acctId; preset.methodId = rec.methodId; preset.catId = rec.catId; }
    TxSheet.open({ type: rec.type, preset: preset });
  }

  /* ================= 내역 ================= */
  var L = { q: '', f: { type: 'all', period: 'month', catIds: [], accts: [], min: 0, max: 0, recOnly: false, memoOnly: false } };
  function listRange() {
    var p = UI.getPeriod(), per = M.periodOf(p.y, p.m);
    switch (L.f.period) {
      case 'last': var q = M.shiftPeriod(p, -1); var lp = M.periodOf(q.y, q.m); return { from: lp.from, to: lp.to };
      case '3m': var q3 = M.shiftPeriod(p, -2); return { from: M.periodOf(q3.y, q3.m).from, to: per.to };
      case 'year': return M.yearRange(p.y);
      case 'all': return {};
      default: return { from: per.from, to: per.to };
    }
  }
  function activeFilters() {
    var out = [], f = L.f;
    if (f.type !== 'all') out.push({ k: 'type', label: { exp: '지출', inc: '수입', tr: '이체 · 주식' }[f.type] });
    if (f.period !== 'month') out.push({ k: 'period', label: { last: '지난달', '3m': '최근 3개월', year: '올해', all: '전체 기간' }[f.period] });
    f.catIds.forEach(function (id) { out.push({ k: 'cat', v: id, label: M.catLabel(id) }); });
    f.accts.forEach(function (k) { var p = k.split('|'); out.push({ k: 'acct', v: k, label: M.methodLabel(p[0], p[1] || null) }); });
    if (f.min || f.max) out.push({ k: 'amt', label: (f.min ? U.fmt(f.min) : '0') + ' ~ ' + (f.max ? U.fmt(f.max) : '∞') });
    if (f.recOnly) out.push({ k: 'rec', label: '반복 항목만' });
    if (f.memoOnly) out.push({ k: 'memo', label: '내용 있는 것만' });
    return out;
  }
  UI.register('list', {
    root: true,
    render: function () {
      var r = listRange(), list = M.txs(Object.assign({ q: L.q }, L.f, r));
      var sum = { inc: 0, exp: 0, tr: 0 }; list.forEach(function (t) { if (t.type === 'inc') sum.inc += t.amount; else if (t.type === 'exp') sum.exp += t.amount; else sum.tr += t.amount; });
      var af = activeFilters();
      return h`<div class="topline">${raw(UI.monthNav('listNav'))}<span class="sub">${list.length}건</span></div>
        <div class="searchbar"><label class="search"><span class="ico">⌕</span><input id="txSearch" type="search" placeholder="내용, 분류, 결제 수단, 금액 검색" value="${L.q}" autocomplete="off"><button type="button" class="clear" id="txClear" aria-label="지우기" ${L.q ? '' : 'hidden'}>×</button></label><button type="button" class="filterbtn ${af.length ? 'on' : ''}" id="filterBtn">필터${af.length ? raw('<span class="badge">' + af.length + '</span>') : ''}</button></div>
        ${af.length ? raw('<div class="chips">' + af.map(function (a) { return '<span>' + U.esc(a.label) + '<i data-rm="' + a.k + '" data-v="' + U.esc(a.v || '') + '">×</i></span>'; }).join('') + '</div>') : ''}
        <div class="card" style="display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;gap:8px"><div><div class="muted" style="font-size:11.5px">수입</div><div class="num inc" style="font-weight:600">${U.fmt(sum.inc)}</div></div><div><div class="muted" style="font-size:11.5px">지출</div><div class="num exp" style="font-weight:600">${U.fmt(sum.exp)}</div></div><div><div class="muted" style="font-size:11.5px">이체 · 주식</div><div class="num" style="font-weight:600;color:var(--ink-2)">${U.fmt(sum.tr)}</div></div></div>
        ${raw(UI.txList(list, { empty: L.q || af.length ? '조건에 맞는 내역이 없습니다' : '이 달에는 기록이 없습니다' }))}`;
    },
    mount: function (root) {
      UI.bindMonthNav(U.el('#listNav', root), function () { UI.refresh(); });
      var inp = U.el('#txSearch', root), deb = U.debounce(function () { L.q = inp.value; var sc = window.scrollY; UI.refresh(); window.scrollTo(0, sc); var i2 = U.el('#txSearch'); i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); }, 250);
      inp.addEventListener('input', deb);
      U.el('#txClear', root).addEventListener('click', function () { L.q = ''; UI.refresh(); });
      U.el('#filterBtn', root).addEventListener('click', openFilter);
      root.addEventListener('click', function (e) {
        var rm = e.target.closest('[data-rm]'); if (rm) { var k = rm.dataset.rm, v = rm.dataset.v; if (k === 'type') L.f.type = 'all'; else if (k === 'period') L.f.period = 'month'; else if (k === 'cat') L.f.catIds = L.f.catIds.filter(function (x) { return x !== v; }); else if (k === 'acct') L.f.accts = L.f.accts.filter(function (x) { return x !== v; }); else if (k === 'amt') { L.f.min = 0; L.f.max = 0; } else if (k === 'rec') L.f.recOnly = false; else if (k === 'memo') L.f.memoOnly = false; UI.refresh(); return; }
        var tx = e.target.closest('[data-tx]'); if (tx) { var t = U.by(S().transactions)[tx.dataset.tx]; if (t) TxSheet.open({ tx: t }); }
      });
    }
  });
  function openFilter() {
    var f = U.clone(L.f);
    var catChips = M.topCats('exp').concat(M.topCats('inc')).map(function (c) {
      var subs = M.subCats(c.id);
      return '<button type="button" data-cat="' + c.id + '" class="' + (f.catIds.indexOf(c.id) > -1 ? 'on' : '') + '">' + U.esc(c.name) + '</button>' + subs.map(function (s) { return '<button type="button" class="sub ' + (f.catIds.indexOf(s.id) > -1 ? 'on' : '') + '" data-cat="' + s.id + '">' + U.esc(c.name + ' › ' + s.name) + '</button>'; }).join('');
    }).join('');
    var acctChips = M.visibleAccounts().map(function (a) {
      var ms = (a.methods || []).filter(function (m) { return !m.hidden; });
      return '<button type="button" data-acct="' + a.id + '" class="' + (f.accts.indexOf(a.id) > -1 ? 'on' : '') + '">' + U.esc(a.name) + '</button>' + ms.map(function (m) { var k = a.id + '|' + m.id; return '<button type="button" class="sub ' + (f.accts.indexOf(k) > -1 ? 'on' : '') + '" data-acct="' + k + '">' + U.esc(m.name) + '</button>'; }).join('');
    }).join('');
    var s = UI.sheet('<div class="sheet-h"><button type="button" class="ghost" id="fReset">초기화</button><b>필터</b><button type="button" class="ghost" id="fApply">적용</button></div>' +
      '<div class="grp">유형</div><div class="seg full" id="fType">' + [['all', '전체'], ['exp', '지출'], ['inc', '수입'], ['tr', '이체 · 주식']].map(function (t) { return '<button type="button" data-v="' + t[0] + '" class="' + (f.type === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="grp">기간</div><div class="chipset" id="fPeriod">' + [['month', '이 달'], ['last', '지난달'], ['3m', '최근 3개월'], ['year', '올해'], ['all', '전체']].map(function (t) { return '<button type="button" data-v="' + t[0] + '" class="' + (f.period === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="grp">분류</div><div class="chipset" id="fCat">' + catChips + '</div>' +
      '<div class="grp">계정 · 결제 수단</div><div class="chipset" id="fAcct">' + acctChips + '</div>' +
      '<div class="grp">금액</div><div class="range"><input id="fMin" type="text" inputmode="numeric" placeholder="최소" value="' + (f.min ? U.fmt(f.min) : '') + '"><span>~</span><input id="fMax" type="text" inputmode="numeric" placeholder="최대" value="' + (f.max ? U.fmt(f.max) : '') + '"></div>' +
      '<div class="grp">기타</div><div class="card form"><div class="field"><span class="k">반복 항목으로 생성된 내역만</span><button type="button" class="toggle ' + (f.recOnly ? 'on' : '') + '" id="fRec"></button></div><div class="field"><span class="k">내용 있는 내역만</span><button type="button" class="toggle ' + (f.memoOnly ? 'on' : '') + '" id="fMemo"></button></div></div>',
      { mount: function (root) {
        root.addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b) return;
          if (b.parentNode.id === 'fType') { f.type = b.dataset.v; U.els('#fType button', root).forEach(function (x) { x.classList.toggle('on', x === b); }); }
          else if (b.parentNode.id === 'fPeriod') { f.period = b.dataset.v; U.els('#fPeriod button', root).forEach(function (x) { x.classList.toggle('on', x === b); }); }
          else if (b.dataset.cat) { b.classList.toggle('on'); }
          else if (b.dataset.acct) { b.classList.toggle('on'); }
          else if (b.id === 'fRec' || b.id === 'fMemo') b.classList.toggle('on');
          else if (b.id === 'fReset') { L.f = { type: 'all', period: 'month', catIds: [], accts: [], min: 0, max: 0, recOnly: false, memoOnly: false }; UI.closeSheet(s); UI.refresh(); }
          else if (b.id === 'fApply') {
            f.catIds = U.els('#fCat button.on', root).map(function (x) { return x.dataset.cat; });
            f.accts = U.els('#fAcct button.on', root).map(function (x) { return x.dataset.acct; });
            f.min = U.parseInt0(U.el('#fMin', root).value); f.max = U.parseInt0(U.el('#fMax', root).value);
            f.recOnly = U.el('#fRec', root).classList.contains('on'); f.memoOnly = U.el('#fMemo', root).classList.contains('on');
            L.f = f; UI.closeSheet(s); UI.refresh();
          }
        });
      } });
  }

  /* ================= 자산 ================= */
  UI.register('asset', {
    root: true,
    render: function () {
      var st = S(), nw = M.netWorth(), hold = nw.hold, groups = {}, order = [];
      nw.rows.forEach(function (r) {
        var a = r.acct; if (a.hidden) return;
        if (M.isRecv(a)) return;
        var t = M.type(a) || { id: '_', name: '기타' };
        if (!groups[t.id]) { groups[t.id] = { type: t, rows: [] }; order.push(t.id); }
        groups[t.id].rows.push(r);
      });
      var acctHtml = order.map(function (tid) {
        var g = groups[tid];
        return '<div class="grp">' + U.esc(g.type.name) + '</div><div class="card list">' + g.rows.map(function (r) {
          var a = r.acct, sub = '';
          if (M.isFx(a)) sub = U.fmtFx(r.units, a.currency) + ' · 평균 환율 ' + U.fmtRate(r.avg, a.currency);
          else if (M.isCredit(a)) sub = (a.billingDay ? '매월 ' + a.billingDay + '일 결제' : '후불') + (r.krw < 0 ? ' · 갚을 금액' : '');
          else if (M.type(a).saving) sub = (a.monthlyAmt ? '매월 ' + U.fmt(a.monthlyAmt) : '') + (a.maturity ? ' · ' + a.maturity.slice(0, 7).replace('-', '년 ') + '월 만기' : '');
          else sub = (a.methods || []).filter(function (m) { return !m.hidden; }).map(function (m) { return m.name; }).join(', ');
          return h`<div class="acct tap" data-acct="${a.id}"><div><div class="n">${a.icon ? a.icon + ' ' : ''}${a.name}</div><div class="s">${sub}</div></div><div class="v num ${r.krw < 0 ? 'exp' : ''}">${U.fmt(r.krw)}</div></div>`;
        }).join('') + '</div>';
      }).join('');
      var stockRows = st.stocks.filter(function (s) { return hold[s.id] && hold[s.id].qty > 0; });
      var stockHtml = stockRows.length ? '<div class="card list">' + stockRows.map(function (s) {
        var hd = hold[s.id], cur = hd.current != null ? '<span class="muted">현재가 ' + U.fmtFx(hd.price.price, s.currency) + ' · </span><span class="num ' + (hd.gain >= 0 ? 'inc' : 'exp') + '">' + (hd.gain >= 0 ? '+' : '') + U.fmt(hd.gain) + '</span>' : '<button type="button" data-price="' + s.id + '">현재가 입력</button>';
        return h`<div class="stock"><div><div class="n">${s.name}${s.ticker ? raw(' <span class="muted" style="font-size:12px">' + U.esc(s.ticker) + '</span>') : ''}</div><div class="s">${hd.qty}주 · 평균 ${U.fmtFx(hd.avgPrice, s.currency)}${s.currency !== 'KRW' ? ' (환산 ' + U.fmt(hd.cost) + ')' : ''}</div></div><div><div class="v num">${U.fmt(hd.cost)}</div><div class="cur" data-price-wrap="${s.id}">${raw(cur)}</div></div></div>`;
      }).join('') + '</div><p class="hint">현재가는 자동으로 받아오지 않습니다. 원할 때 직접 입력하면 평가손익이 표시되고, 비워두면 매입가로만 계산합니다. 현재가 줄을 누르면 다시 입력할 수 있습니다.</p>' : '<div class="card"><p class="hint" style="margin:0">보유 주식이 없습니다. + 버튼에서 "주식"으로 매수를 기록하면 여기에 보입니다.</p></div>';
      var recv = M.receivables(true), bal = nw.bal;
      return h`<div class="topline"><h1>자산</h1><span class="sub">${U.shortDate(U.today())} 기준</span></div>
        <div class="hero"><div class="lbl">순자산</div><div class="big num">${U.fmt(nw.net)}<span style="font-size:18px;color:var(--ink-3);margin-left:4px">원</span></div><div class="grid"><div><div class="lbl">자산</div><div class="v num">${U.fmt(nw.assets)}</div></div><div><div class="lbl">부채</div><div class="v num ${nw.debts ? 'exp' : ''}">${nw.debts ? '-' + U.fmt(nw.debts) : '0'}</div></div></div></div>
        <div class="sec"><div class="sec-h"><h2>계정</h2><a href="#" data-go="s-accounts">관리</a></div>${raw(acctHtml || '<div class="card"><p class="hint" style="margin:0">계정이 없습니다.</p></div>')}
        ${recv.length ? raw('<div class="grp">받을 돈</div><div class="card list"><div class="acct tap" data-go="s-owed"><div><div class="n">🤝 받을 돈 ' + recv.length + '명</div><div class="s">' + U.esc(recv.map(function (a) { return a.name + ' ' + U.fmt(bal[a.id].krw); }).join(' · ')) + '</div></div><div class="v num">' + U.fmt(nw.receivable) + '</div></div></div>') : ''}</div>
        <div class="sec"><div class="sec-h"><h2>보유 주식</h2><span class="pill neu">매입가 기준 ${U.fmt(nw.stocksCost)}</span></div>${raw(stockHtml)}</div>`;
    },
    mount: function (root) {
      root.addEventListener('click', function (e) {
        var pw = e.target.closest('[data-price-wrap]'); if (pw) { openPrice(pw.dataset.priceWrap); return; }
        var ac = e.target.closest('[data-acct]'); if (ac) { UI.go('s-account-edit', { id: ac.dataset.acct }); return; }
        var g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); UI.go(g.dataset.go); }
      });
    }
  });
  function openPrice(stockId) {
    var s = M.stock(stockId), p = S().stockPrices[stockId] || {};
    var sh = UI.sheet(h`<p style="margin:4px 0 2px;font-size:15px;font-weight:600">${s.name} 현재가</p><p class="hint" style="margin:0 0 8px">평가액 계산에만 쓰이고, 매입 기록은 바뀌지 않습니다.</p>
      <div class="card form"><div class="field"><span class="k">현재가 (${s.currency})</span><span class="v"><input id="spPrice" type="text" inputmode="decimal" class="num" value="${p.price || ''}" placeholder="0"></span></div>
      ${s.currency !== 'KRW' ? raw('<div class="field"><span class="k">환율 (원/' + U.esc((U.CUR[s.currency] || {}).unit || s.currency) + ')</span><span class="v"><input id="spRate" type="text" inputmode="decimal" class="num" value="' + (p.rate || '') + '" placeholder="예: 1460"></span></div>') : ''}
      <div class="field"><span class="k">기준일</span><span class="v"><input id="spDate" type="date" value="${p.date || U.today()}"></span></div></div>
      <div class="confirm-actions"><button class="save small secondary" id="spClear">지우기</button><button class="save small" id="spSave">저장</button></div>`,
      { mount: function (root) {
        setTimeout(function () { U.el('#spPrice', root).focus(); }, 60);
        U.el('#spSave', root).addEventListener('click', function () {
          var price = U.parseNum(U.el('#spPrice', root).value), rate = s.currency !== 'KRW' ? U.parseNum(U.el('#spRate', root).value) : 1;
          if (!price || !rate) { UI.toast('현재가' + (s.currency !== 'KRW' ? '와 환율' : '') + '을 입력하세요'); return; }
          S().stockPrices[stockId] = { price: price, rate: rate, date: U.el('#spDate', root).value || U.today() }; Store.save('price'); UI.closeSheet(sh); UI.refresh();
        });
        U.el('#spClear', root).addEventListener('click', function () { delete S().stockPrices[stockId]; Store.save('price'); UI.closeSheet(sh); UI.refresh(); });
      } });
  }

  /* ================= 통계 ================= */
  var ST = { mode: 'month', tab: 'asset' };
  function lineChart(series, opts) {
    opts = opts || {};
    var W = 340, H = 170, L = 50, R = 12, T = 18, B = 30, n = series.length;
    var vals = series.map(function (s) { return s.v; }), max = Math.max.apply(null, vals), min = Math.min.apply(null, vals);
    if (max === min) { max += 1; min -= 1; }
    var pad = (max - min) * 0.15; max += pad; min -= pad; if (min < 0 && Math.min.apply(null, vals) >= 0) min = 0;
    var x = function (i) { return n === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1); }, y = function (v) { return T + (H - T - B) * (1 - (v - min) / (max - min)); };
    var ticks = 4, g = '', labels = '';
    for (var i = 0; i <= ticks; i++) { var v = min + (max - min) * i / ticks, yy = y(v); g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="var(--line)"/>'; labels += '<text x="' + (L - 6) + '" y="' + (yy + 3).toFixed(1) + '" text-anchor="end">' + U.compact(v) + '</text>'; }
    var pts = series.map(function (s, i) { return x(i).toFixed(1) + ',' + y(s.v).toFixed(1); });
    var area = 'M' + pts.join(' L') + ' L' + x(n - 1).toFixed(1) + ',' + y(min).toFixed(1) + ' L' + x(0).toFixed(1) + ',' + y(min).toFixed(1) + ' Z';
    var dots = series.map(function (s, i) { return i === n - 1 ? '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(s.v).toFixed(1) + '" r="4.5" fill="var(--accent)"/>' : '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(s.v).toFixed(1) + '" r="3" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>'; }).join('');
    var xl = series.map(function (s, i) { return '<text x="' + x(i).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + U.esc(s.label) + '</text>'; }).join('');
    var last = series[n - 1], lx = Math.min(x(n - 1), W - R - 24);
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img"><defs><linearGradient id="g1" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>' + g + labels + '<path d="' + area + '" fill="url(#g1)"/><path d="M' + pts.join(' L') + '" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>' + dots + '<text class="hl" x="' + lx.toFixed(1) + '" y="' + Math.max(10, y(last.v) - 9).toFixed(1) + '" text-anchor="middle">' + U.compact(last.v) + '</text>' + xl + '</svg>';
  }
  function barChart(groups, opts) {
    /* groups: [{label, vals:[{v,color}]}] */
    opts = opts || {};
    var W = 340, H = 120, L = 10, R = 10, T = 22, B = 20, n = groups.length, k = groups[0] ? groups[0].vals.length : 1;
    var max = 0; groups.forEach(function (g) { g.vals.forEach(function (v) { max = Math.max(max, Math.abs(v.v)); }); }); if (!max) max = 1;
    var gw = (W - L - R) / n, bw = Math.min(26, (gw - 8) / k), out = '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="var(--line)"/>';
    groups.forEach(function (g, i) {
      var gx = L + gw * i + (gw - bw * k - 3 * (k - 1)) / 2;
      g.vals.forEach(function (v, j) {
        var hh = Math.abs(v.v) / max * (H - T - B), x = gx + j * (bw + 3), y = H - B - hh;
        out += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="3" fill="' + v.color + '"' + (v.v < 0 ? ' opacity=".5"' : '') + '/>';
        if (k === 1 && opts.labels !== false && v.v) out += '<text class="lbl" x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle">' + U.compact(v.v) + '</text>';
      });
      out += '<text x="' + (L + gw * i + gw / 2).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle">' + U.esc(g.label) + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img">' + out + '</svg>';
  }
  function catBars(rows, total, color, opts) {
    opts = opts || {};
    if (!rows.length) return '<p class="hint" style="margin:0">기록이 없습니다.</p>';
    var max = rows[0].amount || 1;
    return rows.map(function (r, i) {
      var name = (r.cat ? (r.cat.icon ? r.cat.icon + ' ' : '') + r.cat.name : r.label), op = Math.max(0.35, 1 - i * 0.12);
      var line = h`<div class="catbar"><span>${name}</span><div class="b"><i style="width:${Math.max(1.5, r.amount / max * 100).toFixed(1)}%;background:${raw(color)};opacity:${op.toFixed(2)}"></i></div><span class="v">${opts.pct && total ? raw('<span class="pct num">' + (r.amount / total * 100).toFixed(1) + '%</span>') : ''}<span class="num">${U.fmt(r.amount)}</span></span></div>`;
      if (r.subs && r.subs.length) line += r.subs.map(function (s) { return h`<div class="catbar sub"><span>└ ${s.cat.name}</span><div class="b"><i style="width:${Math.max(1.5, s.amount / max * 100).toFixed(1)}%;background:${raw(color)};opacity:.45"></i></div><span class="v num">${U.fmt(s.amount)}</span></div>`; }).join('');
      return line;
    }).join('');
  }
  UI.register('stats', {
    root: true,
    render: function (params) {
      if (params.tab) { ST.tab = params.tab; params.tab = null; }
      var st = S(), p = UI.getPeriod(), year = ST.mode === 'year', range = year ? M.yearRange(p.y) : M.periodOf(p.y, p.m);
      var ser = year ? M.yearSeries(p.y) : M.series(6, p), body = '';
      var sum = M.summary(range.from, range.to), avgN = year ? 12 : 6, avg = { inc: U.sum(ser, function (s) { return s.inc; }) / avgN, exp: U.sum(ser, function (s) { return s.exp; }) / avgN };
      if (ST.tab === 'asset') {
        var nw = M.netWorth(range.to), comp = nw.rows.filter(function (r) { return r.krw > 0 && !r.acct.hidden; }).map(function (r) { return { label: r.acct.name, amount: r.krw }; });
        if (nw.stocksCost > 0) comp.push({ label: '주식 (매입가)', amount: nw.stocksCost });
        comp = U.sortBy(comp, function (x) { return x.amount; }, true); var total = U.sum(comp, function (x) { return x.amount; });
        var stack = comp.map(function (c, i) { return '<i style="width:' + (c.amount / (total || 1) * 100).toFixed(1) + '%;background:var(--accent);opacity:' + Math.max(0.25, 1 - i * 0.15).toFixed(2) + '"></i>'; }).join('');
        var hold = nw.hold, stockRows = st.stocks.filter(function (s) { return hold[s.id] && hold[s.id].cost > 0; }).map(function (s) { return { label: s.name, amount: hold[s.id].cost }; });
        body = h`<div class="sec" style="margin-top:14px"><div class="sec-h"><h2>순자산 추이</h2><span class="sub muted" style="font-size:12px">${year ? p.y + '년 월말 기준' : '최근 6개월'}</span></div><div class="card">${raw(lineChart(ser.map(function (s) { return { v: s.net, label: s.label }; })))}<div class="legend"><span><i style="background:var(--accent)"></i>순자산 (자산 − 부채)</span><span class="muted">${ser.length > 1 ? (ser[ser.length - 1].net - ser[0].net >= 0 ? '+' : '') + U.fmt(ser[ser.length - 1].net - ser[0].net) : ''}</span></div></div></div>
          <div class="sec"><div class="sec-h"><h2>월별 저축</h2><span class="sub muted" style="font-size:12px">수입 − 지출</span></div><div class="card">${raw(barChart(ser.map(function (s) { return { label: s.label, vals: [{ v: s.inc - s.exp, color: 'var(--accent)' }] }; })))}</div></div>
          <div class="sec"><div class="sec-h"><h2>자산 구성</h2><span class="sub muted" style="font-size:12px">총 <span class="num">${U.fmt(total)}</span></span></div><div class="card"><div class="stack">${raw(stack)}</div>${raw(catBars(comp, total, 'var(--accent)', { pct: true }))}</div></div>
          ${stockRows.length ? raw('<div class="sec"><div class="sec-h"><h2>주식 매입 비중</h2><span class="pill neu">매입가 기준</span></div><div class="card">' + catBars(U.sortBy(stockRows, function (x) { return x.amount; }, true), nw.stocksCost, 'var(--accent)', { pct: true }) + '</div></div>') : ''}`;
      } else if (ST.tab === 'income') {
        var sells = M.realized(range.from, range.to), gain = U.sum(sells, function (s) { return s.gain; });
        body = h`<div class="kpi"><div><div class="k">${year ? p.y + '년' : '이 달'} 수입</div><div class="v num inc">${U.fmt(sum.inc)}</div></div><div><div class="k">월 평균 (${avgN}개월)</div><div class="v num">${U.fmt(avg.inc)}</div></div></div>
          <div class="sec"><div class="sec-h"><h2>월별 수입</h2></div><div class="card">${raw(barChart(ser.map(function (s) { return { label: s.label, vals: [{ v: s.inc, color: 'var(--income)' }] }; })))}</div></div>
          <div class="sec"><div class="sec-h"><h2>수입 분류</h2></div><div class="card">${raw(catBars(M.byCategory(range.from, range.to, 'inc'), sum.inc, 'var(--income)', { pct: true }))}</div></div>
          <div class="sec"><div class="sec-h"><h2>주식 실현 손익</h2><span class="sub muted" style="font-size:12px">매도 ${sells.length}건</span></div><div class="card">${sells.length ? raw(sells.map(function (s) { var stk = M.stock(s.stockId) || { name: '?' }; return '<div class="row" style="padding:6px 0"><span>' + U.esc(stk.name) + ' <span class="muted" style="font-size:12px">' + U.shortDate(s.date) + ' · ' + s.qty + '주</span></span><b class="num ' + (s.gain >= 0 ? 'inc' : 'exp') + '">' + (s.gain >= 0 ? '+' : '') + U.fmt(s.gain) + '</b></div>'; }).join('') + '<div class="row" style="padding-top:8px;border-top:1px solid var(--line);margin-top:4px"><b>합계</b><b class="num ' + (gain >= 0 ? 'inc' : 'exp') + '">' + (gain >= 0 ? '+' : '') + U.fmt(gain) + '</b></div>') : raw('<p class="hint" style="margin:0">매도 기록이 없습니다. 보유 중인 평가손익은 수입에 넣지 않고, 팔아서 확정된 금액만 집계합니다.</p>')}</div></div>`;
      } else {
        var bs = M.budgetStatus(range.from, range.to);
        body = h`<div class="kpi"><div><div class="k">${year ? p.y + '년' : '이 달'} 지출</div><div class="v num exp">${U.fmt(sum.exp)}</div></div><div><div class="k">월 평균 (${avgN}개월)</div><div class="v num">${U.fmt(avg.exp)}</div></div></div>
          <div class="sec"><div class="sec-h"><h2>월별 지출</h2></div><div class="card">${raw(barChart(ser.map(function (s) { return { label: s.label, vals: [{ v: s.exp, color: 'var(--expense)' }] }; })))}</div></div>
          <div class="sec"><div class="sec-h"><h2>지출 분류</h2><span class="sub muted" style="font-size:12px">총 <span class="num">${U.fmt(sum.exp)}</span></span></div><div class="card">${raw(catBars(M.byCategory(range.from, range.to, 'exp'), sum.exp, 'var(--accent)', { pct: true }))}</div></div>
          <div class="sec"><div class="sec-h"><h2>결제 수단별</h2></div><div class="card">${raw(catBars(M.byMethod(range.from, range.to), sum.exp, 'var(--expense)', { pct: true }))}</div></div>
          ${!year ? raw('<div class="sec"><div class="sec-h"><h2>예산</h2><a href="#" data-go="s-budget">예산 설정</a></div><div class="card budget-list">' + (bs.total.budget ? '<div class="row" style="padding-bottom:6px;border-bottom:1px solid var(--line);margin-bottom:2px"><span style="font-weight:600">전체</span><span class="num" style="font-size:13px;color:var(--ink-2)">' + U.fmt(bs.total.used) + ' / ' + U.fmt(bs.total.budget) + '</span></div>' : '') + (bs.rows.length ? bs.rows.map(function (r) { return '<div class="budget"><span class="name">' + (r.sub ? '└ ' : '') + U.esc(r.cat.name) + (r.over ? ' <span class="pill exp">+' + U.fmt(-r.left) + ' 초과</span>' : '') + '</span><span class="amt num ' + (r.over ? 'exp' : '') + '">' + U.fmt(r.used) + ' / ' + U.fmt(r.budget) + '</span><div class="bar"><i class="' + (r.over ? 'over' : '') + '" style="width:' + r.pct + '%"></i></div></div>'; }).join('') : '<p class="hint" style="margin:0">분류별 예산이 없습니다.</p>') + '</div></div>') : ''}`;
      }
      return h`<div class="topline">${raw(UI.monthNav('statNav', year))}<div class="seg" id="statMode"><button type="button" data-m="month" class="${!year ? 'on' : ''}">월</button><button type="button" data-m="year" class="${year ? 'on' : ''}">연</button></div></div>
        <div class="subtabs" id="statTabs">${raw([['asset', '자산'], ['income', '수입'], ['expense', '지출']].map(function (t) { return '<button type="button" data-t="' + t[0] + '" class="' + (ST.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join(''))}</div>
        ${raw(body)}`;
    },
    mount: function (root) {
      UI.bindMonthNav(U.el('#statNav', root), function () { UI.refresh(); }, ST.mode === 'year');
      root.addEventListener('click', function (e) {
        var m = e.target.closest('#statMode button'); if (m) { ST.mode = m.dataset.m; UI.refresh(); return; }
        var t = e.target.closest('#statTabs button'); if (t) { ST.tab = t.dataset.t; UI.refresh(); window.scrollTo(0, 0); return; }
        var g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); UI.go(g.dataset.go); }
      });
    }
  });
})();
