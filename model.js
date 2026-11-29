/* 계산 로직: 잔액, 보유 주식, 통계, 반복 항목, 예산 */
var M = (function () {
  function S() { return Store.get(); }

  /* ---------- 조회 ---------- */
  function acct(id) { return U.by(S().accounts)[id]; }
  function type(a) { return a ? U.by(S().accountTypes)[a.typeId] : null; }
  function typeOf(id) { return U.by(S().accountTypes)[id]; }
  function isCredit(a) { var t = type(a); return !!(t && t.kind === 'credit'); }
  function isFx(a) { return !!(a && a.currency && a.currency !== 'KRW'); }
  function isRecv(a) { var t = type(a); return !!(t && t.receivable); }
  function isSec(a) { var t = type(a); return !!(t && t.securities); }
  function cat(id) { return U.by(S().categories)[id]; }
  function topCat(id) { var c = cat(id); return c && c.parentId ? cat(c.parentId) || c : c; }
  function catLabel(id) { var c = cat(id); if (!c) return '미분류'; if (c.parentId) { var p = cat(c.parentId); return (p ? p.name + ' · ' : '') + c.name; } return c.name; }
  function catIcon(id) { var c = topCat(id); return c && c.icon ? c.icon : '🧾'; }
  function catsOf(t) { return U.sortBy(S().categories.filter(function (c) { return c.type === t; }), function (c) { return c.order; }); }
  function topCats(t) { return catsOf(t).filter(function (c) { return !c.parentId; }); }
  function subCats(pid) { return catsOf(cat(pid).type).filter(function (c) { return c.parentId === pid; }); }
  function stock(id) { return U.by(S().stocks)[id]; }
  function method(a, mid) { return a && mid ? U.by(a.methods || [])[mid] : null; }
  function methodLabel(acctId, mid) {
    var a = acct(acctId); if (!a) return '삭제된 계정';
    var m = method(a, mid); return m ? m.name + ' (' + a.name + ')' : a.name;
  }
  function visibleAccounts() { return S().accounts.filter(function (a) { return !a.hidden && !a.archived; }); }
  /* 결제 수단 목록 (지출용) */
  function paymentOptions() {
    var out = [];
    visibleAccounts().forEach(function (a) {
      if (isRecv(a)) return;
      var ms = (a.methods || []).filter(function (m) { return !m.hidden; });
      if (ms.length) ms.forEach(function (m) { out.push({ value: a.id + '|' + m.id, label: m.name + ' (' + a.name + ')', acctId: a.id, methodId: m.id, currency: a.currency }); });
      else out.push({ value: a.id + '|', label: a.name, acctId: a.id, methodId: null, currency: a.currency });
    });
    return out;
  }
  function depositOptions() { return visibleAccounts().filter(function (a) { return !isCredit(a) && !isRecv(a); }); }
  function transferOptions() { return visibleAccounts(); }
  function receivables(onlyOpen) {
    var bal = balances();
    return S().accounts.filter(function (a) { return isRecv(a) && !a.archived && (!onlyOpen || (bal[a.id] && bal[a.id].krw > 0.5)); });
  }
  function ensurePerson(name) {
    var hit = S().accounts.filter(function (a) { return isRecv(a) && a.name === name; })[0];
    if (hit) { hit.archived = false; return hit; }
    var a = { id: U.uid(), name: name, typeId: 't_recv', icon: '🤝', currency: 'KRW', initBalance: 0, startDate: U.today(), hidden: false, methods: [], memo: '', dueDate: null };
    S().accounts.push(a); return a;
  }

  /* ---------- 기간 (월 시작일 반영) ---------- */
  function monthStart() { return Math.max(1, Math.min(28, S().settings.monthStart || 1)); }
  function periodOf(y, m) {
    var ms = monthStart();
    if (ms <= 1) return { y: y, m: m, from: U.ymd(y, m, 1), to: U.ymd(y, m, U.daysInMonth(y, m)) };
    var py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
    return { y: y, m: m, from: U.ymd(py, pm, ms), to: U.addDays(U.ymd(y, m, ms), -1) };
  }
  function periodKey(date) {
    var p = date.split('-').map(Number), ms = monthStart();
    if (ms <= 1 || p[2] < ms) return { y: p[0], m: p[1] };
    return p[1] === 12 ? { y: p[0] + 1, m: 1 } : { y: p[0], m: p[1] + 1 };
  }
  function shiftPeriod(p, n) { var m = p.m + n, y = p.y; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return { y: y, m: m }; }
  function currentPeriod() { return periodKey(U.today()); }
  function yearRange(y) { var a = periodOf(y, 1), b = periodOf(y, 12); return { from: a.from, to: b.to }; }

  /* ---------- 거래 정렬 ---------- */
  function sortedTx() {
    return U.sortBy(S().transactions, function (t) { return t.date + '|' + (t.createdAt || ''); });
  }

  /* ---------- 잔액 · 보유 계산 (시간순 재생) ---------- */
  var cache = {};
  function replay(asOf) {
    var st = S(), key = (asOf || 'all') + '|' + (st.meta.updatedAt || '') + '|' + st.transactions.length + '|' + st.accounts.length;
    if (cache.key === key) return cache.val;
    var acc = {}, hold = {}, sells = [];
    st.accounts.forEach(function (a) {
      var fx = isFx(a), init = Number(a.initBalance) || 0, rate = Number(a.initRate) || 0;
      acc[a.id] = { units: init, cost: fx ? init * rate : init, avg: fx ? rate : 1 };
    });
    st.stocks.forEach(function (s) { hold[s.id] = { qty: 0, cost: 0, costFx: 0, realized: 0 }; });
    function inflow(id, krw, fxAmt) {
      var a = acc[id]; if (!a) return; var A = acct(id);
      if (isFx(A)) { a.units += fxAmt || 0; a.cost += krw; a.avg = a.units > 0 ? a.cost / a.units : a.avg; }
      else { a.units += krw; a.cost = a.units; }
    }
    function outflow(id, krw, fxAmt) {
      var a = acc[id]; if (!a) return; var A = acct(id);
      if (isFx(A)) { a.units -= fxAmt || 0; a.cost -= (fxAmt || 0) * a.avg; if (a.units <= 0.000001) { a.units = 0; a.cost = 0; } }
      else { a.units -= krw; a.cost = a.units; }
    }
    sortedTx().forEach(function (t) {
      if (asOf && t.date > asOf) return;
      var amt = Number(t.amount) || 0, fx = t.fx && t.fx.amount ? Number(t.fx.amount) : 0;
      if (t.type === 'exp') outflow(t.acctId, amt, fx);
      else if (t.type === 'inc') inflow(t.acctId, amt, fx);
      else if (t.type === 'tr') {
        var fromFx = isFx(acct(t.fromId)), toFx = isFx(acct(t.toId));
        outflow(t.fromId, amt, fromFx ? (t.fx && t.fx.fromAmount != null ? Number(t.fx.fromAmount) : fx) : 0);
        inflow(t.toId, amt, toFx ? fx : 0);
      } else if (t.type === 'stock' && t.stock) {
        var h = hold[t.stock.stockId]; if (!h) { h = hold[t.stock.stockId] = { qty: 0, cost: 0, costFx: 0, realized: 0 }; }
        var q = Number(t.stock.qty) || 0, px = Number(t.stock.price) || 0;
        if (t.stock.action === 'buy') { outflow(t.acctId, amt, 0); h.qty += q; h.cost += amt; h.costFx += q * px; }
        else {
          var avgK = h.qty > 0 ? h.cost / h.qty : 0, avgF = h.qty > 0 ? h.costFx / h.qty : 0;
          var gain = amt - avgK * q;
          inflow(t.acctId, amt, 0); h.qty -= q; h.cost -= avgK * q; h.costFx -= avgF * q; h.realized += gain;
          if (h.qty < 0.000001) { h.qty = 0; h.cost = 0; h.costFx = 0; }
          sells.push({ date: t.date, stockId: t.stock.stockId, gain: gain, amount: amt, qty: q, txId: t.id });
        }
      }
    });
    cache = { key: key, val: { acc: acc, hold: hold, sells: sells } };
    return cache.val;
  }
  function balances(asOf) {
    var r = replay(asOf), out = {};
    Object.keys(r.acc).forEach(function (id) {
      var a = r.acc[id], A = acct(id);
      out[id] = { units: a.units, avg: a.avg, krw: isFx(A) ? a.units * a.avg : a.units };
    });
    return out;
  }
  function holdings(asOf) {
    var r = replay(asOf), out = {};
    S().stocks.forEach(function (s) {
      var h = r.hold[s.id] || { qty: 0, cost: 0, costFx: 0, realized: 0 };
      var avgPrice = h.qty > 0 ? h.costFx / h.qty : 0, p = S().stockPrices[s.id];
      var cur = null, gain = null;
      if (p && p.price && h.qty > 0) { var rate = s.currency === 'KRW' ? 1 : (Number(p.rate) || 0); cur = Math.round(h.qty * p.price * rate); gain = cur - Math.round(h.cost); }
      out[s.id] = { qty: h.qty, cost: Math.round(h.cost), costFx: h.costFx, avgPrice: avgPrice, realized: h.realized, current: cur, gain: gain, price: p };
    });
    return out;
  }
  function netWorth(asOf) {
    var bal = balances(asOf), hold = holdings(asOf), assets = 0, debts = 0, stocksCost = 0, recv = 0, rows = [];
    S().accounts.forEach(function (a) {
      if (a.archived) return;
      var b = bal[a.id]; if (!b) return;
      var v = Math.round(b.krw);
      if (v >= 0) assets += v; else debts += -v;
      if (isRecv(a)) recv += Math.max(v, 0);
      rows.push({ acct: a, krw: v, units: b.units, avg: b.avg });
    });
    Object.keys(hold).forEach(function (id) { stocksCost += hold[id].cost; });
    assets += stocksCost;
    return { assets: assets, debts: debts, net: assets - debts, stocksCost: stocksCost, receivable: recv, rows: rows, bal: bal, hold: hold };
  }

  /* ---------- 거래 조회 ---------- */
  function inRange(t, from, to) { return (!from || t.date >= from) && (!to || t.date <= to); }
  function txs(f) {
    f = f || {};
    var q = (f.q || '').trim().toLowerCase();
    return sortedTx().filter(function (t) {
      if (!inRange(t, f.from, f.to)) return false;
      if (f.type && f.type !== 'all') {
        if (f.type === 'tr') { if (t.type !== 'tr' && t.type !== 'stock') return false; }
        else if (t.type !== f.type) return false;
      }
      if (f.catIds && f.catIds.length) {
        var c = cat(t.catId), ok = f.catIds.indexOf(t.catId) > -1 || (c && c.parentId && f.catIds.indexOf(c.parentId) > -1);
        if (!ok) return false;
      }
      if (f.accts && f.accts.length) {
        var keys = [t.acctId, t.fromId, t.toId, t.acctId + '|' + (t.methodId || '')].filter(Boolean);
        if (!f.accts.some(function (k) { return keys.indexOf(k) > -1; })) return false;
      }
      if (f.min && Math.abs(t.amount) < f.min) return false;
      if (f.max && Math.abs(t.amount) > f.max) return false;
      if (f.recOnly && !t.recurringId) return false;
      if (f.memoOnly && !(t.memo || '').trim()) return false;
      if (q) { if (txText(t).toLowerCase().indexOf(q) < 0) return false; }
      return true;
    }).reverse();
  }
  function txText(t) {
    var parts = [t.memo, t.type === 'tr' ? (acct(t.fromId) || {}).name + ' ' + (acct(t.toId) || {}).name : methodLabel(t.acctId, t.methodId), t.catId ? catLabel(t.catId) : '', U.fmt(t.amount), String(t.amount)];
    if (t.stock) { var s = stock(t.stock.stockId); parts.push(s ? s.name + ' ' + (s.ticker || '') : '', t.stock.action === 'buy' ? '매수' : '매도'); }
    if (t.fx) parts.push(U.fmtFx(t.fx.amount, t.fx.currency));
    return parts.join(' ');
  }
  function summary(from, to) {
    var r = { inc: 0, exp: 0, tr: 0, count: 0 };
    sortedTx().forEach(function (t) {
      if (!inRange(t, from, to)) return; r.count++;
      if (t.type === 'inc') r.inc += t.amount; else if (t.type === 'exp') r.exp += t.amount; else r.tr += t.amount;
    });
    return r;
  }
  function byCategory(from, to, ty) {
    var map = {};
    sortedTx().forEach(function (t) {
      if (t.type !== ty || !inRange(t, from, to)) return;
      var c = cat(t.catId), top = c ? (c.parentId ? cat(c.parentId) || c : c) : null, tid = top ? top.id : '_none';
      var e = map[tid] || (map[tid] = { cat: top || { id: '_none', name: '미분류', icon: '🧾' }, amount: 0, subs: {} });
      e.amount += t.amount;
      if (c && c.parentId) { var s = e.subs[c.id] || (e.subs[c.id] = { cat: c, amount: 0 }); s.amount += t.amount; }
    });
    return U.sortBy(Object.keys(map).map(function (k) { var e = map[k]; e.subs = U.sortBy(Object.keys(e.subs).map(function (j) { return e.subs[j]; }), function (x) { return x.amount; }, true); return e; }), function (x) { return x.amount; }, true);
  }
  function byMethod(from, to) {
    var map = {};
    sortedTx().forEach(function (t) {
      if (t.type !== 'exp' || !inRange(t, from, to)) return;
      var k = t.acctId + '|' + (t.methodId || ''), e = map[k] || (map[k] = { label: methodLabel(t.acctId, t.methodId), amount: 0 });
      e.amount += t.amount;
    });
    return U.sortBy(Object.keys(map).map(function (k) { return map[k]; }), function (x) { return x.amount; }, true);
  }
  function dailyExpenses(from, to) {
    var map = {};
    sortedTx().forEach(function (t) { if (!inRange(t, from, to)) return; if (t.type === 'exp') map[t.date] = (map[t.date] || 0) + t.amount; });
    return map;
  }
  function series(n, endP) {
    var out = [], p = endP || currentPeriod();
    for (var i = n - 1; i >= 0; i--) {
      var q = shiftPeriod(p, -i), per = periodOf(q.y, q.m), s = summary(per.from, per.to);
      out.push({ p: q, from: per.from, to: per.to, inc: s.inc, exp: s.exp, net: netWorth(per.to).net, label: q.m + '월' });
    }
    return out;
  }
  function yearSeries(y) {
    var out = [];
    for (var m = 1; m <= 12; m++) { var per = periodOf(y, m), s = summary(per.from, per.to); out.push({ p: { y: y, m: m }, from: per.from, to: per.to, inc: s.inc, exp: s.exp, net: netWorth(per.to).net, label: m + '월' }); }
    return out;
  }
  function realized(from, to) { return replay().sells.filter(function (s) { return inRange(s, from, to); }); }

  /* ---------- 예산 ---------- */
  function budgetStatus(from, to) {
    var cats = byCategory(from, to, 'exp'), usedTop = {}, usedSub = {};
    cats.forEach(function (e) { usedTop[e.cat.id] = e.amount; e.subs.forEach(function (s) { usedSub[s.cat.id] = s.amount; }); });
    var rows = [];
    catsOf('exp').forEach(function (c) {
      if (!(c.budget > 0)) return;
      var used = c.parentId ? (usedSub[c.id] || 0) : (usedTop[c.id] || 0);
      rows.push({ cat: c, budget: c.budget, used: used, left: c.budget - used, over: used > c.budget, pct: Math.min(100, Math.round(used / c.budget * 100)), sub: !!c.parentId });
    });
    var total = S().budgets.total || 0, s = summary(from, to);
    return { total: { budget: total, used: s.exp, left: total - s.exp, over: total > 0 && s.exp > total, pct: total > 0 ? Math.min(100, Math.round(s.exp / total * 100)) : 0 }, rows: rows };
  }

  /* ---------- 반복 항목 ---------- */
  function adjustWeekend(d, rule) {
    var w = U.dow(d);
    if (rule === 'before') { if (w === 6) return U.addDays(d, -1); if (w === 0) return U.addDays(d, -2); }
    if (rule === 'after') { if (w === 6) return U.addDays(d, 2); if (w === 0) return U.addDays(d, 1); }
    return d;
  }
  function occurrences(rec, from, to) {
    var out = [], start = rec.start || from, end = rec.end && rec.end < to ? rec.end : to;
    if (rec.paused) return out;
    if (rec.freq === 'weekly') {
      var d = from; while (d <= end) { if (U.dow(d) === (rec.weekday || 0) && d >= start) out.push(d); d = U.addDays(d, 1); }
    } else {
      var p = from.split('-').map(Number), y = p[0], m = p[1], guard = 0;
      while (guard++ < 240) {
        var d2 = rec.freq === 'yearly' ? (m === (rec.month || 1) ? U.ymd(y, m, rec.day || 1) : null) : U.ymd(y, m, rec.day || 1);
        if (d2 && d2 >= from && d2 <= end && d2 >= start) out.push(adjustWeekend(d2, rec.weekendRule));
        m++; if (m > 12) { m = 1; y++; }
        if (U.ymd(y, m, 1) > U.addDays(end, 31)) break;
      }
    }
    return out;
  }
  function makeTxFromRec(rec, date, amount) {
    var t = { id: U.uid(), date: date, type: rec.type, amount: amount, memo: rec.name, recurringId: rec.id, createdAt: new Date().toISOString() };
    if (rec.type === 'tr') { t.fromId = rec.fromId; t.toId = rec.toId; }
    else { t.acctId = rec.acctId; t.methodId = rec.methodId || null; t.catId = rec.catId || null; }
    return t;
  }
  function generateDue() {
    var st = S(), today = U.today(), made = 0, pend = 0;
    st.recurring.forEach(function (rec) {
      var from = rec.lastRun ? U.addDays(rec.lastRun, 1) : (rec.start || today);
      if (from > today) return;
      occurrences(rec, from, today).forEach(function (d) {
        var dup = st.transactions.some(function (t) { return t.recurringId === rec.id && t.date === d; }) || st.pending.some(function (p) { return p.recId === rec.id && p.date === d; });
        if (dup) return;
        if (rec.autoCreate && rec.amount > 0) { st.transactions.push(makeTxFromRec(rec, d, rec.amount)); made++; }
        else { st.pending.push({ id: U.uid(), recId: rec.id, date: d }); pend++; }
      });
      rec.lastRun = today;
    });
    if (made || pend) Store.save('recurring');
    return { made: made, pending: pend };
  }
  function suggestedAmount(rec) {
    if (rec.amount > 0) return rec.amount;
    if (rec.system && rec.system.indexOf('card:') === 0) { var b = balances()[rec.toId]; return b ? Math.max(0, Math.round(-b.krw)) : 0; }
    return 0;
  }
  function upcoming(days) {
    var st = S(), today = U.today(), to = U.addDays(today, days || 14), out = [];
    st.pending.forEach(function (p) { var rec = U.by(st.recurring)[p.recId]; if (rec) out.push({ pending: p, rec: rec, date: p.date, amount: suggestedAmount(rec), overdue: p.date < today }); });
    st.recurring.forEach(function (rec) {
      occurrences(rec, U.addDays(today, 1), to).forEach(function (d) { out.push({ rec: rec, date: d, amount: suggestedAmount(rec), future: true }); });
    });
    return U.sortBy(out, function (x) { return x.date; });
  }
  /* 계정 설정에서 만들어지는 시스템 반복 항목 */
  function syncSystemRecurring(a) {
    var st = S(), key = null, rec = null;
    if (isCredit(a) && type(a).card) key = 'card:' + a.id;
    else if (type(a) && type(a).saving) key = 'saving:' + a.id;
    var existing = st.recurring.filter(function (r) { return r.system === key; })[0];
    if (!key || (isCredit(a) ? !(a.autoBill && a.billingDay && a.payFromId) : !(a.autoDeposit && a.monthlyAmt > 0 && a.payDay && a.payFromId))) {
      if (existing) st.recurring = st.recurring.filter(function (r) { return r !== existing; });
      return;
    }
    rec = existing || { id: U.uid(), system: key, start: U.today(), lastRun: null };
    if (isCredit(a)) Object.assign(rec, { name: a.name + ' 결제', type: 'tr', amount: null, fromId: a.payFromId, toId: a.id, freq: 'monthly', day: a.billingDay, weekendRule: 'before', autoCreate: false, leadDays: 3 });
    else Object.assign(rec, { name: a.name + ' 납입', type: 'tr', amount: a.monthlyAmt, fromId: a.payFromId, toId: a.id, freq: 'monthly', day: a.payDay, weekendRule: 'asis', autoCreate: true, leadDays: 3, end: a.maturity || null });
    if (!existing) st.recurring.push(rec);
  }

  return {
    acct: acct, type: type, typeOf: typeOf, isCredit: isCredit, isFx: isFx, isRecv: isRecv, isSec: isSec, cat: cat, topCat: topCat, catLabel: catLabel, catIcon: catIcon, catsOf: catsOf, topCats: topCats, subCats: subCats,
    stock: stock, method: method, methodLabel: methodLabel, visibleAccounts: visibleAccounts, paymentOptions: paymentOptions, depositOptions: depositOptions, transferOptions: transferOptions, receivables: receivables, ensurePerson: ensurePerson,
    periodOf: periodOf, periodKey: periodKey, shiftPeriod: shiftPeriod, currentPeriod: currentPeriod, yearRange: yearRange, monthStart: monthStart,
    sortedTx: sortedTx, balances: balances, holdings: holdings, netWorth: netWorth, txs: txs, txText: txText, summary: summary, byCategory: byCategory, byMethod: byMethod, dailyExpenses: dailyExpenses, series: series, yearSeries: yearSeries, realized: realized,
    budgetStatus: budgetStatus, occurrences: occurrences, generateDue: generateDue, upcoming: upcoming, suggestedAmount: suggestedAmount, makeTxFromRec: makeTxFromRec, syncSystemRecurring: syncSystemRecurring
  };
})();
