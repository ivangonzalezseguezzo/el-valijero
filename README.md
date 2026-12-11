# El Valijero

Juego multijugador en tiempo real de deducción política en rondas de 30 segundos, hecho con React y Supabase (Auth anónimo, RLS, RPCs y Realtime) en el Supabase Builder Day 2026.

## Compartir un resultado

Al terminar cada ronda, **Compartir resultado** publica una tarjeta y comparte el link `/s/<id>`. En WhatsApp o X ese link muestra su propia imagen: el Valijero de la ronda y cómo terminó, o el podio en el boletín final.

- `supabase/tarjetas_publicas.sql`: tabla pública aparte con lo que se ve en la tarjeta (apodos, avatares, montos), sin ids de usuarios ni el código de la sala. Solo la llena `publicar_tarjeta()`, cuando la ronda ya terminó.
- `api/s.ts`: responde a los lectores de links con las etiquetas de ese resultado y manda a las personas al juego. `vercel.json` le pasa `/s/:id`.
- `api/og.tsx`: dibuja la imagen 1200×630 con `@vercel/og`, fijado en 1.0.1 porque la 1.0.3 pide un `hb.wasm` que no trae.

## Pruebas

| Comando | Qué prueba |
|---|---|
| `npm run build` | Tipos y build. |
| `npm run probar:reglas` | 15 reglas contra la base real con tres personas anónimas: nadie lee las tablas directo, el Valijero no ve la obra, un ministro no ve quién es el Valijero ni la 💼, nadie toca el reparto de otro. Usa `.env.local` con la clave publicable. |
| `npm run servir` y, en otra terminal, `npm run e2e` | Juega una ronda con bots desde la pantalla, comparte el resultado y verifica que el link tenga su tarjeta y su imagen 1200×630. Con `DEMO_URL=https://el-valijero.vercel.app npm run e2e` corre contra producción. |

Las dos pruebas juegan contra la base real y dejan salas de prueba (apodos `prueba-reglas`, `E2E`).
