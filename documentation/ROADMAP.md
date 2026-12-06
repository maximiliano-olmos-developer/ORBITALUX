# Hoja de ruta

| Etapa | Contenido | Estado |
|---|---|---|
| 1 | Arquitectura, identidad, extensión base (manifest MV3, side panel, popup, ajustes, cuenta, ayuda, i18n EN/ES) | Hecha. Compila y pasa tests unitarios. NO probada aún cargada en Chrome. |
| 2a | Space Research con NASA NTRS: búsqueda, filtro por años, favoritos, comparación (3 máx.), caché | Código hecho. 15 tests unitarios pasan (respuestas simuladas basadas en la documentación). NO probada contra ntrs.nasa.gov real ni cargada en Chrome. |
| 2b | Mission Explorer con Wikidata: búsqueda por nombre, estado derivado de fechas, operador, destino, enlace al registro | Código hecho. 11 tests unitarios (fixture sintético). NO probada contra Wikidata real ni cargada en Chrome. Sin imágenes ni estado "cancelada" (ver SOURCES.md). |
| 3 | Backend Node/TS, PostgreSQL con RLS, proxy de IA (Orbital AI) con cuotas y referencias | Código hecho. 31 pruebas pasan (18 contra PostgreSQL 16 real: migraciones, RLS, API, cuotas). NO probado: Supabase real, verificación de tokens con JWKS, llamada real a Anthropic y a NTRS, despliegue. Extensión aún sin conectar al backend (necesita cuentas, Etapa 5). |
| 4a | Informes (`extension/src/reports`, `ReportsView`): informe construido solo a partir de los guardados del usuario; exportación JSON, CSV (con protección frente a inyección de fórmulas) y versión HTML imprimible (PDF vía Imprimir > Guardar como PDF) | Código hecho. La lógica pura se ejecutó con tsx (OK). `tsc`, `vite build`, vitest y la UI NO se han ejecutado en este entorno (sin red). Sin informes sobre misiones ni con IA todavía; sin PDF nativo. |
| 4b | Earth Intelligence (mapa + NASA GIBS, filtro lugar/fecha, comparación de periodos, metadatos) | Pendiente |
| 5 | Cuentas, planes y Stripe (Checkout, Billing, webhooks verificados) | Pendiente |
| 6 | Pruebas E2E, web comercial, textos legales (revisión por abogado), paquete Chrome Web Store | Pendiente |

## Limitaciones conocidas de la Etapa 1
- Los 5 módulos son pantallas informativas marcadas "En desarrollo"; no hay funciones simuladas.
- Cuenta y planes no existen todavía.
- No se ha cargado en un Chrome real ni hecho capturas.
- Idiomas: la arquitectura admite más (añadir `src/locales/<código>.json` y registrarlo en `src/shared/i18n.ts`).
