/* Publiczny ranking i zgłoszenia błędów nowej wersji gry (Google Apps Script + Arkusz Google, darmowe).
   Instrukcja wdrożenia: tools/RANKING-INSTRUKCJA.md
   POST: dodaje jeden wynik. GET: oddaje top 10 dla każdej trudności.
   Na liście każdy gracz (numer z telefonu + nick) ma jeden, najlepszy wynik; w arkuszu zostają wszystkie.
   Moderacja: wpisz cokolwiek w kolumnie "ukryj" albo usuń wiersz (wtedy na listę wraca poprzedni wynik gracza).
   Zgłoszenia błędów (POST z kind: 'bug') trafiają do osobnej zakładki "Błędy"; GET ich nie oddaje. */
var SHEET_NAME = 'wyniki';
var HEAD = ['data', 'id', 'nick', 'trudnosc', 'zamek', 'fala', 'hp', 'czas_s', 'punkty', 'ukryj', 'gracz', 'platforma'];
var DIFFS = ['easy', 'normal', 'hard', 'hardcore'];
var CASTLES = ['crown', 'forest', 'guild', 'order', 'citadel', 'academy', 'pirates', 'forge'];
var RULES = 4;                 // zasady z falami 2 razy liczniejszymi i osobną listą dla komputerów; wyniki ze starszej gry nie są przyjmowane (ten sam numer w demo/ui.js)
var MAX_SCORE = 1000000;       // w Hardcore punkty za złoto nie mają limitu
var BUG_SHEET = 'Błędy';
var BUG_HEAD = ['data', 'id', 'opis', 'wersja', 'aplikacja', 'ekran', 'telefon', 'bastion', 'trudnosc', 'fala', 'stan', 'wieze', 'umiejetnosci', 'mapa', 'motyw', 'wrogowie', 'zalatwione'];
var MAX_BUGS = 2000;           // zapora przed zasypaniem arkusza; po jej osiągnięciu zgłoszenia czekają w telefonach

function sheet() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sh = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) sh.appendRow(HEAD);
  else if (String(sh.getRange(1, HEAD.length).getValue()) === '') sh.getRange(1, HEAD.length).setValue(HEAD[HEAD.length - 1]);     // starszy arkusz bez kolumny platformy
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
    (r.hp === 0 || r.wave === 20) &&      // przegrana to zawsze 0 HP
    (r.pc === undefined || r.pc === true);
}

/* tekst od gracza: bez znaków sterujących, przycięty; apostrof na początku sprawia, że arkusz nie wykona go jako formuły */
function cell(v, max) {
  var s = String(v === undefined || v === null ? '' : v).replace(/[\x00-\x09\x0b-\x1f]/g, ' ').slice(0, max);
  return s ? "'" + s : '';
}
function words(text) {
  return String(text).split(/\s+/).filter(function (w) { return /[0-9a-ząćęłńóśźż]/i.test(w); }).length;
}
function validBug(r) {
  return !!r && r.game === 'ostatni-bastion-demo' && typeof r.id === 'string' && /^[a-z0-9-]{8,40}$/.test(r.id) &&
    typeof r.text === 'string' && r.text.length <= 1000 && words(r.text) >= 3;
}
/* odpowiedź zawsze z polem bug: po nim gra poznaje, że ten skrypt przyjmuje zgłoszenia, i usuwa je z kolejki */
function addBug(r) {
  if (!validBug(r)) return reply({ bug: true, ok: false, why: 'zly wpis' });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sh = book.getSheetByName(BUG_SHEET) || book.insertSheet(BUG_SHEET);
    if (sh.getLastRow() === 0) sh.appendRow(BUG_HEAD);
    var n = sh.getLastRow() - 1;
    var ids = n > 0 ? sh.getRange(2, 2, n, 1).getValues() : [];
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === r.id) return reply({ bug: true, ok: true, again: true });
    if (n >= MAX_BUGS) return reply({ ok: false, why: 'pelno' });            // bez pola bug: gra zachowa zgłoszenie
    var g = r.play && typeof r.play === 'object' ? r.play : {};             // dane rozgrywki; pusto, gdy zgłoszenie z menu
    var towers = Array.isArray(g.towers) ? g.towers.slice(0, 20).map(function (t) { return Array.isArray(t) ? t[0] + ' @' + t[1] + ',' + t[2] + ' poz.' + t[3] + (t[4] ? ' ' + t[4] : '') + (t[5] ? ' ' + t[5] : '') : ''; }).join('; ') : '';
    sh.appendRow([new Date(), r.id, cell(r.text, 1000), cell(r.version, 20), r.app === true ? 'APK' : 'przegladarka', cell(r.screen, 40), cell(r.device, 300),
      cell(g.castle, 20), cell(g.diff, 20), cell(g.wave, 6), cell(g.state, 30), cell(towers, 1200), cell(Array.isArray(g.abil) ? g.abil.slice(0, 5).join(', ') : '', 200),
      cell(g.seed, 20), cell(g.theme, 30), cell(g.enemy, 30), '']);
  } finally {
    lock.releaseLock();
  }
  return reply({ bug: true, ok: true });
}

function doPost(e) {
  try {
    if (!e || !e.postData || e.postData.contents.length > 8000) return reply({ ok: false, why: 'zly rozmiar' });
    var r = JSON.parse(e.postData.contents);
    if (r && r.kind === 'bug') return addBug(r);
    if (e.postData.contents.length > 1000) return reply({ ok: false, why: 'zly rozmiar' });
    if (!valid(r)) return reply({ ok: false, why: 'zly wpis' });
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var sh = sheet(), n = sh.getLastRow() - 1;
      var ids = n > 0 ? sh.getRange(2, 2, n, 1).getValues() : [];
      for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === r.id) return reply({ ok: true, again: true });   // ten sam wynik wysłany drugi raz
      /* apostrof: arkusz zapisuje nick jako zwykły tekst */
      sh.appendRow([new Date(), r.id, "'" + cleanNick(r.nick), r.diff, r.castle, r.wave, r.hp, r.time, r.score, '', r.player, r.pc === true ? 'pc' : 'tel']);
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

/* GET bez parametrów: lista telefonów; GET ?pc=1: lista komputerów (mysz i klawiatura grają szybciej, więc listy są osobne) */
function doGet(e) {
  try {
    var wantPc = !!(e && e.parameter && e.parameter.pc === '1');
    var sh = sheet(), n = sh.getLastRow() - 1;
    var rows = n > 0 ? sh.getRange(2, 1, n, HEAD.length).getValues() : [];
    var best = {};
    DIFFS.forEach(function (d) { best[d] = {}; });
    rows.forEach(function (v) {
      if (String(v[9]) !== '' || !best.hasOwnProperty(v[3])) return;        // ukryte albo uszkodzone
      if ((String(v[11]) === 'pc') !== wantPc) return;                      // druga platforma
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
    return reply({ ok: true, at: new Date().toISOString(), rules: RULES, pc: wantPc, lists: lists });
  } catch (err) {
    return reply({ ok: false, why: 'blad' });
  }
}
