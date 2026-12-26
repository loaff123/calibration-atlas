#!/bin/bash
set -euo pipefail
node --test tests/unit.cjs
node tests/factors.cjs
node cli.cjs > /dev/null
node tests/bench.cjs
OPENBLAS_NUM_THREADS=1 python3 tests/oracle.py
bash tests/qt.sh
