/* Publiczny ranking nowej wersji gry (Google Apps Script + Arkusz Google, darmowe).
   Instrukcja wdrożenia: tools/RANKING-INSTRUKCJA.md
   POST: dodaje jeden wynik. GET: oddaje top 10 dla każdej trudności.
   Na liście każdy gracz (numer z telefonu + nick) ma jeden, najlepszy wynik; w arkuszu zostają wszystkie.
   Moderacja: wpisz cokolwiek w kolumnie "ukryj" albo usuń wiersz (wtedy na listę wraca poprzedni wynik gracza). */
var SHEET_NAME = 'wyniki';
var HEAD = ['data', 'id', 'nick', 'trudnosc', 'zamek', 'fala', 'hp', 'czas_s', 'punkty', 'ukryj', 'gracz'];
var DIFFS = ['easy', 'normal', 'hard', 'hardcore'];
var CASTLES = ['crown', 'forest', 'guild', 'order', 'citadel', 'academy', 'pirates', 'forge'];
var RULES = 2;                 // zasady punktów z punktami za złoto; wyniki ze starszej gry nie są przyjmowane
var MAX_SCORE = 1000000;       // w Hardcore punkty za złoto nie mają limitu

function sheet() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sh = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) sh.appendRow(HEAD);
  return sh;
}
function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function whole(v, min, max) {
  return typeof v === 'number' && v === Math.floor(v) && v >= min && v <= max;
}
/* te same zasady co w grze; początkowe = + - @ odpadają, żeby arkusz nie wziął nicku za formułę */
function cleanNick(v) {
  var s = String(v || '').replace(/[<>&"'`=\\\x00-\x1f]/g, '').replace(/^[\s+\-@]+/, '').slice(0, 12);
  return s.replace(/\s+$/, '') || 'Anonim';
}
/* odrzuca wpisy, które nie mogły powstać w grze; nie zatrzyma kogoś, kto celowo wyśle wiarygodne liczby */
function valid(r) {
  return !!r && r.game === 'ostatni-bastion-demo' && r.rules === RULES && typeof r.id === 'string' && /^[a-z0-9-]{8,40}$/.test(r.id) &&
    typeof r.player === 'string' && /^p-[a-z0-9-]{8,40}$/.test(r.player) &&
    DIFFS.indexOf(r.diff) >= 0 && CASTLES.indexOf(r.castle) >= 0 &&
    whole(r.wave, 1, 20) && whole(r.hp, 0, 99) && whole(r.score, 0, MAX_SCORE) && whole(r.time, r.wave * 5, 864000) &&
    (r.hp === 0 || r.wave === 20);        // przegrana to zawsze 0 HP
}

function doPost(e) {
  try {
    if (!e || !e.postData || e.postData.contents.length > 1000) return reply({ ok: false, why: 'zly rozmiar' });
    var r = JSON.parse(e.postData.contents);
    if (!valid(r)) return reply({ ok: false, why: 'zly wpis' });
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var sh = sheet(), n = sh.getLastRow() - 1;
      var ids = n > 0 ? sh.getRange(2, 2, n, 1).getValues() : [];
      for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === r.id) return reply({ ok: true, again: true });   // ten sam wynik wysłany drugi raz
      /* apostrof: arkusz zapisuje nick jako zwykły tekst */
      sh.appendRow([new Date(), r.id, "'" + cleanNick(r.nick), r.diff, r.castle, r.wave, r.hp, r.time, r.score, '', r.player]);
    } finally {
      lock.releaseLock();
    }
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, why: 'blad' });
  }
}

/* kolejność jak w grze: więcej punktów, przy remisie dalsza fala, więcej HP, krótszy czas */
function order(a, b) {
  return b.score - a.score || b.wave - a.wave || b.hp - a.hp || a.time - b.time;
}
/* Znak gracza na liście: skrót numeru i nicku. Gra rozpoznaje po nim ten sam wiersz (strzałki), a sam numer nie wychodzi z arkusza. */
function playerKey(player, nick) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, player + '|' + nick, Utilities.Charset.UTF_8);
  return bytes.slice(0, 8).map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

function doGet() {
  try {
    var sh = sheet(), n = sh.getLastRow() - 1;
    var rows = n > 0 ? sh.getRange(2, 1, n, HEAD.length).getValues() : [];
    var best = {};
    DIFFS.forEach(function (d) { best[d] = {}; });
    rows.forEach(function (v) {
      if (String(v[9]) !== '' || !best.hasOwnProperty(v[3])) return;        // ukryte albo uszkodzone
      var nick = cleanNick(v[2]), player = String(v[10] || '');
      var key = player ? playerKey(player, nick) : String(v[1]);
      var row = { id: String(v[1]), key: key, nick: nick, castle: String(v[4]), wave: Number(v[5]), hp: Number(v[6]), time: Number(v[7]), score: Number(v[8]) };
      var old = best[v[3]][key];
      if (!old || order(row, old) < 0) best[v[3]][key] = row;
    });
    var lists = {};
    DIFFS.forEach(function (d) {
      lists[d] = Object.keys(best[d]).map(function (k) { return best[d][k]; }).sort(order).slice(0, 10);
    });
    return reply({ ok: true, at: new Date().toISOString(), rules: RULES, lists: lists });
  } catch (err) {
    return reply({ ok: false, why: 'blad' });
  }
}
