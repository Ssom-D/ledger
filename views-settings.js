/* 설정 화면과 하위 화면 */
(function () {
  var h = U.h, raw = U.raw, S = function () { return Store.get(); };

  function fld(label, inner, extra) { return '<div class="field" ' + (extra || '') + '><span class="k">' + U.esc(label) + '</span><span class="v">' + inner + '</span></div>'; }
  function tog(id, on, label) { return '<div class="field"><span class="k">' + U.esc(label) + '</span><button type="button" class="toggle ' + (on ? 'on' : '') + '" id="' + id + '" role="switch" aria-checked="' + !!on + '"></button></div>'; }
  function isOn(id, root) { var t = U.el('#' + id, root); return !!(t && t.classList.contains('on')); }
  function val(id, root) { var e = U.el('#' + id, root); return e ? e.value.trim() : ''; }
  function sel(id, items, cur, allowNone) { return '<select id="' + id + '">' + (allowNone ? '<option value="">' + U.esc(allowNone) + '</option>' : '') + items.map(function (it) { var v = typeof it === 'string' ? it : it.value, l = typeof it === 'string' ? it : it.label; return '<option value="' + U.esc(v) + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + U.esc(l) + '</option>'; }).join('') + '</select><span class="chev">›</span>'; }
  function bindToggles(root) { root.addEventListener('click', function (e) { var t = e.target.closest('.toggle'); if (t) { t.classList.toggle('on'); t.setAttribute('aria-checked', t.classList.contains('on')); t.dispatchEvent(new Event('toggle', { bubbles: true })); } }); }
  function dayItems() { var o = []; for (var d = 1; d <= 31; d++) o.push({ value: d, label: d + '일' }); return o; }
  function goBinder(root) { root.addEventListener('click', function (e) { var g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); var p = {}; Object.keys(g.dataset).forEach(function (k) { if (k !== 'go') p[k] = g.dataset[k]; }); UI.go(g.dataset.go, p); } }); }

  /* ================= 설정 메인 ================= */
  UI.register('more', {
    root: true,
    render: function () {
      var st = S(), b = st.settings.backup, bal = M.balances(), recv = M.receivables(true);
      var bstat = !Store.backupConfigured() ? '<span class="dot off"></span>백업 설정 안 됨' : b.status === 'error' ? '<span class="dot err"></span>백업 실패' : '<span class="dot"></span>Google Drive 자동 백업';
      var bsub = !Store.backupConfigured() ? '설정에서 Apps Script 주소와 키를 넣으세요' : (b.lastAt ? '마지막 백업 ' + new Date(b.lastAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · ' + (b.auto ? (b.mode === 'daily' ? '하루 1회' : '변경될 때마다') : '수동') : '아직 백업한 적 없음') + (b.status === 'error' && b.error ? ' · ' + b.error : '');
      return h`<div class="topline"><h1>설정</h1></div>
        <div class="sec" style="margin-top:4px"><div class="sec-h"><h2>백업</h2><a href="#" data-go="s-backup">설정</a></div><div class="card"><div class="row"><div><div style="font-weight:500">${raw(bstat)}</div><div class="muted" style="font-size:12px;margin-top:2px">${bsub}</div></div></div>
          <div class="btnrow"><button class="save small secondary" id="btnBackupNow" ${Store.backupConfigured() ? '' : 'disabled'}>지금 백업</button><button class="save small secondary" data-go="s-backup">백업에서 복구</button></div></div></div>
        <div class="sec"><div class="sec-h"><h2>관리</h2></div><div class="card list">
          <div class="srow tap" data-go="s-accounts"><div>계정<div class="d">${M.visibleAccounts().filter(function (a) { return !M.isRecv(a); }).map(function (a) { return a.name; }).join(', ') || '없음'}</div></div><span class="chev">›</span></div>
          <div class="srow tap" data-go="s-categories"><div>카테고리<div class="d">지출 대분류 ${M.topCats('exp').length}개 · 소분류 ${M.catsOf('exp').length - M.topCats('exp').length}개 · 수입 ${M.catsOf('inc').length}개</div></div><span class="chev">›</span></div>
          <div class="srow tap" data-go="s-owed"><div>받을 돈<div class="d">${recv.length ? recv.map(function (a) { return a.name + ' ' + U.fmt(bal[a.id].krw); }).join(' · ') : '없음'}</div></div><span class="chev">›</span></div>
          <div class="srow tap" data-go="s-repeats"><div>반복 항목<div class="d">${st.recurring.length}개</div></div><span class="chev">›</span></div>
          <div class="srow tap" data-go="s-budget"><div>예산<div class="d">${st.budgets.total ? '월 ' + U.fmt(st.budgets.total) + '원' : '전체 예산 없음'} · 분류 ${M.catsOf('exp').filter(function (c) { return c.budget > 0; }).length}개</div></div><span class="chev">›</span></div>
          <div class="srow tap" data-go="s-stocks"><div>주식 종목<div class="d">${st.stocks.length}종목</div></div><span class="chev">›</span></div>
        </div></div>
        <div class="sec"><div class="sec-h"><h2>일반</h2></div><div class="card list">
          <div class="srow tap" data-go="s-general"><div>월 시작일, 테마, 입력 기본값<div class="d">월 시작일 ${st.settings.monthStart}일 · ${{ system: '시스템', light: '밝게', dark: '어둡게' }[st.settings.theme] || '시스템'} 테마</div></div><span class="chev">›</span></div>
          <div class="srow tap" data-go="s-data"><div>파일로 내보내기 / 불러오기<div class="d">JSON · 전체 기록 ${st.transactions.length}건</div></div><span class="chev">›</span></div>
        </div></div>
        <p class="hint" style="text-align:center">일상 가계부 · 데이터는 이 기기의 브라우저에 저장됩니다</p>`;
    },
    mount: function (root) {
      goBinder(root);
      U.el('#btnBackupNow', root).addEventListener('click', function () {
        UI.toast('백업 중…'); Store.backupNow('manual').then(function () { UI.toast('백업 완료'); UI.refresh(); }).catch(function (e) { UI.toast('백업 실패: ' + e.message); UI.refresh(); });
      });
    }
  });

  /* ================= 백업 ================= */
  UI.register('s-backup', {
    tab: 'more',
    render: function () {
      var b = S().settings.backup;
      return UI.subhead('백업', 'more', { act: 'save', label: '저장' }) +
        h`<div class="card"><div class="row"><div><div style="font-weight:500">${raw(Store.backupConfigured() ? (b.status === 'error' ? '<span class="dot err"></span>마지막 백업 실패' : '<span class="dot"></span>연결됨') : '<span class="dot off"></span>설정 안 됨')}</div><div class="muted" style="font-size:12px;margin-top:2px">${b.lastAt ? '마지막 백업 ' + new Date(b.lastAt).toLocaleString('ko-KR') + ' · ' + b.lastCount + '건' : '아직 백업한 적 없음'}${b.status === 'error' && b.error ? ' · ' + b.error : ''}</div></div><button type="button" class="ghost" id="bTest">연결 테스트</button></div></div>
        <div class="grp">Google Apps Script</div>
        <div class="card form"><div class="field col"><span class="k">웹 앱 주소</span><span class="v"><input id="bUrl" type="url" placeholder="https://script.google.com/macros/s/…/exec" value="${b.url || ''}"></span></div>
        <div class="field"><span class="k">비밀 키</span><span class="v"><input id="bKey" type="password" placeholder="Code.gs 의 SECRET 값" value="${b.key || ''}"></span></div></div>
        <p class="hint">처음 한 번만 설정합니다. 설정 방법은 README 의 "백업 설정" 단계를 따라 하세요. <a href="#" id="bHelp">여기서 보기</a></p>
        <div id="bHelpBox" hidden class="card" style="margin-top:8px;font-size:13px;line-height:1.6;color:var(--ink-2)">1. script.google.com 에서 새 프로젝트를 만듭니다.<br>2. 프로젝트의 apps-script/Code.gs 내용을 붙여 넣고, 맨 위 SECRET 값을 원하는 비밀 키로 바꿉니다.<br>3. 배포 › 새 배포 › 유형 "웹 앱", 실행 주체 "나", 액세스 "모든 사용자"로 배포합니다.<br>4. 나온 웹 앱 주소와 비밀 키를 위 칸에 넣고 저장한 뒤 "연결 테스트"를 누릅니다.</div>
        <div class="grp">자동 백업</div>
        <div class="card form">${raw(tog('bAuto', b.auto, '자동 백업'))}<div class="field"><span class="k">시점</span><span class="v"><span class="seg small" id="bMode"><button type="button" data-m="change" class="${b.mode !== 'daily' ? 'on' : ''}">변경할 때마다</button><button type="button" data-m="daily" class="${b.mode === 'daily' ? 'on' : ''}">하루 1회</button></span></span></div></div>
        <div class="grp">백업 이력</div>
        <div class="card list" id="bList"><p class="hint" style="margin:10px 0">${Store.backupConfigured() ? '<button type="button" class="ghost" id="bLoad" style="padding:0">목록 불러오기</button>' : '백업을 설정하면 여기서 복구할 수 있습니다.'}</p></div>
        <p class="hint">복구하면 현재 데이터를 백업 시점으로 되돌립니다. 되돌리기 전 현재 상태도 자동으로 한 번 백업됩니다.</p>
        <div class="btnrow"><button type="button" class="save small secondary" id="bNow" ${Store.backupConfigured() ? '' : 'disabled'}>지금 백업</button></div>`;
    },
    mount: function (root) {
      var b = S().settings.backup, mode = b.mode || 'change';
      bindToggles(root);
      function collect() { b.url = val('bUrl', root); b.key = val('bKey', root); b.auto = isOn('bAuto', root); b.mode = mode; }
      root.addEventListener('click', function (e) {
        var m = e.target.closest('#bMode button'); if (m) { mode = m.dataset.m; U.els('#bMode button', root).forEach(function (x) { x.classList.toggle('on', x === m); }); return; }
        if (e.target.closest('[data-act="save"]')) { collect(); Store.save('settings'); UI.toast('저장됨'); UI.back(); return; }
        if (e.target.id === 'bHelp') { e.preventDefault(); U.el('#bHelpBox', root).hidden = !U.el('#bHelpBox', root).hidden; return; }
        if (e.target.id === 'bTest') { collect(); Store.save('settings'); if (!Store.backupConfigured()) { UI.toast('주소와 키를 먼저 입력하세요'); return; } UI.toast('확인 중…'); Store.testBackup().then(function (j) { UI.toast('연결 성공' + (j.folder ? ' · ' + j.folder : '')); }).catch(function (er) { UI.toast('실패: ' + er.message); }); return; }
        if (e.target.id === 'bNow') { collect(); Store.save('settings'); UI.toast('백업 중…'); Store.backupNow('manual').then(function () { UI.toast('백업 완료'); UI.refresh(); }).catch(function (er) { UI.toast('실패: ' + er.message); }); return; }
        if (e.target.id === 'bLoad') { collect(); Store.save('settings'); loadList(); return; }
        var r = e.target.closest('[data-restore]'); if (r) { restore(r.dataset.restore, r.dataset.name); }
      });
      function loadList() {
        var box = U.el('#bList', root); box.innerHTML = '<p class="hint" style="margin:10px 0">불러오는 중…</p>';
        Store.listBackups().then(function (j) {
          var files = j.files || [];
          box.innerHTML = files.length ? files.map(function (f) { return h`<div class="srow"><div>${new Date(f.at).toLocaleString('ko-KR')}<div class="d">${f.name}${f.size ? ' · ' + Math.round(f.size / 1024) + 'KB' : ''}</div></div><button type="button" class="ghost" data-restore="${f.id}" data-name="${f.name}">복구</button></div>`; }).join('') : '<p class="hint" style="margin:10px 0">백업 파일이 없습니다.</p>';
        }).catch(function (er) { box.innerHTML = '<p class="hint" style="margin:10px 0">목록을 가져오지 못했습니다: ' + U.esc(er.message) + '</p>'; });
      }
      function restore(id, name) {
        UI.confirm('"' + name + '" 시점으로 되돌립니다. 지금 데이터는 먼저 백업해 둡니다.', { ok: '복구', danger: true }).then(function (yes) {
          if (!yes) return;
          UI.toast('현재 상태 백업 중…');
          Store.backupNow('before-restore').catch(function () { }).then(function () { return Store.fetchBackup(id); }).then(function (j) {
            if (!j.data || !Array.isArray(j.data.transactions)) throw new Error('백업 내용을 읽을 수 없습니다');
            var keep = U.clone(S().settings.backup); Store.replace(j.data); S().settings.backup = keep; Store.save('restore');
            UI.toast('복구 완료'); UI.go('home');
          }).catch(function (er) { UI.toast('복구 실패: ' + er.message); });
        });
      }
    }
  });

  /* ================= 계정 ================= */
  UI.register('s-accounts', {
    tab: 'more',
    render: function () {
      tmp = null;
      var st = S(), bal = M.balances(), groups = {}, order = [];
      st.accounts.forEach(function (a) {
        if (a.archived || M.isRecv(a)) return;
        var t = M.type(a) || { id: '_', name: '기타' }; if (!groups[t.id]) { groups[t.id] = { t: t, list: [] }; order.push(t.id); } groups[t.id].list.push(a);
      });
      var hidden = st.accounts.filter(function (a) { return a.hidden && !a.archived && !M.isRecv(a); });
      return UI.subhead('계정', 'more', { act: 'add', label: '추가' }) +
        (order.length ? order.map(function (tid) { var g = groups[tid]; return '<div class="grp">' + U.esc(g.t.name) + '</div><div class="card list">' + g.list.filter(function (a) { return !a.hidden; }).map(function (a) {
          var b = bal[a.id] || { krw: 0, units: 0 }, sub = M.isFx(a) ? U.fmtFx(b.units, a.currency) + ' · 환산 ' + U.fmt(b.krw) : (M.isCredit(a) ? (a.billingDay ? '매월 ' + a.billingDay + '일 · ' + ((M.acct(a.payFromId) || {}).name || '결제 계좌 없음') + '에서 결제' : '결제일 미설정') : '잔액 ' + U.fmt(b.krw) + ((a.methods || []).length ? ' · ' + a.methods.filter(function (m) { return !m.hidden; }).map(function (m) { return m.name; }).join(', ') : ''));
          return h`<div class="srow tap" data-go="s-account-edit" data-id="${a.id}"><div>${a.icon ? a.icon + ' ' : ''}${a.name}<div class="d">${sub}</div></div><span class="chev">›</span></div>`;
        }).join('') + '</div>'; }).join('') : '<p class="empty">계정이 없습니다</p>') +
        (hidden.length ? '<div class="grp muted">숨긴 계정</div><div class="card list">' + hidden.map(function (a) { return h`<div class="srow tap muted" data-go="s-account-edit" data-id="${a.id}"><div>${a.name}<div class="d">통계에서 제외</div></div><span class="chev">›</span></div>`; }).join('') + '</div>' : '') +
        '<div class="grp">계정 종류</div><div class="card list"><div class="srow tap" data-go="s-account-types"><div>종류 관리<div class="d">' + U.esc(st.accountTypes.map(function (t) { return t.name; }).join(', ')) + '</div></div><span class="chev">›</span></div></div>';
    },
    mount: function (root) {
      goBinder(root);
      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-act="add"]')) {
          UI.pick('어떤 종류의 계정인가요?', S().accountTypes.filter(function (t) { return !t.receivable; }).map(function (t) { return { value: t.id, label: (t.icon || '') + ' ' + t.name, sub: t.kind === 'credit' ? '후불형 · 쓰면 갚을 돈이 쌓임' : '잔액형' }; })).then(function (tid) { if (tid) UI.go('s-account-edit', { typeId: tid }); });
        }
      });
    }
  });
  UI.register('s-account-edit', {
    tab: 'more', noFab: true,
    render: function (p) {
      var st = S(), a = p.id ? M.acct(p.id) : null, t = a ? M.type(a) : M.typeOf(p.typeId), isNew = !a;
      a = a || { name: '', typeId: t.id, icon: t.icon, currency: t.fx ? 'USD' : 'KRW', initBalance: 0, startDate: U.today(), methods: t.id === 't_bank' ? [{ id: U.uid(), name: '체크카드', icon: '🪪' }, { id: U.uid(), name: '계좌이체', icon: '↔️' }] : [], hidden: false };
      var credit = t.kind === 'credit', bank = !credit && !t.fx && !t.saving && !t.receivable && !t.securities, others = st.accounts.filter(function (x) { return !M.isCredit(x) && !M.isRecv(x) && !M.isFx(x) && x.id !== a.id && !x.archived; });
      var txCount = a.id ? st.transactions.filter(function (x) { return x.acctId === a.id || x.fromId === a.id || x.toId === a.id; }).length : 0;
      return UI.subhead(isNew ? '계정 추가' : '계정 편집', 's-accounts', { act: 'save', label: '저장' }) +
        '<div class="card form">' + fld('이름', '<input id="aName" type="text" placeholder="예: 국민은행 주거래" value="' + U.esc(a.name) + '">') +
        fld('종류', sel('aType', st.accountTypes.filter(function (x) { return !x.receivable; }).map(function (x) { return { value: x.id, label: (x.icon || '') + ' ' + x.name }; }), a.typeId)) +
        fld('아이콘', '<input id="aIcon" type="text" value="' + U.esc(a.icon || '') + '" placeholder="이모지" style="width:60px">') +
        (credit ? '' : fld('통화', sel('aCur', Object.keys(U.CUR).map(function (c) { return { value: c, label: c + ' · ' + U.CUR[c].name }; }), a.currency))) + '</div>' +
        (credit ? '<div class="grp">신용카드 설정</div><div class="card form">' + fld('결제일', sel('aBillDay', dayItems(), a.billingDay || 14)) + fld('결제 계좌', sel('aPayFrom', others.map(function (x) { return { value: x.id, label: x.name }; }), a.payFromId, '선택')) + tog('aAutoBill', a.autoBill !== false, '결제일에 이체 항목 자동 생성') + '</div><p class="hint">결제일이 되면 "결제 계좌 → 이 카드" 이체가 금액 비워진 채로 홈 일정에 표시됩니다. 청구서를 보고 금액만 채우면 됩니다.</p>' : '') +
        (t.saving ? '<div class="grp">납입 설정</div><div class="card form">' + fld('만기일', '<input id="aMaturity" type="date" value="' + (a.maturity || '') + '">') + fld('월 납입액', '<input id="aMonthly" type="text" inputmode="numeric" class="num" value="' + (a.monthlyAmt ? U.fmt(a.monthlyAmt) : '') + '" placeholder="0">') + fld('납입일', sel('aPayDay', dayItems(), a.payDay || 25)) + fld('출금 통장', sel('aPayFrom', others.map(function (x) { return { value: x.id, label: x.name }; }), a.payFromId, '선택')) + tog('aAutoDep', a.autoDeposit !== false, '납입일에 이체 자동 생성') + '</div><p class="hint">납입일마다 "출금 통장 → 이 계정" 이체가 자동으로 추가됩니다. 지출이 아니라 자산 이동이라 월 지출 통계에는 잡히지 않습니다.</p>' : '') +
        (bank || t.securities ? '<div class="grp">결제 수단</div><div class="card list" id="aMethods">' + (a.methods || []).map(function (m) { return h`<div class="srow"><div><span class="ci">${m.icon || '🪪'}</span><span class="mName" data-m="${m.id}">${m.name}</span>${m.hidden ? raw('<div class="d">숨김</div>') : ''}</div><span><button type="button" class="ghost" data-mhide="${m.id}">${m.hidden ? '보이기' : '숨기기'}</button><button type="button" class="ghost" data-mdel="${m.id}" style="color:var(--expense)">삭제</button></span></div>`; }).join('') + '<div class="srow sub add tap" id="aMethodAdd"><div>+ 결제 수단 추가</div></div></div><p class="hint">결제 수단은 이름표일 뿐이고 돈은 전부 이 계정에서 빠집니다. 체크카드, 계좌이체, 페이 등을 등록하세요.</p>' : '') +
        '<div class="grp">기타</div><div class="card form">' + fld('시작 잔액' + (a.currency !== 'KRW' && !credit ? ' (' + a.currency + ')' : ''), '<input id="aInit" type="text" inputmode="decimal" class="num" value="' + (a.initBalance ? (a.currency === 'KRW' ? U.fmt(a.initBalance) : a.initBalance) : '') + '" placeholder="0">') +
        (a.currency !== 'KRW' && !credit ? fld('시작 잔액 환율', '<input id="aInitRate" type="text" inputmode="decimal" class="num" value="' + (a.initRate || '') + '" placeholder="원/' + U.esc((U.CUR[a.currency] || {}).unit || '') + '">') : '') +
        fld('시작일', '<input id="aStart" type="date" value="' + (a.startDate || U.today()) + '">') + tog('aHidden', a.hidden, '통계에서 숨기기') + '</div>' +
        (isNew ? '' : '<button type="button" class="danger" id="aDelete">' + (txCount ? '계정 삭제 (내역 ' + txCount + '건)' : '계정 삭제') + '</button>' + (txCount ? '<p class="hint">내역이 있는 계정은 삭제 대신 숨기기를 권장합니다. 삭제하면 그 내역도 함께 지워집니다.</p>' : ''));
    },
    mount: function (root, p) {
      var st = S(), a = p.id ? M.acct(p.id) : null, isNew = !a, draft = a ? a : { id: U.uid(), methods: [] };
      if (isNew) { var t0 = M.typeOf(p.typeId); draft = { id: U.uid(), typeId: t0.id, icon: t0.icon, currency: t0.fx ? 'USD' : 'KRW', methods: t0.id === 't_bank' ? [{ id: U.uid(), name: '체크카드', icon: '🪪' }, { id: U.uid(), name: '계좌이체', icon: '↔️' }] : [], startDate: U.today() }; }
      bindToggles(root);
      /* 종류/통화 바꾸면 화면 재구성 */
      var typeSel = U.el('#aType', root), curSel = U.el('#aCur', root);
      function reload() { draft.name = val('aName', root); draft.icon = val('aIcon', root); draft.typeId = typeSel.value; if (curSel) draft.currency = curSel.value; if (isNew) { tmp = draft; UI.replaceParams({ typeId: draft.typeId, tmpDraft: 1 }); } UI.refresh(); }
      typeSel.addEventListener('change', function () { draft.typeId = typeSel.value; var tt = M.typeOf(draft.typeId); draft.icon = val('aIcon', root) || tt.icon; if (!isNew) Store.save('acct'); reload(); });
      if (curSel) curSel.addEventListener('change', function () { draft.currency = curSel.value; if (!isNew) Store.save('acct'); reload(); });
      /* 결제 수단 */
      root.addEventListener('click', function (e) {
        var tgt = e.target;
        if (tgt.id === 'aMethodAdd' || tgt.closest('#aMethodAdd')) { UI.promptText('결제 수단 이름', '', { placeholder: '예: 국민 체크카드' }).then(function (nm) { if (!nm || !nm.trim()) return; draft.methods.push({ id: U.uid(), name: nm.trim(), icon: '🪪' }); if (!isNew) Store.save('acct'); persistDraftAndRefresh(); }); return; }
        if (tgt.dataset.mhide) { var m = U.by(draft.methods)[tgt.dataset.mhide]; m.hidden = !m.hidden; if (!isNew) Store.save('acct'); persistDraftAndRefresh(); return; }
        if (tgt.dataset.mdel) { var used = st.transactions.some(function (x) { return x.methodId === tgt.dataset.mdel; }); if (used) { UI.toast('사용한 내역이 있어 삭제 대신 숨기기를 쓰세요'); return; } draft.methods = draft.methods.filter(function (x) { return x.id !== tgt.dataset.mdel; }); if (!isNew) Store.save('acct'); persistDraftAndRefresh(); return; }
        var mn = tgt.closest('.mName'); if (mn) { var mm = U.by(draft.methods)[mn.dataset.m]; UI.promptText('이름 변경', mm.name).then(function (nm) { if (nm && nm.trim()) { mm.name = nm.trim(); if (!isNew) Store.save('acct'); persistDraftAndRefresh(); } }); return; }
        if (tgt.closest('[data-act="save"]')) { save(); return; }
        if (tgt.id === 'aDelete') {
          UI.confirm('이 계정과 관련 내역을 모두 삭제합니다. 되돌릴 수 없습니다.', { ok: '삭제', danger: true }).then(function (yes) {
            if (!yes) return;
            st.transactions = st.transactions.filter(function (x) { return x.acctId !== a.id && x.fromId !== a.id && x.toId !== a.id; });
            st.recurring = st.recurring.filter(function (r) { return r.acctId !== a.id && r.fromId !== a.id && r.toId !== a.id; });
            st.accounts = st.accounts.filter(function (x) { return x.id !== a.id; }); Store.save('acct'); UI.toast('삭제됨'); UI.back();
          });
        }
      });
      function persistDraftAndRefresh() { draft.name = val('aName', root); draft.icon = val('aIcon', root); tmp = isNew ? draft : null; UI.refresh(); }
      function save() {
        var name = val('aName', root); if (!name) { UI.toast('이름을 입력하세요'); U.el('#aName', root).focus(); return; }
        var t = M.typeOf(typeSel.value), credit = t.kind === 'credit';
        var o = { name: name, typeId: t.id, icon: val('aIcon', root) || t.icon, currency: credit ? 'KRW' : (curSel ? curSel.value : 'KRW'), initBalance: U.parseNum(val('aInit', root)), initRate: U.parseNum(val('aInitRate', root)) || 0, startDate: val('aStart', root) || U.today(), hidden: isOn('aHidden', root), methods: draft.methods };
        if (credit) { o.billingDay = parseInt(val('aBillDay', root), 10) || 14; o.payFromId = val('aPayFrom', root) || null; o.autoBill = isOn('aAutoBill', root); }
        if (t.saving) { o.maturity = val('aMaturity', root) || null; o.monthlyAmt = U.parseInt0(val('aMonthly', root)); o.payDay = parseInt(val('aPayDay', root), 10) || 25; o.payFromId = val('aPayFrom', root) || null; o.autoDeposit = isOn('aAutoDep', root); }
        if (a) Object.assign(a, o); else { a = Object.assign({ id: draft.id }, o); st.accounts.push(a); }
        M.syncSystemRecurring(a); tmp = null; Store.save('acct'); UI.toast('저장됨'); UI.back();
      }
      /* 새 계정 임시 초안 복원 */
      if (isNew && tmp && tmp.id) { draft = tmp; U.el('#aName', root).value = draft.name || ''; U.el('#aIcon', root).value = draft.icon || ''; if (draft.methods && U.el('#aMethods', root)) { /* re-render with draft methods */ var box = U.el('#aMethods', root); box.innerHTML = draft.methods.map(function (m) { return h`<div class="srow"><div><span class="ci">${m.icon || '🪪'}</span><span class="mName" data-m="${m.id}">${m.name}</span>${m.hidden ? raw('<div class="d">숨김</div>') : ''}</div><span><button type="button" class="ghost" data-mhide="${m.id}">${m.hidden ? '보이기' : '숨기기'}</button><button type="button" class="ghost" data-mdel="${m.id}" style="color:var(--expense)">삭제</button></span></div>`; }).join('') + '<div class="srow sub add tap" id="aMethodAdd"><div>+ 결제 수단 추가</div></div>'; } }
    }
  });
  var tmp = null; /* 새 계정 작성 중 임시 보관 */

  /* ================= 계정 종류 ================= */
  UI.register('s-account-types', {
    tab: 'more',
    render: function () {
      var st = S(), count = {}; st.accounts.forEach(function (a) { if (!a.archived) count[a.typeId] = (count[a.typeId] || 0) + 1; });
      return UI.subhead('계정 종류', 's-accounts', { act: 'add', label: '추가' }) +
        '<div class="card list">' + st.accountTypes.map(function (t) { return h`<div class="srow tap" data-go="s-account-type-edit" data-id="${t.id}"><div><span class="ci">${t.icon || ''}</span>${t.name}<div class="d">${t.kind === 'credit' ? '후불형' : '잔액형'}${t.fx ? ' · 외화' : ''}${t.saving ? ' · 만기 · 납입' : ''}${t.receivable ? ' · 사람별' : ''} · 계정 ${count[t.id] || 0}개</div></div><span class="chev">›</span></div>`; }).join('') + '</div>' +
        '<div class="grp">동작 방식</div><div class="card"><div style="font-size:13.5px;color:var(--ink-2);line-height:1.6"><b style="color:var(--ink)">잔액형</b> 스스로 잔액을 가집니다. 쓰면 줄고 받으면 늘어납니다. 통장, 현금, 증권 예수금, 적금, 저축보험, 외화 지갑, 받을 돈.<br><b style="color:var(--ink)">후불형</b> 쓰면 갚을 돈이 쌓이고, 통장에서 이체로 정산합니다. 신용카드, 빌린 돈.</div></div>';
    },
    mount: function (root) { goBinder(root); root.addEventListener('click', function (e) { if (e.target.closest('[data-act="add"]')) UI.go('s-account-type-edit', {}); }); }
  });
  UI.register('s-account-type-edit', {
    tab: 'more', noFab: true,
    render: function (p) {
      var st = S(), t = p.id ? M.typeOf(p.id) : { name: '', icon: '📒', kind: 'balance' }, used = p.id ? st.accounts.some(function (a) { return a.typeId === p.id && !a.archived; }) : false;
      return UI.subhead(p.id ? '종류 편집' : '종류 추가', 's-account-types', { act: 'save', label: '저장' }) +
        '<div class="card form">' + fld('이름', '<input id="tName" type="text" value="' + U.esc(t.name) + '" placeholder="예: 페이">') + fld('아이콘', '<input id="tIcon" type="text" value="' + U.esc(t.icon || '') + '" style="width:60px">') + '</div>' +
        '<div class="grp">동작 방식</div><div class="card list" id="tKind">' + [['balance', '잔액형', '스스로 잔액을 가짐'], ['credit', '후불형', '쓰면 부채가 쌓이고 나중에 정산']].map(function (k) { return '<div class="radio ' + (t.kind === k[0] ? 'on' : '') + '" data-k="' + k[0] + '"><span class="dot-r"></span><div>' + k[1] + '<div class="d">' + k[2] + '</div></div></div>'; }).join('') + '</div>' +
        (used ? '<p class="hint">이미 계정이 있는 종류는 동작 방식을 바꿀 수 없습니다.</p>' : '') +
        (p.id && !t.builtin && !used ? '<button type="button" class="danger" id="tDelete">종류 삭제</button>' : p.id ? '<p class="hint" style="text-align:center">' + (t.builtin ? '기본 종류는 이름과 아이콘만 바꿀 수 있습니다.' : '계정이 1개 이상 있는 종류는 삭제할 수 없습니다.') + '</p>' : '');
    },
    mount: function (root, p) {
      var st = S(), t = p.id ? M.typeOf(p.id) : null, used = p.id ? st.accounts.some(function (a) { return a.typeId === p.id && !a.archived; }) : false, kind = t ? t.kind : 'balance';
      root.addEventListener('click', function (e) {
        var r = e.target.closest('.radio'); if (r) { if (used || (t && t.builtin)) { UI.toast('바꿀 수 없습니다'); return; } kind = r.dataset.k; U.els('.radio', root).forEach(function (x) { x.classList.toggle('on', x === r); }); return; }
        if (e.target.closest('[data-act="save"]')) { var name = val('tName', root); if (!name) { UI.toast('이름을 입력하세요'); return; } if (t) { t.name = name; t.icon = val('tIcon', root); t.kind = kind; } else st.accountTypes.push({ id: U.uid(), name: name, icon: val('tIcon', root) || '📒', kind: kind }); Store.save('types'); UI.back(); return; }
        if (e.target.id === 'tDelete') { st.accountTypes = st.accountTypes.filter(function (x) { return x.id !== p.id; }); Store.save('types'); UI.back(); }
      });
    }
  });

  /* ================= 카테고리 ================= */
  var catTab = 'exp';
  UI.register('s-categories', {
    tab: 'more',
    render: function () {
      var tops = M.topCats(catTab);
      return UI.subhead('카테고리', 'more', { act: 'add', label: '추가' }) +
        '<div class="seg full" id="catTab"><button type="button" data-t="exp" class="' + (catTab === 'exp' ? 'on' : '') + '">지출 ' + M.catsOf('exp').length + '</button><button type="button" data-t="inc" class="' + (catTab === 'inc' ? 'on' : '') + '">수입 ' + M.catsOf('inc').length + '</button></div>' +
        '<div class="card list" style="margin-top:12px">' + tops.map(function (c, i) {
          var subs = M.subCats(c.id);
          return h`<div class="srow tap" data-go="s-category-edit" data-id="${c.id}"><div><span class="ci">${c.icon || ''}</span>${c.name}<div class="d">${c.budget ? '예산 ' + U.fmt(c.budget) : ''}${subs.length ? (c.budget ? ' · ' : '') + '소분류 ' + subs.length : ''}</div></div><span><button type="button" class="ghost" data-mv="${c.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>↑</button><button type="button" class="ghost" data-mv="${c.id}" data-dir="1" ${i === tops.length - 1 ? 'disabled' : ''}>↓</button><span class="chev">›</span></span></div>` +
            subs.map(function (s) { return h`<div class="srow sub tap" data-go="s-category-edit" data-id="${s.id}"><div>${s.name}${s.budget ? raw(' <span class="pill neu">예산 ' + U.fmt(s.budget) + '</span>') : ''}</div><span class="chev">›</span></div>`; }).join('') +
            (catTab === 'exp' ? h`<div class="srow sub add tap" data-go="s-category-edit" data-parent="${c.id}"><div>+ 소분류 추가</div></div>` : '');
        }).join('') + '</div><p class="hint">↑↓ 로 대분류 순서를 바꿉니다. 입력 화면의 분류 목록도 이 순서를 따릅니다.</p>';
    },
    mount: function (root) {
      goBinder(root);
      root.addEventListener('click', function (e) {
        var t = e.target.closest('#catTab button'); if (t) { catTab = t.dataset.t; UI.refresh(); return; }
        if (e.target.closest('[data-act="add"]')) { UI.go('s-category-edit', { type: catTab }); return; }
        var mv = e.target.closest('[data-mv]'); if (mv) {
          e.stopPropagation(); var tops = M.topCats(catTab), i = tops.findIndex(function (c) { return c.id === mv.dataset.mv; }), j = i + parseInt(mv.dataset.dir, 10);
          if (j < 0 || j >= tops.length) return; var oi = tops[i].order, oj = tops[j].order; if (oi === oj) { oj = oi + parseInt(mv.dataset.dir, 10); } tops[i].order = oj; tops[j].order = oi;
          S().categories.forEach(function (c, idx) { if (c.order == null) c.order = idx; }); Store.save('cat'); UI.refresh();
        }
      });
    }
  });
  UI.register('s-category-edit', {
    tab: 'more', noFab: true,
    render: function (p) {
      var st = S(), c = p.id ? M.cat(p.id) : null, type = c ? c.type : (p.parent ? M.cat(p.parent).type : (p.type || 'exp')), parentId = c ? c.parentId : (p.parent || null);
      var tops = M.topCats(type).filter(function (x) { return !c || x.id !== c.id; }), txCount = c ? st.transactions.filter(function (t) { return t.catId === c.id; }).length : 0;
      var icons = ['🍜', '🍱', '🛒', '☕️', '🍺', '🏠', '🚇', '🚗', '🛍️', '👕', '💄', '📺', '🎮', '💪', '🏥', '💊', '🎁', '✈️', '📚', '🐶', '🧾', '💰', '📈', '📦', '🎉', '🏦', '↩️', '👶', '🧴', '🪑', '📱', '🎵'];
      return UI.subhead(c ? '카테고리 편집' : (parentId ? '소분류 추가' : '카테고리 추가'), 's-categories', { act: 'save', label: '저장' }) +
        '<div class="card form">' + fld('이름', '<input id="cName" type="text" value="' + U.esc(c ? c.name : '') + '" placeholder="예: 장보기">') +
        fld('유형', '<span class="seg small" id="cType"><button type="button" data-t="exp" class="' + (type === 'exp' ? 'on' : '') + '">지출</button><button type="button" data-t="inc" class="' + (type === 'inc' ? 'on' : '') + '">수입</button></span>') +
        (type === 'exp' ? fld('상위 분류', sel('cParent', tops.map(function (x) { return { value: x.id, label: (x.icon || '') + ' ' + x.name }; }), parentId || '', '없음 (대분류)')) : '') +
        fld('월 예산', '<input id="cBudget" type="text" inputmode="numeric" class="num" value="' + (c && c.budget ? U.fmt(c.budget) : '') + '" placeholder="없음">') + '</div>' +
        '<div class="grp">아이콘</div><div class="card"><div class="icons" id="cIcons">' + icons.map(function (ic) { return '<button type="button" data-ic="' + ic + '" class="' + (c && c.icon === ic ? 'on' : '') + '">' + ic + '</button>'; }).join('') + '</div><div class="field" style="border:0"><span class="k">직접 입력</span><span class="v"><input id="cIcon" type="text" value="' + U.esc(c ? c.icon || '' : '') + '" style="width:60px"></span></div></div>' +
        '<p class="hint">상위 분류를 "없음"으로 두면 대분류가 됩니다. 소분류에 예산을 따로 걸면 대분류 예산 안에서 그 몫만 별도로 추적합니다.</p>' +
        (c ? '<button type="button" class="danger" id="cDelete">카테고리 삭제' + (txCount ? ' (내역 ' + txCount + '건)' : '') + '</button><p class="hint">삭제하면 이 분류의 내역은 상위 분류(대분류면 "기타")로 옮겨집니다.</p>' : '');
    },
    mount: function (root, p) {
      var st = S(), c = p.id ? M.cat(p.id) : null, type = c ? c.type : (p.parent ? M.cat(p.parent).type : (p.type || 'exp'));
      root.addEventListener('click', function (e) {
        var tb = e.target.closest('#cType button'); if (tb) { if (c) { UI.toast('유형은 바꿀 수 없습니다'); return; } type = tb.dataset.t; UI.replaceParams({ type: type, parent: null }); UI.refresh(); return; }
        var ic = e.target.closest('[data-ic]'); if (ic) { U.els('#cIcons button', root).forEach(function (x) { x.classList.toggle('on', x === ic); }); U.el('#cIcon', root).value = ic.dataset.ic; return; }
        if (e.target.closest('[data-act="save"]')) {
          var name = val('cName', root); if (!name) { UI.toast('이름을 입력하세요'); return; }
          var parentId = type === 'exp' ? (val('cParent', root) || null) : null, budget = U.parseInt0(val('cBudget', root)), icon = val('cIcon', root);
          if (c) { c.name = name; c.parentId = parentId; c.budget = budget; c.icon = icon; }
          else st.categories.push({ id: U.uid(), name: name, icon: icon, type: type, parentId: parentId, budget: budget, order: st.categories.length });
          Store.save('cat'); UI.back(); return;
        }
        if (e.target.id === 'cDelete') {
          var subs = M.subCats(c.id);
          UI.confirm(subs.length ? '소분류 ' + subs.length + '개도 함께 삭제되고, 내역은 "기타"로 옮겨집니다.' : '이 분류의 내역은 ' + (c.parentId ? '"' + M.cat(c.parentId).name + '"' : '"기타"') + '로 옮겨집니다.', { ok: '삭제', danger: true }).then(function (yes) {
            if (!yes) return;
            var target = c.parentId || (type === 'exp' ? 'c_etc' : 'i_etc'), ids = [c.id].concat(subs.map(function (s) { return s.id; }));
            st.transactions.forEach(function (t) { if (ids.indexOf(t.catId) > -1) t.catId = target; });
            st.recurring.forEach(function (r) { if (ids.indexOf(r.catId) > -1) r.catId = target; });
            st.categories = st.categories.filter(function (x) { return ids.indexOf(x.id) < 0; }); Store.save('cat'); UI.back();
          });
        }
      });
    }
  });

  /* ================= 받을 돈 ================= */
  UI.register('s-owed', {
    tab: 'more',
    render: function () {
      var bal = M.balances(), open = M.receivables(true), all = M.receivables(false), closed = all.filter(function (a) { return open.indexOf(a) < 0; }), total = U.sum(open, function (a) { return bal[a.id].krw; });
      return UI.subhead('받을 돈', 'more', { act: 'lend', label: '빌려주기' }) +
        '<div class="card" style="display:flex;justify-content:space-between;align-items:baseline"><span class="muted" style="font-size:13px">받을 돈 합계</span><b class="num" style="font-size:18px">' + U.fmt(total) + '</b></div>' +
        '<div class="grp">사람별</div><div class="card list">' + (open.length ? open.map(function (a) { return h`<div class="srow tap" data-go="s-owed-detail" data-id="${a.id}"><div>${a.name}<div class="d">${a.dueDate ? U.shortDate(a.dueDate) + '까지 · ' : ''}${a.memo || ''}</div></div><span class="num" style="font-weight:600">${U.fmt(bal[a.id].krw)}</span></div>`; }).join('') : '<p class="hint" style="margin:10px 0">받을 돈이 없습니다</p>') + '</div>' +
        '<p class="hint">돌려받으면 + 버튼 › 수입에서 "돌려받기"를 켜고 사람을 고르면 됩니다. 남은 금액이 자동으로 채워지고, 수입 통계에는 잡히지 않습니다.</p>' +
        (closed.length ? '<div class="grp muted">끝난 기록</div><div class="card list">' + closed.map(function (a) { return h`<div class="srow tap muted" data-go="s-owed-detail" data-id="${a.id}"><div>${a.name}<div class="d">전액 회수 또는 정리됨</div></div><span class="chev">›</span></div>`; }).join('') + '</div>' : '');
    },
    mount: function (root) {
      goBinder(root);
      root.addEventListener('click', function (e) { if (e.target.closest('[data-act="lend"]')) { UI.promptText('누구에게 빌려주나요?', '').then(function (nm) { if (!nm || !nm.trim()) return; var person = M.ensurePerson(nm.trim()); Store.save('acct'); TxSheet.open({ type: 'tr', preset: { toId: person.id, fromId: (M.depositOptions()[0] || {}).id, memo: nm.trim() + ' 빌려줌' } }); }); } });
    }
  });
  UI.register('s-owed-detail', {
    tab: 'more', noFab: true,
    render: function (p) {
      var a = M.acct(p.id), bal = M.balances()[a.id], hist = M.txs({ accts: [a.id] });
      return UI.subhead(a.name, 's-owed', { act: 'save', label: '저장' }) +
        '<div class="card form">' + fld('이름', '<input id="oName" type="text" value="' + U.esc(a.name) + '">') + fld('메모', '<input id="oMemo" type="text" value="' + U.esc(a.memo || '') + '" placeholder="예: 노트북 살 때">') + fld('받기로 한 날', '<input id="oDue" type="date" value="' + (a.dueDate || '') + '">') + '</div>' +
        '<div class="grp">현황</div><div class="card form">' + fld('남은 금액', '<span class="num">' + U.fmt(bal.krw) + '</span>') + '</div>' +
        '<div class="btnrow"><button type="button" class="save small" id="oRepay" ' + (bal.krw > 0 ? '' : 'disabled') + '>돌려받기</button><button type="button" class="save small secondary" id="oLend">더 빌려주기</button></div>' +
        '<div class="grp">기록</div>' + UI.txList(hist, { empty: '기록이 없습니다' }) +
        (bal.krw > 0 ? '<button type="button" class="danger" id="oWriteoff">못 받음으로 처리</button><p class="hint">남은 금액이 "대손 · 손실" 지출로 빠지고 이 사람은 끝난 기록으로 넘어갑니다.</p>' : '<button type="button" class="danger" id="oDelete">기록에서 삭제</button>');
    },
    mount: function (root, p) {
      var st = S(), a = M.acct(p.id);
      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-act="save"]')) { a.name = val('oName', root) || a.name; a.memo = val('oMemo', root); a.dueDate = val('oDue', root) || null; Store.save('acct'); UI.back(); return; }
        if (e.target.id === 'oRepay') { TxSheet.open({ type: 'inc', preset: { owedId: a.id } }); return; }
        if (e.target.id === 'oLend') { TxSheet.open({ type: 'tr', preset: { toId: a.id, fromId: (M.depositOptions()[0] || {}).id, memo: a.name + ' 빌려줌' } }); return; }
        if (e.target.id === 'oWriteoff') { var bal = M.balances()[a.id]; UI.confirm(U.fmt(bal.krw) + '원을 손실로 처리할까요?', { ok: '처리', danger: true }).then(function (yes) { if (!yes) return; st.transactions.push({ id: U.uid(), date: U.today(), type: 'exp', amount: Math.round(bal.krw), acctId: a.id, catId: 'c_loss', memo: a.name + ' 못 받음', createdAt: new Date().toISOString() }); Store.save('tx'); UI.toast('처리됨'); UI.back(); }); return; }
        if (e.target.id === 'oDelete') { var n = st.transactions.filter(function (t) { return t.acctId === a.id || t.fromId === a.id || t.toId === a.id; }).length; UI.confirm(n ? '관련 내역 ' + n + '건도 함께 삭제됩니다.' : '삭제할까요?', { ok: '삭제', danger: true }).then(function (yes) { if (!yes) return; st.transactions = st.transactions.filter(function (t) { return t.acctId !== a.id && t.fromId !== a.id && t.toId !== a.id; }); st.accounts = st.accounts.filter(function (x) { return x.id !== a.id; }); Store.save('acct'); UI.back(); }); return; }
        var tx = e.target.closest('[data-tx]'); if (tx) { var t = U.by(st.transactions)[tx.dataset.tx]; if (t) TxSheet.open({ tx: t }); }
      });
    }
  });

  /* ================= 반복 항목 ================= */
  function recDesc(r) {
    var when = r.freq === 'weekly' ? '매주 ' + U.DOW[r.weekday || 0] + '요일' : r.freq === 'yearly' ? '매년 ' + r.month + '월 ' + r.day + '일' : '매월 ' + r.day + '일';
    var who = r.type === 'tr' ? (M.acct(r.fromId) || {}).name + ' → ' + (M.acct(r.toId) || {}).name : (r.catId ? M.catLabel(r.catId) : '') + (r.acctId ? ' · ' + M.methodLabel(r.acctId, r.methodId) : '');
    return when + ' · ' + who + (r.system ? ' · 계정 설정에서 자동' : '') + (r.end ? ' · ' + r.end.slice(0, 7) + ' 종료' : '');
  }
  UI.register('s-repeats', {
    tab: 'more',
    render: function () {
      var st = S(), groups = [['monthly', '매월'], ['weekly', '매주'], ['yearly', '매년']], out = '';
      groups.forEach(function (g) {
        var list = st.recurring.filter(function (r) { return r.freq === g[0] && !r.paused; }); if (!list.length) return;
        out += '<div class="grp">' + g[1] + '</div><div class="card list">' + list.map(function (r) { return h`<div class="srow tap" data-go="s-repeat-edit" data-id="${r.id}"><div>${r.name}<div class="d">${recDesc(r)}</div></div><span class="num ${r.type === 'exp' ? 'exp' : r.type === 'inc' ? 'inc' : ''}" style="font-weight:600;white-space:nowrap">${r.type === 'tr' ? '↔ ' : r.type === 'inc' ? '+' : '-'}${r.amount ? U.fmt(r.amount) : '그때 입력'}</span></div>`; }).join('') + '</div>';
      });
      var paused = st.recurring.filter(function (r) { return r.paused; });
      if (paused.length) out += '<div class="grp muted">멈춤</div><div class="card list">' + paused.map(function (r) { return h`<div class="srow tap muted" data-go="s-repeat-edit" data-id="${r.id}"><div>${r.name}<div class="d">${recDesc(r)}</div></div><span class="num">${r.amount ? U.fmt(r.amount) : ''}</span></div>`; }).join('') + '</div>';
      return UI.subhead('반복 항목', 'more', { act: 'add', label: '추가' }) + (out || '<p class="empty">반복 항목이 없습니다. 내역을 입력할 때 "반복"을 켜거나 여기서 추가하세요.</p>') + '<p class="hint">카드 결제일 이체와 적금 납입은 계정 설정에서 만들어지고, 여기서는 켜고 끄기만 됩니다.</p>';
    },
    mount: function (root) { goBinder(root); root.addEventListener('click', function (e) { if (e.target.closest('[data-act="add"]')) UI.go('s-repeat-edit', {}); }); }
  });
  UI.register('s-repeat-edit', {
    tab: 'more', noFab: true,
    render: function (p) {
      var st = S(), r = p.id ? U.by(st.recurring)[p.id] : null, isNew = !r, sys = !!(r && r.system);
      r = r || { name: '', type: 'exp', amount: 0, freq: 'monthly', day: parseInt(U.today().slice(8), 10), weekday: U.dow(U.today()), month: parseInt(U.today().slice(5, 7), 10), weekendRule: 'asis', start: U.today(), end: null, autoCreate: true, leadDays: 3, paused: false };
      var pay = M.paymentOptions(), curPay = r.acctId ? r.acctId + '|' + (r.methodId || '') : (pay[0] || {}).value, trs = M.transferOptions(), dep = M.depositOptions();
      var catOpts = function (type, cur) { var o = ''; M.topCats(type).forEach(function (c) { var subs = M.subCats(c.id); o += '<option value="' + c.id + '"' + (cur === c.id ? ' selected' : '') + '>' + U.esc(c.name) + '</option>'; subs.forEach(function (s) { o += '<option value="' + s.id + '"' + (cur === s.id ? ' selected' : '') + '>' + U.esc(c.name + ' › ' + s.name) + '</option>'; }); }); return o; };
      return UI.subhead(isNew ? '반복 항목 추가' : '반복 항목', 's-repeats', { act: 'save', label: '저장' }) +
        (sys ? '<div class="card" style="font-size:13px;color:var(--ink-2)">이 항목은 계정 설정에서 만들어졌습니다. 날짜와 금액은 <a href="#" data-go="s-account-edit" data-id="' + U.esc(r.toId) + '">계정 편집</a>에서 바꾸고, 여기서는 멈춤만 설정할 수 있습니다.</div>' : '') +
        '<div class="typeseg" id="rType" style="grid-template-columns:repeat(3,1fr);margin-top:10px">' + [['exp', '지출'], ['inc', '수입'], ['tr', '이체']].map(function (t) { return '<button type="button" data-type="' + t[0] + '" class="' + (r.type === t[0] ? 'on' : '') + '" ' + (sys ? 'disabled' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="card form" style="margin-top:12px">' + fld('이름', '<input id="rName" type="text" value="' + U.esc(r.name) + '" placeholder="예: 넷플릭스" ' + (sys ? 'readonly' : '') + '>') +
        fld('금액', '<input id="rAmount" type="text" inputmode="numeric" class="num" value="' + (r.amount ? U.fmt(r.amount) : '') + '" placeholder="0" ' + (sys ? 'readonly' : '') + '>') + tog('rAsk', !r.amount, '금액은 그때 입력') +
        (sys ? '' : fld('분류', '<select id="rCat">' + catOpts(r.type === 'inc' ? 'inc' : 'exp', r.catId) + '</select><span class="chev">›</span>', 'id="rowRCat"') +
        fld('결제 수단', sel('rPay', pay.map(function (x) { return { value: x.value, label: x.label }; }), curPay), 'id="rowRPay"') +
        fld('입금 계정', sel('rDep', dep.map(function (x) { return { value: x.id, label: x.name }; }), r.acctId), 'id="rowRDep"') +
        fld('보내는 계정', sel('rFrom', trs.map(function (x) { return { value: x.id, label: x.name }; }), r.fromId), 'id="rowRFrom"') +
        fld('받는 계정', sel('rTo', trs.map(function (x) { return { value: x.id, label: x.name }; }), r.toId), 'id="rowRTo"')) + '</div>' +
        (sys ? '' : '<div class="grp">주기</div><div class="card form">' + fld('반복', '<span class="seg small" id="rFreq">' + [['weekly', '매주'], ['monthly', '매월'], ['yearly', '매년']].map(function (f) { return '<button type="button" data-f="' + f[0] + '" class="' + (r.freq === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</span>') +
        fld('요일', sel('rWeekday', U.DOW.map(function (d, i) { return { value: i, label: d + '요일' }; }), r.weekday || 0), 'id="rowRWeekday"') + fld('월', sel('rMonth', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) { return { value: m, label: m + '월' }; }), r.month || 1), 'id="rowRMonth"') + fld('날짜', sel('rDay', dayItems(), r.day || 1), 'id="rowRDay"') +
        fld('주말이면', sel('rWeekend', [{ value: 'asis', label: '그대로' }, { value: 'before', label: '앞 평일로' }, { value: 'after', label: '뒤 평일로' }], r.weekendRule || 'asis'), 'id="rowRWeekend"') +
        fld('시작', '<input id="rStart" type="date" value="' + (r.start || '') + '">') + fld('종료', '<input id="rEnd" type="date" value="' + (r.end || '') + '">') + '</div>') +
        '<div class="grp">생성 방식</div><div class="card form">' + tog('rAuto', r.autoCreate, '날짜가 되면 자동으로 내역 추가') + fld('미리 표시', sel('rLead', [{ value: 0, label: '당일' }, { value: 3, label: '3일 전부터' }, { value: 7, label: '일주일 전부터' }, { value: 14, label: '2주 전부터' }], r.leadDays == null ? 3 : r.leadDays)) + tog('rPaused', r.paused, '멈춤') + '</div>' +
        '<p class="hint">자동 추가를 끄거나 "금액은 그때 입력"을 켜면 홈 일정에만 보이고, 눌러서 직접 추가합니다.</p>' +
        (isNew || sys ? '' : '<button type="button" class="danger" id="rDelete">반복 항목 삭제</button>');
    },
    mount: function (root, p) {
      var st = S(), r = p.id ? U.by(st.recurring)[p.id] : null, sys = !!(r && r.system), type = r ? r.type : 'exp', freq = r ? r.freq : 'monthly';
      bindToggles(root); goBinder(root);
      function show() {
        if (sys) return;
        U.el('#rowRCat', root).hidden = type === 'tr'; U.el('#rowRPay', root).hidden = type !== 'exp'; U.el('#rowRDep', root).hidden = type !== 'inc'; U.el('#rowRFrom', root).hidden = type !== 'tr'; U.el('#rowRTo', root).hidden = type !== 'tr';
        U.el('#rowRWeekday', root).hidden = freq !== 'weekly'; U.el('#rowRMonth', root).hidden = freq !== 'yearly'; U.el('#rowRDay', root).hidden = freq === 'weekly'; U.el('#rowRWeekend', root).hidden = freq === 'weekly';
      }
      show();
      root.addEventListener('click', function (e) {
        var tb = e.target.closest('#rType button'); if (tb) { type = tb.dataset.type; U.els('#rType button', root).forEach(function (x) { x.classList.toggle('on', x === tb); }); if (!sys) { U.el('#rCat', root).innerHTML = ''; var o = ''; M.topCats(type === 'inc' ? 'inc' : 'exp').forEach(function (c) { o += '<option value="' + c.id + '">' + U.esc(c.name) + '</option>'; M.subCats(c.id).forEach(function (s) { o += '<option value="' + s.id + '">' + U.esc(c.name + ' › ' + s.name) + '</option>'; }); }); U.el('#rCat', root).innerHTML = o; } show(); return; }
        var fb = e.target.closest('#rFreq button'); if (fb) { freq = fb.dataset.f; U.els('#rFreq button', root).forEach(function (x) { x.classList.toggle('on', x === fb); }); show(); return; }
        if (e.target.closest('[data-act="save"]')) {
          if (sys) { r.paused = isOn('rPaused', root); r.autoCreate = isOn('rAuto', root); r.leadDays = parseInt(val('rLead', root), 10); Store.save('rec'); UI.back(); return; }
          var name = val('rName', root); if (!name) { UI.toast('이름을 입력하세요'); return; }
          var o = { name: name, type: type, amount: isOn('rAsk', root) ? null : U.parseInt0(val('rAmount', root)), freq: freq, weekday: parseInt(val('rWeekday', root), 10), month: parseInt(val('rMonth', root), 10), day: parseInt(val('rDay', root), 10), weekendRule: val('rWeekend', root), start: val('rStart', root) || U.today(), end: val('rEnd', root) || null, autoCreate: isOn('rAuto', root), leadDays: parseInt(val('rLead', root), 10), paused: isOn('rPaused', root) };
          if (type === 'tr') { o.fromId = val('rFrom', root); o.toId = val('rTo', root); o.catId = null; o.acctId = null; if (o.fromId === o.toId) { UI.toast('같은 계정끼리는 이체할 수 없습니다'); return; } }
          else { o.catId = val('rCat', root); if (type === 'exp') { var pv = val('rPay', root).split('|'); o.acctId = pv[0]; o.methodId = pv[1] || null; } else { o.acctId = val('rDep', root); o.methodId = null; } o.fromId = null; o.toId = null; }
          if (r) Object.assign(r, o); else st.recurring.push(Object.assign({ id: U.uid(), lastRun: U.addDays(o.start, -1) }, o));
          Store.save('rec'); M.generateDue(); UI.back(); return;
        }
        if (e.target.id === 'rDelete') { UI.confirm('반복 항목을 삭제합니다. 이미 만들어진 내역은 남습니다.', { ok: '삭제', danger: true }).then(function (yes) { if (!yes) return; st.recurring = st.recurring.filter(function (x) { return x.id !== r.id; }); st.pending = st.pending.filter(function (x) { return x.recId !== r.id; }); Store.save('rec'); UI.back(); }); }
      });
    }
  });

  /* ================= 예산 ================= */
  UI.register('s-budget', {
    tab: 'more', noFab: true,
    render: function () {
      var st = S(), tops = M.topCats('exp'), sumCat = U.sum(tops, function (c) { return c.budget || 0; });
      return UI.subhead('예산', 'more', { act: 'save', label: '저장' }) +
        '<div class="card form">' + fld('월 전체 예산', '<input id="bTotal" type="text" inputmode="numeric" class="num" value="' + (st.budgets.total ? U.fmt(st.budgets.total) : '') + '" placeholder="없음">') + fld('대분류 합계', '<span class="num muted">' + U.fmt(sumCat) + '</span>') + '</div>' +
        '<p class="hint">전체 예산은 분류별 합계와 따로 정할 수 있습니다. 홈의 "남은 예산"은 전체 예산 기준입니다.</p>' +
        '<div class="grp">분류별</div><div class="card list">' + tops.map(function (c) { return h`<div class="brow"><span class="ci">${c.icon || ''}</span><span class="n">${c.name}</span><input class="in" data-cat="${c.id}" type="text" inputmode="numeric" value="${c.budget ? U.fmt(c.budget) : ''}" placeholder="없음"></div>` + M.subCats(c.id).map(function (s) { return h`<div class="brow sub"><span class="ci"></span><span class="n">└ ${s.name}</span><input class="in" data-cat="${s.id}" type="text" inputmode="numeric" value="${s.budget ? U.fmt(s.budget) : ''}" placeholder="없음"></div>`; }).join(''); }).join('') + '</div>' +
        '<div class="grp">옵션</div><div class="card form">' + tog('bAlert', st.budgets.alert80, '예산 80% 도달 시 홈에 표시') + '</div>';
    },
    mount: function (root) {
      bindToggles(root);
      root.addEventListener('input', function (e) { var i = e.target; if (i.classList && i.classList.contains('in')) { var n = U.parseInt0(i.value); i.value = n ? U.fmt(n) : ''; } if (i.id === 'bTotal') { var m = U.parseInt0(i.value); i.value = m ? U.fmt(m) : ''; } });
      root.addEventListener('click', function (e) {
        if (!e.target.closest('[data-act="save"]')) return;
        var st = S(); st.budgets.total = U.parseInt0(val('bTotal', root)); st.budgets.alert80 = isOn('bAlert', root);
        U.els('.in[data-cat]', root).forEach(function (i) { var c = M.cat(i.dataset.cat); if (c) c.budget = U.parseInt0(i.value); });
        Store.save('budget'); UI.toast('저장됨'); UI.back();
      });
    }
  });

  /* ================= 주식 종목 ================= */
  UI.register('s-stocks', {
    tab: 'more',
    render: function () {
      var st = S(), hold = M.holdings();
      return UI.subhead('주식 종목', 'more', { act: 'add', label: '추가' }) +
        (st.stocks.length ? '<div class="card list">' + st.stocks.map(function (s) { var hd = hold[s.id] || { qty: 0 }; return h`<div class="srow tap" data-go="s-stock-edit" data-id="${s.id}"><div>${s.name}<div class="d">${s.ticker ? s.ticker + ' · ' : ''}${s.currency}${hd.qty ? ' · ' + hd.qty + '주 · 평균 ' + U.fmtFx(hd.avgPrice, s.currency) : ' · 보유 없음'}</div></div><span class="chev">›</span></div>`; }).join('') + '</div>' : '<p class="empty">종목이 없습니다. 매수를 기록할 때 "새 종목"으로도 만들 수 있습니다.</p>') +
        '<p class="hint">보유 수량과 평균 단가는 매수·매도 내역으로 자동 계산됩니다. 이미 가진 주식은 매수 내역으로 한 번 넣어주세요.</p>';
    },
    mount: function (root) { goBinder(root); root.addEventListener('click', function (e) { if (e.target.closest('[data-act="add"]')) TxSheet.newStock().then(function (s) { if (s) UI.refresh(); }); }); }
  });
  UI.register('s-stock-edit', {
    tab: 'more', noFab: true,
    render: function (p) {
      var st = S(), s = M.stock(p.id), hd = M.holdings()[s.id], pr = st.stockPrices[s.id] || {}, n = st.transactions.filter(function (t) { return t.stock && t.stock.stockId === s.id; }).length;
      return UI.subhead('종목 편집', 's-stocks', { act: 'save', label: '저장' }) +
        '<div class="card form">' + fld('종목명', '<input id="sName" type="text" value="' + U.esc(s.name) + '">') + fld('티커 / 코드', '<input id="sTicker" type="text" value="' + U.esc(s.ticker || '') + '" placeholder="예: 005930">') + fld('통화', sel('sCur', Object.keys(U.CUR).map(function (c) { return { value: c, label: c + ' · ' + U.CUR[c].name }; }), s.currency)) + '</div>' +
        '<div class="grp">보유</div><div class="card form">' + fld('수량', '<span class="num">' + hd.qty + '주</span>') + fld('평균 단가', '<span class="num">' + U.fmtFx(hd.avgPrice, s.currency) + '</span>') + fld('매입 금액', '<span class="num">' + U.fmt(hd.cost) + '</span>') + fld('실현 손익 (누적)', '<span class="num ' + (hd.realized >= 0 ? 'inc' : 'exp') + '">' + (hd.realized >= 0 ? '+' : '') + U.fmt(hd.realized) + '</span>') + '</div>' +
        '<div class="grp">현재가 (선택)</div><div class="card form">' + fld('현재가 (' + s.currency + ')', '<input id="sPrice" type="text" inputmode="decimal" class="num" value="' + (pr.price || '') + '" placeholder="비워두면 매입가 기준">') + (s.currency !== 'KRW' ? fld('환율', '<input id="sRate" type="text" inputmode="decimal" class="num" value="' + (pr.rate || '') + '" placeholder="예: 1460">') : '') + fld('기준일', '<input id="sDate" type="date" value="' + (pr.date || U.today()) + '">') + '</div>' +
        '<div class="grp">거래 내역</div>' + UI.txList(M.txs({ q: '' }).filter(function (t) { return t.stock && t.stock.stockId === s.id; }), { empty: '거래 내역이 없습니다' }) +
        (n ? '<p class="hint">거래 내역이 있는 종목은 삭제할 수 없습니다.</p>' : '<button type="button" class="danger" id="sDelete">종목 삭제</button>');
    },
    mount: function (root, p) {
      var st = S(), s = M.stock(p.id);
      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-act="save"]')) {
          s.name = val('sName', root) || s.name; s.ticker = val('sTicker', root); s.currency = val('sCur', root);
          var price = U.parseNum(val('sPrice', root)), rate = s.currency !== 'KRW' ? U.parseNum(val('sRate', root)) : 1;
          if (price && rate) st.stockPrices[s.id] = { price: price, rate: rate, date: val('sDate', root) || U.today() }; else delete st.stockPrices[s.id];
          Store.save('stock'); UI.back(); return;
        }
        if (e.target.id === 'sDelete') { st.stocks = st.stocks.filter(function (x) { return x.id !== s.id; }); delete st.stockPrices[s.id]; Store.save('stock'); UI.back(); return; }
        var tx = e.target.closest('[data-tx]'); if (tx) { var t = U.by(st.transactions)[tx.dataset.tx]; if (t) TxSheet.open({ tx: t }); }
      });
    }
  });

  /* ================= 일반 ================= */
  UI.register('s-general', {
    tab: 'more', noFab: true,
    render: function () {
      var st = S(), s = st.settings, pay = M.paymentOptions(), days = []; for (var d = 1; d <= 28; d++) days.push({ value: d, label: d + '일' });
      return UI.subhead('일반', 'more', { act: 'save', label: '저장' }) +
        '<div class="card form">' + fld('월 시작일', sel('gMonthStart', days, s.monthStart || 1)) + fld('테마', '<span class="seg small" id="gTheme">' + [['system', '시스템'], ['light', '밝게'], ['dark', '어둡게']].map(function (t) { return '<button type="button" data-t="' + t[0] + '" class="' + ((s.theme || 'system') === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</span>') + '</div>' +
        '<p class="hint">월 시작일을 25일로 바꾸면 "11월"이 10월 25일부터 11월 24일까지가 됩니다. 급여일 기준으로 보고 싶을 때 씁니다.</p>' +
        '<div class="grp">입력</div><div class="card form">' + fld('기본 결제 수단', sel('gDefault', pay.map(function (x) { return { value: x.value, label: x.label }; }), s.defaultMethod || '', '첫 번째 수단')) + tog('gKeep', s.keepSheetOpen, '저장 후 입력창 유지') + '</div>' +
        '<div class="grp">홈 화면</div><div class="card form">' + tog('gHideInc', s.hideIncomeHome, '홈에서 수입 숨기기') + tog('gCalAmt', s.calendarAmounts, '달력에 지출 합계 표시') + '</div>';
    },
    mount: function (root) {
      var st = S(), theme = st.settings.theme || 'system';
      bindToggles(root);
      root.addEventListener('click', function (e) {
        var tb = e.target.closest('#gTheme button'); if (tb) { theme = tb.dataset.t; U.els('#gTheme button', root).forEach(function (x) { x.classList.toggle('on', x === tb); }); App.applyTheme(theme); return; }
        if (e.target.closest('[data-act="save"]')) { var s = st.settings; s.monthStart = parseInt(val('gMonthStart', root), 10) || 1; s.theme = theme; s.defaultMethod = val('gDefault', root) || null; s.keepSheetOpen = isOn('gKeep', root); s.hideIncomeHome = isOn('gHideInc', root); s.calendarAmounts = isOn('gCalAmt', root); Store.save('settings'); UI.setPeriod(M.currentPeriod()); UI.toast('저장됨'); UI.back(); }
      });
    }
  });

  /* ================= 데이터 ================= */
  UI.register('s-data', {
    tab: 'more', noFab: true,
    render: function () {
      var st = S();
      return UI.subhead('데이터', 'more') +
        '<div class="card list"><div class="srow"><div>파일로 내보내기<div class="d">JSON · 내역 ' + st.transactions.length + '건 · 계정 ' + st.accounts.length + '개</div></div><button type="button" class="ghost" id="dExport">내보내기</button></div>' +
        '<div class="srow"><div>파일에서 불러오기<div class="d">내보낸 JSON 파일로 전체를 바꿉니다</div></div><label class="ghost" style="cursor:pointer">불러오기<input id="dImport" type="file" accept="application/json,.json" hidden></label></div></div>' +
        '<p class="hint">아이폰에서는 내보내기를 누르면 공유 창이 떠서 파일 앱이나 iCloud Drive 에 저장할 수 있습니다. Google Drive 백업과 별개로 가끔 한 번씩 보관해 두면 안전합니다.</p>' +
        '<div class="grp muted">위험 구역</div><div class="card list"><div class="srow"><div>모든 데이터 지우기<div class="d">이 기기의 기록을 전부 삭제합니다. 백업은 남습니다.</div></div><button type="button" class="ghost" id="dReset" style="color:var(--expense)">지우기</button></div></div>';
    },
    mount: function (root) {
      root.addEventListener('click', function (e) {
        if (e.target.id === 'dExport') {
          var blob = new Blob([Store.exportJSON()], { type: 'application/json' }), name = 'ledger-' + U.today() + '.json';
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [new File([blob], name)] })) { navigator.share({ files: [new File([blob], name, { type: 'application/json' })], title: '일상 가계부 백업' }).catch(function () { }); return; }
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        }
        if (e.target.id === 'dReset') { UI.confirm('이 기기의 모든 기록을 지웁니다. 되돌릴 수 없습니다.', { ok: '지우기', danger: true }).then(function (yes) { if (!yes) return; var keep = U.clone(S().settings.backup); Store.reset(); S().settings.backup = keep; Store.save('reset'); UI.go('home'); UI.toast('초기화됨'); }); }
      });
      U.el('#dImport', root).addEventListener('change', function (e) {
        var f = e.target.files[0]; if (!f) return;
        var fr = new FileReader(); fr.onload = function () { UI.confirm('"' + f.name + '" 내용으로 전체를 바꿉니다. 현재 데이터는 사라집니다.', { ok: '불러오기', danger: true }).then(function (yes) { if (!yes) return; try { var keep = U.clone(S().settings.backup); Store.importJSON(fr.result); if (!Store.backupConfigured()) { S().settings.backup = keep; Store.save('import'); } UI.go('home'); UI.toast('불러오기 완료'); } catch (er) { UI.toast('실패: ' + er.message); } }); }; fr.readAsText(f);
      });
    }
  });
})();
