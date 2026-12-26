#!/bin/bash
set -eu
# From project root on Linux, using Slicer's bundled QtWebEngine.
runner=${SLICER:-/opt/slicer/5.12.4/Slicer}
[ -x "$runner" ]
work=$(mktemp -d)
mkdir "$work/www"
cp -r site "$work/www/calibration-atlas"
cp -r tests "$work/"
cp evidence/pontius.json "$work/ref.json"
python3 tests/bundle.py "$work/www/standalone.html"
out="$PWD/evidence"
cd "$work"
mkdir -p "$work/private/Downloads"
export HOME="$work/private" XDG_DOWNLOAD_DIR="$work/private/Downloads"
ulimit -c 0
python3 -m http.server 8314 --bind 127.0.0.1 --directory www > requests.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep .3
kill -0 "$pid"
export QT_QPA_PLATFORM=offscreen QT_QPA_PLATFORM_PLUGIN_PATH=/usr/lib/x86_64-linux-gnu/qt5/plugins/platforms QT_QUICK_BACKEND=software
timeout 25 "$runner" --no-splash --no-main-window --disable-cli-modules --disable-scripted-loadable-modules --disable-loadable-modules --ignore-slicerrc --python-script "$PWD/tests/qt_view.py" > run.log 2>&1
grep -E '^ATLAS|^KEY|^DL|Traceback|^js:' run.log
python3 - <<'PY'
import json,pathlib
log=pathlib.Path('run.log').read_text()
rows=[json.loads(s[6:]) for s in log.splitlines() if s.startswith('ATLAS {')]
assert len(rows)==7 and rows[1]['blob'] and rows[4]['blob'] and rows[2]['overflow']==False
assert {'afterKey':'6.2049'} in rows and {'offline':'file:','initial':2} in rows
assert rows[0]['width']==1320 and rows[3]['width']==390
assert 'js: ' not in log and 'Uncaught' not in log
requests=pathlib.Path('requests.log').read_text().splitlines()
assert all(' 200 ' in r or ' 304 ' in r for r in requests)
assets=sorted(set(line.split('GET ')[1].split(' ')[0] for line in requests))
assert len(assets)==5 and all(a=="/standalone.html" or a.startswith('/calibration-atlas/') for a in assets)
download=pathlib.Path('private/Downloads/calibration-atlas.json')
saved=json.loads(download.read_text())['result']
reference=json.loads(pathlib.Path('ref.json').read_text())['result']
assert saved['bounds']==reference['bounds'] and saved['certificate']==reference['certificate']
pathlib.Path('qt.json').write_text(json.dumps(dict(checks=rows,requests=assets,download=download.stat().st_size,verified='NIST bounds and certificate after save'),indent=2))
PY
cp desktop.png mobile.png qt.json "$out/"
