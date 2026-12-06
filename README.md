# ORBITALUX

> Explore the planet. Understand the universe. · Explora. Comprende. Descubre.

Producto independiente de inteligencia científica y espacial, que empieza como extensión de Google Chrome.
**No está afiliado a NASA ni a ninguna agencia espacial.** Usa datos públicos citando la fuente.

![Diseño conceptual de ORBITALUX](assets/concept-orbitalux.png)

> **Diseño conceptual (maqueta).** Esta imagen es una propuesta de diseño, **no una captura de la extensión real**.
> Las cifras que muestra ("156 fuentes", "Conectado", "Hace 2 min") y varias opciones del menú
> (p. ej. "Simular escenarios", "Aprender con IA") **no existen todavía** en el código.

## Capturas reales (versión de pruebas 0.1.0)

Capturas de la extensión cargada en Chrome en modo desarrollador, tomadas el 6/12/2026. Se hicieron **antes de renombrar el producto**, por eso muestran "Orbital Intelligence" / "Orbital".

| Research (búsqueda `MARTE`, 417 resultados de NASA NTRS) y página de ajustes | Extensión cargada en `chrome://extensions` |
|---|---|
| ![Research y ajustes](assets/screenshots/01-research-y-ajustes-v0.1.0.png) | ![Extensión cargada](assets/screenshots/02-extension-cargada-chrome-v0.1.0.png) |

Material para la Chrome Web Store en `store-assets/` (icono 128×128, promo tile 440×280 y capturas 1280×800). Las capturas de Research y Missions son de la versión de pruebas con el nombre anterior en la cabecera del panel; pendiente de capturar Reports y repetirlas con la versión renombrada.

## Estado

| Módulo / parte | Estado |
|---|---|
| Base de la extensión (Manifest V3, panel lateral, popup, ajustes, EN/ES) | Compila, pasa tests y se ha cargado en Chrome real (6/12/2026) |
| Space Research (NASA NTRS) | Probado en Chrome real contra NTRS (búsqueda con resultados, 6/12/2026). NTRS devolvió algún 503 temporal al abrir fichas |
| Mission Explorer (Wikidata) | Probado en Chrome real contra Wikidata (búsqueda con resultados, 6/12/2026) |
| Reports (JSON, CSV, versión imprimible) | Código hecho. Sin probar en Chrome real |
| Backend, base de datos, proxy de IA | Código hecho. Sin probar con Supabase ni proveedor de IA reales |
| Earth Intelligence, Orbital AI (interfaz) | Pendiente |
| Cuentas, pagos (Stripe), web comercial, publicación | Pendiente |

Detalle en `documentation/ROADMAP.md`. Para continuar el trabajo: `documentation/HANDOFF_PROMPT.md`.

## Instalar y probar la extensión (modo desarrollador)
```bash
cd extension
npm install
npm run build   # comprueba tipos y genera extension/dist
npm test        # tests unitarios (29)
```
1. Abre `chrome://extensions` y activa **Modo de desarrollador**.
2. Pulsa **Cargar descomprimida** y elige `extension/dist`.
3. Fija la extensión y abre el panel lateral.

Requiere Chrome 116 o superior (Side Panel API). Permisos: solo `sidePanel` y `storage`;
el acceso a `ntrs.nasa.gov` y `query.wikidata.org` es opcional y se pide al usarlo.

## Carpetas
`extension` · `backend` · `database` · `documentation` · `deployment` · `assets` · `tests` · `frontend` (reservada)

## Privacidad
No lee páginas visitadas ni historial. No incluye claves privadas: las del backend van por variables de entorno
(ver `backend/.env.example` y `documentation/CREDENTIALS.md`). Los textos legales serán borradores a revisar por un abogado.
