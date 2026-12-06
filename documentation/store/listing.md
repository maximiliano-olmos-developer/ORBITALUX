# Ficha de Chrome Web Store (borrador)

Nombre (máx. 75): **Orbital Intelligence**  ← cambiar aquí si eliges ORBITALUX (y en `extension/public/_locales/*/messages.json`)
Categoría sugerida: Educación (elige la más parecida que ofrezca el panel).

## English
Short description (máx. 132):
`Search NASA technical reports, explore space missions and build reports. Independent tool, no account, no tracking.`

Detailed description:
```
Orbital Intelligence is an independent research tool for science and space, in your browser's side panel.

• Research – search NASA's public technical reports (NTRS) by topic and year, save publications and compare up to three.
• Missions – explore space missions from Wikidata: operator, launch and end dates, destination, with a link to the original record.
• Reports – turn the publications you saved into a structured report and export it as JSON, CSV or a printable page (save as PDF from your browser).

Privacy first: no account, no analytics, no tracking. Your saved items stay on your device. The extension never reads the pages you visit or your history. Access to the data sources is optional and requested only when you use them.

Every result shows its source and links to the original record. Mission status is derived from dates and may be incomplete; the app says so.

Orbital Intelligence is an independent product. It is not affiliated with or endorsed by NASA, Wikimedia or any space agency.
```

## Español
Descripción corta (máx. 132):
`Busca informes técnicos de NASA, explora misiones espaciales y crea informes. Herramienta independiente, sin cuenta ni rastreo.`

Descripción detallada:
```
Orbital Intelligence es una herramienta independiente de investigación científica y espacial, en el panel lateral de tu navegador.

• Research – busca informes técnicos públicos de NASA (NTRS) por tema y año, guarda publicaciones y compara hasta tres.
• Missions – explora misiones espaciales de Wikidata: operador, fechas de lanzamiento y fin, destino, con enlace al registro original.
• Reports – convierte las publicaciones guardadas en un informe estructurado y expórtalo en JSON, CSV o página imprimible (guárdala como PDF desde el navegador).

Privacidad primero: sin cuenta, sin analítica, sin rastreo. Lo que guardas se queda en tu dispositivo. La extensión nunca lee las páginas que visitas ni tu historial. El acceso a las fuentes de datos es opcional y solo se pide al usarlas.

Cada resultado muestra su fuente y enlaza al registro original. El estado de las misiones se deduce de las fechas y puede estar incompleto; la aplicación lo avisa.

Orbital Intelligence es un producto independiente. No está afiliado ni respaldado por NASA, Wikimedia ni ninguna agencia espacial.
```

## Propósito único (campo "Single purpose")
Buscar y organizar información científica y espacial pública y exportarla como informes.

## Justificación de permisos
- `sidePanel`: muestra toda la interfaz en el panel lateral de Chrome.
- `storage`: guarda en el dispositivo el idioma, las publicaciones guardadas y la caché de búsquedas.
- Acceso opcional a `https://ntrs.nasa.gov/*`: enviar la búsqueda del usuario a la API pública de NASA NTRS. Se solicita solo al usar Research.
- Acceso opcional a `https://query.wikidata.org/*`: enviar la consulta del usuario al servicio SPARQL público de Wikidata. Se solicita solo al usar Missions.
- Sin acceso a pestañas, historial, cookies ni contenido de páginas. Sin código remoto.

## Privacidad (pestaña "Privacy practices")
- Política: URL pública de `docs/privacy.html` (ver PUBLISH.md).
- Datos que recopila el desarrollador: ninguno. Las palabras de búsqueda se envían directamente a NTRS/Wikidata. Revisa con un abogado cómo declararlo en el formulario.
- Confirma: no vendes datos, no los usas para fines ajenos al propósito único, no ejecutas código remoto.
