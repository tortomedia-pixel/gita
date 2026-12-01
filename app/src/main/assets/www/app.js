/* శ్రీమద్భగవద్గీత — తెలుగు తాత్పర్యం | Mahatru Media Solutions Pvt Ltd */
(function () {
  'use strict';
  var G = window.GITA;
  var CH = G.chapters;
  // verse tuple: [chapter, verse, speaker, devanagari, telugu, iast, meaning]
  var V = G.verses.map(function (a, i) {
    return { i: i, c: a[0], v: a[1], s: a[2], dv: a[3], te: a[4], ia: a[5], m: a[6], key: a[0] + '.' + a[1] };
  });
  var BYKEY = {};
  V.forEach(function (x) { BYKEY[x.key] = x; });
  var START = {}; // first index of each chapter
  V.forEach(function (x) { if (START[x.c] === undefined) START[x.c] = x.i; });

  var SPK = { K: 'శ్రీభగవానువాచ', A: 'అర్జున ఉవాచ', S: 'సంజయ ఉవాచ', D: 'ధృతరాష్ట్ర ఉవాచ' };
  var SPK_NAME = { K: 'శ్రీకృష్ణుడు', A: 'అర్జునుడు', S: 'సంజయుడు', D: 'ధృతరాష్ట్రుడు' };

  // who is speaking each verse (carry speaker forward)
  (function () { var cur = 'D'; V.forEach(function (x) { if (x.s) cur = x.s; x.who = cur; }); })();

  /* ---------- storage (safe) ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('gita.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('gita.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var S = {
    fs: store.get('fs', 1), dev: store.get('dev', true), ia: store.get('ia', true), theme: store.get('theme', 'auto'),
    saved: store.get('saved', []), read: store.get('read', {}), last: store.get('last', null)
  };
  function save(k) { store.set(k, S[k]); }

  /* ---------- native bridge ---------- */
  var NATIVE = window.Android || null;

  /* ---------- helpers ---------- */
  var $ = function (s) { return document.querySelector(s); };
  var view = $('#view'), top = $('#top');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>',
    bm: '<svg viewBox="0 0 24 24"><path d="M6 4h12v17l-6-4-6 4z"/></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>'
  };
  function petals(n, r1, r2, sw) {
    var p = '';
    for (var k = 0; k < n; k++) {
      var a = (360 / n) * k;
      p += '<ellipse cx="100" cy="' + (100 - r1) + '" rx="' + sw + '" ry="' + r2 + '" transform="rotate(' + a + ' 100 100)"/>';
    }
    return p;
  }
  var MANDALA = '<svg viewBox="0 0 200 200" fill="none" stroke="#F2C46B" stroke-width="1.2">' +
    petals(16, 52, 30, 11) + petals(8, 28, 22, 9) + '<circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="88"/><circle cx="100" cy="100" r="12"/></svg>';
  function badge(n) {
    return '<div class="num"><svg viewBox="0 0 46 46" fill="none" stroke="var(--gold)" stroke-width="1.3">' +
      '<path d="M23 2l5.5 6.2 8.2-.9.9 8.2L44 21l-4.8 6.7 1.4 8.1-8.1 1.6L28.6 44 23 39.6 17.4 44l-3.9-6.6-8.1-1.6 1.4-8.1L2 21l6.4-5.5.9-8.2 8.2.9z"/></svg><span>' + n + '</span></div>';
  }
  function teWithDanda(t) {
    var lines = t.split('\n');
    return lines.map(function (l, i) { return esc(l) + '&nbsp;<span class="dd">' + (i === lines.length - 1 ? '॥' : '।') + '</span>'; }).join('\n');
  }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }
  function chapterReadCount(c) {
    var n = 0, ch = CH[c - 1];
    for (var v = 1; v <= ch.count; v++) if (S.read[c + '.' + v]) n++;
    return n;
  }
  function totalRead() { return Object.keys(S.read).length; }
  function verseOfDay() {
    var now = new Date();
    var day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
    return V[(day * 263) % V.length];
  }
  function plain(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function shareText(x) {
    return 'శ్రీమద్భగవద్గీత ' + x.c + '.' + x.v + '\n\n' + teWithDandaPlain(x.te) + '\n\nతాత్పర్యం: ' + x.m + '\n\n— శ్రీమద్భగవద్గీత (తెలుగు) యాప్';
  }
  function teWithDandaPlain(t) { var l = t.split('\n'); return l.map(function (s, i) { return s + (i === l.length - 1 ? ' ॥' : ' ।'); }).join('\n'); }

  /* ---------- theme & font ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    var dark = S.theme === 'dark' || (S.theme === 'auto' && mq && mq.matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.setProperty('--fs', S.fs);
    var bar = dark ? '#1E1814' : '#6E1A1A';
    var meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = bar;
    if (NATIVE && NATIVE.setTheme) { try { NATIVE.setTheme(dark, bar, dark ? '#1E1814' : '#FFFFFF'); } catch (e) {} }
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', applyTheme);

  /* ---------- top bar ---------- */
  function setTop(title, opts) {
    opts = opts || {};
    var h = '';
    h += opts.back ? '<button class="ib" data-act="back" aria-label="వెనుకకు">' + ICON.back + '</button>' : '<span style="width:8px"></span>';
    h += '<h1>' + title + '</h1>';
    if (opts.right) h += opts.right;
    top.innerHTML = h;
  }

  /* ---------- views ---------- */
  function renderHome() {
    setTop('శ్రీమద్భగవద్గీత', { right: '<button class="ib" data-go="#/search" aria-label="వెతుకు"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button>' });
    var vod = verseOfDay();
    var h = '<div class="hero"><svg class="mandala"' + MANDALA.slice(4) + '<svg class="mandala l"' + MANDALA.slice(4) +
      '<div class="om">ॐ</div><h2>శ్రీమద్భగవద్గీత</h2><p>మూల శ్లోకాలు · తెలుగు తాత్పర్యం</p>' +
      '<div class="stats"><span>18 అధ్యాయాలు</span><span>' + V.length + ' శ్లోకాలు</span><span>' + totalRead() + ' చదివారు</span></div></div>';
    h += '<div class="wrap">';
    h += '<h3 class="sec">నేటి శ్లోకం</h3>';
    h += '<button class="card vod" data-go="#/v/' + vod.c + '/' + vod.v + '"><div class="tag"><span>అధ్యాయం ' + vod.c + ' · శ్లోకం ' + vod.v + '</span><span>' + esc(SPK_NAME[vod.who]) + '</span></div>' +
      '<div class="sl">' + teWithDanda(vod.te) + '</div><div class="mn">' + esc(vod.m) + '</div></button>';
    if (S.last && BYKEY[S.last]) {
      var l = BYKEY[S.last];
      h += '<button class="card cont" data-go="#/v/' + l.c + '/' + l.v + '"><span class="ic">' + ICON.book + '</span><span><b>చదవడం కొనసాగించండి</b><small>' +
        esc(CH[l.c - 1].name) + ' · శ్లోకం ' + l.v + '</small></span></button>';
    }
    h += '<h3 class="sec">అధ్యాయాలు</h3><div class="chl">';
    CH.forEach(function (c) {
      var r = chapterReadCount(c.n), pct = Math.round(100 * r / c.count);
      h += '<button class="card ch" data-go="#/c/' + c.n + '">' + badge(c.n) + '<span class="t"><b>' + esc(c.name) + '</b><small>' + esc(c.sub) + ' · ' + c.count + ' శ్లోకాలు' +
        (r ? ' · ' + pct + '%' : '') + '</small>' + (r ? '<div class="prog"><i style="width:' + pct + '%"></i></div>' : '') + '</span></button>';
    });
    h += '</div></div>';
    view.innerHTML = h;
  }

  function renderChapter(n) {
    var c = CH[n - 1]; if (!c) return go('#/');
    setTop('అధ్యాయం ' + n, { back: true });
    var h = '<div class="wrap"><div class="card chead clamp" id="chead"><div class="k">' + n + 'వ అధ్యాయం · ' + c.count + ' శ్లోకాలు</div><h2>' + esc(c.name) + '</h2><p>' + esc(c.sum) +
      '</p><div class="more" data-act="more">పూర్తిగా చదవండి</div></div><div class="vl">';
    for (var i = START[n]; i < START[n] + c.count; i++) {
      var x = V[i];
      h += '<button class="card vrow" data-go="#/v/' + x.c + '/' + x.v + '"><span class="vn' + (S.read[x.key] ? ' read' : '') + '">' + x.key + '</span><span class="tx"><span class="s">' +
        esc(x.te.split('\n')[0]) + '</span><span class="m">' + esc(x.m) + '</span></span></button>';
    }
    h += '</div></div>';
    view.innerHTML = h;
  }

  var cur = null;
  function renderVerse(c, v) {
    var x = BYKEY[c + '.' + v]; if (!x) return go('#/');
    cur = x;
    S.read[x.key] = 1; save('read');
    S.last = x.key; save('last');
    var isSaved = S.saved.indexOf(x.key) >= 0;
    setTop(esc(CH[c - 1].name), {
      back: true,
      right: '<button class="ib" data-go="#/c/' + c + '" aria-label="శ్లోకాల జాబితా">' + ICON.list + '</button>'
    });
    var h = '<div class="wrap verse fade">';
    h += '<div class="vmeta"><span class="chip">అధ్యాయం ' + c + ' · శ్లోకం ' + v + '</span><span>' + esc(SPK_NAME[x.who]) + '</span></div>';
    h += '<div class="card slk">';
    if (x.s) h += '<div class="spk">' + SPK[x.s] + '</div>';
    h += '<div class="te">' + teWithDanda(x.te) + '</div>';
    if (S.dev) h += '<div class="dv">' + esc(x.dv).replace(/\n/g, '&nbsp;।\n') + '&nbsp;॥</div>';
    if (S.ia) h += '<div class="ia">' + esc(x.ia) + '</div>';
    h += '</div>';
    h += '<div class="orn">తాత్పర్యం</div><div class="mean">' + esc(x.m) + '</div>';
    h += '<div class="acts"><button class="btn' + (isSaved ? ' on' : '') + '" data-act="save">' + ICON.bm + (isSaved ? 'దాచబడింది' : 'ఇష్టమైనవిలో దాచు') + '</button>' +
      '<button class="btn" data-act="share">' + ICON.share + 'పంచుకోండి</button>' +
      '<button class="btn" data-act="copy">' + ICON.copy + 'కాపీ</button></div>';
    h += '</div>';
    var prev = V[x.i - 1], next = V[x.i + 1];
    h += '<div class="pager"><button data-act="prev"' + (prev ? '' : ' disabled') + '>' + ICON.back + 'మునుపటి</button><span class="pos">' + x.key + '</span>' +
      '<button class="pri" data-act="next"' + (next ? '' : ' disabled') + '>తదుపరి' + ICON.next + '</button></div>';
    view.innerHTML = h;
  }

  var lastQ = '';
  function renderSearch() {
    setTop('వెతుకు');
    var h = '<div class="wrap"><div class="card sbox"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
      '<input id="q" type="search" placeholder="పదం లేదా శ్లోక సంఖ్య (ఉదా: 2.47)" autocomplete="off" value="' + esc(lastQ) + '"></div><div id="res"></div></div>';
    view.innerHTML = h;
    var q = $('#q');
    q.addEventListener('input', function () { lastQ = q.value; doSearch(); });
    doSearch();
    if (!lastQ) setTimeout(function () { try { q.focus(); } catch (e) {} }, 150);
  }
  function hl(text, q) {
    var t = esc(text); if (!q) return t;
    var i = text.indexOf(q); if (i < 0) return t;
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }
  function snippet(text, q) {
    var i = text.indexOf(q); if (i < 0 || text.length < 120) return text;
    var s = Math.max(0, i - 40); return (s ? '…' : '') + text.slice(s);
  }
  function doSearch() {
    var res = $('#res'); var q = lastQ.trim();
    if (!q) {
      res.innerHTML = '<div class="hint">తెలుగు పదం, సంస్కృత పదం (తెలుగు లిపిలో), ఇంగ్లీష్ లిప్యంతరణ లేదా శ్లోక సంఖ్యతో వెతకండి.</div><div class="chips">' +
        ['కర్మ', 'భక్తి', 'ఆత్మ', 'యోగం', 'శాంతి', 'స్థితప్రజ్ఞ', '2.47', '18.66', 'dharma'].map(function (w) { return '<button data-q="' + w + '">' + w + '</button>'; }).join('') + '</div>';
      return;
    }
    var m = q.match(/^(\d{1,2})\s*[.:\/ ]\s*(\d{1,2})$/);
    if (m && BYKEY[(+m[1]) + '.' + (+m[2])]) { res.innerHTML = rows([BYKEY[(+m[1]) + '.' + (+m[2])]], ''); return; }
    if (/^\d{1,2}$/.test(q) && CH[+q - 1]) { res.innerHTML = '<div class="count">అధ్యాయం ' + q + '</div>' + rows(V.slice(START[+q], START[+q] + CH[+q - 1].count), ''); return; }
    var pq = plain(q);
    var out = V.filter(function (x) { return x.m.indexOf(q) >= 0 || x.te.indexOf(q) >= 0 || plain(x.ia).indexOf(pq) >= 0; });
    res.innerHTML = '<div class="count">' + out.length + ' ఫలితాలు</div>' + (out.length ? rows(out.slice(0, 150), q) : '<div class="hint">ఫలితాలు లేవు. మరో పదంతో ప్రయత్నించండి.</div>');
  }
  function rows(list, q) {
    return '<div class="vl">' + list.map(function (x) {
      return '<button class="card vrow" data-go="#/v/' + x.c + '/' + x.v + '"><span class="vn">' + x.key + '</span><span class="tx"><span class="s">' + hl(x.te.split('\n')[0], q) +
        '</span><span class="m">' + hl(snippet(x.m, q), q) + '</span></span></button>';
    }).join('') + '</div>';
  }

  function renderSaved() {
    setTop('ఇష్టమైన శ్లోకాలు');
    var list = S.saved.map(function (k) { return BYKEY[k]; }).filter(Boolean);
    if (!list.length) {
      view.innerHTML = '<div class="wrap"><div class="empty">' + ICON.bm.replace('<svg', '<svg width="56" height="56"') +
        '<div>ఇంకా ఏ శ్లోకాన్నీ దాచలేదు.</div><div style="font-size:14px;margin-top:6px">శ్లోకం పేజీలో "ఇష్టమైనవిలో దాచు" నొక్కండి.</div></div></div>';
      return;
    }
    view.innerHTML = '<div class="wrap"><div class="count">' + list.length + ' శ్లోకాలు</div>' + rows(list, '') + '</div>';
  }

  function renderSettings() {
    setTop('అమరికలు');
    function sw(key, label, sub) { return '<div class="row"><div class="l">' + label + (sub ? '<small>' + sub + '</small>' : '') + '</div><button class="sw' + (S[key] ? ' on' : '') + '" data-tog="' + key + '" aria-label="' + label + '"></button></div>'; }
    var h = '<div class="wrap">';
    h += '<h3 class="sec">చదివే విధానం</h3><div class="card set">';
    h += '<div class="row"><div class="l">అక్షరాల పరిమాణం</div><div class="fsz"><button data-fs="-1">అ-</button><span>' + Math.round(S.fs * 100) + '%</span><button data-fs="1">అ+</button></div></div>';
    h += sw('dev', 'దేవనాగరి లిపిలో శ్లోకం', 'సంస్కృత మూలం దేవనాగరిలో కూడా చూపించు');
    h += sw('ia', 'ఇంగ్లీష్ లిప్యంతరణ (IAST)', 'ఉచ్చారణ కోసం రోమన్ లిపిలో');
    h += '<div class="row"><div class="l">థీమ్</div><div class="seg">' + [['auto', 'ఆటో'], ['light', 'పగలు'], ['dark', 'రాత్రి']].map(function (t) {
      return '<button data-theme="' + t[0] + '" class="' + (S.theme === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div></div>';
    h += '</div>';
    h += '<h3 class="sec">మీ పురోగతి</h3><div class="card set"><div class="row"><div class="l">చదివిన శ్లోకాలు<small>' + totalRead() + ' / ' + V.length + '</small></div><button class="btn" data-act="reset">రీసెట్</button></div></div>';
    h += '<h3 class="sec">గురించి</h3><div class="card about"><img class="logo" src="icon.png" alt="" onerror="this.style.display=\'none\'">' +
      '<h4>శ్రీమద్భగవద్గీత</h4><p>తెలుగు తాత్పర్యంతో · వెర్షన్ 1.0</p>' +
      '<p style="margin-top:12px">రూపకల్పన మరియు ప్రచురణ<br><b style="color:var(--ink);font-weight:400">Mahatru Media Solutions Pvt Ltd</b></p>' +
      '<p style="margin-top:12px;font-size:13px">మూల సంస్కృత శ్లోకాలు ఓపెన్ డేటాసెట్ (github.com/gita/gita, పబ్లిక్ డొమైన్) నుండి. తెలుగు లిపి, లిప్యంతరణ, తెలుగు తాత్పర్యం ఈ యాప్ కోసం ప్రత్యేకంగా సిద్ధం చేయబడ్డాయి. ఫాంట్లు: Tiro Telugu, Mandali, Tiro Devanagari Sanskrit (SIL Open Font License).</p>' +
      '<p style="margin-top:12px;font-size:13px">ఈ యాప్ ఇంటర్నెట్ లేకుండా పనిచేస్తుంది. మీ వ్యక్తిగత సమాచారం ఏదీ సేకరించబడదు; మీ బుక్‌మార్క్‌లు, అమరికలు మీ ఫోన్‌లోనే ఉంటాయి.</p></div>';
    h += '<div style="text-align:center;color:var(--muted);font-size:13px;margin:20px 0">॥ ఓం తత్ సత్ ॥</div></div>';
    view.innerHTML = h;
  }

  /* ---------- router ---------- */
  function go(hash, replace) {
    if (replace) location.replace(hash); else location.hash = hash;
  }
  var routeName = 'home';
  function route() {
    var h = location.hash || '#/';
    var p = h.replace(/^#\/?/, '').split('/');
    document.body.classList.remove('reading');
    var tab = '#/';
    if (p[0] === 'c' && p[1]) { routeName = 'chapter'; renderChapter(+p[1]); tab = '#/'; }
    else if (p[0] === 'v' && p[1] && p[2]) { routeName = 'verse'; document.body.classList.add('reading'); renderVerse(+p[1], +p[2]); }
    else if (p[0] === 'search') { routeName = 'search'; renderSearch(); tab = '#/search'; }
    else if (p[0] === 'saved') { routeName = 'saved'; renderSaved(); tab = '#/saved'; }
    else if (p[0] === 'settings') { routeName = 'settings'; renderSettings(); tab = '#/settings'; }
    else { routeName = 'home'; renderHome(); }
    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) { b.classList.toggle('act', b.getAttribute('data-go') === tab); });
    if (routeName !== 'search') window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  // Android back button: returns true if handled in-app, false lets the app close
  window.appBack = function () {
    if (routeName === 'home') return false;
    if (history.length > 1) history.back(); else go('#/', true);
    return true;
  };

  /* ---------- actions ---------- */
  function step(d) {
    if (!cur) return; var n = V[cur.i + d]; if (!n) return;
    go('#/v/' + n.c + '/' + n.v, true);
  }
  function doShare(x) {
    var t = shareText(x);
    if (NATIVE && NATIVE.share) { try { NATIVE.share(t); return; } catch (e) {} }
    if (navigator.share) { navigator.share({ text: t }).catch(function () {}); return; }
    doCopy(x, true);
  }
  function doCopy(x, fromShare) {
    var t = shareText(x);
    var done = function () { toast(fromShare ? 'కాపీ చేయబడింది — ఎక్కడైనా పేస్ట్ చేయండి' : 'కాపీ చేయబడింది'); };
    if (NATIVE && NATIVE.copy) { try { NATIVE.copy(t); done(); return; } catch (e) {} }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, function () { fallbackCopy(t); done(); }); }
    else { fallbackCopy(t); done(); }
  }
  function fallbackCopy(t) {
    var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-go],[data-act],[data-tog],[data-theme],[data-fs],[data-q]');
    if (!el) return;
    if (el.hasAttribute('data-go')) { go(el.getAttribute('data-go')); return; }
    if (el.hasAttribute('data-q')) { lastQ = el.getAttribute('data-q'); renderSearch(); return; }
    if (el.hasAttribute('data-tog')) { var k = el.getAttribute('data-tog'); S[k] = !S[k]; save(k); el.classList.toggle('on', S[k]); return; }
    if (el.hasAttribute('data-theme')) { S.theme = el.getAttribute('data-theme'); save('theme'); applyTheme(); renderSettings(); return; }
    if (el.hasAttribute('data-fs')) { S.fs = Math.min(1.5, Math.max(0.8, Math.round((S.fs + 0.1 * (+el.getAttribute('data-fs'))) * 10) / 10)); save('fs'); applyTheme(); renderSettings(); return; }
    var a = el.getAttribute('data-act');
    if (a === 'back') { if (!window.appBack()) go('#/'); }
    else if (a === 'prev') step(-1);
    else if (a === 'next') step(1);
    else if (a === 'more') { var ch = $('#chead'); ch.classList.toggle('clamp'); el.textContent = ch.classList.contains('clamp') ? 'పూర్తిగా చదవండి' : 'తక్కువ చూపించు'; }
    else if (a === 'save' && cur) {
      var i = S.saved.indexOf(cur.key);
      if (i >= 0) { S.saved.splice(i, 1); toast('ఇష్టమైనవి నుండి తీసివేయబడింది'); } else { S.saved.unshift(cur.key); toast('ఇష్టమైనవిలో దాచబడింది'); }
      save('saved'); el.classList.toggle('on', i < 0); el.innerHTML = ICON.bm + (i < 0 ? 'దాచబడింది' : 'ఇష్టమైనవిలో దాచు');
    }
    else if (a === 'share' && cur) doShare(cur);
    else if (a === 'copy' && cur) doCopy(cur);
    else if (a === 'reset') {
      if (!el.classList.contains('on')) { el.classList.add('on'); el.textContent = 'ఖచ్చితమా? మళ్ళీ నొక్కండి'; setTimeout(function () { if (el.isConnected) { el.classList.remove('on'); el.textContent = 'రీసెట్'; } }, 4000); }
      else { S.read = {}; S.last = null; save('read'); save('last'); renderSettings(); toast('పురోగతి రీసెట్ చేయబడింది'); }
    }
  });

  // swipe between verses
  var tx = 0, ty = 0, tt = 0;
  document.addEventListener('touchstart', function (e) { if (routeName !== 'verse') return; var t = e.touches[0]; tx = t.clientX; ty = t.clientY; tt = Date.now(); }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (routeName !== 'verse') return; var t = e.changedTouches[0]; var dx = t.clientX - tx, dy = t.clientY - ty;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 50 && Date.now() - tt < 600) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (routeName !== 'verse') return;
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
  });

  applyTheme();
  route();
})();
