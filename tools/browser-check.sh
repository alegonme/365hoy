#!/usr/bin/env bash
set -euo pipefail

# Reproduce project Pages routing while exposing only the generated site.
root=$(mktemp -d)
cp -R dist "$root/365hoy"
printf '%s' '<iframe src="/365hoy/"></iframe>' > "$root/frame-test.html"
python3 -m http.server 8000 --bind 127.0.0.1 --directory "$root" &
server=$!
trap 'kill "$server" 2>/dev/null || true; rm -rf "$root"' EXIT
curl -fsS --retry 5 --retry-connrefused http://127.0.0.1:8000/365hoy/ >/dev/null
kill -0 "$server"
node tests/browser.cjs
