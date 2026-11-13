/*
 * Apple Like – App-Liste
 * ----------------------
 * Reihenfolge = Reihenfolge auf der Startseite. Die ersten GH_DOCK Apps stehen im Dock
 * (helle Leiste), alle weiteren im Raster darunter (gleich viele Spalten wie das Dock).
 *
 * Felder:
 *   name   Anzeigename (großer Titel über dem Dock, Name unter der Kachel im Raster)
 *   tint   Farbe des Glühens hinter dem Titel (R,G,B)
 *   bg     Hintergrund der Kachel (CSS). Wird bei TV-Symbolen durch die Randfarbe des Symbols ersetzt,
 *          wenn der Fernseher das Auslesen erlaubt.
 *   logo   eigenes Logo aus icons/ (hat Vorrang vor dem Symbol des Fernsehers)
 *   logoH  Höhe des Logos in Prozent der Kachelhöhe (Standard 62)
 *   white  true = eigenes Logo weiß einfärben (für farbige Kacheln)
 *   label  Schriftzug neben dem Logo ({ text, color })
 *   word   Ersatz-Schriftzug, falls weder eigenes Logo noch TV-Symbol geladen werden kann
 *          ({ text, color, weight, spacing, font })
 *   ids    bekannte App-IDs (werden zuerst probiert; können je nach TV abweichen)
 *   match  Suchmuster für den App-Namen auf dem Fernseher (falls keine ID passt)
 *   avoid  Namen, die NICHT gemeint sind (z. B. "YouTube Kids")
 *
 * Wenn eine App auf deinem TV nicht gefunden wird: blaue Taste drücken
 * (Diagnose), dort steht die echte ID. Diese hier bei "ids" ganz vorne eintragen.
 */
var GH_DOCK = 4;

var GH_APPS = [
  { key: 'tizenbrew', name: 'TizenBrew', tint: '20,184,166',
    bg: 'linear-gradient(160deg, #f6f6f4 0%, #e9ece9 100%)', logo: 'icons/tizenbrew.png', logoH: 70,
    label: { text: 'TizenBrew', color: '#3b2a4a' },
    word: { text: 'TizenBrew', color: '#3b2a4a' },
    ids: [], match: [/tizen\s*brew/i], avoid: [/installer/i] },

  { key: 'twitch', name: 'Twitch', tint: '145,70,255',
    bg: '#9146ff',
    word: { text: 'twitch', color: '#fff', weight: 800, spacing: '-0.03em' },
    ids: [], match: [/^twitch$/i, /twitch/i], avoid: [] },

  { key: 'hotiptv', name: 'HotIPTV', tint: '249,115,22',
    bg: 'linear-gradient(160deg, #ff8a1f 0%, #f04e14 100%)',
    word: { text: 'HotIPTV', color: '#fff', weight: 700 },
    ids: [], match: [/hot\s*iptv/i], avoid: [] },

  { key: 'joyn', name: 'Joyn', tint: '236,72,153',
    bg: 'linear-gradient(135deg, #1b1b1f 0%, #26232e 100%)',
    word: { text: 'joyn', color: '#fff', weight: 700, spacing: '-0.02em' },
    ids: [], match: [/^joyn/i], avoid: [] },

  { key: 'disney', name: 'Disney+', tint: '0,99,229',
    bg: 'linear-gradient(135deg, #0a1a4a 0%, #0f3f8c 55%, #0f7fa8 100%)', logo: 'icons/disney.png', logoH: 66, white: true,
    word: { text: 'Disney+', color: '#fff', weight: 600 },
    ids: ['MCmYXNxgcu.DisneyPlus'], match: [/disney/i], avoid: [] },

  { key: 'rtl', name: 'RTL+', tint: '239,68,68',
    bg: 'linear-gradient(135deg, #111114 0%, #1d1d22 100%)',
    word: { text: 'RTL+', color: '#fff', weight: 800, spacing: '-0.02em' },
    ids: [], match: [/^rtl\s*(\+|plus)/i, /rtl/i], avoid: [] },

  { key: 'prime', name: 'Prime Video', tint: '0,168,225',
    bg: 'linear-gradient(160deg, #1f8bff 0%, #0a6cf0 100%)', logo: 'icons/prime.png', logoH: 74, white: true,
    word: { text: 'prime video', color: '#fff', weight: 600 },
    ids: ['org.tizen.primevideo'], match: [/prime\s*video/i, /amazon/i], avoid: [] },

  { key: 'netflix', name: 'Netflix', tint: '229,9,20',
    bg: '#f7f7f7',
    word: { text: 'NETFLIX', color: '#e50914', weight: 800, spacing: '0.02em', font: 'condensed' },
    ids: ['org.tizen.netflix-app'], match: [/^netflix$/i, /netflix/i], avoid: [] },

  { key: 'tvplus', name: 'Samsung TV Plus', tint: '59,130,246',
    bg: '#f4f4f4', logo: 'icons/tvplus.png', logoH: 44,
    label: { text: 'TV Plus', color: '#1d1d1f' },
    word: { text: 'TV Plus', color: '#1d1d1f', weight: 600 },
    ids: [], match: [/tv\s*plus/i], avoid: [] },

  { key: 'youtube', name: 'YouTube', tint: '255,0,0',
    bg: '#f4f4f4', logo: 'icons/youtube.png', logoH: 34,
    label: { text: 'YouTube', color: '#212121' },
    word: { text: 'YouTube', color: '#212121', weight: 700 },
    ids: ['9Ur5IzDKqV.TizenYouTube'], match: [/^youtube$/i, /youtube/i], avoid: [/kids/i, /music/i, /\btv\b/i, /tizentube/i] }
];
