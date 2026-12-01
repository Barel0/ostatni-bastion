#!/bin/sh
# uzycie: sh uruchom.sh <motyw> <co> [ozdoby]
S="${MAPY_ROOT:?ustaw MAPY_ROOT: katalog roboczy z podkatalogami skrypty, czesci, robocze}"
"${BLENDER:-C:/Program Files/Blender Foundation/Blender 4.5/blender.exe}" -b --factory-startup -Y --python "$S/skrypty/teren2.py" -- "$S/czesci/$1" "$1" "$2" $3 > "$S/robocze/t2-$1-$(echo $2 | tr ',' '_').log" 2>&1
grep -E "^(GOTOWE|KONIEC)|Error|Traceback|File \".*teren|KeyError|NameError|TypeError|AttributeError|ValueError" "$S/robocze/t2-$1-$(echo $2 | tr ',' '_').log" | head -${4:-12}
