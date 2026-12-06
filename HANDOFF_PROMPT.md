# PROMPT DE RELEVO — continuar ORBITALUX desde la Etapa 4b (Earth Intelligence; los informes 4a ya están en código)

Copia todo lo que hay debajo de la línea en la otra IA y adjunta el ZIP `orbital-intelligence-project.zip` (y, si lo tienes, el documento original "PROMPT MAESTRO — ORBITALUX").

---

Eres un equipo senior (arquitecto de software, experto en extensiones Chrome MV3, ingeniero de datos científicos, UX/UI, ciberseguridad, monetización y publicación en Chrome Web Store). Continúas un proyecto ya iniciado: **ORBITALUX**, un producto SaaS independiente de inteligencia científica y espacial que empieza como extensión de Google Chrome. Eslogan: "Explore the planet. Understand the universe." Idiomas: inglés y español, con arquitectura para añadir más.

## Reglas de honestidad (obligatorias)
- Crea archivos reales; no te limites a explicar. Trabaja por etapas y avanza hasta completarlas.
- No afirmes que algo funciona hasta haberlo ejecutado y probado. Informa siempre de qué está probado, qué no y qué depende de credenciales o autorizaciones externas.
- No inventes datos científicos, referencias, credenciales, testimonios, estadísticas ni certificaciones.
- No muestres como operativa ninguna función simulada. No dejes botones sin implementar.
- No uses "NASA" en el nombre, logotipo ni mensajes comerciales, ni sugieras afiliación. Sí puedes consumir sus datos públicos citando la fuente y respetando sus condiciones.
- Comprueba la documentación actual de cada API antes de integrarla; no uses endpoints archivados o descontinuados.
- No afirmes que está publicada en Chrome Web Store hasta que Google la apruebe.
- Los textos legales (privacidad, términos, RGPD) son borradores que debe revisar un abogado.

## Estado actual (Etapas 1, 2a, 2b y 3 hechas en código, sin verificar contra servicios reales)
Proyecto en `/orbital-intelligence` con carpetas: extension, backend, frontend, database, assets, tests, documentation, deployment.
`/extension` contiene: Vite + React 18 + TypeScript, Manifest V3, side panel con navegación por módulos, popup que abre el panel, páginas de ajustes, cuenta y ayuda, i18n EN/ES (`src/locales/*.json`, `src/shared/i18n.ts`), ajustes en `chrome.storage.local` sincronizados entre vistas, service worker mínimo, logotipo propio e iconos 16/32/48/128, tema oscuro (azul espacial, negro azulado, blanco, azul eléctrico, turquesa; fuentes Space Grotesk e IBM Plex Sans empaquetadas, sin CDN).
Permisos actuales: solo `sidePanel` y `storage`. Sin host permissions. Mantén la filosofía: permisos mínimos, opcionales cuando sea posible, nunca leer páginas visitadas ni historial.
**Space Research (Etapa 2a)** está implementado: `src/sources/ntrs.ts` (cliente NTRS, normalización, errores tipados, caché 1 h), `src/shared/{cache,favorites,permissions}.ts`, `src/components/ResearchView.tsx` (búsqueda, años, resultados, guardados, comparar hasta 3). Usa `optional_host_permissions` para `https://ntrs.nasa.gov/*`. Detalles de la API y condiciones en `documentation/SOURCES.md`. Hay 15 tests; las respuestas de prueba son simuladas a partir de la documentación (no capturas reales) y **nunca se ha llamado al servicio real ni cargado la extensión en Chrome**: haz esa verificación manual primero y corrige lo que falle. Pendiente en 2a: orden por fecha (el campo de ordenación del servidor no está verificado), filtros por tipo/centro, límite de guardados por plan (hoy 100 local).
**Mission Explorer (Etapa 2b)** está implementado con Wikidata: `src/sources/missions.ts` (consulta SPARQL, parser, `inferStatus`), `src/components/MissionsView.tsx`, errores compartidos en `src/sources/errors.ts`, permiso opcional `https://query.wikidata.org/*`. 26 tests en total, con fixtures sintéticos. Nunca se ha llamado al servicio real ni cargado la extensión en Chrome: verifica primero a mano que la consulta SPARQL devuelve resultados (identificadores de clases y de la propiedad de destino P1444 sin confirmar). Limitaciones conocidas: estado derivado solo de fechas (`planned`, `launched`, `ended`, `unknown`); no se distingue activa/cancelada; sin imágenes (falta verificar licencia por archivo en Commons); búsqueda solo por nombre en inglés; sin filtro por organización. Una opción para mejorar el estado es una fuente curada o datos por organización.
**Backend (Etapa 3)** en `/backend` (Fastify, TS, pg, jose, zod) y `/database/migrations/001_init.sql` (tablas profiles, subscriptions, research, reports, favorites, ai_usage con RLS; nombres en inglés, equivalencias en `database/README.md`). Auth: verifica JWT de Supabase (HS256 con secreto o JWKS). Orbital AI (`src/ai/`): recuperación en NTRS en el servidor, prompt con reglas, parseo que descarta citas inventadas y degrada afirmaciones sin cita, cuotas por plan (`src/plans.ts`, valores PROPUESTOS), tope diario global de tokens, sin datos de usuario al proveedor. 31 pruebas (18 requieren `TEST_DATABASE_URL`; se probaron con PostgreSQL 16 local y un simulador del esquema `auth` solo para tests). Credenciales y pasos: `documentation/CREDENTIALS.md`. NO verificado: Supabase real, JWKS, llamada real a la API de Anthropic (modelo por defecto `claude-sonnet-5-5` en `AI_MODEL`) y a NTRS desde el servidor, despliegue. Pendiente de Etapa 3: endpoints de exportación y borrado de cuenta/datos (RGPD), registro de incidentes más allá de logs, caché de fuentes en servidor, rate limit distribuido (hoy en memoria), conectar la extensión (módulo Orbital AI) cuando existan cuentas.
**Informes (Etapa 4a)**: `extension/src/reports/report.ts` (buildReport, toJSON, toCSV con guard de fórmulas, toHtml imprimible sin scripts), `src/components/ReportsView.tsx`, claves `reports.*` EN/ES, test `tests/report.test.ts`. Solo usa los guardados de Space Research (NTRS). La lógica pura se ejecutó con tsx; el último entorno NO tenía red, así que `npm install`, `npm run build`, `npm test` (vitest) y la carga en Chrome están SIN ejecutar tras este cambio: hazlo primero. Pendiente de 4a: incluir misiones y respuestas de Orbital AI en informes, gráficos, PDF nativo (p. ej. pdf-lib), guardar informes en el backend (tabla reports).
Los módulos Orbital AI (UI) y Earth (`src/components/ModuleView.tsx`) siguen siendo pantallas informativas "En desarrollo".
Comandos: `npm install`, `npm run build` (tsc + vite), `npm test` (vitest), `npm run zip`.
Hay un test que exige que EN y ES tengan las mismas claves: mantenlo en verde.

## Tu trabajo, por orden
**Etapa 2 — Completada en código (ver estado). Solo revisar si el usuario reporta fallos en las pruebas manuales.**
- Space Research (ya implementado, ver arriba; amplía solo si falta algo). Descripción original: buscador de publicaciones/informes técnicos (NASA Technical Reports Server y otras fuentes abiertas), con fecha, fuente, enlace al original, filtros, favoritos (por ahora en `chrome.storage.local`) y comparación de dos o más resultados.
- Mission Explorer: misiones con nombre, organización, objetivo, estado (activa/finalizada/planificada/cancelada), fechas, destino y fuente original. Solo imágenes con licencia verificada. Elige fuentes abiertas reales tras leer su documentación vigente (p. ej. NASA Open APIs, NTRS, Wikidata/otras) y documenta licencias y límites de uso.
- Las llamadas a APIs pueden hacerse desde la extensión solo si la API es pública, sin clave privada y con CORS; si exige clave, va por backend (Etapa 3). Pide host permissions de forma opcional (`optional_host_permissions`) y explícalo en la UI.
- Estados de carga, vacío y error claros (el error dice qué pasó y cómo solucionarlo). Caché local con caducidad.
- Tests unitarios de parsers/normalizadores con respuestas reales guardadas como fixtures, y prueba manual cargando `dist` en Chrome. Si no puedes ejecutar Chrome, dilo.

**Etapa 3 — YA HECHA en código (ver estado); solo completar lo pendiente indicado arriba.** Especificación original: Node + TypeScript, API REST, PostgreSQL (valora Supabase), migraciones, tablas USERS, SUBSCRIPTIONS, RESEARCH, REPORTS, FAVORITES, AI_USAGE con políticas de acceso por usuario (RLS), validación de entradas, rate limiting, logs de errores, copias de seguridad. Proxy de IA (las claves nunca en la extensión), con herramientas controladas para consultar fuentes, referencias reales, distinción entre confirmado/hipótesis/estimación, reconocimiento de falta de información, límites de consumo y control de costes, sin enviar datos personales innecesarios.
**Etapa 4 — Earth Intelligence e informes**: mapa interactivo con NASA GIBS y otras fuentes geoespaciales públicas (filtro por lugar y fecha, comparación de periodos, metadatos; sin afirmar detecciones que la resolución no permita). Informes con resumen, datos, metodología, resultados, limitaciones y bibliografía, exportables a PDF, CSV y JSON.
**Etapa 5 — Cuentas y pagos**: autenticación segura, planes Free (0 €), Explorer (9,99 €/mes), Professional (19,99 €/mes) y Enterprise (a medida) con Stripe Checkout y Billing, webhooks verificados en servidor, historial de pagos, cancelaciones, errores de pago. Los derechos Premium se verifican siempre en el backend. No activar cobros reales hasta probar todo en modo test.
**Etapa 6 — Calidad y publicación**: pruebas unitarias, de integración y E2E; permisos; seguridad; rendimiento; idiomas; sin enlaces rotos ni botones muertos. Web comercial (inicio, producto, funcionalidades, investigación, precios, FAQ, contacto, login, registro, privacidad, términos) con capturas reales, sin testimonios ni cifras inventadas. Paquete para Chrome Web Store: manifest validado, ZIP, iconos, capturas, descripciones EN/ES, justificación de permisos, declaración de privacidad, guía de publicación. Todo el código en el paquete (sin código remoto).

## Al terminar cada etapa entrega
1. Los archivos actualizados (ZIP del proyecto sin `node_modules`).
2. Informe: qué está hecho, qué se ha probado y cómo, qué falla o queda pendiente, qué credenciales o servicios externos debo aportar (con dónde obtenerlos y qué variable de entorno usar), y costes externos.
3. Un nuevo `documentation/HANDOFF_PROMPT.md` actualizado por si hay que relevar de nuevo.

Si te quedas sin espacio, para en un punto estable, deja el proyecto compilando y escribe ese prompt de relevo antes de agotarte.

Empieza leyendo el proyecto adjunto y confirma la Etapa 1 ejecutando `npm install && npm run build && npm test` en `/extension`.


## Primera versión para Chrome Web Store (alcance recortado)
El menú solo muestra Research, Missions y Reports (Orbital AI y Earth ocultos hasta que existan). Textos de ayuda/bienvenida/cuenta corregidos para no prometer IA ni cuentas. Scripts en `scripts/` (check-apis.sh, check-manifest.mjs, release.sh, screenshots.mjs), política en `docs/privacy.html` (con campos [COMPLETAR]), ficha y guía en `documentation/store/`. Sin ejecutar en un entorno con red: check-apis.sh, release.sh y screenshots.mjs están sin probar; check-manifest.mjs sí se ejecutó. El nombre (ORBITALUX vs Orbital Intelligence) sigue sin decidir.

## Nombre decidido
El producto se llama **ORBITALUX** (decisión del usuario). Los textos visibles, manifest, política y ficha ya usan ORBITALUX. Los nombres internos de paquetes npm (`orbital-intelligence-*`) y el repositorio `ORVITALUX` (con V, posible errata) no se han renombrado. El logotipo de la extensión es el original; la maqueta `assets/concept-orbitalux.png` usa otro diseño y no está implementada.
