/* The Daxx Life — Original Crimson Editorial Rich Menu Client (Zero VanXOne Style)
   Tanpa scroll: tinggi kartu otomatis dengan paginasi rapi. Tanpa backtick. */
(function () {
  'use strict'
  var D = JSON.parse(new TextDecoder('utf-8').decode(Uint8Array.from(atob(window.__D), function (c) { return c.charCodeAt(0) })))
  var $ = function (i) { return document.getElementById(i) }
  function I(n) { return n ? '<svg class="fi" aria-hidden="true"><use href="#f-' + n + '"/></svg>' : '' }
  function E(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }

  var P = D.prefix || '.'
  var view = D.start === 'cat' ? 'cat' : D.start === 'all' ? 'all' : 'home'
  var activeCat = D.cat || null
  var activeSub = D.sub || null
  var q = ''
  var pg = 0
  var lastN = 1
  var dark = D.dark !== false
  var t0 = Date.now()
  var toastT
  var PER = 8
  var PER_ALL = 20

  function fmtUp(s) {
    s = Math.floor(s)
    var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60)
    return (d ? d + 'h ' : '') + h + 'j ' + m + 'm ' + (s % 60) + 'd'
  }
  function wibClock() {
    try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date()) } catch (e) { return new Date().toTimeString().slice(0, 8) }
  }
  function toast(m, ic) {
    var t = $('dx-toast')
    if (!t) return
    t.innerHTML = (ic ? I(ic) + ' ' : '') + E(m)
    t.className = 'dx-toast on'
    clearTimeout(toastT)
    toastT = setTimeout(function () { t.className = 'dx-toast' }, 2500)
  }

  function act(c) {
    var sent = false
    try { if (typeof window.sendPrompt === 'function') { window.sendPrompt(c); sent = true } } catch (e) {}
    if (!sent && D.link) {
      try { var a = document.createElement('a'); a.href = D.link + encodeURIComponent(c); a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); sent = true } catch (e) {}
    }
    function legacyCopy() {
      try { var x = document.createElement('textarea'); x.value = c; x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select(); var ok = document.execCommand('copy'); x.remove(); return ok } catch (e) { return false }
    }
    function done(ok) {
      if (sent) toast('Menjalankan ' + c, 'play')
      else if (ok) toast('Disalin: ' + c + ' (tempel di chat)', 'copy')
      else toast('Ketik perintah: ' + c, 'keyboard')
    }
    if (sent) return done(false)
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c).then(function () { done(true) }, function () { done(legacyCopy()) })
      else done(legacyCopy())
    } catch (e) { done(legacyCopy()) }
  }
  window.act = act

  function hl(text) {
    var k = q.trim(), s = E(text)
    if (!k) return s
    try { return s.replace(new RegExp('(' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark class="dx-hl">$1</mark>') } catch (e) { return s }
  }

  function clamp(n) { lastN = Math.max(1, n); if (pg > lastN - 1) pg = lastN - 1; if (pg < 0) pg = 0 }

  function pagerHtml() {
    if (lastN < 2) return ''
    var disF = pg < 1 ? ' disabled' : '', disL = pg >= lastN - 1 ? ' disabled' : ''
    return '<div class="dx-pg">' +
      '<button class="dx-pgb" data-pg="first"' + disF + '>«</button>' +
      '<button class="dx-pgb" data-pg="-1"' + disF + '>‹</button>' +
      '<span class="dx-pgi">Hal ' + (pg + 1) + ' / ' + lastN + '</span>' +
      '<button class="dx-pgb" data-pg="1"' + disL + '>›</button>' +
      '<button class="dx-pgb" data-pg="last"' + disL + '>»</button>' +
      '</div>'
  }

  function cmdList(arr) {
    clamp(Math.ceil(arr.length / PER))
    var slice = arr.slice(pg * PER, pg * PER + PER)
    var startIdx = pg * PER
    var rows = slice.map(function (it, idx) {
      var num = String(startIdx + idx + 1)
      if (num.length < 2) num = '0' + num
      return '<div class="dx-cmd dx-tap" data-c="' + E(it.c) + '">' +
        '<span class="dx-idx">' + num + '</span>' +
        '<div class="dx-ct">' +
          '<div class="dx-cn">' + hl(P + it.c) + '</div>' +
          (it.d ? '<div class="dx-cd">' + hl(it.d) + '</div>' : '') +
        '</div>' +
        '<span class="dx-go">' + I('chevron-right') + '</span>' +
      '</div>'
    }).join('')
    return '<div class="dx-list">' + rows + '</div>' + pagerHtml()
  }

  function searchAll() {
    var k = q.trim().toLowerCase(), out = []
    D.cats.forEach(function (c) {
      c.items.forEach(function (it) {
        if (it.c.toLowerCase().indexOf(k) > -1 || (it.d || '').toLowerCase().indexOf(k) > -1) out.push(it)
      })
    })
    return out.slice(0, 180)
  }

  function avatarBox(u) {
    if (u.avatar) return '<img class="dx-av" src="' + E(u.avatar) + '" alt="">'
    return '<div class="dx-av dx-av-t">' + E(String(u.name || 'D').charAt(0).toUpperCase()) + '</div>'
  }

  // ---- VIEW 1: BERANDA (Bento Exclusive + Ringkasan + Kategori Populer) ----
  function renderHome() {
    var u = D.user, h = ''
    // Compact Editorial Member Strip
    h += '<div class="dx-user dx-tap" data-view="profile">' +
      avatarBox(u) +
      '<div class="dx-ui">' +
        '<div class="dx-gr">' + E(u.greeting || 'Selamat Datang') + '</div>' +
        '<div class="dx-un">' + E(u.name) + ' <span class="dx-lv">LV ' + u.level + '</span></div>' +
        '<div class="dx-expw"><div class="dx-expb"><i style="width:' + u.pct + '%"></i></div><span>' + u.pct + '% EXP</span></div>' +
      '</div>' +
      '<span class="dx-role">' + E(u.status || 'MEMBER') + '</span>' +
    '</div>'

    // 3-Column Bento Metrics
    h += '<div class="dx-kpi">' +
      '<div class="dx-k"><b>' + D.info.total + '</b><span>Total Fitur</span></div>' +
      '<div class="dx-k"><b>' + D.info.users + '</b><span>Pengguna</span></div>' +
      '<div class="dx-k"><b id="dx-up">--</b><span>Uptime</span></div>' +
    '</div>'

    // Exclusive 120 User Features Spotlight Bento (6 direct subcat cards!)
    if (D.exclusive && D.exclusive.length) {
      h += '<div class="dx-sec-hd"><span>' + I('gem') + ' 120 FITUR EKSKLUSIF USER</span><em>ORIGINAL</em></div>'
      h += '<div class="dx-bento2">'
      D.exclusive.forEach(function (ex) {
        h += '<div class="dx-ex dx-tap" data-sub="' + E(ex.id) + '">' +
          '<div class="dx-ex-top"><span class="dx-ex-ic">' + I(ex.icon) + '</span><span class="dx-ex-cnt">' + ex.items.length + '</span></div>' +
          '<div class="dx-ex-t">' + E(ex.label) + '</div>' +
          '<div class="dx-ex-d">' + E(ex.desc) + '</div>' +
        '</div>'
      })
      h += '</div>'
    }

    // Quick Categories Preview (Top 6 non-exclusive)
    var mainCats = D.cats.filter(function (c) { return c.id !== 'eksklusif' }).slice(0, 6)
    h += '<div class="dx-sec-hd"><span>' + I('layer-group') + ' KATEGORI POPULER</span><span class="dx-more dx-tap" data-view="cats">Lihat Semua ' + I('chevron-right') + '</span></div>'
    h += '<div class="dx-grid2">'
    mainCats.forEach(function (c) {
      h += '<div class="dx-catcard dx-tap" data-cat="' + E(c.id) + '">' +
        '<span class="dx-cc-ic">' + I(c.icon) + '</span>' +
        '<div class="dx-cc-tx"><b>' + E(c.label) + '</b><span>' + c.items.length + ' fitur</span></div>' +
      '</div>'
    })
    h += '</div>'
    return h
  }

  // ---- VIEW 2: DIREKTORI KATEGORI (2-Column Editorial Bento) ----
  function renderCats() {
    var h = '<div class="dx-sec-hd"><span>' + I('layer-group') + ' SEMUA KATEGORI (' + D.cats.length + ')</span><em>' + D.info.total + ' FITUR</em></div>'
    h += '<div class="dx-grid2">'
    D.cats.forEach(function (c) {
      h += '<div class="dx-catcard dx-tap' + (c.id === 'eksklusif' ? ' dx-cat-hi' : '') + '" data-cat="' + E(c.id) + '">' +
        '<span class="dx-cc-ic">' + I(c.icon) + '</span>' +
        '<div class="dx-cc-tx"><b>' + E(c.label) + '</b><span>' + c.items.length + ' fitur</span></div>' +
      '</div>'
    })
    h += '</div>'
    return h
  }

  // ---- VIEW 3: DETAIL KATEGORI / SUB-KATEGORI EKSKLUSIF ----
  function renderCatDetail() {
    var obj = null
    if (activeSub && D.exclusive) {
      obj = D.exclusive.filter(function (x) { return x.id === activeSub })[0]
    } else {
      obj = D.cats.filter(function (x) { return x.id === activeCat })[0]
    }
    if (!obj) return '<div class="dx-empty">' + I('face-frown') + 'Kategori tidak ditemukan</div>'
    var h = '<div class="dx-chd">' +
      '<button class="dx-bk dx-tap" data-back="1" aria-label="Kembali">' + I('angle-left') + '</button>' +
      '<span class="dx-chd-ic">' + I(obj.icon) + '</span>' +
      '<div class="dx-chd-tx"><b>' + E(obj.label) + '</b><span>' + E(obj.desc || '') + '</span></div>' +
      '<span class="dx-chd-cnt">' + obj.items.length + '</span>' +
    '</div>'
    return h + cmdList(obj.items)
  }

  // ---- VIEW 4: SEMUA MENU (Paginated Chips per Kategori) ----
  var ALLP = []
  D.cats.forEach(function (c) {
    var n = Math.max(1, Math.ceil(c.items.length / PER_ALL))
    for (var k = 0; k < n; k++) ALLP.push({ c: c, items: c.items.slice(k * PER_ALL, (k + 1) * PER_ALL), k: k, n: n })
  })
  function renderAll() {
    clamp(ALLP.length)
    var p = ALLP[pg], c = p.c
    var h = '<div class="dx-sec-hd dx-tap" data-cat="' + E(c.id) + '"><span>' + I(c.icon) + ' ' + E(c.label) + (p.n > 1 ? ' (' + (p.k + 1) + '/' + p.n + ')' : '') + '</span><em>' + c.items.length + ' FITUR</em></div>'
    h += '<div class="dx-chips">'
    p.items.forEach(function (it) {
      h += '<span class="dx-chip dx-tap" data-c="' + E(it.c) + '">' + E(P + it.c) + '</span>'
    })
    h += '</div>' + pagerHtml()
    return h
  }

  // ---- VIEW 5: PROFIL & SYSTEM PASS ----
  function renderProfile() {
    var u = D.user
    function box(ic, l, v) { return '<div class="dx-pb"><span class="dx-pbl">' + I(ic) + ' ' + l + '</span><b>' + E(v) + '</b></div>' }
    function row(ic, k, v) { return '<div class="dx-pr"><span>' + I(ic) + ' ' + k + '</span><b>' + E(v) + '</b></div>' }
    var h = '<div class="dx-user">' +
      avatarBox(u) +
      '<div class="dx-ui">' +
        '<div class="dx-gr">OFFICIAL MEMBER PASS</div>' +
        '<div class="dx-un">' + E(u.name) + ' <span class="dx-lv">LV ' + u.level + '</span></div>' +
        '<div class="dx-expw"><div class="dx-expb"><i style="width:' + u.pct + '%"></i></div><span>' + E(u.exp) + ' / ' + E(u.expNeed) + '</span></div>' +
      '</div>' +
      '<span class="dx-role">' + E(u.status || 'MEMBER') + '</span>' +
    '</div>'
    h += '<div class="dx-pgrid">' +
      box('wallet', 'Money', u.money) +
      box('building-columns', 'Bank', u.bank) +
      box('ticket', 'Limit', String(u.limit)) +
      box('trophy', 'Rank', u.rank ? '#' + u.rank + '/' + u.rankTotal : '-') +
    '</div>'
    h += '<div class="dx-pcard">' +
      row('sliders', 'Mode Bot', D.info.mode) +
      row('terminal', 'Prefix', P) +
      row('user-group', 'Total User', String(D.info.users)) +
      row('puzzle-piece', 'Total Modul', String(D.info.total)) +
      row('palette', 'Gaya Menu', dark ? 'Crimson Obsidian' : 'Crimson White') +
    '</div>'
    return h
  }

  var NAVS = [
    ['home', 'compass', 'Utama'],
    ['cats', 'layer-group', 'Kategori'],
    ['all', 'book', 'Semua'],
    ['profile', 'id-card', 'Profil']
  ]

  function renderNav() {
    var cur = view === 'cat' ? (activeSub ? 'home' : 'cats') : view
    $('dx-nav').innerHTML = NAVS.map(function (t) {
      return '<button class="dx-nb' + (t[0] === cur && !q.trim() ? ' on' : '') + '" data-view="' + t[0] + '">' + I(t[1]) + '<span>' + t[2] + '</span></button>'
    }).join('')
  }

  function render() {
    var res = q.trim() ? searchAll() : null
    var h = ''
    if (res) {
      h = res.length
        ? '<div class="dx-sec-hd"><span>' + I('magnifying-glass') + ' HASIL PENCARIAN</span><em>' + res.length + ' COCOK</em></div>' + cmdList(res)
        : '<div class="dx-empty">' + I('face-frown') + 'Fitur "' + E(q) + '" tidak ditemukan</div>'
    } else if (view === 'cat') h = renderCatDetail()
    else if (view === 'cats') h = renderCats()
    else if (view === 'all') h = renderAll()
    else if (view === 'profile') h = renderProfile()
    else h = renderHome()

    $('dx-body').innerHTML = h
    $('dx-clr').style.display = q ? 'flex' : 'none'
    renderNav()
    tick()
  }

  function tick() {
    var u = $('dx-up'), c = $('dx-clk')
    if (u) u.textContent = fmtUp(D.info.uptime + (Date.now() - t0) / 1000)
    if (c) c.textContent = wibClock()
  }

  function go(v, c, s) {
    view = v
    activeCat = c || null
    activeSub = s || null
    q = ''
    $('dx-sr').value = ''
    pg = 0
    render()
  }

  $('dx-body').addEventListener('click', function (e) {
    var n = e.target.closest ? e.target.closest('[data-pg],[data-c],[data-cat],[data-sub],[data-view],[data-back]') : null
    if (!n) return
    if (n.hasAttribute('data-back')) {
      if (activeSub) return go('home')
      return go('cats')
    }
    if (n.hasAttribute('data-pg')) {
      if (n.disabled) return
      var v = n.getAttribute('data-pg')
      pg = v === 'first' ? 0 : v === 'last' ? lastN - 1 : pg + Number(v)
      return render()
    }
    if (n.hasAttribute('data-c')) return act(P + n.getAttribute('data-c'))
    if (n.hasAttribute('data-sub')) return go('cat', null, n.getAttribute('data-sub'))
    if (n.hasAttribute('data-cat')) return go('cat', n.getAttribute('data-cat'), null)
    if (n.hasAttribute('data-view')) return go(n.getAttribute('data-view'))
  })

  $('dx-nav').addEventListener('click', function (e) {
    var n = e.target.closest ? e.target.closest('[data-view]') : null
    if (n) go(n.getAttribute('data-view'))
  })

  $('dx-sr').addEventListener('input', function () { q = this.value; pg = 0; render() })
  $('dx-clr').addEventListener('click', function () { q = ''; $('dx-sr').value = ''; pg = 0; render() })
  $('dx-mode').addEventListener('click', function () {
    dark = !dark
    var root = $('dx-root')
    if (root) root.className = dark ? 'dx-card dx-dark' : 'dx-card'
    this.innerHTML = I(dark ? 'sun' : 'moon')
    if (view === 'profile') render()
  })

  setInterval(tick, 1000)
  render()
})()
