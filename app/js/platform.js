/*
 * Apple Like – Plattform-Schicht
 * Kapselt alles, was nur auf dem Samsung-Fernseher existiert (tizen.*).
 * Im normalen Browser (Vorschau am Mac) wird eine Attrappe verwendet,
 * damit sich Oberfläche und Tastensteuerung trotzdem testen lassen.
 */
var GH_PLATFORM = (function () {
  var hasTizen = typeof window.tizen !== 'undefined' && !!window.tizen && !!window.tizen.application;

  var KEYS = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13, BACK: 10009, RED: 403, GREEN: 404, YELLOW: 405, BLUE: 406 };

  function registerKeys() {
    if (!hasTizen || !window.tizen.tvinputdevice) return [];
    var ok = [];
    ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue'].forEach(function (k) {
      try { window.tizen.tvinputdevice.registerKey(k); ok.push(k); } catch (e) { /* Taste nicht verfügbar */ }
    });
    return ok;
  }

  // Liste der installierten Apps: [{ id, name, iconPath, show }]
  function listApps(done) {
    if (!hasTizen) {
      setTimeout(function () {
        done(null, [
          { id: 'demo.TizenBrew', name: 'TizenBrew', iconPath: '', show: true },
          { id: 'demo.Twitch', name: 'Twitch', iconPath: '', show: true },
          { id: 'demo.Joyn', name: 'Joyn', iconPath: '', show: true },
          { id: 'MCmYXNxgcu.DisneyPlus', name: 'Disney+', iconPath: '', show: true },
          { id: 'demo.RTL', name: 'RTL+', iconPath: '', show: true },
          { id: 'org.tizen.primevideo', name: 'Prime Video', iconPath: '', show: true },
          { id: 'org.tizen.netflix-app', name: 'Netflix', iconPath: '', show: true },
          { id: 'demo.TVPlus', name: 'Samsung TV Plus', iconPath: '', show: true },
          { id: '9Ur5IzDKqV.TizenYouTube', name: 'YouTube', iconPath: '', show: true },
          { id: 'demo.settings', name: 'Einstellungen', iconPath: '', show: false }
          // HotIPTV fehlt absichtlich: so sieht man in der Vorschau, wie eine fehlende App aussieht
        ]);
      }, 50);
      return;
    }
    try {
      window.tizen.application.getAppsInfo(function (list) {
        done(null, list.map(function (a) {
          return { id: a.id, name: a.name, iconPath: a.iconPath, show: a.show };
        }));
      }, function (err) { done(err && (err.name + ': ' + err.message) || 'Fehler', []); });
    } catch (e) { done(String(e), []); }
  }

  function launch(id, done) {
    if (!hasTizen) { setTimeout(function () { done(null, 'Vorschau: würde ' + id + ' starten'); }, 300); return; }
    try {
      window.tizen.application.launch(id,
        function () { done(null); },
        function (err) { done((err && (err.name + ': ' + err.message)) || 'Start fehlgeschlagen'); });
    } catch (e) { done(String(e)); }
  }

  // Aktuelle Zeit des Fernsehers (berücksichtigt die am TV eingestellte Zeitzone)
  function now() {
    if (hasTizen && window.tizen.time) {
      try {
        var t = window.tizen.time.getCurrentDateTime();
        return { h: t.getHours(), m: t.getMinutes(), s: t.getSeconds(), wd: t.getDay(), d: t.getDate(), mo: t.getMonth(), src: 'tizen.time' };
      } catch (e) { /* weiter mit JavaScript-Zeit */ }
    }
    var n = new Date();
    return { h: n.getHours(), m: n.getMinutes(), s: n.getSeconds(), wd: n.getDay(), d: n.getDate(), mo: n.getMonth(), src: 'Date' };
  }

  function info() {
    var out = { tizen: hasTizen, ua: navigator.userAgent };
    if (hasTizen) {
      try { out.self = window.tizen.application.getCurrentApplication().appInfo.id; } catch (e) { out.self = '?'; }
      try { out.platform = window.tizen.systeminfo.getCapability('http://tizen.org/feature/platform.version'); } catch (e) { out.platform = '?'; }
    }
    return out;
  }

  function iconUrl(path) {
    if (!path) return '';
    if (/^(file|https?|data):/i.test(path)) return path;
    if (path.charAt(0) === '/') return 'file://' + path;
    return path;
  }

  function canWatch() { return hasTizen && typeof window.tizen.application.getAppsContext === 'function'; }
  function isRunning(appId, cb) {
    try {
      window.tizen.application.getAppsContext(function (ctx) {
        cb(ctx.some(function (c) { return c.appId === appId; }));
      }, function () { cb(true); });   // im Zweifel: läuft noch -> nichts tun
    } catch (e) { cb(true); }
  }
  // Nach vorne holen, ohne die Seite neu zu laden (config.xml: app-control mit reload="disable")
  function bringSelfToFront() {
    try {
      var self = window.tizen.application.getCurrentApplication().appInfo.id;
      var ctl = new window.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default');
      window.tizen.application.launchAppControl(ctl, self, function () {}, function () {
        window.tizen.application.launch(self, function () {}, function () {});
      });
    } catch (e) {
      try { window.tizen.application.launch(window.tizen.application.getCurrentApplication().appInfo.id); } catch (e2) { /* nicht möglich */ }
    }
  }

  // ---------- Netzwerk (für die Wi-Fi-Pille) ----------
  // Ergebnis: { type: 'WIFI'|'ETHERNET'|'NONE'|..., ssid: '...' } – Felder fehlen, wenn der TV sie nicht liefert
  function network(done) {
    if (!hasTizen || !window.tizen.systeminfo) { setTimeout(function () { done({ type: 'WIFI', ssid: 'FRITZ!Box 7590' }); }, 30); return; }
    var out = {};
    function get(prop, cb) {
      try { window.tizen.systeminfo.getPropertyValue(prop, function (v) { cb(v); }, function () { cb(null); }); }
      catch (e) { cb(null); }
    }
    get('NETWORK', function (n) {
      out.type = n && n.networkType || '';
      if (out.type !== 'WIFI') { done(out); return; }
      get('WIFI_NETWORK', function (w) { if (w && w.ssid) out.ssid = w.ssid; done(out); });
    });
  }

  // ---------- Eingänge (HDMI, TV) ----------
  // Liste: [{ type: 'HDMI', number: 1, connected: true, src: <Objekt vom TV> }]
  function sources(done) {
    if (!hasTizen || !window.tizen.systeminfo) {
      setTimeout(function () {
        done(null, [
          { type: 'HDMI', number: 1, connected: false }, { type: 'HDMI', number: 2, connected: true },
          { type: 'HDMI', number: 3, connected: false }, { type: 'HDMI', number: 4, connected: true },
          { type: 'TV', number: 1, connected: true }
        ]);
      }, 30);
      return;
    }
    try {
      window.tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (v) {
        var list = [];
        (v.connected || []).forEach(function (s) { list.push({ type: s.type, number: s.number, connected: true, src: s }); });
        (v.disconnected || []).forEach(function (s) { list.push({ type: s.type, number: s.number, connected: false, src: s }); });
        list = list.filter(function (s) { return s.type === 'HDMI' || s.type === 'TV' || s.type === 'AV' || s.type === 'COMP'; });
        list.sort(function (a, b) {
          var o = { HDMI: 0, AV: 1, COMP: 2, TV: 3 };
          return (o[a.type] - o[b.type]) || (a.number - b.number);
        });
        done(null, list);
      }, function (err) { done((err && (err.name + ': ' + err.message)) || 'Fehler', []); });
    } catch (e) { done(String(e && (e.name + ': ' + e.message) || e), []); }
  }

  function canShowSource() { return hasTizen && !!window.tizen.tvwindow; }
  // Eingang im Vollbild IN Apple Like zeigen (TV-Fenster unter der Web-Oberfläche)
  function showSource(s, done) {
    if (!canShowSource()) { done('Vorschau: würde ' + s.type + ' ' + s.number + ' zeigen'); return; }
    try {
      window.tizen.tvwindow.setSource(s.src, function () {
        window.tizen.tvwindow.show(function () { done(null); },
          function (err) { done('Anzeigen: ' + (err && (err.name + ': ' + err.message))); },
          ['0px', '0px', '1920px', '1080px'], 'MAIN');
      }, function (err) { done('Umschalten: ' + (err && (err.name + ': ' + err.message))); }, 'MAIN');
    } catch (e) { done(String(e && (e.name + ': ' + e.message) || e)); }
  }
  function hideSource() {
    if (!canShowSource()) return;
    try { window.tizen.tvwindow.hide(function () {}, function () {}, 'MAIN'); } catch (e) { /* egal */ }
  }

  // ---------- Direkt auf einen HDMI-Eingang umschalten (wie die Source-Taste) ----------
  // 1. Quelle des Hauptbilds setzen (tvwindow), 2. Samsungs TV-Viewer öffnen, damit der TV das Bild selbst zeigt
  //    (dann gelten Spielmodus, VRR usw. wie gewohnt). Auf Tizen 9 schaltet der Viewer mit diesen Zusatzdaten
  //    auf HDMI 1 (laut Erfahrungsbericht zu Tizen 9, Firmware 2220; am S95F noch zu prüfen).
  //    Ergebnis: done(fehler, wieGemacht)
  var VIEWER = 'org.tizen.tv-viewer';
  function switchToHdmi(number, done) {
    if (!hasTizen) { setTimeout(function () { done(null, 'Vorschau: würde auf HDMI ' + number + ' umschalten'); }, 200); return; }
    var steps = [];
    function launchViewer() {
      try {
        var D = window.tizen.ApplicationControlData, code = String(12 + number); // HDMI 1 = 13
        var ctl = new window.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default', null, null, null,
          [new D('change_source', [code]), new D('sourceType', [code]), new D('mbrIndex', ['-2'])]);
        window.tizen.application.launchAppControl(ctl, VIEWER, function () {
          steps.push('Viewer mit HDMI-Daten'); done(null, steps.join(' · '));
        }, function (err) {
          steps.push('Viewer-Daten abgelehnt (' + (err && err.name) + ')');
          plainViewer();
        });
      } catch (e) { steps.push('AppControl nicht möglich'); plainViewer(); }
    }
    function plainViewer() {
      try {
        window.tizen.application.launch(VIEWER, function () { steps.push('Viewer geöffnet'); done(null, steps.join(' · ')); },
          function (err) { steps.push('Viewer fehlt (' + (err && err.name) + ')'); done(steps.join(' · ')); });
      } catch (e) { steps.push('Viewer nicht startbar'); done(steps.join(' · ')); }
    }
    sources(function (err, list) {
      var s = (list || []).filter(function (x) { return x.type === 'HDMI' && x.number === number; })[0];
      if (!s || !canShowSource()) { steps.push(s ? 'kein TV-Fenster' : 'HDMI ' + number + ' nicht gemeldet'); launchViewer(); return; }
      try {
        window.tizen.tvwindow.setSource(s.src, function () { steps.push('Quelle gesetzt'); launchViewer(); },
          function (e2) { steps.push('Quelle nicht gesetzt (' + (e2 && e2.name) + ')'); launchViewer(); }, 'MAIN');
      } catch (e) { steps.push('setSource Fehler'); launchViewer(); }
    });
  }

  // ---------- Ist eine App gerade sichtbar? (lokaler Dienst des Fernsehers, Port 8001) ----------
  // cb(true | false | null) – null, wenn der TV die Frage nicht beantwortet
  function appVisible(appId, cb) {
    if (!hasTizen || !window.fetch) { cb(null); return; }
    var finished = false, t = setTimeout(function () { if (!finished) { finished = true; cb(null); } }, 1500);
    fetch('http://127.0.0.1:8001/api/v2/applications/' + encodeURIComponent(appId), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (finished) return; finished = true; clearTimeout(t); cb(j && typeof j.visible === 'boolean' ? j.visible : null); })
      .catch(function () { if (finished) return; finished = true; clearTimeout(t); cb(null); });
  }

  // Liste der laufenden Apps (IDs)
  function runningApps(cb) {
    if (!canWatch()) { cb(null); return; }
    try { window.tizen.application.getAppsContext(function (ctx) { cb(ctx.map(function (c) { return c.appId; })); }, function () { cb(null); }); }
    catch (e) { cb(null); }
  }
  // Ereignis, wenn eine App aktiv (vorne) oder inaktiv wird. Es gibt nur EINE Anmeldung beim TV;
  // alle Interessenten (Apple Like, Home-Test) hängen sich hier an. Vorher meldeten sich app.js UND hometest.js
  // getrennt an – nimmt der TV nur die letzte Anmeldung, kamen bei app.js nie Meldungen an.
  var statusSubs = [], statusInfo = null, statusOne = {};
  function dispatchStatus(appId, isActive, via) {
    statusSubs.forEach(function (f) { try { f(appId, isActive, via); } catch (e) { /* egal */ } });
  }
  function initStatus() {
    if (statusInfo !== null) return statusInfo;
    if (!hasTizen || typeof window.tizen.application.addAppStatusChangeListener !== 'function') { statusInfo = 'nicht vorhanden'; return statusInfo; }
    try {
      window.tizen.application.addAppStatusChangeListener(function (appId, isActive) { dispatchStatus(appId, isActive, 'alle'); });
      statusInfo = 'angemeldet (alle Apps)';
    } catch (e) { statusInfo = 'Fehler: ' + (e && (e.name + ' ' + e.message)); }
    return statusInfo;
  }
  function watchAppStatus(cb) { statusSubs.push(cb); return initStatus(); }
  // zusätzlich gezielt für eine App anmelden (manche Geräte melden nur so)
  function watchOneApp(appId) {
    if (!hasTizen || typeof window.tizen.application.addAppStatusChangeListener !== 'function') return 'nicht vorhanden';
    if (statusOne[appId]) return statusOne[appId];
    try {
      window.tizen.application.addAppStatusChangeListener(function (id, isActive) { dispatchStatus(id || appId, isActive, 'einzeln'); }, appId);
      statusOne[appId] = 'angemeldet';
    } catch (e) { statusOne[appId] = 'Fehler: ' + (e && e.name); }
    return statusOne[appId];
  }
  function selfId() { try { return window.tizen.application.getCurrentApplication().appInfo.id; } catch (e) { return ''; } }

  return { hasTizen: hasTizen, KEYS: KEYS, registerKeys: registerKeys, listApps: listApps, launch: launch, now: now, info: info, iconUrl: iconUrl, canWatch: canWatch, isRunning: isRunning, bringSelfToFront: bringSelfToFront,
    network: network, sources: sources, canShowSource: canShowSource, showSource: showSource, hideSource: hideSource,
    switchToHdmi: switchToHdmi, appVisible: appVisible, runningApps: runningApps, selfId: selfId, watchAppStatus: watchAppStatus, watchOneApp: watchOneApp, VIEWER: VIEWER };
})();
