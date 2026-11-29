// Porównuje trudność frakcji wrogów: każda gra te same mapy i te same zamki (tests/demo-sim.js z ENEMY=id).
// Użycie: node tests/demo-wrogowie-balans.js [gier] [easy,normal,hard,hardcore] [id,id,...]
// Zmienne dla demo-sim (EHP, TSET, NOTRAIT) mają sens tylko przy jednej frakcji.
const path = require('path');
const { execFile } = require('child_process');
const os = require('os');
const DATA = require(path.join('..', 'demo', 'data.js'));
const N = +process.argv[2] || 320;
const diffs = (process.argv[3] || 'easy,normal,hard,hardcore').split(',');
const ids = process.argv[4] ? process.argv[4].split(',') : DATA.ENEMY_FACTIONS.map(f => f.id);
const OLD = ['aliens', 'night', 'horde', 'machines', 'circus'];
const jobs = [];
for (const id of ids) for (const d of diffs) jobs.push({ id, d });
const res = {};
let next = 0, running = 0;
function one(done) {
  if (next >= jobs.length) { if (!running) done(); return; }
  const j = jobs[next++];
  running++;
  execFile(process.execPath, [path.join(__dirname, 'demo-sim.js'), N, j.d], { env: { ...process.env, ENEMY: j.id, JSON: '1' }, maxBuffer: 1e7 }, (err, out, errOut) => {
    running--;
    if (err) { console.error('BŁĄD', j.id, j.d, errOut || err.message); process.exitCode = 1; }
    else (res[j.id] = res[j.id] || {})[j.d] = JSON.parse(out.trim().split('\n').pop());
    one(done);
  });
}
const par = Math.max(1, Math.min(jobs.length, os.cpus().length - 2));
const report = () => {
  const pct = v => (v === undefined ? '  -' : String(Math.round(v * 100)).padStart(3) + '%');
  console.log('frakcja'.padEnd(12), diffs.map(d => d.padStart(8)).join(''), '  średnio  porażki w falach 1-3  cecha/grę');
  for (const id of ids) {
    const r = res[id] || {};
    const w = diffs.map(d => r[d] && r[d].win).filter(v => v !== undefined);
    console.log(id.padEnd(12), diffs.map(d => pct(r[d] && r[d].win).padStart(8)).join(''), '  ', pct(w.reduce((a, b) => a + b, 0) / (w.length || 1)),
      '   ', diffs.map(d => pct(r[d] && r[d].early).trim()).join('/').padEnd(18), diffs.map(d => r[d] ? Math.round(r[d].proc) : '-').join('/'));
  }
  const old = ids.filter(id => OLD.includes(id));
  if (old.length > 1) for (const d of diffs) { const v = old.map(id => res[id][d].win); console.log('zakres starych', d.padEnd(9), pct(Math.min(...v)), '-', pct(Math.max(...v))); }
};
let reported = false;
for (let i = 0; i < par; i++) one(() => { if (!reported) { reported = true; report(); } });
