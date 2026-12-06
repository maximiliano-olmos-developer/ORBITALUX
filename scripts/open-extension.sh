#!/usr/bin/env bash
# Abre ORBITALUX en Chrome desde la terminal (macOS).
# Uso: bash scripts/open-extension.sh [ruta/al/orbitalux-extension-v0.1.0.zip]
# Sin argumentos usa el ZIP de la raíz del repo o ~/Downloads.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ZIP="${1:-}"
if [ -z "$ZIP" ]; then
  for c in "$ROOT/orbitalux-extension-v0.1.0.zip" "$HOME/Downloads/orbitalux-extension-v0.1.0.zip"; do
    [ -f "$c" ] && ZIP="$c" && break
  done
fi
[ -f "${ZIP:-}" ] || { echo "ERROR: no encuentro el ZIP. Pásalo como argumento."; exit 1; }

DEST="$HOME/orbitalux-dev"
rm -rf "$DEST" && mkdir -p "$DEST"
unzip -q "$ZIP" -d "$DEST"
[ -f "$DEST/manifest.json" ] || { echo "ERROR: el ZIP no tiene manifest.json en la raíz."; exit 1; }
echo "Extensión descomprimida en: $DEST"

# 1) Navegadores que SÍ aceptan --load-extension (Chrome for Testing / Chromium).
#    Google Chrome 137+ ya lo ignora.
for app in "/Applications/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing" \
           "/Applications/Chromium.app/Contents/MacOS/Chromium"; do
  if [ -x "$app" ]; then
    echo "Abriendo con: $app"
    "$app" --user-data-dir="$HOME/.orbitalux-profile" --load-extension="$DEST" --no-first-run \
      "chrome://extensions" >/dev/null 2>&1 &
    exit 0
  fi
done

# 2) Google Chrome normal: abre chrome://extensions y deja la ruta lista para pegar.
printf '%s' "$DEST" | pbcopy
open -a "Google Chrome" "chrome://extensions"
open "$DEST"
cat <<MSG

Chrome abierto en chrome://extensions. Falta un clic (Chrome no permite saltárselo):
  1. Activa "Modo de desarrollador" (arriba a la derecha).
  2. Pulsa "Cargar descomprimida".
  3. En el selector pulsa Cmd+Shift+G, pega con Cmd+V (la ruta ya está copiada) y Enter.
  4. Elige la carpeta ($DEST) y pulsa "Seleccionar".
Si ya tenías cargada una versión anterior, quítala antes o pulsa su botón de recargar.
MSG
