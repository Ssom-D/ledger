/* 내역 입력 시트: 지출 · 수입 · 이체 · 주식, 나눠 내기, 돌려받기, 반복 */
var TxSheet = (function () {
  var h = U.h, raw = U.raw;
  var S = function () { return Store.get(); };

  function optCats(type, selected) {
    var out = '';
    M.topCats(type).forEach(function (c) {
      var subs = M.subCats(c.id);
      if (subs.length) {
        out += '<optgroup label="' + U.esc(c.name) + '"><option value="' + c.id + '"' + (selected === c.id ? ' selected' : '') + '>' + U.esc(c.name) + ' (전체)</option>';
        subs.forEach(function (s) { out += '<option value="' + s.id + '"' + (selected === s.id ? ' selected' : '') + '>' + U.esc(c.name + ' › ' + s.name) + '</option>'; });
        out += '</optgroup>';
      } else out += '<option value="' + c.id + '"' + (selected === c.id ? ' selected' : '') + '>' + U.esc(c.name) + '</option>';
    });
    return out;
  }
  function optAccts(list, selected, labelFn) {
    return list.map(function (a) { var v = typeof a === 'string' ? a : a.id, l = labelFn ? labelFn(a) : a.name; return '<option value="' + U.esc(v) + '"' + (selected === v ? ' selected' : '') + '>' + U.esc(l) + '</option>'; }).join('');
  }
  function fld(label, inner, id, extra) {
    return '<div class="field" ' + (id ? 'id="' + id + '"' : '') + (extra || '') + '><span class="k">' + U.esc(label) + '</span><span class="v">' + inner + '</span></div>';
  }
  function toggleRow(label, id, on, extra) {
    return '<div class="field" id="row_' + id + '"' + (extra || '') + '><span class="k">' + U.esc(label) + '</span><span class="v"><span class="muted" id="lbl_' + id + '">' + (on ? '켬' : '안 함') + '</span> <button type="button" class="toggle' + (on ? ' on' : '') + '" id="tg_' + id + '" role="switch" aria-checked="' + (!!on) + '"></button></span></div>';
  }
  function dayOptions(sel) { var o = ''; for (var d = 1; d <= 31; d++) o += '<option value="' + d + '"' + (sel === d ? ' selected' : '') + '>' + d + '일</option>'; return o; }
  function monthOptions(sel) { var o = ''; for (var m = 1; m <= 12; m++) o += '<option value="' + m + '"' + (sel === m ? ' selected' : '') + '>' + m + '월</option>'; return o; }

  function open(opts) {
    opts = opts || {};
    var edit = opts.tx ? U.clone(opts.tx) : null;
    var preset = opts.preset || {};
    var type = edit ? edit.type : (opts.type || 'exp');
    var date = edit ? edit.date : (preset.date || opts.date || U.today());
    var st = S();
    var pay = M.paymentOptions(), dep = M.depositOptions(), trs = M.transferOptions(), stocks = st.stocks, secAccts = trs.filter(function (a) { return !M.isCredit(a) && !M.isRecv(a) && !M.isFx(a); });
    var defaultPay = (edit && edit.type === 'exp') ? edit.acctId + '|' + (edit.methodId || '') : (preset.acctId ? preset.acctId + '|' + (preset.methodId || '') : (st.settings.defaultMethod || (pay[0] && pay[0].value)));
    var custom = {}; /* 나눠 내기 사람별 금액 직접 수정 */

    var html = '<form id="txForm" autocomplete="off">' +
      '<div class="typeseg" id="txType">' + [['exp', '지출'], ['inc', '수입'], ['tr', '이체'], ['stock', '주식']].map(function (t) { return '<button type="button" data-type="' + t[0] + '" class="' + (type === t[0] ? 'on' : '') + '"' + (edit ? ' disabled' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="amount"><div class="v num"><span class="unit" id="txUnit"></span><input id="txAmount" type="text" inputmode="decimal" placeholder="0" aria-label="금액"><small id="txUnitName">원</small></div><div class="fx" id="txFx" hidden></div></div>' +
      fld('날짜', '<input id="txDate" type="date" value="' + date + '">') +
      /* 지출 */
      fld('결제 수단', '<select id="txPay">' + pay.map(function (p) { return '<option value="' + p.value + '" data-cur="' + p.currency + '"' + (p.value === defaultPay ? ' selected' : '') + '>' + U.esc(p.label) + '</option>'; }).join('') + '</select><span class="chev">›</span>', 'rowPay') +
      fld('분류', '<select id="txCat">' + optCats('exp', edit ? edit.catId : preset.catId) + '</select><span class="chev">›</span>', 'rowCat') +
      /* 수입 */
      fld('입금 계정', '<select id="txDep">' + optAccts(dep, edit ? edit.acctId : preset.acctId) + '</select><span class="chev">›</span>', 'rowDep') +
      fld('분류', '<select id="txCatInc">' + optCats('inc', edit ? edit.catId : preset.catId) + '</select><span class="chev">›</span>', 'rowCatInc') +
      /* 이체 */
      fld('보내는 계정', '<select id="txFrom">' + optAccts(trs, edit ? edit.fromId : preset.fromId) + '</select><span class="chev">›</span>', 'rowFrom') +
      fld('받는 계정', '<select id="txTo">' + optAccts(trs, edit ? edit.toId : preset.toId) + '</select><span class="chev">›</span>', 'rowTo') +
      fld('받는 외화 금액', '<input id="txFxIn" type="text" inputmode="decimal" placeholder="0" class="num">', 'rowFxIn') +
      fld('보내는 외화 금액', '<input id="txFxOut" type="text" inputmode="decimal" placeholder="0" class="num">', 'rowFxOut') +
      /* 주식 */
      '<div id="stockBox" hidden>' +
      '<div class="field"><span class="k">구분</span><span class="v"><span class="seg small" id="stAction"><button type="button" data-a="buy" class="on">매수</button><button type="button" data-a="sell">매도</button></span></span></div>' +
      fld('종목', '<select id="stStock">' + stocks.map(function (s) { return '<option value="' + s.id + '"' + (edit && edit.stock && edit.stock.stockId === s.id ? ' selected' : '') + '>' + U.esc(s.name + (s.ticker ? ' (' + s.ticker + ')' : '')) + '</option>'; }).join('') + '<option value="__new">+ 새 종목…</option></select><span class="chev">›</span>') +
      fld('수량', '<input id="stQty" type="text" inputmode="decimal" placeholder="0" class="num">') +
      fld('단가', '<input id="stPrice" type="text" inputmode="decimal" placeholder="0" class="num">') +
      fld('환율', '<input id="stRate" type="text" inputmode="decimal" placeholder="예: 1460" class="num">', 'rowStRate') +
      fld('수수료 (원)', '<input id="stFee" type="text" inputmode="numeric" placeholder="0" class="num">', 'rowStFee') +
      fld('계좌', '<select id="stAcct">' + optAccts(secAccts, edit ? edit.acctId : null) + '</select><span class="chev">›</span>') +
      '</div>' +
      fld('내용', '<input id="txMemo" type="text" placeholder="예: 이마트 장보기" value="' + U.esc(edit ? edit.memo || '' : preset.memo || '') + '">') +
      /* 돌려받기 (수입) */
      toggleRow('돌려받기', 'owed', false) +
      '<div id="owedBox" hidden>' + fld('누구', '<select id="txOwedWho"></select><span class="chev">›</span>') + '<p class="hint" style="text-align:left">남은 금액이 자동으로 채워집니다. 일부만 받았으면 금액을 고치세요. 받을 돈에서 입금 계정으로 옮기는 기록이라 수입 통계에는 안 잡힙니다.</p></div>' +
      /* 나눠 내기 (지출) */
      toggleRow('나눠 내기', 'split', false) +
      '<div id="splitBox" hidden><div class="grp" style="margin:10px 0 6px 2px">같이 낸 사람 <span class="muted" id="splitCount"></span></div><div class="chipset" id="splitPeople"></div><div class="splitlist" id="splitList"></div><p class="hint" style="text-align:left">금액을 인원수로 똑같이 나눕니다. 사람별 금액을 누르면 직접 고칠 수 있고, 내 몫은 나머지로 맞춰집니다. 내 몫은 지출로, 사람마다 "결제 수단 → 받을 돈 · 이름" 이체가 한 줄씩 생깁니다.</p></div>' +
      /* 반복 */
      (edit ? '' : toggleRow('반복', 'rep', false) +
      '<div id="repBox" hidden>' +
      '<div class="field"><span class="k">주기</span><span class="v"><span class="seg small" id="repFreq"><button type="button" data-f="weekly">매주</button><button type="button" data-f="monthly" class="on">매월</button><button type="button" data-f="yearly">매년</button></span></span></div>' +
      fld('요일', '<select id="repWeekday">' + U.DOW.map(function (d, i) { return '<option value="' + i + '">' + d + '요일</option>'; }).join('') + '</select><span class="chev">›</span>', 'rowRepWeekday') +
      fld('월', '<select id="repMonth">' + monthOptions(1) + '</select><span class="chev">›</span>', 'rowRepMonth') +
      fld('날짜', '<select id="repDay">' + dayOptions(1) + '</select><span class="chev">›</span>', 'rowRepDay') +
      fld('주말이면', '<select id="repWeekend"><option value="asis">그대로</option><option value="before">앞 평일로</option><option value="after">뒤 평일로</option></select><span class="chev">›</span>', 'rowRepWeekend') +
      toggleRow('날짜가 되면 자동으로 추가', 'repAuto', true) +
      '<p class="hint" style="text-align:left">자동 추가를 끄면 홈 일정에만 보이고, 눌러서 직접 추가합니다.</p></div>') +
      '<button class="save" type="submit">' + (edit ? '수정' : '저장') + '</button>' +
      (edit ? '<button class="danger" type="button" id="txDelete">삭제</button>' : '') +
      '</form>';

    var scrim = UI.sheet(html, { mount: mount });

    function mount(root) {
      var $ = function (id) { return U.el('#' + id, root); };
      var amount = $('txAmount'), typeBtns = U.els('#txType button', root);
      var repOn = false, splitOn = false, owedOn = false, action = edit && edit.stock ? edit.stock.action : 'buy';

      function setToggle(id, on) { var t = $('tg_' + id); t.classList.toggle('on', on); t.setAttribute('aria-checked', on); $('lbl_' + id).textContent = on ? '켬' : '안 함'; }
      function amt() { return U.parseNum(amount.value); }
      function fmtAmountInput() {
        var cur = currentCurrency();
        var rawv = amount.value.replace(/[^\d.]/g, '');
        if (cur === 'KRW') { var n = parseInt(rawv.replace(/\./g, ''), 10); amount.value = isNaN(n) ? '' : U.fmt(n); }
        else { var parts = rawv.split('.'); amount.value = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (parts.length > 1 ? '.' + parts.slice(1).join('').slice(0, 2) : ''); }
        amount.style.width = Math.max(2.2, amount.value.length + 0.8) + 'ch';
      }
      function payOpt() { var o = $('txPay').options[$('txPay').selectedIndex]; return o ? { acctId: o.value.split('|')[0], methodId: o.value.split('|')[1] || null, currency: o.dataset.cur } : null; }
      function currentCurrency() {
        if (type === 'exp') { var p = payOpt(); return p ? p.currency : 'KRW'; }
        if (type === 'stock') { var s = M.stock($('stStock').value); return s ? s.currency : 'KRW'; }
        return 'KRW';
      }
      function updateUnit() {
        var cur = currentCurrency(), c = U.CUR[cur] || U.CUR.KRW;
        $('txUnit').textContent = cur === 'KRW' ? '' : c.sym; $('txUnitName').textContent = cur === 'KRW' ? '원' : '';
        var fx = $('txFx'); fx.hidden = true;
        if (type === 'exp' && cur !== 'KRW') {
          var p = payOpt(), b = M.balances()[p.acctId];
          if (b && amt()) { fx.hidden = false; fx.textContent = '≈ ' + U.fmt(amt() * b.avg) + '원 · 충전 평균 환율 ' + U.fmtRate(b.avg, cur) + ' · 잔액 ' + U.fmtFx(b.units, cur); }
          else if (b) { fx.hidden = false; fx.textContent = '잔액 ' + U.fmtFx(b.units, cur) + ' · 충전 평균 환율 ' + U.fmtRate(b.avg, cur); }
        }
        if (type === 'tr') {
          var from = M.acct($('txFrom').value), to = M.acct($('txTo').value);
          $('rowFxIn').hidden = !(to && M.isFx(to)); $('rowFxOut').hidden = !(from && M.isFx(from));
          if (to && M.isFx(to)) { var fin = U.parseNum($('txFxIn').value); if (fin && amt()) { fx.hidden = false; fx.textContent = '환율 ' + U.fmtRate(amt() / fin, to.currency) + ' 로 기록됩니다'; } $('rowFxIn').querySelector('.k').textContent = '받는 ' + (U.CUR[to.currency] || {}).unit + ' 금액'; }
          if (from && M.isFx(from)) { var bb = M.balances()[from.id], fo = U.parseNum($('txFxOut').value); if (bb) { fx.hidden = false; fx.textContent = (fo ? '≈ ' + U.fmt(fo * bb.avg) + '원 · ' : '') + '잔액 ' + U.fmtFx(bb.units, from.currency) + ' · 평균 환율 ' + U.fmtRate(bb.avg, from.currency); if (fo) { amount.value = U.fmt(fo * bb.avg); fmtAmountInput(); } } $('rowFxOut').querySelector('.k').textContent = '보내는 ' + (U.CUR[from.currency] || {}).unit + ' 금액'; }
        }
        if (type === 'stock') {
          var s = M.stock($('stStock').value), q = U.parseNum($('stQty').value), px = U.parseNum($('stPrice').value), rate = s && s.currency !== 'KRW' ? U.parseNum($('stRate').value) : 1;
          $('rowStRate').hidden = !(s && s.currency !== 'KRW');
          var total = Math.round(q * px * (rate || 0));
          amount.value = total ? U.fmt(total) : ''; amount.style.width = Math.max(2.2, amount.value.length + 0.8) + 'ch';
          $('txUnit').textContent = ''; $('txUnitName').textContent = '원';
          if (s && q && px) { fx.hidden = false; fx.textContent = q + '주 × ' + U.fmtFx(px, s.currency) + (s.currency !== 'KRW' ? ' × ' + U.fmt(rate) : '') + ' = ' + U.fmt(total) + '원' + (action === 'sell' ? ' (매도 대금)' : ''); }
          var hold = M.holdings()[s && s.id]; if (action === 'sell' && hold && s) { fx.hidden = false; fx.textContent += ' · 보유 ' + hold.qty + '주 · 평균 ' + U.fmtFx(hold.avgPrice, s.currency); }
        }
      }
      function showType() {
        typeBtns.forEach(function (b) { b.classList.toggle('on', b.dataset.type === type); });
        $('rowPay').hidden = type !== 'exp'; $('rowCat').hidden = type !== 'exp' || owedOn;
        $('rowDep').hidden = type !== 'inc'; $('rowCatInc').hidden = type !== 'inc' || owedOn;
        $('rowFrom').hidden = type !== 'tr'; $('rowTo').hidden = type !== 'tr'; $('rowFxIn').hidden = true; $('rowFxOut').hidden = true;
        $('stockBox').hidden = type !== 'stock';
        $('row_split').hidden = type !== 'exp' || !!edit; $('row_owed').hidden = type !== 'inc' || !!edit;
        if ($('row_rep')) $('row_rep').hidden = type === 'stock';
        amount.readOnly = type === 'stock';
        $('txMemo').placeholder = type === 'exp' ? '예: 이마트 장보기' : type === 'inc' ? '예: 11월 급여' : type === 'tr' ? '예: 증권 계좌 입금' : '메모 (선택)';
        if (type !== 'exp' && splitOn) { splitOn = false; setToggle('split', false); $('splitBox').hidden = true; }
        if (type !== 'inc' && owedOn) { owedOn = false; setToggle('owed', false); $('owedBox').hidden = true; }
        updateUnit();
      }

      /* ---- 금액 ---- */
      amount.addEventListener('input', function () { fmtAmountInput(); custom = {}; updateUnit(); updateSplit(); });
      $('txPay').addEventListener('change', function () { amount.value = ''; fmtAmountInput(); updateUnit(); });
      ['txFrom', 'txTo', 'txFxIn', 'txFxOut', 'stStock', 'stQty', 'stPrice', 'stRate'].forEach(function (id) { $(id).addEventListener('input', updateUnit); $(id).addEventListener('change', updateUnit); });
      $('stStock').addEventListener('change', function () {
        if ($('stStock').value === '__new') {
          newStock().then(function (s) {
            var sel = $('stStock');
            if (s) { var o = document.createElement('option'); o.value = s.id; o.textContent = s.name + (s.ticker ? ' (' + s.ticker + ')' : ''); sel.insertBefore(o, sel.lastElementChild); sel.value = s.id; }
            else sel.selectedIndex = 0;
            updateUnit();
          });
        }
      });
      U.els('#stAction button', root).forEach(function (b) { b.addEventListener('click', function () { action = b.dataset.a; U.els('#stAction button', root).forEach(function (x) { x.classList.toggle('on', x === b); }); updateUnit(); }); });
      typeBtns.forEach(function (b) { b.addEventListener('click', function () { if (edit) return; type = b.dataset.type; amount.value = ''; fmtAmountInput(); showType(); }); });

      /* ---- 돌려받기 ---- */
      function fillOwed() { var sel = $('txOwedWho'), o = sel.options[sel.selectedIndex]; if (!o) return; amount.value = U.fmt(parseInt(o.dataset.amt, 10)); fmtAmountInput(); $('txMemo').value = o.textContent.replace(/\s*\(.*$/, '') + ' 돌려받음'; }
      function setOwed(on) {
        var list = M.receivables(true), bal = M.balances();
        if (on && !list.length) { UI.toast('받을 돈이 없습니다'); return; }
        owedOn = on; setToggle('owed', on); $('owedBox').hidden = !on; $('rowCatInc').hidden = on || type !== 'inc';
        if (on) { $('txOwedWho').innerHTML = list.map(function (a) { return '<option value="' + a.id + '" data-amt="' + Math.round(bal[a.id].krw) + '">' + U.esc(a.name) + ' (남은 ' + U.fmt(bal[a.id].krw) + ')</option>'; }).join(''); if (preset.owedId) $('txOwedWho').value = preset.owedId; fillOwed(); }
      }
      $('tg_owed').addEventListener('click', function () { setOwed(!owedOn); });
      $('txOwedWho').addEventListener('change', fillOwed);

      /* ---- 나눠 내기 ---- */
      var people = M.receivables(false).map(function (a) { return a.name; });
      function chosen() { return U.els('#splitPeople button.on', root).map(function (b) { return b.dataset.name; }); }
      function shares() {
        var ppl = chosen(), total = Math.round(amt()), n = ppl.length + 1, base = Math.floor(total / n), out = {}, sum = 0;
        ppl.forEach(function (nm) { out[nm] = custom[nm] != null ? custom[nm] : base; sum += out[nm]; });
        return { people: ppl, shares: out, mine: Math.max(total - sum, 0), n: n };
      }
      function drawPeople() {
        $('splitPeople').innerHTML = people.map(function (nm) { return '<button type="button" data-name="' + U.esc(nm) + '">' + U.esc(nm) + '</button>'; }).join('') + '<button type="button" class="more" id="splitAdd">+ 새 사람</button>';
      }
      function updateSplit() {
        if (!splitOn) return;
        var r = shares(), list = $('splitList');
        $('splitCount').textContent = r.people.length ? '· 나 포함 ' + r.n + '명' : '· 사람을 골라주세요';
        list.innerHTML = '<div class="sl me"><span>내 몫 <span class="muted" style="font-size:12px">지출로 기록</span></span><b class="num">' + U.fmt(r.mine) + '</b></div>' +
          r.people.map(function (nm) { return '<div class="sl"><span>' + U.esc(nm) + '</span><b class="num edit" data-p="' + U.esc(nm) + '">' + U.fmt(r.shares[nm]) + '</b></div>'; }).join('');
      }
      drawPeople();
      $('splitPeople').addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.id === 'splitAdd') { UI.promptText('이름', '').then(function (nm) { if (!nm || !nm.trim()) return; nm = nm.trim(); if (people.indexOf(nm) < 0) people.push(nm); drawPeople(); U.els('#splitPeople button', root).forEach(function (x) { if (x.dataset.name === nm) x.classList.add('on'); }); updateSplit(); }); return; }
        b.classList.toggle('on'); delete custom[b.dataset.name]; updateSplit();
      });
      $('splitList').addEventListener('click', function (e) {
        var b = e.target.closest('b.edit'); if (!b) return;
        var nm = b.dataset.p; UI.promptNumber(nm + ' 몫 (원)', shares().shares[nm]).then(function (v) { if (v == null) return; custom[nm] = Math.round(v); updateSplit(); });
      });
      $('tg_split').addEventListener('click', function () { splitOn = !splitOn; setToggle('split', splitOn); $('splitBox').hidden = !splitOn; updateSplit(); });

      /* ---- 반복 ---- */
      var freq = 'monthly', repAuto = true;
      if ($('tg_rep')) {
        function showRep() {
          $('rowRepWeekday').hidden = freq !== 'weekly'; $('rowRepMonth').hidden = freq !== 'yearly'; $('rowRepDay').hidden = freq === 'weekly'; $('rowRepWeekend').hidden = freq === 'weekly';
        }
        $('tg_rep').addEventListener('click', function () {
          repOn = !repOn; setToggle('rep', repOn); $('repBox').hidden = !repOn;
          if (repOn) { var d = $('txDate').value, p = d.split('-').map(Number); $('repDay').value = p[2]; $('repMonth').value = p[1]; $('repWeekday').value = U.dow(d); showRep(); }
        });
        U.els('#repFreq button', root).forEach(function (b) { b.addEventListener('click', function () { freq = b.dataset.f; U.els('#repFreq button', root).forEach(function (x) { x.classList.toggle('on', x === b); }); showRep(); }); });
        $('tg_repAuto').addEventListener('click', function () { repAuto = !repAuto; setToggle('repAuto', repAuto); });
      }

      /* ---- 수정 모드 초기값 ---- */
      if (edit) {
        if (edit.type === 'exp' && edit.fx) amount.value = String(edit.fx.amount);
        else if (edit.type === 'stock') { $('stQty').value = edit.stock.qty; $('stPrice').value = edit.stock.price; if (edit.stock.rate) $('stRate').value = edit.stock.rate; $('stAcct').value = edit.acctId; U.els('#stAction button', root).forEach(function (x) { x.classList.toggle('on', x.dataset.a === action); }); }
        else amount.value = String(edit.amount);
        if (edit.type === 'tr' && edit.fx) { if (edit.fx.amount) $('txFxIn').value = edit.fx.amount; if (edit.fx.fromAmount) $('txFxOut').value = edit.fx.fromAmount; }
        if (edit.type === 'inc') $('txDep').value = edit.acctId;
        fmtAmountInput();
      } else if (preset.amount) { amount.value = String(preset.amount); fmtAmountInput(); }
      if (preset.owedId) { type = 'inc'; showType(); setOwed(true); }
      showType();
      setTimeout(function () { if (type !== 'stock') amount.focus(); }, 80);

      /* ---- 삭제 ---- */
      if (edit) $('txDelete').addEventListener('click', function () {
        var related = st.transactions.filter(function (t) { return t.id !== edit.id && ((edit.splitId && t.splitId === edit.splitId) || t.feeOf === edit.id); });
        UI.confirm(related.length ? '함께 만들어진 ' + related.length + '건(나눠 내기 이체, 수수료)도 같이 삭제됩니다.' : '이 내역을 삭제할까요?', { ok: '삭제', danger: true }).then(function (yes) {
          if (!yes) return;
          st.transactions = st.transactions.filter(function (t) { return t.id !== edit.id && related.indexOf(t) < 0; });
          Store.save('tx'); Store.scheduleAuto(); UI.closeSheet(scrim); UI.toast('삭제됨'); UI.refresh();
        });
      });

      /* ---- 저장 ---- */
      $('txForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var d = $('txDate').value; if (!d) { UI.toast('날짜를 입력하세요'); return; }
        var a = amt(), memo = $('txMemo').value.trim(), now = new Date().toISOString(), made = [];
        function base(extra) { return Object.assign({ id: U.uid(), date: d, memo: memo, createdAt: now }, extra); }
        if (type === 'exp') {
          var p = payOpt(); if (!p) { UI.toast('결제 수단을 먼저 만들어주세요'); return; }
          if (!a) { amount.focus(); UI.toast('금액을 입력하세요'); return; }
          var t = base({ type: 'exp', catId: $('txCat').value, acctId: p.acctId, methodId: p.methodId, amount: Math.round(a) });
          if (p.currency !== 'KRW') { var b = M.balances()[p.acctId], rate = b && b.avg ? b.avg : 0; if (!rate) { UI.toast('이 지갑에 충전 기록이 없어 환율을 알 수 없습니다. 먼저 이체로 충전하세요'); return; } t.fx = { amount: a, currency: p.currency, rate: rate }; t.amount = Math.round(a * rate); }
          if (splitOn) {
            var r = shares(); if (!r.people.length) { UI.toast('같이 낸 사람을 골라주세요'); return; }
            var sid = U.uid(); t.amount = r.mine; t.splitId = sid; t.memo = memo || M.catLabel(t.catId); made.push(t);
            r.people.forEach(function (nm) { if (!(r.shares[nm] > 0)) return; var person = M.ensurePerson(nm); made.push(base({ type: 'tr', fromId: p.acctId, toId: person.id, amount: r.shares[nm], splitId: sid, memo: (memo || M.catLabel(t.catId)) + ' · ' + nm + ' 몫' })); });
          } else made.push(t);
        } else if (type === 'inc') {
          if (!a) { amount.focus(); UI.toast('금액을 입력하세요'); return; }
          if (owedOn) { var who = M.acct($('txOwedWho').value); if (!who) return; made.push(base({ type: 'tr', fromId: who.id, toId: $('txDep').value, amount: Math.round(a), repay: true, memo: memo || who.name + ' 돌려받음' })); }
          else made.push(base({ type: 'inc', catId: $('txCatInc').value, acctId: $('txDep').value, amount: Math.round(a) }));
        } else if (type === 'tr') {
          var from = M.acct($('txFrom').value), to = M.acct($('txTo').value);
          if (!from || !to) { UI.toast('계정을 고르세요'); return; } if (from.id === to.id) { UI.toast('같은 계정끼리는 이체할 수 없습니다'); return; }
          var tt = base({ type: 'tr', fromId: from.id, toId: to.id, amount: Math.round(a) });
          if (M.isFx(to)) { var fin = U.parseNum($('txFxIn').value); if (!fin) { UI.toast('받는 외화 금액을 입력하세요'); return; } tt.fx = { amount: fin, currency: to.currency, rate: a / fin }; }
          if (M.isFx(from)) { var fo = U.parseNum($('txFxOut').value), bb = M.balances()[from.id]; if (!fo) { UI.toast('보내는 외화 금액을 입력하세요'); return; } tt.fx = Object.assign(tt.fx || {}, { fromAmount: fo, currency: tt.fx ? tt.fx.currency : from.currency, rate: bb ? bb.avg : 0 }); tt.amount = Math.round(fo * (bb ? bb.avg : 0)); }
          if (!tt.amount) { UI.toast('금액을 입력하세요'); return; }
          made.push(tt);
        } else if (type === 'stock') {
          var s = M.stock($('stStock').value); if (!s) { UI.toast('종목을 고르세요'); return; }
          var q = U.parseNum($('stQty').value), px = U.parseNum($('stPrice').value), rt = s.currency !== 'KRW' ? U.parseNum($('stRate').value) : 1, fee = U.parseInt0($('stFee').value);
          if (!q || !px || !rt) { UI.toast('수량, 단가' + (s.currency !== 'KRW' ? ', 환율' : '') + '을 입력하세요'); return; }
          if (action === 'sell') { var hold = M.holdings()[s.id]; if (!hold || hold.qty + 1e-9 < q) { UI.toast('보유 수량보다 많이 팔 수 없습니다'); return; } }
          var stx = base({ type: 'stock', acctId: $('stAcct').value, amount: Math.round(q * px * rt), stock: { stockId: s.id, action: action, qty: q, price: px, rate: s.currency !== 'KRW' ? rt : null } });
          made.push(stx);
          if (fee > 0) made.push(base({ type: 'exp', acctId: $('stAcct').value, catId: 'c_fee', amount: fee, memo: s.name + ' ' + (action === 'buy' ? '매수' : '매도') + ' 수수료', feeOf: stx.id }));
        }
        if (edit) {
          var idx = st.transactions.findIndex(function (t) { return t.id === edit.id; });
          var nt = made[0]; nt.id = edit.id; nt.createdAt = edit.createdAt || now; if (edit.recurringId) nt.recurringId = edit.recurringId; if (edit.splitId) nt.splitId = edit.splitId; if (edit.repay) nt.repay = true;
          if (idx > -1) st.transactions[idx] = nt; else st.transactions.push(nt);
          /* 수수료 재생성 */
          st.transactions = st.transactions.filter(function (t) { return t.feeOf !== edit.id; });
          made.slice(1).forEach(function (t) { if (t.feeOf) { t.feeOf = nt.id; st.transactions.push(t); } });
        } else {
          if (preset.recurringId) { made[0].recurringId = preset.recurringId; st.pending = st.pending.filter(function (p) { return p.id !== preset.pendingId; }); }
          made.forEach(function (t) { st.transactions.push(t); });
          if (repOn && type !== 'stock') {
            var first = made[0], rec = { id: U.uid(), name: memo || (first.catId ? M.catLabel(first.catId) : '이체'), type: first.type, amount: first.amount, freq: freq, weekendRule: $('repWeekend').value, start: d, lastRun: d, autoCreate: repAuto, leadDays: 3 };
            if (freq === 'weekly') rec.weekday = parseInt($('repWeekday').value, 10); else { rec.day = parseInt($('repDay').value, 10); if (freq === 'yearly') rec.month = parseInt($('repMonth').value, 10); }
            if (first.type === 'tr') { rec.fromId = first.fromId; rec.toId = first.toId; } else { rec.acctId = first.acctId; rec.methodId = first.methodId || null; rec.catId = first.catId || null; }
            first.recurringId = rec.id; st.recurring.push(rec);
          }
        }
        Store.save('tx'); Store.scheduleAuto();
        UI.toast((edit ? '수정됨' : made.length > 1 ? made.length + '건 저장됨' : '저장됨') + ' · ' + U.shortDate(d));
        if (!edit && st.settings.keepSheetOpen) { amount.value = ''; fmtAmountInput(); $('txMemo').value = ''; if (splitOn) { splitOn = false; setToggle('split', false); $('splitBox').hidden = true; } updateUnit(); UI.refresh(); amount.focus(); }
        else { UI.closeSheet(scrim); UI.refresh(); }
      });
    }
  }

  function newStock() {
    return UI.promptText('종목 이름', '', { placeholder: '예: 삼성전자' }).then(function (name) {
      if (!name || !name.trim()) return null;
      return UI.promptText('티커 또는 종목 코드 (선택)', '', { placeholder: '예: 005930, AAPL' }).then(function (ticker) {
        return UI.pick('통화', Object.keys(U.CUR).map(function (c) { return { value: c, label: c + ' · ' + U.CUR[c].name }; }), 'KRW').then(function (cur) {
          if (!cur) return null;
          var s = { id: U.uid(), name: name.trim(), ticker: (ticker || '').trim(), currency: cur, createdAt: U.today() };
          Store.get().stocks.push(s); Store.save('stock'); return s;
        });
      });
    });
  }

  return { open: open, newStock: newStock };
})();
