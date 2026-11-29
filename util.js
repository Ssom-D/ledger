/* 공통 유틸: 날짜, 숫자, HTML 이스케이프 */
var U = (function () {
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  var CUR = {
    KRW: { sym: '', name: '원', unit: '원', dec: 0, per: 1 },
    USD: { sym: '$', name: '미국 달러', unit: '달러', dec: 2, per: 1 },
    JPY: { sym: '¥', name: '일본 엔', unit: '엔', dec: 0, per: 100 },
    EUR: { sym: '€', name: '유로', unit: '유로', dec: 2, per: 1 },
    GBP: { sym: '£', name: '영국 파운드', unit: '파운드', dec: 2, per: 1 },
    CNY: { sym: '¥', name: '중국 위안', unit: '위안', dec: 2, per: 1 },
    TWD: { sym: 'NT$', name: '대만 달러', unit: '대만달러', dec: 0, per: 1 },
    THB: { sym: '฿', name: '태국 바트', unit: '바트', dec: 0, per: 1 },
    VND: { sym: '₫', name: '베트남 동', unit: '동', dec: 0, per: 100 },
    HKD: { sym: 'HK$', name: '홍콩 달러', unit: '홍콩달러', dec: 2, per: 1 },
    SGD: { sym: 'S$', name: '싱가포르 달러', unit: '싱가포르달러', dec: 2, per: 1 },
    AUD: { sym: 'A$', name: '호주 달러', unit: '호주달러', dec: 2, per: 1 }
  };

  function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function toDate(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function toStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(s, n) { var d = toDate(s); d.setDate(d.getDate() + n); return toStr(d); }
  function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
  function ymd(y, m, d) { return y + '-' + pad(m) + '-' + pad(Math.min(d, daysInMonth(y, m))); }
  function dow(s) { return toDate(s).getDay(); }
  function dateLabel(s, withDow) {
    var p = s.split('-').map(Number);
    return p[1] + '월 ' + p[2] + '일' + (withDow === false ? '' : ' ' + DOW[dow(s)] + '요일');
  }
  function shortDate(s) { var p = s.split('-').map(Number); return p[1] + '월 ' + p[2] + '일'; }
  function monthLabel(y, m) { return y + '년 ' + m + '월'; }

  function fmt(n) { n = Math.round(Number(n) || 0); return n.toLocaleString('ko-KR'); }
  function fmtSigned(n, type) { var s = fmt(Math.abs(n)); return type === 'exp' ? '-' + s : type === 'inc' ? '+' + s : s; }
  function fmtFx(n, cur) {
    var c = CUR[cur] || CUR.KRW; n = Number(n) || 0;
    if (cur === 'KRW' || !cur) return fmt(n);
    return c.sym + n.toLocaleString('ko-KR', { minimumFractionDigits: 0, maximumFractionDigits: c.dec });
  }
  function fmtRate(rate, cur) { var c = CUR[cur] || CUR.KRW; return fmt(rate * c.per) + (c.per > 1 ? '/' + c.per + c.unit : '/' + c.unit); }
  function compact(n) {
    n = Math.round(Math.abs(n));
    if (n >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, '') + '억';
    if (n >= 10000) return (n / 10000).toFixed(n >= 1000000 ? 0 : 1).replace(/\.0$/, '') + '만';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + '천';
    return String(n);
  }
  function parseNum(s) { var v = parseFloat(String(s == null ? '' : s).replace(/[^\d.\-]/g, '')); return isNaN(v) ? 0 : v; }
  function parseInt0(s) { return Math.round(parseNum(s)); }

  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function raw(s) { return { __raw: true, s: s }; }
  /* 템플릿 태그: 값은 자동 이스케이프, raw()로 감싼 것만 그대로 */
  function h(strings) {
    var out = '';
    for (var i = 0; i < strings.length; i++) {
      out += strings[i];
      if (i < arguments.length - 1) {
        var v = arguments[i + 1];
        if (Array.isArray(v)) v = v.map(function (x) { return x && x.__raw ? x.s : esc(x); }).join('');
        else v = v && v.__raw ? v.s : esc(v);
        out += v;
      }
    }
    return out;
  }
  function el(sel, root) { return (root || document).querySelector(sel); }
  function els(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function by(arr, key) { var o = {}; (arr || []).forEach(function (x) { o[x[key || 'id']] = x; }); return o; }
  function sum(arr, f) { return (arr || []).reduce(function (a, x) { return a + (f ? f(x) : x); }, 0); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function debounce(fn, ms) { var t; return function () { var a = arguments; clearTimeout(t); t = setTimeout(function () { fn.apply(null, a); }, ms); }; }
  function sortBy(arr, f, desc) { return arr.slice().sort(function (a, b) { var x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * (desc ? -1 : 1); }); }

  return {
    uid: uid, today: today, toDate: toDate, toStr: toStr, addDays: addDays, daysInMonth: daysInMonth, ymd: ymd, dow: dow, DOW: DOW,
    dateLabel: dateLabel, shortDate: shortDate, monthLabel: monthLabel, pad: pad,
    fmt: fmt, fmtSigned: fmtSigned, fmtFx: fmtFx, fmtRate: fmtRate, compact: compact, parseNum: parseNum, parseInt0: parseInt0,
    esc: esc, raw: raw, h: h, el: el, els: els, by: by, sum: sum, clone: clone, debounce: debounce, sortBy: sortBy, CUR: CUR
  };
})();
