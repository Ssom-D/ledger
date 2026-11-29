/* 저장소: 상태, 기본값, 브라우저 저장, 백업 */
var Store = (function () {
  var KEY = 'ledger.v1';
  var state = null;
  var listeners = [];

  /* ---------- 기본값 ---------- */
  function defaultTypes() {
    return [
      { id: 't_bank', name: '통장', icon: '🏦', kind: 'balance', builtin: true },
      { id: 't_cash', name: '현금', icon: '💵', kind: 'balance', builtin: true },
      { id: 't_sec', name: '증권', icon: '📈', kind: 'balance', builtin: true, securities: true },
      { id: 't_fx', name: '외화 지갑', icon: '💱', kind: 'balance', builtin: true, fx: true },
      { id: 't_save', name: '적금 · 예금', icon: '🐷', kind: 'balance', builtin: true, saving: true },
      { id: 't_ins', name: '저축보험 · 연금', icon: '🛡️', kind: 'balance', builtin: true, saving: true },
      { id: 't_recv', name: '받을 돈', icon: '🤝', kind: 'balance', builtin: true, receivable: true },
      { id: 't_card', name: '신용카드', icon: '💳', kind: 'credit', builtin: true, card: true },
      { id: 't_debt', name: '빌린 돈', icon: '🙏', kind: 'credit', builtin: true, payable: true }
    ];
  }
  function defaultCategories() {
    var list = [
      ['c_home', '주거', '🏠', 'exp', null, 0],
      ['c_food', '식비', '🍜', 'exp', null, 0],
      ['c_food_g', '장보기', '', 'exp', 'c_food', 0], ['c_food_o', '외식', '', 'exp', 'c_food', 0], ['c_food_d', '배달', '', 'exp', 'c_food', 0], ['c_food_c', '편의점', '', 'exp', 'c_food', 0],
      ['c_cafe', '카페 · 간식', '☕️', 'exp', null, 0],
      ['c_shop', '쇼핑', '🛍️', 'exp', null, 0],
      ['c_shop_c', '의류 · 잡화', '', 'exp', 'c_shop', 0], ['c_shop_l', '생활용품', '', 'exp', 'c_shop', 0], ['c_shop_e', '전자기기', '', 'exp', 'c_shop', 0],
      ['c_trans', '교통', '🚇', 'exp', null, 0],
      ['c_trans_p', '대중교통', '', 'exp', 'c_trans', 0], ['c_trans_t', '택시', '', 'exp', 'c_trans', 0], ['c_trans_f', '주유 · 주차', '', 'exp', 'c_trans', 0],
      ['c_sub', '구독', '📺', 'exp', null, 0],
      ['c_ins', '보험', '🛡️', 'exp', null, 0],
      ['c_health', '건강', '💪', 'exp', null, 0],
      ['c_med', '의료', '🏥', 'exp', null, 0],
      ['c_gift', '경조사', '🎁', 'exp', null, 0],
      ['c_travel', '여행', '✈️', 'exp', null, 0],
      ['c_fee', '금융 수수료', '🧾', 'exp', null, 0],
      ['c_loss', '대손 · 손실', '📉', 'exp', null, 0],
      ['c_etc', '기타', '📦', 'exp', null, 0],
      ['i_salary', '급여', '💰', 'inc', null, 0],
      ['i_bonus', '상여', '🎉', 'inc', null, 0],
      ['i_interest', '이자 · 배당', '🏦', 'inc', null, 0],
      ['i_gift', '용돈 · 선물', '🎁', 'inc', null, 0],
      ['i_refund', '환급', '↩️', 'inc', null, 0],
      ['i_etc', '기타 수입', '📦', 'inc', null, 0]
    ];
    return list.map(function (r, i) { return { id: r[0], name: r[1], icon: r[2], type: r[3], parentId: r[4], budget: r[5], order: i }; });
  }
  function defaultState() {
    var t = U.today();
    return {
      version: 1,
      settings: {
        monthStart: 1, weekStart: 0, theme: 'system', hideIncomeHome: true, calendarAmounts: true,
        defaultMethod: null, keepSheetOpen: false,
        backup: { url: '', key: '', auto: true, mode: 'change', lastAt: null, lastCount: 0, status: '' }
      },
      budgets: { total: 0, alert80: true, carry: false },
      accountTypes: defaultTypes(),
      accounts: [
        { id: 'a_cash', name: '현금', typeId: 't_cash', icon: '💵', currency: 'KRW', initBalance: 0, startDate: t, hidden: false, methods: [] },
        { id: 'a_bank', name: '주거래 통장', typeId: 't_bank', icon: '🏦', currency: 'KRW', initBalance: 0, startDate: t, hidden: false,
          methods: [{ id: 'm_debit', name: '체크카드', icon: '🪪', hidden: false }, { id: 'm_transfer', name: '계좌이체', icon: '↔️', hidden: false }] }
      ],
      categories: defaultCategories(),
      recurring: [],
      pending: [],
      stocks: [],
      stockPrices: {},
      transactions: [],
      meta: { createdAt: t, updatedAt: null }
    };
  }

  /* ---------- 로드 / 저장 ---------- */
  function migrate(s) {
    var d = defaultState();
    s.settings = Object.assign({}, d.settings, s.settings || {});
    s.settings.backup = Object.assign({}, d.settings.backup, (s.settings && s.settings.backup) || {});
    s.budgets = Object.assign({}, d.budgets, s.budgets || {});
    ['accountTypes', 'accounts', 'categories', 'recurring', 'pending', 'stocks', 'transactions'].forEach(function (k) { if (!Array.isArray(s[k])) s[k] = k === 'accountTypes' ? d.accountTypes : k === 'categories' ? d.categories : []; });
    s.stockPrices = s.stockPrices || {};
    s.meta = s.meta || d.meta;
    /* 기본 종류가 빠져 있으면 보충 */
    var have = U.by(s.accountTypes);
    d.accountTypes.forEach(function (t) { if (!have[t.id]) s.accountTypes.push(t); });
    s.accounts.forEach(function (a) { if (!a.methods) a.methods = []; if (!a.currency) a.currency = 'KRW'; });
    return s;
  }
  function load() {
    var rawText = null;
    try { rawText = localStorage.getItem(KEY); } catch (e) { }
    if (rawText) {
      try { state = migrate(JSON.parse(rawText)); } catch (e) { state = defaultState(); }
    } else state = defaultState();
    return state;
  }
  var persist = U.debounce(function () {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('저장 실패', e); }
    listeners.forEach(function (f) { f('saved'); });
  }, 150);
  function save(reason) {
    state.meta.updatedAt = new Date().toISOString();
    persist();
    listeners.forEach(function (f) { f('change', reason); });
  }
  function onChange(f) { listeners.push(f); }
  function get() { return state; }
  function replace(newState) { state = migrate(newState); save('replace'); }
  function reset() { state = defaultState(); save('reset'); }

  /* ---------- 내보내기 / 불러오기 ---------- */
  function exportJSON() { return JSON.stringify(state, null, 2); }
  function importJSON(text) {
    var obj = JSON.parse(text);
    if (!obj || !Array.isArray(obj.transactions)) throw new Error('가계부 파일이 아닙니다');
    replace(obj);
  }

  /* ---------- 백업 (Google Apps Script) ---------- */
  function backupConfigured() { var b = state.settings.backup; return !!(b.url && b.key); }
  function post(payload) {
    var b = state.settings.backup;
    return fetch(b.url, { method: 'POST', body: JSON.stringify(Object.assign({ key: b.key }, payload)) })
      .then(function (r) { return r.text(); })
      .then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw new Error('서버 응답을 읽을 수 없습니다'); } if (!j.ok) throw new Error(j.error || '실패'); return j; });
  }
  function backupNow(label) {
    if (!backupConfigured()) return Promise.reject(new Error('백업이 설정되지 않았습니다'));
    var b = state.settings.backup; b.status = 'working';
    return post({ action: 'backup', label: label || 'auto', data: state }).then(function (j) {
      b.lastAt = new Date().toISOString(); b.lastCount = state.transactions.length; b.status = 'ok'; b.error = '';
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { }
      listeners.forEach(function (f) { f('backup'); });
      return j;
    }).catch(function (e) { b.status = 'error'; b.error = e.message; listeners.forEach(function (f) { f('backup'); }); throw e; });
  }
  function testBackup() { return post({ action: 'ping' }); }
  function listBackups() { return post({ action: 'list' }); }
  function fetchBackup(id) { return post({ action: 'get', id: id }); }
  var autoTimer = null;
  function scheduleAuto() {
    var b = state.settings.backup;
    if (!b.auto || !backupConfigured()) return;
    if (b.mode === 'daily') {
      var last = b.lastAt ? b.lastAt.slice(0, 10) : '';
      if (last === U.today()) return;
    }
    clearTimeout(autoTimer);
    autoTimer = setTimeout(function () { backupNow('auto').catch(function () { }); }, b.mode === 'daily' ? 2000 : 4000);
  }

  return {
    load: load, get: get, save: save, onChange: onChange, replace: replace, reset: reset, defaultState: defaultState,
    exportJSON: exportJSON, importJSON: importJSON,
    backupConfigured: backupConfigured, backupNow: backupNow, testBackup: testBackup, listBackups: listBackups, fetchBackup: fetchBackup, scheduleAuto: scheduleAuto
  };
})();
