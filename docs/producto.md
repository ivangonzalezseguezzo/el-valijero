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

## Riesgo de diseño a probar

La partida offshore suele ser absurda a simple vista ("Importación de autos de lujo"), así que los Ministros la evitan y cualquier ficha ahí delata. El carpetazo es la única coartada, y con menos de 5 jugadores hay uno solo. Probar 3 o 4 rondas con personas: si el Valijero cae casi siempre que toca la 💼, reescribir esas partidas para que sean dudosas en vez de ridículas (por ejemplo, "Consultoría de factibilidad").
