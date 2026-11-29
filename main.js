/* 앱 시작 */
var App = (function () {
  function applyTheme(theme) {
    var root = document.documentElement;
    if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme); else root.removeAttribute('data-theme');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--surface').trim() || '#ffffff');
  }
  function boot() {
    var st = Store.load();
    applyTheme(st.settings.theme);
    UI.init();
    var due = M.generateDue();
    UI.go('home');
    if (due.made) UI.toast('반복 항목 ' + due.made + '건이 추가되었습니다');
    Store.scheduleAuto();
    document.getElementById('fab').addEventListener('click', function () {
      var cur = UI.current(), date = cur && cur.name === 'home' && cur.params && cur.params.day ? cur.params.day : null;
      TxSheet.open({ date: date && date <= U.today() ? date : null });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      var d = M.generateDue(); if (d.made || d.pending) UI.refresh();
      Store.scheduleAuto();
    });
    window.addEventListener('beforeunload', function () { try { localStorage.setItem('ledger.v1', JSON.stringify(Store.get())); } catch (e) { } });
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    }
  }
  document.addEventListener('DOMContentLoaded', boot);
  return { applyTheme: applyTheme };
})();
