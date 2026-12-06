# Orbital Intelligence

Explore the planet. Understand the universe.
Independent science and space research product (Chrome extension first). Not affiliated with NASA or any space agency.

## Estado: Etapa 1 completada (base de la extensión)
Ver `documentation/ROADMAP.md` y `documentation/HANDOFF_PROMPT.md`.

## Instalar y probar la extensión (modo desarrollador)
```bash
cd extension
npm install
npm run build        # comprueba tipos y genera extension/dist
npm test             # tests unitarios (i18n)
```
1. Abre `chrome://extensions` y activa **Modo de desarrollador**.
2. Pulsa **Cargar descomprimida** y elige `extension/dist`.
3. Pulsa el icono de la extensión y luego **Abrir panel lateral**.

Requiere Chrome 116 o superior (Side Panel API).

## Carpetas
extension (hecho) · backend, frontend, database, deployment (vacías, etapas 3-6) · assets (logo) · tests · documentation
