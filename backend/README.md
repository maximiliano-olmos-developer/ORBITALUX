# Backend

Fastify + TypeScript + PostgreSQL. Autenticación con tokens de Supabase verificados en el servidor.

## Endpoints (todos salvo /health requieren `Authorization: Bearer <token>`)
`GET /health` · `GET /me` · `GET|POST /research`, `GET|DELETE /research/:id` · `GET|POST /favorites`, `DELETE /favorites/:id` · `GET|POST /reports`, `GET|DELETE /reports/:id` · `POST /ai/ask {question, lang}`

## Orbital AI: cómo evita inventar
1. El servidor busca la pregunta en NASA NTRS y obtiene hasta 5 registros reales con resumen.
2. Solo envía al modelo la pregunta y esos resúmenes numerados. No envía identificadores del usuario.
3. El modelo debe responder en JSON con afirmaciones etiquetadas `confirmed`, `hypothesis` o `estimate`, citando números de fuente.
4. El servidor descarta números de fuente inexistentes, degrada a `unsupported` las afirmaciones "confirmadas" sin cita y construye las referencias a partir de los registros recuperados, nunca del texto del modelo.
5. Si no hay fuentes, responde que no hay información suficiente sin llamar al modelo ni gastar cuota.
Limitación: en esta versión solo responde con lo que aparece en NTRS (astronomía y aeronáutica de la NASA). No responde preguntas generales.

## Control de costes y abuso
Cuota diaria por plan, tope global diario de tokens, `max_tokens` 1200, pregunta de hasta 1000 caracteres, límite de 120 peticiones/min por IP y 10 peticiones/min de IA por usuario. Los errores internos se registran en el servidor y el cliente solo recibe un mensaje genérico.

## Pruebas
```bash
npm test                                    # IA y lógica pura; las de base de datos se omiten
TEST_DATABASE_URL=postgresql://... npm test # incluye migraciones, RLS y API (usa una base de datos VACÍA de pruebas: la borra)
```
