# Base de datos

PostgreSQL (pensado para Supabase). Migraciones en `migrations/`, aplicadas en orden por `backend` (`npm run migrate`).

## Correspondencia con las entidades del PROMPT MAESTRO
| Spec | Tabla | Notas |
|---|---|---|
| USERS | `profiles` (+ `auth.users` de Supabase) | `nombre`=name, `idioma`=language, `fecha_registro`=created_at, `estado`=status |
| SUBSCRIPTIONS | `subscriptions` | `proveedor_pago`=payment_provider |
| RESEARCH | `research` | `fuentes`=sources (jsonb) |
| REPORTS | `reports` | |
| FAVORITES | `favorites` | `elemento`=item (jsonb), `categoría`=category |
| AI_USAGE | `ai_usage` | `consumo` = input_tokens + output_tokens |

## Seguridad
- RLS activa en todas las tablas: cada usuario solo ve y modifica sus filas.
- Suscripciones y consumo de IA son de solo lectura para el usuario; solo las escribe el backend o los webhooks de pago.
- El usuario no puede cambiar su `status`.
- El backend se conecta con un rol que se salta RLS (rol `postgres` o `service_role`), así que **el backend siempre filtra por `user_id` verificado**; RLS protege el acceso directo desde Supabase.

## Pruebas
`test/supabase_shim.sql` simula el esquema `auth` de Supabase SOLO para probar en PostgreSQL normal. No ejecutar en Supabase.
