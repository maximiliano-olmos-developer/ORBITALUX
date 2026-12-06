# Publicar en Chrome Web Store, paso a paso desde la terminal

Todo desde la raíz del repositorio (`~/Downloads/orbital-v2`). Las partes marcadas **[web]** no se pueden hacer por terminal.

## 1. Verificar las fuentes reales (esperado: HTTP 200 y datos)
```bash
bash scripts/check-apis.sh
```
Si algo no cuadra con lo esperado, hay que corregir `extension/src/sources/*.ts` antes de seguir.

## 2. Rellenar la política de privacidad
```bash
open docs/privacy.html        # revisa el texto
nano docs/privacy.html        # sustituye TODOS los [COMPLETAR ...] (fecha, nombre, país, email) en EN y ES
grep -c COMPLETAR docs/privacy.html   # debe dar 0
```
Un abogado debería revisarla antes de publicarla.

## 3. Publicarla con GitHub Pages (el repositorio debe ser PÚBLICO en el plan gratuito)
```bash
brew install gh && gh auth login
git add -A && git commit -m "Política de privacidad y scripts de publicación" && git push
gh api -X POST repos/maximiliano-olmos-developer/ORVITALUX/pages -f 'source[branch]=main' -f 'source[path]=/docs'
```
La URL será `https://maximiliano-olmos-developer.github.io/ORVITALUX/privacy.html` (tarda 1-2 min; ábrela para comprobarla).

## 4. Cargar y probar en Chrome
```bash
cd extension && npm install && npm run build && cd ..
```
En `chrome://extensions` → Modo de desarrollador → Cargar descomprimida → `extension/dist`. Prueba Research (`Kepler`), Missions (`Voyager`) y Reports.
(Chrome 137+ ya no permite cargar extensiones con `--load-extension` desde la línea de comandos: hazlo desde esa pantalla.)

## 5. Capturas reales (1280×800)
Automáticas (bienvenida, ajustes, ayuda; NO probado):
```bash
cd scripts && npm install && npx playwright install chromium && node screenshots.mjs && cd ..
```
Las pantallas con resultados reales las haces tú: con la extensión cargada, `Cmd+Shift+4`, o `screencapture -T 5 ~/Desktop/research.png` (captura tras 5 s). Cada archivo debe ser 1280×800 o 640×400 (compruébalo con `sips -g pixelWidth -g pixelHeight archivo.png`). **No uses la maqueta `assets/concept-orbitalux.png`.**

## 6. Generar el ZIP
```bash
bash scripts/release.sh
```
Falla si quedan `[COMPLETAR]`, si el build o los tests fallan, o si el manifest pide más permisos de los declarados.

## 7. Cuenta y envío **[web]**
1. https://chrome.google.com/webstore/devconsole → registra la cuenta de desarrollador y paga la cuota única (el importe lo muestra esa pantalla).
2. **Nuevo elemento** → sube `orbital-intelligence-extension-v0.1.0.zip`.
3. Copia los textos de `documentation/store/listing.md` (EN y ES), sube icono y capturas, pega la URL de la política y completa "Privacy practices".
4. **Enviar para revisión.** No está publicada hasta que Google la apruebe y aparezca en la tienda.

## 8. Actualizaciones futuras (opcional)
Una vez creado el elemento puede subirse por CLI con `chrome-webstore-upload-cli`, que necesita credenciales OAuth de la Chrome Web Store API. No está configurado ni probado aquí. Sube la versión en `extension/public/manifest.json` y repite el paso 6.
