// Hintergrund-Takt für Apple Like. Läuft als Worker: Timer einer verdeckten Seite bremst der TV auf 1x pro Sekunde
// (Chromium nach ~5 min sogar auf 1x pro Minute) – Worker-Timer und ihre Nachrichten werden nicht gebremst.
var id = null;
function start(ms) { clearInterval(id); id = setInterval(function () { postMessage(1); }, ms > 0 ? ms : 200); }
onmessage = function (e) { if (e.data === 'stop') { clearInterval(id); id = null; } else start(+e.data); };
start(200);
