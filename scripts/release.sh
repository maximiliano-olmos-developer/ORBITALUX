#!/usr/bin/env bash
# Genera el ZIP para Chrome Web Store tras comprobar tipos, tests, manifest y política de privacidad.
# Uso (desde la raíz del repositorio): bash scripts/release.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
echo "== Política de privacidad =="
if grep -q "COMPLETAR" docs/privacy.html; then
  echo "ERROR: docs/privacy.html aún tiene campos [COMPLETAR]. Rellénalos antes de publicar."; exit 1
fi
echo "OK"
cd extension
echo "== Build y tests =="; npm run build; npm test
cd "$ROOT"
echo "== Manifest del paquete =="; node scripts/check-manifest.mjs extension/dist/manifest.json
VERSION="$(node -p "require('./extension/dist/manifest.json').version")"
OUT="$ROOT/orbital-intelligence-extension-v${VERSION}.zip"; rm -f "$OUT"
(cd extension/dist && zip -q -r "$OUT" . -x '*.map' -x '.DS_Store')
echo "== ZIP =="; ls -lh "$OUT"; shasum -a 256 "$OUT"
unzip -l "$OUT" | grep -q " manifest.json$" && echo "manifest.json en la raíz del ZIP: OK"
echo "Sube este archivo en https://chrome.google.com/webstore/devconsole"
