// Zgłoszenia błędów: skrypt arkusza (tools/ranking-apps-script.js) na udawanym arkuszu.
// Sprawdza, że przyjmuje zgłoszenia w kształcie z gry, nie psuje rankingu i nie pozwala wstrzyknąć formuł.
const fs = require('fs');
const path = require('path');
let checks = 0, errors = 0;
const ok = (c, m) => { checks++; if (!c) { errors++; console.log('BŁĄD: ' + m); } };

function load() {
  const sheets = {};
  const make = name => ({
    rows: [],
    appendRow(r) { this.rows.push(r.slice()); },
    getLastRow() { return this.rows.length; },
    getRange(row, col, n, w) { const rows = this.rows; return { getValues: () => rows.slice(row - 1, row - 1 + n).map(r => { const out = r.slice(col - 1, col - 1 + w); while (out.length < w) out.push(''); return out; }),
      getValue: () => { const v = (rows[row - 1] || [])[col - 1]; return v === undefined ? '' : v; }, setValue: v => { rows[row - 1][col - 1] = v; } }; }
  });
  const env = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = make(n)) }) },
    LockService: { getScriptLock: () => ({ waitLock() { }, releaseLock() { } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
    Utilities: { computeDigest: () => new Array(32).fill(1), DigestAlgorithm: {}, Charset: {} }
  };
  const code = fs.readFileSync(path.join(__dirname, '..', 'tools', 'ranking-apps-script.js'), 'utf8');
  const api = new Function(...Object.keys(env), code + '\nreturn { doPost: doPost, doGet: doGet };')(...Object.values(env));
  const post = body => JSON.parse(api.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).text);
  return { sheets, post, get: (pc) => JSON.parse(api.doGet(pc ? { parameter: { pc: '1' } } : undefined).text) };
}

const play = { castle: 'crown', diff: 'hardcore', wave: 16, state: 'między falami', towers: [['archer', 5, 3, 2, 'bolt', ''], ['legend', 7, 4, 1, '', 'crew']], abil: ['chorazy', 'bastion'], seed: 48213, theme: 'meadow', enemy: 'horde' };
const bug = (id, extra) => Object.assign({ kind: 'bug', game: 'ostatni-bastion-demo', id: id, text: 'Brama przestała strzelać po fali', version: '0.12', app: true, screen: '915×412 @2', device: 'Mozilla/5.0 (Linux; Android 14)' }, extra || {});

const S = load();
let a = S.post(bug('r-aaaaaaaa1', { play: play }));
ok(a.bug === true && a.ok === true, 'zgłoszenie z gry przyjęte: ' + JSON.stringify(a));
const B = S.sheets['Błędy'];
ok(B && B.rows.length === 2 && B.rows[0].length === B.rows[1].length, 'zakładka Błędy z nagłówkiem i wierszem');
const row = Object.fromEntries(B.rows[0].map((h, i) => [h, B.rows[1][i]]));
ok(row.opis === "'Brama przestała strzelać po fali" && row.wersja === "'0.12" && row.aplikacja === 'APK', 'opis, wersja, aplikacja: ' + JSON.stringify(row));
ok(row.bastion === "'crown" && row.trudnosc === "'hardcore" && row.fala === "'16" && row.mapa === "'48213" && row.motyw === "'meadow" && row.wrogowie === "'horde", 'dane rozgrywki');
ok(row.wieze.indexOf('archer @5,3 poz.2 bolt') >= 0 && row.wieze.indexOf('legend @7,4 poz.1 crew') >= 0 && row.umiejetnosci === "'chorazy, bastion", 'wieże i umiejętności: ' + row.wieze);

a = S.post(bug('r-aaaaaaaa1', { play: play }));
ok(a.ok === true && a.again === true && B.rows.length === 2, 'ten sam numer drugi raz nie tworzy wiersza');
a = S.post(bug('r-bbbbbbbb2'));
ok(a.ok === true && B.rows.length === 3 && B.rows[2][7] === '' && B.rows[2][13] === '', 'z menu głównego: bez danych gry');
a = S.post(bug('r-cccccccc3', { text: '=IMPORTXML("http://x";"//a") to jest formuła', device: '+SUM(1)', play: { castle: '=1+1' } }));
const last = B.rows[B.rows.length - 1];
/* kolumny 0 i 1 to data serwera i numer (sprawdzany wzorcem); „aplikacja” ustawia sam skrypt */
ok(a.ok === true && last[1] === 'r-cccccccc3' && last.slice(2).every(v => v === '' || v[0] === "'" || v === 'APK' || v === 'przegladarka'), 'każdy tekst od gracza zaczyna się apostrofem: ' + JSON.stringify(last.slice(2)));
for (const [name, body] of [['dwa słowa', bug('r-dddddddd4', { text: 'nie działa' })], ['same znaki', bug('r-eeeeeeee5', { text: '... !!! ???' })], ['za długi', bug('r-ffffffff6', { text: 'a b c ' + 'x'.repeat(1000) })], ['zły numer', bug('X')], ['inna gra', bug('r-gggggggg7', { game: 'inna' })]]) {
  const n = B.rows.length, d = S.post(body);
  ok(d.bug === true && d.ok === false && B.rows.length === n, 'odrzucone (' + name + '): ' + JSON.stringify(d));
}
ok(S.post(bug('r-hhhhhhhh8', { text: 'słowo '.repeat(166), play: play })).ok === true, 'maksymalna długość mieści się w limicie');

/* ranking działa jak dawniej */
const score = { game: 'ostatni-bastion-demo', rules: 4, player: 'p-abcdefgh12', id: 'r-score00001', nick: 'Ala', diff: 'normal', castle: 'crown', wave: 20, hp: 5, time: 900, score: 12000 };
let s = S.post(score);
ok(s.ok === true && s.bug === undefined && S.sheets['wyniki'].rows.length === 2, 'wynik przyjęty, bez pola bug: ' + JSON.stringify(s));
ok(S.post(Object.assign({}, score, { id: 'r-score00002', nick: 'x'.repeat(1500) })).why === 'zly rozmiar', 'za duży wynik nadal odrzucany');
const lists = S.get();
ok(lists.ok === true && lists.lists.normal.length === 1 && !JSON.stringify(lists).includes('Brama'), 'lista rankingu bez zgłoszeń');
/* komputer ma osobną listę */
ok(S.post(Object.assign({}, score, { id: 'r-score0pc01', player: 'p-pcpcpcpc0001', nick: 'Pecet', score: 15000, pc: true })).ok === true, 'wynik z komputera przyjęty');
ok(S.post(Object.assign({}, score, { id: 'r-score0pc02', pc: 'tak' })).why === 'zly wpis', 'zły znacznik platformy odrzucony');
const tel = S.get(), pcl = S.get(true);
ok(tel.pc === false && tel.lists.normal.length === 1 && tel.lists.normal[0].nick === 'Ala', 'lista telefonów bez wyniku z komputera: ' + JSON.stringify(tel.lists.normal));
ok(pcl.pc === true && pcl.lists.normal.length === 1 && pcl.lists.normal[0].nick === 'Pecet' && pcl.lists.normal[0].score === 15000, 'lista komputerów tylko z wynikami PC: ' + JSON.stringify(pcl.lists.normal));
ok(S.post(Object.assign({}, score, { id: 'r-score00009', rules: 3 })).why === 'zly wpis', 'wynik w starych zasadach odrzucony');

/* gra: warunek trzech słów liczony tak samo jak w skrypcie */
const ui = fs.readFileSync(path.join(__dirname, '..', 'demo', 'ui.js'), 'utf8');
const wc = new Function('return ' + ui.match(/function wordCount\(text\) \{[^\n]*\}/)[0])();
for (const [t, n] of [['', 0], ['...', 0], ['nie działa', 2], ['nie działa brama', 3], ['  a\n\nb   c  ', 3], ['fala 16 !!!', 2]]) ok(wc(t) === n, 'liczenie słów: ' + JSON.stringify(t) + ' → ' + wc(t));

console.log('sprawdzeń: ' + checks + ' | błędów: ' + errors);
process.exit(errors ? 1 : 0);
