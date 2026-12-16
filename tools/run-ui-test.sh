#!/bin/sh
# Drives the real interface in headless Edge and prints the self-test report.
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
DIR="$(cd "$(dirname "$0")/.." && pwd -W 2>/dev/null || pwd)"
PROFILE="${TMPDIR:-/tmp}/ps-edge-$$"
timeout 90 "$EDGE" --headless=new --disable-gpu --user-data-dir="$PROFILE" --window-size="${1:-1280},${2:-900}" --virtual-time-budget=6000 --dump-dom "file:///$DIR/index.html?selftest" 2>/dev/null | sed -n '/<pre id="selftest-out">/,/<\/pre>/p'
