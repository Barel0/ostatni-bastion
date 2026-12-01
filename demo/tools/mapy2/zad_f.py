# Zadania geometrii/zrzutow dla wielu frakcji.  python -I zad_f.py <wyj.json> <geo|nowe> <katalog_tla> f1 f2 ...
import json, sys, pathlib
wyj, tryb, tlodir = sys.argv[1:4]
BAZA = ("__demo.newGame({faction:'crown',diff:'easy',seed:2026,enemy:'%s'});PROBA.dojdz(12);var S=GAME.S;__demo.refresh();__demo.resize();"
        "await new Promise(function(ok){setTimeout(ok,2500)});S.towers=S.towers.slice(0,4);GAME.startWave();var n=0;"
        "while(n++<3000&&!S.result){if(S.hp<S.hpMax)S.hp=S.hpMax;GAME.update(1/30);if((n>=480&&S.enemies.length>=6)||(n>300&&S.enemies.some(function(e){return e.d>S.road.len*0.8})))break}"
        "S.banner=null;S.fx=[];S.shots=[];S.castle.pending=0;S.ev=[];__demo.refresh();tick(20);S.banner=null;S.fx=[];__demo.refresh();"
        "window.addEventListener('resize',function(){__demo.refresh()});"
        "var L=__demo.state().layout,cv=document.getElementById('cv');"
        "OUT={cells:S.road.cells,fields:S.fields,L:L,cw:cv.width,ch:cv.height,seed:S.seed,theme:S.theme.id,obst:S.theme.obst,"
        "towers:S.towers.map(function(t){return [t.c,t.r,t.type,!!t.legend]}),map:__demo.mapInfo(),"
        "enemies:S.enemies.map(function(e){return [e.si,Math.round(e.x*100)/100,Math.round(e.y*100)/100,e.dir]})};")
z = []
for f in sys.argv[4:]:
    kod = BAZA % f
    if tryb == 'nowe':
        uri = pathlib.Path(tlodir, 'po-%s.png' % f).as_uri()
        k2 = kod.replace("__demo.refresh();__demo.resize();await",
                         "var im=new Image();await new Promise(function(ok){im.onload=ok;im.onerror=function(){__err.push('tlo');ok()};im.src='%s'});window.PO_TLO=im;"
                         "var th=GAME.S.theme;for(var k in ASSETS.s){if(k.indexOf('d_'+th.id+'_')===0||k===th.obst.spr||k==='castle_crown')delete ASSETS.s[k]}"
                         "__demo.refresh();__demo.resize();__demo.przebuduj();await" % uri, 1)
        assert k2 != kod
        kod = k2
    z.append({'nazwa': ('nowe-' if tryb == 'nowe' else 'geo-') + f, 'kod': kod, 'css': '#pr-tab,#pr{display:none!important}'})
json.dump(z, open(wyj, 'w'))
