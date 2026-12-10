# El Valijero: perfil visual

Decisiones tomadas el 2026-12-10. Referencia: `colores.png` (opción C) y `letras.png` (opción 1). Esas láminas combinan cada eje por separado; la combinación final es C + 1.

## Identidad
- **Mundo:** expediente judicial para jugar; las revelaciones y allanamientos irrumpen como placa de noticiero.
- **Humor:** comedia absurda.
- **Voz:** locutor exagerado ("¡ESCÁNDALO! ¡Desaparecieron 30 palos!"), en voseo.
- **Símbolo:** valija entreabierta con billetes.

## Colores
| Uso | Hex |
|---|---|
| Fondo (verde oscuro) | `#0e2a20` |
| Panel / papel | `#f1e9d0` |
| Texto sobre papel | `#14261e` |
| Texto sobre fondo | `#f1e9d0` |
| Acento principal (dorado) | `#c9a227` |
| Texto sobre dorado | `#14140f` |
| Acento secundario (verde billete) | `#4fae72` |

Falta definir el color de alerta (allanamiento, últimos 5 s) y verificar contraste AA.

## Tipografía
- Titulares, reloj y botones: **Anton**, en mayúsculas.
- Texto corrido: **Inter**.

## Estilo
- **Avatares:** 8 ministros inventados, caricatura 2D, trazo grueso y cabeza grande. Sin parecido con personas reales.
- **Textura:** media. Papel en los expedientes, sellos y algún clip; botones limpios.
- **Movimiento:** calmo al jugar; golpes puntuales (sellazo, temblor) en allanamiento y revelaciones. Respetar `prefers-reduced-motion`.
- **Sonido:** ninguno.

## Demo
- Celulares para jugar y proyector para la sala y las revelaciones.
- **Momento estrella:** el allanamiento (placa ÚLTIMO MOMENTO, sello ALLANADO sobre la cara del Valijero, temblor).
- **Prioridad si falta tiempo:** la pantalla de juego en el celular.

## Piezas
1. Logo y 8 avatares
2. Placa con QR para entrar a la sala
3. Video promo de 15 a 20 s, sin sonido, con texto
4. Slides del pitch

## Entrega
Todo queda en `diseno/`. La sesión de código lo integra; la sesión visual no edita `src/`.

## Base de calidad
Diseño desde 360 px, contraste ≥ 4.5:1, áreas táctiles de 44 px, estados de carga, vacío y error en cada pantalla.
