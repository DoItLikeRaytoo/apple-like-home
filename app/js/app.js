/*
 * Apple Like 1.0 – Oberfläche, Fernbedienung, Uhr, App-Start
 *
 * Aufbau (wie die Clean-Your-TV-Startseite):
 *   oben links  Begrüßung, Uhr, Datum
 *   oben rechts Eingänge · WLAN · Einstellungen
 *   Mitte       Name der fokussierten Dock-App groß, mit Farbglühen
 *   unten       Dock (erste GH_DOCK Apps) in einer hellen Leiste, darunter das Raster mit den übrigen Apps
 *
 * Fernbedienung:
 *   ◀ ▶ ▲ ▼   bewegen (▲ ▼ immer genau eine Reihe; ▲ aus dem Dock = obere Leiste)
 *   OK        öffnen
 *   Zurück    schließt Menü/Diagnose, sonst zurück ins Dock (der Launcher selbst bleibt offen)
 *   Blau      Diagnose · Grün Home-Test-Aufzeichnung · Rot Aufzeichnung löschen
 * Im Browser: Pfeiltasten, Enter, Esc = Zurück, D = Diagnose, H = Home-Test
 */
(function () {
  'use strict';

  var P = GH_PLATFORM, APPS = GH_APPS, K = P.KEYS;
  var COLS = Math.max(1, Math.min(GH_DOCK, APPS.length));
  var stage = document.getElementById('stage');

  // Maße (1920×1080)
  var TILE_W = 360, TILE_H = 202, GAP = (1632 - COLS * TILE_W) / Math.max(1, COLS - 1);
  if (COLS > 4) { TILE_W = Math.floor((1632 - (COLS - 1) * 40) / COLS); TILE_H = Math.round(TILE_W * 202 / 360); GAP = 40; }
  var X0 = 144, DOCK_Y = 723, GRID_Y = 1040, PITCH = TILE_H + 98;
  var SHIFT_GRID = -302;          // Verschiebung, sobald der Fokus im Raster ist
  var HIDE_ABOVE = 250;           // was darüber geschoben wird, wird ausgeblendet (obere Leiste bleibt frei)

  var state = {
    zone: 'dock', idx: 0, pill: 0, lastTile: 0,
    resolved: [], installed: [], listError: null, keys: [], lastLaunch: '—', diag: false, iconStatus: {},
    menuOpen: false, menuIdx: 0, sources: [], srcError: null, sourceOn: null, net: {}, settingsApp: null,
    homeReturn: true, homeInfo: '—', visApi: 'noch nicht geprüft', newApps: '—'
  };

  // ---------- Hilfsfunktionen ----------
  function el(tag, cls, parent, style) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (style) e.style.cssText = style;
    if (parent) parent.appendChild(e);
    return e;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return window.localStorage.getItem(k); window.localStorage.setItem(k, v); } catch (e) { return null; } return null; }
  function rowOf(i) { return i < COLS ? -1 : Math.floor((i - COLS) / COLS); }   // -1 = Dock
  function colOf(i) { return i < COLS ? i : (i - COLS) % COLS; }
  function tileX(i) { return X0 + colOf(i) * (TILE_W + GAP); }
  function tileY(i) { var r = rowOf(i); return r < 0 ? DOCK_Y : GRID_Y + r * PITCH; }
  var ROWS = Math.ceil(Math.max(0, APPS.length - COLS) / COLS);

  var ICON = {
    input: '<svg viewBox="0 0 24 24"><path d="M7 2.5h10a1 1 0 0 1 1 1v5.2l-1.6 2.6v2.2a1 1 0 0 1-1 1h-6.8a1 1 0 0 1-1-1v-2.2L6 8.7V3.5a1 1 0 0 1 1-1zm2 2.4v2.4h1.4V4.9zm2.3 0v2.4h1.4V4.9zm2.3 0v2.4H15V4.9zM10 16h4v4.2a1.3 1.3 0 0 1-1.3 1.3h-1.4a1.3 1.3 0 0 1-1.3-1.3z"/></svg>',
    wifi: '<svg viewBox="0 0 24 24"><path d="M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z"/></svg>',
    ethernet: '<svg viewBox="0 0 24 24"><path d="M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-4v2.5h-2.5V21h-3v-2.5H8V16H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm3 3v3h1.6V7zm2.7 0v3h1.6V7zm2.7 0v3H14V7zm2.7 0v3h1.6V7z"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.47.47 0 0 0-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.47.47 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/></svg>',
    tv: '<svg viewBox="0 0 24 24"><path d="M4 5h16a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 18H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 5zm.5 2v9h15V7zM8 20h8v1.5H8z"/><path d="M8.5 2.5l3.5 2.6 3.5-2.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    pad: '<svg viewBox="0 0 24 24"><path d="M7.2 6.5h9.6c2.6 0 4.4 1.9 4.9 4.6l.9 4.9c.3 1.8-.9 3.5-2.6 3.5-1 0-1.8-.5-2.4-1.3l-1.3-1.7a1.5 1.5 0 0 0-1.2-.6H8.9a1.5 1.5 0 0 0-1.2.6l-1.3 1.7c-.6.8-1.4 1.3-2.4 1.3-1.7 0-2.9-1.7-2.6-3.5l.9-4.9c.5-2.7 2.3-4.6 4.9-4.6zM7 9.3v1.6H5.4v1.6H7v1.6h1.6v-1.6h1.6v-1.6H8.6V9.3zm8.8.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm2 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg>',
    av: '<svg viewBox="0 0 24 24"><path d="M5 3h2v4h1.5v6H7v8H5v-8H3.5V7H5zm6 0h2v8h1.5v6H13v4h-2v-4H9.5v-6H11zm6 0h2v4h1.5v6H19v8h-2v-8h-1.5V7H17z"/></svg>'
  };

  // ---------- Farbglühen (einmal vorberechnet, dann nur Deckkraft) ----------
  var glows = APPS.map(function (a) {
    var cv = el('canvas', 'abs glowc', stage), k = 0.25;
    cv.width = 1920 * k; cv.height = 1080 * k;
    var c = cv.getContext('2d'), t = a.tint;
    c.scale(k, k);
    c.save(); c.translate(560, 470); c.scale(1, 0.78);
    var g = c.createRadialGradient(0, 0, 0, 0, 0, 1150);
    g.addColorStop(0, 'rgba(' + t + ',0.46)'); g.addColorStop(0.32, 'rgba(' + t + ',0.22)');
    g.addColorStop(0.62, 'rgba(' + t + ',0.06)'); g.addColorStop(1, 'rgba(' + t + ',0)');
    c.fillStyle = g; c.fillRect(-1200, -1500, 3400, 3000);
    c.restore();
    return cv;
  });

  // ---------- Oben links ----------
  var greetEl = el('div', 'abs greet', stage);
  var clockrow = el('div', 'abs clockrow', stage);
  var timeEl = el('div', 'time', clockrow); el('div', 'sep', clockrow); var dateEl = el('div', 'date', clockrow);

  // ---------- Oben rechts ----------
  var pillBox = el('div', 'abs pills', stage);
  function pill(icon, label) {
    var p = el('div', 'pill', pillBox);
    p.innerHTML = ICON[icon] + '<span class="lbl"></span>';
    p.querySelector('.lbl').textContent = label;
    return p;
  }
  var pills = [pill('pad', 'Xbox'), pill('wifi', 'WLAN'), pill('gear', 'Einstellungen')];

  // ---------- Titel ----------
  var shelf = el('div', 'abs shelf', stage);

  // ---------- Dock + Raster ----------
  var scroller = el('div', 'abs scroller', stage);
  var band = el('div', 'abs band', scroller);
  if (COLS !== 4) { band.style.height = (TILE_H + 56) + 'px'; }
  var tiles = APPS.map(function (a, i) {
    var t = el('div', 'abs tile', scroller, 'width:' + TILE_W + 'px;height:' + TILE_H + 'px;left:' + tileX(i) + 'px;top:' + tileY(i) + 'px;background:' + a.bg);
    var name = el('div', 'abs tname', scroller, 'width:' + TILE_W + 'px;left:' + tileX(i) + 'px;top:' + (tileY(i) + TILE_H + Math.round(TILE_H * 0.05) + 16) + 'px');
    name.textContent = a.name;
    var o = { el: t, name: name, img: null, mode: '' };
    showWord(o, a);
    if (a.logo) setOwnLogo(o, a);
    return o;
  });
  var hl = el('div', 'abs hl off', scroller, 'width:' + Math.round(TILE_W * 1.1) + 'px;height:' + Math.round(TILE_H * 1.1) + 'px');

  function showWord(o, a) {
    o.el.innerHTML = '';
    var w = a.word || { text: a.name, color: '#fff' };
    var s = el('span', 'wm' + (w.font === 'condensed' ? ' condensed' : ''), o.el,
      'color:' + (w.color || '#fff') + ';font-weight:' + (w.weight || 600) + ';letter-spacing:' + (w.spacing || '-0.01em'));
    s.textContent = w.text;
    if (COLS > 4) s.style.fontSize = Math.round(TILE_H * 0.3) + 'px';
    o.mode = 'word';
  }
  function setOwnLogo(o, a) {
    var img = new Image();
    img.onload = function () {
      o.el.innerHTML = '';
      img.className = 'logo' + (a.white ? ' white' : '');
      img.style.height = Math.round(TILE_H * (a.logoH || 62) / 100) + 'px';
      img.style.maxWidth = (a.label ? 40 : 82) + '%';
      o.el.appendChild(img);
      if (a.label) { var l = el('span', 'lab', o.el, 'color:' + a.label.color); l.textContent = a.label.text; if (COLS > 4) l.style.fontSize = Math.round(TILE_H * 0.19) + 'px'; }
      o.mode = 'own';
      state.iconStatus[a.key] = 'eigenes Logo';
    };
    img.onerror = function () { state.iconStatus[a.key] = 'eigenes Logo fehlt'; };
    img.src = a.logo;
  }
  // Symbol, das der Fernseher für die App liefert: mittig auf der Kachel, Kachelfarbe = Randfarbe des Symbols
  function setTvIcon(o, a, path) {
    if (o.mode === 'own' || !path) return;
    var list = [P.iconUrl(path)];
    if (list[0] !== path) list.push(path);
    var n = 0, img = new Image();
    img.onload = function () {
      o.el.innerHTML = '';
      img.className = 'logo tv';
      o.el.appendChild(img);
      var c = edgeColor(img);
      if (c) { o.el.style.background = 'rgb(' + c + ')'; img.style.borderRadius = '0'; img.style.height = '86%'; }
      o.mode = 'tv';
      state.iconStatus[a.key] = 'TV-Symbol ' + img.naturalWidth + '×' + img.naturalHeight + (c ? ', Farbe rgb(' + c + ')' : ', Farbe nicht lesbar');
    };
    img.onerror = function () { n++; if (n < list.length) { img.src = list[n]; return; } state.iconStatus[a.key] = 'TV-Symbol nicht ladbar'; };
    img.src = list[0];
  }
  // Median der Randpixel; null, wenn der Rand durchsichtig ist oder der Fernseher das Auslesen sperrt
  function edgeColor(img) {
    try {
      var S = 32, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
      var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, S, S);
      var d = cx.getImageData(0, 0, S, S).data, r = [], g = [], b = [], total = 0;
      function px(x, y) { var p = (y * S + x) * 4; total++; if (d[p + 3] > 200) { r.push(d[p]); g.push(d[p + 1]); b.push(d[p + 2]); } }
      for (var i = 0; i < S; i++) { px(i, 0); px(i, S - 1); px(0, i); px(S - 1, i); }
      if (r.length < total * 0.6) return null;
      function med(a) { a.sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }
      return med(r) + ',' + med(g) + ',' + med(b);
    } catch (e) { return null; }
  }

  // ---------- Eingänge-Menü ----------
  var menu = el('div', 'abs menu', stage);
  var menuRows = [];
  function buildMenu() {
    menu.innerHTML = ''; menuRows = [];
    var list = state.sources, lastType = null;
    if (!list.length) {
      var n = el('div', 'mnote', menu);
      n.textContent = 'Der Fernseher hat keine Eingänge gemeldet' + (state.srcError ? ' (' + state.srcError + ')' : '') + '.';
      return;
    }
    list.forEach(function (s) {
      if (lastType && lastType !== s.type && (s.type === 'TV' || lastType === 'HDMI')) el('div', 'msep', menu);
      lastType = s.type;
      var r = el('div', 'mrow', menu);
      var label = s.type === 'TV' ? 'Live-TV' : s.type === 'HDMI' ? 'HDMI ' + s.number : s.type === 'COMP' ? 'Component' : 'AV';
      r.innerHTML = (s.type === 'TV' ? ICON.tv : s.type === 'HDMI' ? ICON.input : ICON.av) + '<span class="mlbl"></span>'
        + (s.type !== 'TV' && s.connected ? '<span class="mst"><i></i>Verbunden</span>' : '');
      r.querySelector('.mlbl').textContent = label;
      menuRows.push({ el: r, src: s, label: label });
    });
  }
  function positionMenu() {
    var p = pills[0], s = stage.getBoundingClientRect(), r = p.getBoundingClientRect(), k = s.width / 1920 || 1;
    menu.style.left = Math.round((r.left - s.left) / k) + 'px';
  }
  function openMenu() {
    P.sources(function (err, list) {
      state.srcError = err; state.sources = list || [];
      buildMenu(); positionMenu();
      state.menuOpen = true; state.menuIdx = 0;
      menu.classList.add('open');
      renderMenu();
    });
  }
  function closeMenu() { state.menuOpen = false; menu.classList.remove('open'); }
  function renderMenu() { menuRows.forEach(function (m, j) { m.el.classList.toggle('on', j === state.menuIdx); }); }
  function pickMenu() {
    var m = menuRows[state.menuIdx];
    if (!m) { closeMenu(); return; }
    closeMenu();
    P.showSource(m.src, function (err) {
      if (err) { showToast(err, 4000); return; }
      state.sourceOn = m.label;
      document.body.classList.add('source-on');
      showToast(m.label + ' · Zurück = Startseite', 2600);
    });
  }
  function leaveSource() {
    P.hideSource();
    state.sourceOn = null;
    document.body.classList.remove('source-on');
  }

  // ---------- Toast / Diagnose / Home-Test ----------
  var toast = el('div', 'abs toast', stage);
  var toastTimer = null;
  function showToast(text, ms) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, ms || 2600);
  }
  var diag = el('div', 'abs diag', stage), diagBody = el('div', 'diag-body', diag), diagScroll = 0;
  var hpanel = el('div', 'abs diag', stage), hbody = el('div', 'diag-body', hpanel), hScroll = 0, hOpen = false;
  function drawHome() { hbody.innerHTML = GH_HOMETEST.html(esc); hbody.style.transform = 'translateY(' + (-hScroll) + 'px)'; }
  function toggleHome(force) {
    hOpen = force === undefined ? !hOpen : force;
    if (hOpen && state.diag) toggleDiag(false);
    hpanel.classList.toggle('show', hOpen);
    if (hOpen) { hScroll = 0; drawHome(); }
  }
  function scrollPanel(body, cur, d) {
    var max = Math.max(0, body.offsetHeight - 1000 + 40), v = Math.max(0, Math.min(max, cur + d * 240));
    body.style.transform = 'translateY(' + (-v) + 'px)';
    return v;
  }

  // ---------- Darstellung des Fokus ----------
  var shelfFor = -1;
  function render(animate) {
    var z = state.zone, i = state.idx, r = z === 'grid' ? rowOf(i) : -1;
    var shift = z === 'grid' ? SHIFT_GRID - r * PITCH : 0;
    scroller.style.transform = shift ? 'translateY(' + shift + 'px)' : '';

    // Titel + Glühen: nur, solange der Fokus nicht im Raster ist (zeigt die zuletzt gewählte Dock-App)
    var shelfIdx = state.lastTile < COLS ? state.lastTile : 0;
    var showShelf = z !== 'grid';
    glows.forEach(function (g, j) { g.style.opacity = showShelf && j === shelfIdx ? '1' : '0'; });
    if (shelfFor !== shelfIdx) {
      shelf.textContent = APPS[shelfIdx].name;
      if (animate) { shelf.classList.remove('swap'); void shelf.offsetWidth; shelf.classList.add('swap'); }
      shelfFor = shelfIdx;
    }
    shelf.classList.toggle('hide', !showShelf);

    tiles.forEach(function (t, j) {
      var on = (z === 'dock' || z === 'grid') && j === i;
      t.el.classList.toggle('on', on);
      t.el.classList.toggle('missing', state.resolved.length > 0 && !state.resolved[j]);
      t.name.classList.toggle('on', on && z === 'grid');
      var gone = tileY(j) + shift < HIDE_ABOVE;
      t.el.classList.toggle('gone', gone);
      if (gone) t.name.classList.remove('on');
    });
    band.classList.toggle('gone', DOCK_Y - 28 + shift < HIDE_ABOVE);

    if (z === 'top') hl.classList.add('off');
    else {
      hl.classList.remove('off');
      var hx = tileX(i) - Math.round(TILE_W * 0.05), hy = tileY(i) - Math.round(TILE_H * 0.05);
      hl.style.transform = 'translate(' + hx + 'px,' + hy + 'px)';
    }
    pills.forEach(function (p, j) { p.classList.toggle('on', z === 'top' && j === state.pill); });
  }

  // ---------- Bewegen ----------
  var lastMove = 0, saveTimer = null;
  function focusTile(i, animate) {
    state.zone = i < COLS ? 'dock' : 'grid';
    state.idx = i; state.lastTile = i;
    clearTimeout(saveTimer); saveTimer = setTimeout(function () { store('gh.focus', String(i)); }, 1500);
    render(animate);
  }
  function move(dx, dy) {
    var now = Date.now();
    if (now - lastMove < 110) return;
    lastMove = now;
    var z = state.zone, i = state.idx;
    if (z === 'top') {
      if (dx) { var p = Math.max(0, Math.min(pills.length - 1, state.pill + dx)); if (p !== state.pill) { state.pill = p; render(true); } }
      else if (dy > 0) focusTile(state.lastTile < COLS ? state.lastTile : colOf(state.lastTile), true);
      return;
    }
    var r = rowOf(i), c = colOf(i);
    if (dx) {
      var start = r < 0 ? 0 : COLS + r * COLS, end = Math.min(APPS.length, r < 0 ? COLS : start + COLS) - 1;
      var n = Math.max(start, Math.min(end, i + dx));
      if (n !== i) focusTile(n, true);
      return;
    }
    if (dy < 0) {
      if (r < 0) { state.zone = 'top'; state.pill = Math.min(state.pill, pills.length - 1); render(true); return; }
      var up = r === 0 ? c : COLS + (r - 1) * COLS + c;
      focusTile(up, true);
      return;
    }
    if (dy > 0 && r + 1 < ROWS) {
      var rs = COLS + (r + 1) * COLS, re = Math.min(APPS.length, rs + COLS) - 1;
      focusTile(Math.min(rs + c, re), true);
    }
  }

  // ---------- Installierte Apps zuordnen ----------
  function resolve(installed) {
    var byId = {}, used = {};
    installed.forEach(function (a) { byId[a.id] = a; });
    return APPS.map(function (app) {
      for (var c = 0; c < app.ids.length; c++) {
        if (byId[app.ids[c]]) { used[app.ids[c]] = 1; return { app: byId[app.ids[c]], how: 'bekannte ID' }; }
      }
      for (var p = 0; p < app.match.length; p++) {
        var hits = installed.filter(function (a) {
          return a.name && app.match[p].test(a.name) && !used[a.id] && !app.avoid.some(function (rx) { return rx.test(a.name); });
        });
        hits.sort(function (x, y) { return (y.show ? 1 : 0) - (x.show ? 1 : 0); });
        if (hits.length) { used[hits[0].id] = 1; return { app: hits[0], how: 'Name' }; }
      }
      return null;
    });
  }
  // Samsung-Einstellungen: per Name gesucht (die ID ist je nach Firmware anders; Diagnose zeigt, was gefunden wurde)
  function findSettings(installed) {
    var rx = [/^einstellungen$/i, /^settings$/i, /^alle einstellungen$/i, /^all settings$/i, /einstellungen/i, /settings/i];
    for (var p = 0; p < rx.length; p++) {
      for (var j = 0; j < installed.length; j++) if (installed[j].name && rx[p].test(installed[j].name) && !/tizenbrew|glass/i.test(installed[j].name)) return installed[j];
    }
    return null;
  }

  function scanApps() {
    P.listApps(function (err, list) {
      state.listError = err;
      state.installed = list || [];
      state.resolved = resolve(state.installed);
      state.settingsApp = findSettings(state.installed);
      tiles.forEach(function (t, i) { var r = state.resolved[i]; if (r && r.app.iconPath) setTvIcon(t, APPS[i], r.app.iconPath); });
      render(false);
      if (state.diag) drawDiag();
    });
  }
  function scanNet() {
    P.network(function (n) {
      state.net = n || {};
      var p = pills[1], lbl = p.querySelector('.lbl');
      var eth = n && n.type === 'ETHERNET';
      p.querySelector('svg').outerHTML = eth ? ICON.ethernet : ICON.wifi;
      lbl.textContent = eth ? 'Ethernet' : (n && n.ssid) ? n.ssid : (n && n.type === 'NONE') ? 'Offline' : 'WLAN';
    });
  }

  // ---------- Öffnen ----------
  function openFocused() {
    if (state.zone === 'top') {
      if (state.pill === 0) { playXbox(); return; }
      var s = state.settingsApp;
      if (!s) { showToast('Einstellungen-App nicht gefunden · Diagnose mit Blau', 3200); return; }
      launchApp(s.id, 'Einstellungen');
      return;
    }
    var a = APPS[state.idx], r = state.resolved[state.idx];
    if (!r) { showToast(a.name + ' wurde auf diesem Fernseher nicht gefunden', 3200); state.lastLaunch = a.name + ': nicht gefunden'; return; }
    launchApp(r.app.id, a.name);
  }
  var ownLaunchAt = 0, lastAutoReturn = 0;
  function launchApp(id, name) {
    ownLaunchAt = Date.now();
    P.launch(id, function (err, note) {
      state.lastLaunch = name + ' (' + id + '): ' + (err ? 'FEHLER ' + err : (note || 'ok')); store('gh.note.lastLaunch', state.lastLaunch);
      if (!err) watchReturn(id, name);
      if (err) showToast('Start fehlgeschlagen: ' + err, 4500);
      else if (note) showToast(note, 2600);
    });
  }

  // ---------- Xbox: direkt auf HDMI 1 ----------
  var XBOX_HDMI = 1;
  function playXbox() {
    ownLaunchAt = Date.now();
    showToast('Xbox · HDMI ' + XBOX_HDMI, 1800);
    P.switchToHdmi(XBOX_HDMI, function (err, how) {
      state.lastLaunch = 'Xbox (HDMI ' + XBOX_HDMI + '): ' + (err ? 'FEHLER ' + err : how); store('gh.note.lastLaunch', state.lastLaunch);
      if (!err) { watchReturn(P.VIEWER, 'Xbox'); return; }
      // Notlösung: HDMI 1 im Vollbild in Apple Like zeigen (Zurück = Startseite)
      P.sources(function (e2, list) {
        var s = (list || []).filter(function (x) { return x.type === 'HDMI' && x.number === XBOX_HDMI; })[0];
        if (!s) { showToast('HDMI ' + XBOX_HDMI + ' nicht gefunden · Diagnose mit Blau', 4000); return; }
        P.showSource(s, function (e3) {
          if (e3) { showToast(e3, 4000); return; }
          state.sourceOn = 'Xbox';
          document.body.classList.add('source-on');
          showToast('Xbox · Zurück = Startseite', 2600);
        });
      });
    });
  }

  // ---------- Hintergrund-Takt ----------
  // FEHLER (gefunden im Protokoll 1.4.1: "Pause 1000 ms" jede Sekunde): Timer einer verdeckten Seite bremst der TV
  // auf 1x pro Sekunde; Chromium bremst nach ~5 min sogar auf 1x pro Minute. Ein Worker-Takt wird nicht gebremst.
  var ticker = (function () {
    var TICK = 200;
    var SRC = 'var id=null;function start(ms){clearInterval(id);id=setInterval(function(){postMessage(1)},ms>0?ms:200)}'
      + 'onmessage=function(e){if(e.data==="stop"){clearInterval(id);id=null}else start(+e.data)};start(200);';
    var subs = [], worker = null, mode = 'startet …', last = 0, gaps = [], backupTicks = 0, backupId = null;
    function fire(fromWorker) {
      var n = Date.now();
      if (!fromWorker) backupTicks++;
      if (last && subs.length) { gaps.push(n - last); if (gaps.length > 40) gaps.shift(); }
      last = n;
      subs.slice().forEach(function (f) { try { f(); } catch (e) { /* weiter */ } });
    }
    function post(m) { try { if (worker) worker.postMessage(m); } catch (e) { /* egal */ } }
    // Worker starten und prüfen, ob er wirklich tickt; sonst nächste Variante
    function tryWorker(makeUrl, label, next) {
      var w = null, ok = false, failed = false;
      function fail() { if (ok || failed) return; failed = true; try { if (w) w.terminate(); } catch (e) { /* egal */ } next(); }
      try { w = new Worker(makeUrl()); } catch (e) { fail(); return; }
      w.onmessage = function () {
        if (failed) return;
        if (!ok) { ok = true; worker = w; mode = label; if (!subs.length) post('stop'); }
        if (worker === w && subs.length) fire(true);
      };
      w.onerror = fail;
      setTimeout(fail, 2000);
    }
    tryWorker(function () { return 'js/tick.js'; }, 'Worker', function () {
      tryWorker(function () { return URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })); }, 'Worker (Blob)', function () {
        mode = 'nur Timer – kein Worker möglich (wird gebremst)';
      });
    });
    return {
      on: function (f) {
        subs.push(f);
        if (subs.length === 1) {
          last = Date.now(); post(TICK);
          // Ersatz: tickt der Worker nicht (Fehler, vom TV angehalten), springt dieser Timer ein – nie schlechter als vorher
          backupId = setInterval(function () { if (Date.now() - last > 2 * TICK) fire(false); }, TICK);
        }
        return function () {
          var had = subs.length;
          subs = subs.filter(function (x) { return x !== f; });
          if (had && !subs.length) { post('stop'); clearInterval(backupId); backupId = null; }
        };
      },
      info: function () {
        var t = mode;
        if (gaps.length) {
          var avg = Math.round(gaps.reduce(function (x, y) { return x + y; }, 0) / gaps.length);
          t += ' · Ø ' + avg + ' ms, max ' + Math.max.apply(null, gaps) + ' ms';
        }
        if (backupTicks) t += ' · Ersatz-Timer ' + backupTicks + '×';
        return t;
      }
    };
  })();

  // ---------- Home-Taste: zurück zu Apple Like ----------
  // Samsung gibt die Home-Taste an keine App weiter. Apple Like läuft deshalb im Hintergrund weiter und holt sich
  // nach vorne, sobald es ohne eigenes Zutun verdeckt wird und keine neue App aufgegangen ist (= Home gedrückt).
  // Notausgang: Home innerhalb von 4 s nach der Rückkehr nochmal drücken -> Samsung-Startseite bleibt.
  // Gelbe Taste schaltet die Funktion ein/aus.
  var HOME_LIKE = /home|launcher|eden|smarthub/i;   // Lautstärke, Menüs, Tastatur usw. lösen NICHT aus
  var runningBefore = null;
  // Am S95F beobachtet: beim Home-Drücken startet kurz Samsungs Gaming-Hub-Dienst (Samsung-Startseite lädt ihre Reihen)
  var HOME_SIGNAL = /^com\.samsung\.tv\.ghservice$|^GHI3a0zMSx\./;
  function snapshotRunning() { P.runningApps(function (ids) { if (ids) runningBefore = ids; }); }
  function note(key, text) { state[key] = text; store('gh.note.' + key, text); }
  function comeBack(why) {
    lastAutoReturn = Date.now();
    ownLaunchAt = 0;
    store('gh.returnAt', String(lastAutoReturn));
    note('homeInfo', why + ' → zurück (' + stamp() + ')');
    logEvent('zurückholen: ' + why);
    P.bringSelfToFront();
  }
  function onHidden() {
    if (!state.homeReturn || !P.hasTizen) return;
    var now = Date.now();
    if (now - ownLaunchAt < 15000 || watchTimer) return;           // wir haben selbst etwas geöffnet
    if (now - lastAutoReturn < 4000) { state.homeInfo = 'Home doppelt → Samsung-Startseite bleibt'; return; }
    var before = runningBefore, decided = false, t0 = now;
    function check(final) {
      if (decided) return;
      if (!document.hidden) { decided = true; return; }
      P.runningApps(function (ids) {
        if (decided) return;
        var self = P.selfId();
        var fresh = (ids || []).filter(function (id) { return id !== self && (!before || before.indexOf(id) < 0) && !HOME_LIKE.test(id) && !HOME_SIGNAL.test(id) && !/volume|toast|notification|ime|keyboard/i.test(id); });
        state.newApps = fresh.length ? fresh.join(', ') : 'keine';
        if (fresh.length) { decided = true; state.homeInfo = 'andere App geöffnet (' + fresh[0] + ') → warte, bis sie zu ist'; logEvent('andere App: ' + fresh[0]); watchReturn(fresh[0], fresh[0]); return; }
        if (final) { decided = true; logEvent('Home in Apple Like (' + (Date.now() - t0) + ' ms)'); comeBack('Home erkannt (keine neue App)'); }
      });
    }
    check(false);
    var off = ticker.on(function () { if (Date.now() - t0 >= 300) { off(); check(true); } });
    setTimeout(function () { off(); check(true); }, 1200);   // Rückfall, falls kein Takt kommt
  }

  // ---------- Home über App-Ereignisse (Tizen: addAppStatusChangeListener) ----------
  // Der TV meldet, wenn eine App inaktiv wird. Wird die beobachtete App inaktiv und kommt danach keine andere
  // (Nicht-Samsung-Start-)App nach vorne, wurde Home gedrückt -> sofort zurück.
  var events = [], lastActive = { id: '', at: 0 }, inactiveTimer = null;
  function stamp() { var d = new Date(); function z(n) { return (n < 10 ? '0' : '') + n; } return z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()) + ',' + Math.floor(d.getMilliseconds() / 100); }
  function logEvent(t) { events.unshift(stamp() + ' ' + t); if (events.length > 30) events.pop(); store('gh.note.events', events.join(' | ')); }
  state.statusApi = P.watchAppStatus(function (appId, isActive, via) {
    logEvent((isActive ? '▲ ' : '▼ ') + appId + ' (' + via + ')');
    var self = P.selfId();
    if (isActive) { lastActive = { id: appId, at: Date.now() }; return; }
    if (!state.homeReturn || !watchedApp || appId !== watchedApp || appId === self) return;
    var t0 = Date.now();
    clearTimeout(inactiveTimer);
    inactiveTimer = setTimeout(function () {
      if (!document.hidden || !watchTimer) return;
      // ist inzwischen eine echte andere App vorne? (nicht Samsungs Startseite, nicht Apple Like)
      if (lastActive.at >= t0 && lastActive.id !== self && lastActive.id !== appId && !HOME_LIKE.test(lastActive.id)) {
        state.homeInfo = 'App-Wechsel zu ' + lastActive.id; watchReturn(lastActive.id, lastActive.id); return;
      }
      stopWatch();
      note('returnInfo', 'Home in ' + watchedName + ' (Ereignis, ' + (Date.now() - t0) + ' ms)');
      comeBack('Home in ' + watchedName);
    }, 250);
  });
  var watchedApp = '', watchedName = '';

  // ---------- Rückkehr nach Apple Like ----------
  // Apple Like läuft im Hintergrund weiter und prüft über den Worker-Takt alle 0,2 s die laufenden Apps:
  // wird die gestartete App beendet oder startet der TV seinen Startseiten-Dienst (= Home gedrückt), holt sich Apple Like nach vorne.
  var watchTimer = null;   // hält die Abmelde-Funktion vom Takt (wahr = es wird beobachtet)
  function stopWatch() { if (watchTimer) watchTimer(); watchTimer = null; }
  function watchReturn(appId, name) {
    stopWatch();
    if (!P.canWatch()) { state.returnInfo = 'nicht verfügbar (kein getAppsContext)'; return; }
    var started = Date.now(), seen = false, lastBeat = 0, lastRunning = null, prevIds = null, prevOrder = null, listBusy = false;
    var lastTickAt = 0, lastFocus, bornAt = {}, lastSampleAt = 0;
    logEvent('beobachte ' + name + ' · Einzel-Meldung: ' + P.watchOneApp(appId) + ' · Takt: ' + ticker.info());
    watchedApp = appId; watchedName = name;
    state.returnInfo = 'beobachte ' + name;
    watchTimer = ticker.on(function () {
      var nowT = Date.now(), age = nowT - started;
      if (!document.hidden && age > 5000) { stopWatch(); state.returnInfo = 'beendet (Apple Like wieder sichtbar)'; return; }
      if (age > 12 * 3600 * 1000) { stopWatch(); return; }
      if (document.hidden && nowT - lastBeat > 15000) { lastBeat = nowT; logEvent('läuft im Hintergrund, ' + Math.round(age / 1000) + ' s · Takt ' + ticker.info()); }
      if (lastTickAt && nowT - lastTickAt > 3000) logEvent('Stillstand ' + (nowT - lastTickAt) + ' ms');
      lastTickAt = nowT;
      var foc = document.hasFocus ? document.hasFocus() : null;
      if (foc !== lastFocus) { if (lastFocus !== undefined) logEvent('Fokus ' + foc); lastFocus = foc; }
      if (listBusy) return;
      listBusy = true;
      P.runningApps(function (ids) {
        listBusy = false;
        if (!ids || !watchTimer) return;
        var t = Date.now();
        if (prevIds) {
          var added = ids.filter(function (x) { return prevIds.indexOf(x) < 0; });
          var gone = prevIds.filter(function (x) { return ids.indexOf(x) < 0; });
          added.forEach(function (x) { bornAt[x] = t; logEvent('+ ' + x); });
          gone.forEach(function (x) { logEvent('− ' + x + (bornAt[x] ? ' (lebte ' + (t - bornAt[x]) + ' ms)' : '')); delete bornAt[x]; });
          var homeApp = added.filter(function (x) { return HOME_LIKE.test(x) || HOME_SIGNAL.test(x); })[0];
          // Der TV startet den Dienst erst ~8–10 s NACH dem Home-Drücken. Kommt er schon < 7 s nach dem Öffnen der App,
          // kann das kein Home in dieser App sein (sondern z. B. ein Nachzügler vom Home in Apple Like) -> ignorieren.
          // (erschienen ist er irgendwann seit der vorigen Abfrage -> deren Zeit zählt, sonst verfälscht ein langsamer Takt das)
          if (homeApp && lastSampleAt - started < 7000) { logEvent(homeApp + ' schon ' + ((lastSampleAt - started) / 1000).toFixed(1) + ' s nach dem Öffnen → kein Home, ignoriert'); homeApp = null; }
          if (homeApp && document.hidden && state.homeReturn) {
            stopWatch(); note('returnInfo', 'Home in ' + name + ' (' + homeApp + ' erschien)'); comeBack('Home in ' + name); return;
          }
        } else logEvent('laufend: ' + ids.length + ' Apps');
        var order = 'Anfang: ' + ids.slice(0, 2).join(', ') + ' · Ende: ' + ids.slice(-2).join(', ') + ' · Platz ' + ids.indexOf(appId);
        if (prevOrder && order !== prevOrder && ids.length === prevIds.length && ids.every(function (x) { return prevIds.indexOf(x) >= 0; })) logEvent('Reihenfolge → ' + order);
        else if (!prevOrder) logEvent(order);
        prevOrder = order;
        prevIds = ids;
        lastSampleAt = t;
        // läuft die geöffnete App noch? (aus derselben Liste, kein zweiter Aufruf)
        var running = ids.indexOf(appId) >= 0;
        if (running !== lastRunning) { lastRunning = running; logEvent(name + (running ? ' läuft' : ' läuft NICHT mehr')); }
        if (running) { seen = true; return; }
        if ((seen || age > 20000) && watchTimer) { stopWatch(); state.returnInfo = name + ' wurde beendet → zurück zu Apple Like'; P.bringSelfToFront(); }
      });
    });
  }

  // ---------- Uhr ----------
  var WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var MO = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var clockTimer = null, timeSrc = '';
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tickClock() {
    var t = P.now();
    timeSrc = t.src;
    timeEl.textContent = t.h + ':' + pad(t.m);
    dateEl.textContent = WD[t.wd] + '  ' + t.d + '. ' + MO[t.mo];
    greetEl.textContent = t.h >= 5 && t.h < 11 ? 'Guten Morgen' : t.h >= 11 && t.h < 17 ? 'Guten Tag' : t.h >= 17 && t.h < 23 ? 'Guten Abend' : 'Gute Nacht';
    clearTimeout(clockTimer);
    clockTimer = setTimeout(tickClock, Math.max(1000, (60 - t.s) * 1000 + 50));
  }

  // ---------- Diagnose ----------
  function drawDiag() {
    var inf = P.info(), h = '<h2>Apple Like 1.5.0 – Diagnose</h2>';
    h += '<table>'
      + '<tr><td class="dim">Samsung-Plattform</td><td>' + (inf.tizen ? '<span class="ok">ja</span>' : '<span class="bad">nein (Browser-Vorschau)</span>') + '</td></tr>'
      + (inf.tizen ? '<tr><td class="dim">Tizen-Version</td><td>' + esc(inf.platform) + '</td></tr><tr><td class="dim">Eigene App-ID</td><td class="mono">' + esc(inf.self) + '</td></tr>' : '')
      + '<tr><td class="dim">Zeitquelle</td><td>' + esc(timeSrc) + '</td></tr>'
      + '<tr><td class="dim">Netzwerk</td><td>' + esc((state.net.type || '?') + (state.net.ssid ? ' · ' + state.net.ssid : '')) + '</td></tr>'
      + '<tr><td class="dim">Eingänge (Xbox = HDMI ' + XBOX_HDMI + ')</td><td>' + (state.srcError ? '<span class="bad">' + esc(state.srcError) + '</span>' : state.sources.length ? esc(state.sources.map(function (s) { return s.type + s.number + (s.connected ? '✓' : ''); }).join(' ')) : '<span class="dim">noch nicht abgefragt (Xbox drücken)</span>') + ' · TV-Fenster: ' + (P.canShowSource() ? 'ja' : 'nein') + '</td></tr>'
      + '<tr><td class="dim">Einstellungen-App</td><td class="mono">' + (state.settingsApp ? esc(state.settingsApp.name + ' · ' + state.settingsApp.id) : '<span class="bad">nicht gefunden</span>') + '</td></tr>'
      + '<tr><td class="dim">Farbtasten</td><td>' + (state.keys.length ? esc(state.keys.join(', ')) : '<span class="dim">nicht registriert</span>') + '</td></tr>'
      + '<tr><td class="dim">Letzte Taste</td><td class="mono">' + esc(state.lastKey || '—') + '</td></tr>'
      + '<tr><td class="dim">Home → Apple Like</td><td>' + (state.homeReturn ? '<span class="ok">EIN</span>' : '<span class="bad">AUS</span>') + ' (Gelb schaltet) · ' + esc(state.homeInfo) + '</td></tr>'
      + '<tr><td class="dim">Seite</td><td>' + esc(state.bootInfo || '—') + '</td></tr>'
      + '<tr><td class="dim">Neue Apps beim Verdecken</td><td class="mono">' + esc(state.newApps) + '</td></tr>'
      + '<tr><td class="dim">Hintergrund-Takt</td><td>' + esc(ticker.info()) + '</td></tr>'
      + '<tr><td class="dim">App-Ereignisse</td><td>' + esc(state.statusApi || '—') + '</td></tr>'
      + '<tr><td class="dim">Protokoll (neueste oben)</td><td class="mono">' + (events.length ? events : (store('gh.note.events') || '—').split(' | ')).map(esc).join('<br>') + '</td></tr>'
      + '<tr><td class="dim">Rückkehr</td><td>' + esc(state.returnInfo || '—') + '</td></tr>'
      + '<tr><td class="dim">Letzter Start</td><td class="mono">' + esc(state.lastLaunch) + '</td></tr>'
      + '<tr><td class="dim">App-Liste</td><td>' + (state.listError ? '<span class="bad">' + esc(state.listError) + '</span>' : state.installed.length + ' Einträge') + '</td></tr>'
      + '</table><h3>Zuordnung</h3><table>';
    APPS.forEach(function (a, i) {
      var r = state.resolved[i];
      h += '<tr><td>' + esc(a.name) + (i < COLS ? ' <span class="dim">(Dock)</span>' : '') + '</td><td>' + (r ? '<span class="ok">✓</span> <span class="mono">' + esc(r.app.id) + '</span> <span class="dim">(' + esc(r.how) + ', ' + esc(state.iconStatus[a.key] || (r.app.iconPath ? 'Symbol lädt' : 'kein Symbol')) + ')</span>' : '<span class="bad">nicht gefunden</span>') + '</td></tr>';
    });
    h += '</table><h3>Installierte Apps (sichtbare zuerst)</h3><table>';
    state.installed.slice().sort(function (x, y) { return (y.show ? 1 : 0) - (x.show ? 1 : 0) || String(x.name).localeCompare(String(y.name)); })
      .forEach(function (a) { h += '<tr><td' + (a.show ? '' : ' class="dim"') + '>' + esc(a.name) + '</td><td class="mono' + (a.show ? '' : ' dim') + '">' + esc(a.id) + '</td></tr>'; });
    h += '</table><p class="dim">▲▼ blättern · Zurück oder Blau schließt</p>';
    diagBody.innerHTML = h;
    diagBody.style.transform = 'translateY(' + (-diagScroll) + 'px)';
  }
  function toggleDiag(force) {
    state.diag = force === undefined ? !state.diag : force;
    diag.classList.toggle('show', state.diag);
    if (state.diag) { diagScroll = 0; drawDiag(); }
  }

  // ---------- Tasten ----------
  function isBack(e) {
    var k = e.keyCode, n = e.key || e.keyIdentifier || '';
    return k === K.BACK || k === 27 || k === 8 || k === 461 || /^(XF86Back|GoBack|BrowserBack|Back|Escape|Esc|Backspace|XF86Exit)$/i.test(n);
  }
  function onBack() {
    if (state.sourceOn) { leaveSource(); return; }
    if (state.diag) { toggleDiag(false); return; }
    if (hOpen) { toggleHome(false); return; }
    if (state.menuOpen) { closeMenu(); return; }
    if (state.zone !== 'dock') focusTile(state.lastTile < COLS ? state.lastTile : colOf(state.lastTile), true);
  }
  function onKey(e) {
    var k = e.keyCode;
    state.lastKey = k + ' / ' + (e.key || e.keyIdentifier || '?') + (e.code ? ' / ' + e.code : '');
    if (isBack(e)) { e.preventDefault(); e.stopPropagation(); onBack(); return; }
    if (state.sourceOn) return;   // im Eingang nur Zurück
    if (state.diag && (k === K.UP || k === K.DOWN)) { diagScroll = scrollPanel(diagBody, diagScroll, k === K.UP ? -1 : 1); e.preventDefault(); return; }
    if (hOpen && (k === K.UP || k === K.DOWN)) { hScroll = scrollPanel(hbody, hScroll, k === K.UP ? -1 : 1); e.preventDefault(); return; }
    if (state.menuOpen) {
      if (k === K.UP || k === K.DOWN) { state.menuIdx = Math.max(0, Math.min(menuRows.length - 1, state.menuIdx + (k === K.UP ? -1 : 1))); renderMenu(); }
      else if (k === K.ENTER) { if (!e.repeat) pickMenu(); }
      else if (k === K.LEFT || k === K.RIGHT) closeMenu();
      e.preventDefault();
      return;
    }
    if (k === K.LEFT) move(-1, 0);
    else if (k === K.RIGHT) move(1, 0);
    else if (k === K.UP) move(0, -1);
    else if (k === K.DOWN) move(0, 1);
    else if (k === K.ENTER) { if (!e.repeat) openFocused(); }
    else if (k === K.BLUE || k === 68) { if (hOpen) toggleHome(false); toggleDiag(); }
    else if (k === K.GREEN || k === 72) toggleHome();
    else if (k === K.YELLOW || k === 89) {
      state.homeReturn = !state.homeReturn; store('gh.homeReturn', state.homeReturn ? 'on' : 'off');
      showToast('Home-Taste → Apple Like: ' + (state.homeReturn ? 'EIN' : 'AUS'), 2200);
    }
    else if (k === K.RED || k === 67) { GH_HOMETEST.clear(); if (hOpen) drawHome(); showToast('Home-Test: Aufzeichnung gelöscht', 1800); }
    else return;
    e.preventDefault();
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('tizenhwkey', function (e) {
    state.lastKey = 'tizenhwkey / ' + (e.keyName || '?');
    if (e.keyName === 'back') { if (e.preventDefault) e.preventDefault(); }
  }, true);
  // Sicherheitsnetz: ohne Verlauf beendet die Laufzeitumgebung die App bei "Zurück"
  try {
    history.replaceState({ gh: 'base' }, '');
    history.pushState({ gh: 'guard' }, '');
    window.addEventListener('popstate', function () { history.pushState({ gh: 'guard' }, ''); });
  } catch (err) { /* nicht verfügbar */ }

  document.addEventListener('visibilitychange', function () {
    logEvent(document.hidden ? 'Apple Like verdeckt' : 'Apple Like sichtbar');
    if (!document.hidden) {
      if (Date.now() - ownLaunchAt > 1500) { if (watchTimer) { stopWatch(); state.returnInfo = 'beendet (Apple Like wieder sichtbar)'; } ownLaunchAt = 0; }
      tickClock(); scanApps(); scanNet(); setTimeout(snapshotRunning, 300);
    }
    else onHidden();
  });
  setInterval(function () { if (!document.hidden) snapshotRunning(); }, 15000);

  // Vorschau ohne Fernbedienung (Handy/PC): antippen = auswählen, nochmal antippen = öffnen
  if (!P.hasTizen) {
    tiles.forEach(function (t, i) {
      t.el.addEventListener('click', function () {
        if (state.menuOpen) { closeMenu(); return; }
        if ((state.zone === 'dock' || state.zone === 'grid') && state.idx === i) openFocused(); else focusTile(i, true);
      });
    });
    pills.forEach(function (p, j) {
      p.addEventListener('click', function (e) {
        e.stopPropagation();
        if (state.menuOpen) { closeMenu(); if (j === 0) return; }
        if (state.zone === 'top' && state.pill === j) openFocused(); else { state.zone = 'top'; state.pill = j; render(true); }
      });
    });
    menu.addEventListener('click', function (e) {
      e.stopPropagation();
      for (var j = 0; j < menuRows.length; j++) if (menuRows[j].el.contains(e.target)) { state.menuIdx = j; renderMenu(); pickMenu(); return; }
    });
    stage.addEventListener('click', function (e) {
      if (e.target === stage || e.target.tagName === 'CANVAS' || e.target === scroller) { if (state.menuOpen) closeMenu(); else onBack(); }
    });
  }

  // ---------- Bildschirmgröße (am TV 1920×1080, im Browser verkleinert) ----------
  function fit() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    if (Math.abs(s - 1) < 0.01) { stage.style.transform = ''; return; }
    var x = Math.round((window.innerWidth - 1920 * s) / 2), y = Math.round((window.innerHeight - 1080 * s) / 2);
    stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);

  // ---------- Start ----------
  var saved = parseInt(store('gh.focus'), 10);
  if (!(saved >= 0 && saved < APPS.length)) saved = 0;
  state.keys = P.registerKeys();
  state.homeReturn = store('gh.homeReturn') !== 'off';
  lastAutoReturn = parseInt(store('gh.returnAt'), 10) || 0;
  ['homeInfo', 'returnInfo', 'lastLaunch'].forEach(function (k) { var v = store('gh.note.' + k); if (v) state[k] = v + ' (gespeichert)'; });
  state.bootInfo = 'Seite geladen ' + new Date().toLocaleTimeString() + (store('gh.returnAt') && Date.now() - parseInt(store('gh.returnAt'), 10) < 30000 ? ' – direkt nach einer Rückkehr NEU geladen' : '');
  setTimeout(snapshotRunning, 2000);
  fit();
  tickClock();
  focusTile(saved, false);
  scanApps();
  scanNet();
  requestAnimationFrame(function () { requestAnimationFrame(function () { stage.classList.add('ready'); }); });

  GH_HOMETEST.start(function (id) {
    for (var i = 0; i < state.installed.length; i++) if (state.installed[i].id === id) return state.installed[i].name;
    return id;
  });
  window.GH_DEBUG = { state: state, move: move, open: openFocused, diag: toggleDiag, home: toggleHome, menu: openMenu,
    ticker: ticker, events: function () { return events.slice(); } };
})();
