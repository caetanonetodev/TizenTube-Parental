#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test mods/parental.test.js
for dir in mods service; do
  (cd "$dir" && npm ci --ignore-scripts --no-audit --no-fund && ./node_modules/.bin/rollup -c rollup.config.js)
done
for file in dist/userScript.js dist/service.js; do
  test -s "$file"
  node --check "$file"
done
echo "Build OK: $PWD/dist"
