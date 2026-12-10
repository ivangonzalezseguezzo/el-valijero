# Ajustes de producto

Basado en `src/App.tsx` y `supabase/setup.sql` tal como estaban al escribir esto. Ordenado por impacto en la demo: hacer de arriba hacia abajo y cortar donde se acabe el tiempo.

## 1. Que se entienda sin explicación

Hoy el Ministro no ve ningún objetivo: ve el nombre de la obra y cuatro botones. Una persona nueva no sabe qué hacer en 15 segundos.

Agregar una línea fija debajo de la tarjeta de rol, que cambia según fase y rol:

| Fase | Ministro | Valijero |
|---|---|---|
| Memo (3 s) | Uno de ustedes no sabe cuál es la obra y se está llevando la plata. | Sos vos. Poné plata en la 💼 sin que se note. |
| Reparto | Gastá como alguien que conoce la obra. | Cada ficha en la 💼 son $20M. Copiá al resto para disimular. |
| Allanamiento | Tocá a quien gastó raro. Si lo agarran, cobrás $25M. | Acusá a otro. Si hay empate, zafás. |

## 2. Que la partida termine

Hoy las rondas siguen para siempre y nunca hay ganador.

- Partida de 3 rondas. El encabezado dice `Ronda 1/3`.
- Después del fallo de la ronda 3, el botón es **Ver boletín final**: ganador grande, ranking y **Nueva gestión** (puntajes a cero).
- Sin títulos honoríficos por ahora.

## 3. Que el fallo explique los puntos

Hoy aparece `+$55M` sin motivo y la gracia se pierde. Una frase por fila:

- Valijero que zafa: `Desvió 2 fichas (+$40M) · impunidad (+$15M)`
- Valijero atrapado: `Allanado: $0`
- Ministro que acertó: `Lo cazó (+$25M)`, y si cumplió el carpetazo: `· carpetazo (+$10M)`
- Ministro con carpetazo cuando el Valijero zafa: `Cobró su carpetazo (+$15M)`

Además, mostrar cuál era la partida 💼 en el fallo (el servidor ya la manda).

## 4. Entrar en un toque

Para que el jurado juegue desde el celular:

- En el lobby, botón **Copiar invitación** con un enlace `?sala=CODE`, y un QR si sobra tiempo.
- Al abrir ese enlace, el código ya viene cargado y el botón principal es **Entrar**.
- Guardar la sala en `localStorage`: hoy, si alguien recarga, queda afuera de la pantalla de juego.

## 5. Ocultar los atajos de demo

`demo: ser Valijero / ser Ministro` se ve en pantalla para cualquier anfitrión y parece trampa. Mostrarlos solo con `?demo=1` en la URL.

## Queda afuera

Comprar Juez, los 4 modificadores de Cadena Nacional y los títulos del podio. Si todo lo anterior está listo, el primero a sumar es **Comprar Juez**: es un solo botón y genera un momento visible en la demo.

## Simulación de la demo con bots (10-12, código del commit e3da69a)

Recorrido: crear sala → agregar bots → "ser Valijero" → 3 rondas → boletín final. Ordenado por impacto en la demo.

1. **Lobby: hacen falta 2 clics en "Agregar Bot" antes de poder empezar.** Reemplazar por un botón **"Jugar con bots"** que complete hasta 4 jugadores y arranque. Ahorra 10 segundos del pitch.
2. **La tabla de auditoría se desborda en el celular.** Tiene 6 columnas con nombres largos de partidas. En las columnas, mostrar solo la letra [A] a [D] (con 💼 en la offshore) y debajo la leyenda con los nombres.
3. **Después de firmar no pasa nada durante hasta 8 segundos** (los bots firman entre el segundo 1 y el 8). Mostrar "Esperando que firme el gabinete…" y quiénes faltan.
4. **El radar casi no se mueve con bots.** Sus fichas cuentan recién cuando firman, todas juntas. Con bots, que el radar las sume de a una en los segundos previos a la firma: es lo que más luce en la demo como Valijero.
5. **El carpetazo cae en cualquier partida**, a veces en la obvia, y entonces no sirve de coartada. Que el 50 % de las veces apunte a la partida offshore: así una ficha ahí deja de ser prueba.
6. **El fallo dice por qué, pero no cuánto.** "Desvió 2 fichas + impunidad" debería decir "+$40M + $15M". Los montos ya están en `points`.
7. **El boletín final solo muestra al ganador.** Faltan los títulos que eligió el usuario: "Rey de las Offshore" (Valijero que más se llevó sin caer) y "Fiscal Implacable" (más allanamientos acertados). Se calcula en el cliente si se guarda el historial de las 3 rondas; si no, va en `get_state`.
8. **Al recargar la página se pierde la partida**: la sesión no se guarda. Guardar `room_id` y `code` en `localStorage`.
9. **Falta el selector ES/EN** que pidió el usuario.

Cosas que funcionan bien: las instrucciones por fase, el sello del fallo, "La 💼 era…", las 3 rondas con reinicio de puntajes y la portada.

Balance a vigilar: el Valijero que no pone ninguna ficha en la 💼 cobra igual $15M de impunidad, y los bots solo sospechan el 20 % de las veces. Si en las pruebas "no robar" gana seguido, que la impunidad sea solo con al menos 1 ficha en la 💼.

## Riesgo de diseño a probar

La partida offshore suele ser absurda a simple vista ("Importación de autos de lujo"), así que los Ministros la evitan y cualquier ficha ahí delata. El carpetazo es la única coartada, y con menos de 5 jugadores hay uno solo. Probar 3 o 4 rondas con personas: si el Valijero cae casi siempre que toca la 💼, reescribir esas partidas para que sean dudosas en vez de ridículas (por ejemplo, "Consultoría de factibilidad").
