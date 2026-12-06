# Fuentes de datos

## NASA Technical Reports Server (NTRS) — en uso (Space Research)
- Endpoint: `POST https://ntrs.nasa.gov/api/citations/search` (JSON). Sin clave.
- Documentación consultada: "NASA STI OpenAPI Documentation" (actualizada 22/11/2022) y descripción OpenAPI en `https://ntrs.nasa.gov/api/openapi-yaml`. La documentación en PDF tiene años: hay que revisarla de nuevo antes de publicar.
- Límites: 500 peticiones cada 15 minutos y tope de 10.000 registros por consulta. La extensión cachea resultados 1 hora.
- Condiciones: la atribución no es obligatoria pero se solicita ("Data provided by NASA Scientific and Technical Information Program"); está en la interfaz. Para compartir se enlaza la página del registro (`ntrs.nasa.gov/citations/{id}`), no se copian ni redistribuyen los PDF. Cada registro muestra si NTRS lo marca como `PUBLIC_USE_PERMITTED`.
- Permiso: `optional_host_permissions` para `https://ntrs.nasa.gov/*`, solicitado al usuario con un clic.
- No se ha verificado contra el servicio real desde el entorno de desarrollo (sin acceso de red a ese dominio). Pendiente de prueba manual.

## Wikidata Query Service — en uso (Mission Explorer)
- Endpoint: `GET https://query.wikidata.org/sparql?format=json&query=...`. Sin clave. Datos bajo CC0.
- Límites documentados por Wikimedia: consulta con límite de 60 s y tope de uso por cliente. La extensión usa un tiempo máximo de 30 s, caché de 24 h y como máximo 50 resultados por búsqueda.
- Política de User-Agent: el navegador no permite fijar la cabecera `User-Agent`; se envía la del propio Chrome. Vigilar si Wikimedia endurece la política y, en ese caso, mover la consulta al backend (Etapa 3) con un User-Agent identificable.
- Consulta: instancias directas (P31) de misión espacial (Q2133344), sonda espacial (Q26529), telescopio espacial (Q148578) y vuelo espacial tripulado (Q752783), filtradas por nombre en inglés. Fechas: lanzamiento P619; fin = P620, P621 o P582. Operador P137. Destino P1444 (sin verificar que esté bien poblado).
- **Estado derivado, no oficial**: `ended` (fecha de fin registrada), `planned` (lanzamiento futuro), `launched` (lanzada sin fin registrado, puede haber terminado), `unknown`. Wikidata no permite distinguir misiones activas de canceladas con fiabilidad.
- **Imágenes: no incluidas.** Las imágenes de Wikimedia Commons tienen licencia propia por archivo; hasta verificarla por archivo (API de Commons) no se muestran.
- Permiso opcional: `https://query.wikidata.org/*`.
- No verificado contra el servicio real desde el entorno de desarrollo. Los identificadores de clases y propiedades se confirmaron solo parcialmente (P619, P620, P621 y Q2133344 con fuentes externas; el resto por conocimiento previo).
