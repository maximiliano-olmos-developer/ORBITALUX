# Credenciales y servicios externos (Etapa 3)

Nunca pongas estas claves en la extensión ni en el repositorio. Van en `backend/.env` (local) o en las variables de entorno de tu hosting.

| Variable | Qué es | Dónde obtenerla |
|---|---|---|
| `DATABASE_URL` | Cadena de conexión a PostgreSQL | Supabase: Project Settings > Database > Connection string. Usa la conexión con el rol `postgres` desde el servidor (nunca desde la extensión). |
| `SUPABASE_JWKS_URL` | Clave pública para verificar tokens (proyectos con claves de firma asimétricas) | Supabase: Project Settings > JWT / API. Comprueba en su documentación vigente la URL de JWKS de tu proyecto. |
| `SUPABASE_JWT_SECRET` | Secreto HS256 (proyectos con secreto compartido heredado) | Mismo apartado. Usa solo una de las dos variables, según cómo firme tu proyecto. |
| `ANTHROPIC_API_KEY` | Clave del proveedor de IA | console.anthropic.com > API keys. Pon un límite de gasto mensual en esa consola. |
| `AI_MODEL` | Modelo a usar | Por defecto `claude-sonnet-5-5`. Compruébalo en la documentación de modelos antes de producción. |
| `AI_DAILY_TOKEN_BUDGET` | Tope global de tokens por día (UTC) | Lo decides tú. Al alcanzarlo, la IA responde 503 hasta el día siguiente. |
| `ALLOWED_ORIGINS` | Orígenes CORS permitidos | `chrome-extension://<ID de tu extensión>` (el ID aparece en chrome://extensions). |

## Pasos para ponerlo en marcha
1. Crea un proyecto en Supabase y copia las credenciales anteriores a `backend/.env` (plantilla: `.env.example`).
2. `cd backend && npm install && npm run migrate` aplica `database/migrations`. En Supabase la migración usa su esquema `auth` real; **no** ejecutes `database/test/supabase_shim.sql`.
3. `npm run build && npm start` (o despliega en el hosting que elijas, siempre con HTTPS).
4. Activa las copias de seguridad del propio Supabase. `deployment/backup.sh` genera además un volcado lógico del esquema `public`; al restaurarlo hace falta que exista el esquema `auth` (en Supabase existe).

## Costes externos orientativos (verifica precios actuales)
Supabase (plan gratuito o de pago según uso), hosting del backend, proveedor de IA (por tokens; el tope diario te protege), dominio. Stripe y Chrome Web Store (tarifa única de desarrollador) llegarán en etapas posteriores.
