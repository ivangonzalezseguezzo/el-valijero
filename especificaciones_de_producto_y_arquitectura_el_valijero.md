# Especificaciones de Producto y Arquitectura Técnica: **EL VALIJERO**

> **Objetivo del documento:** Prompt maestro y arquitectura técnica completa para desarrollar el MVP de **El Valijero**, un juego multijugador web de deducción política, desvío de fondos y psicología inversa en partidas frenéticas de **30 segundos**, diseñado para lucir **Supabase** (Postgres, RLS, RPCs, Realtime Presence y Broadcast) en un hackathon.

## 1. Visión del Producto

### 1.1. Concepto Central

**El Valijero** es un thriller político humorístico en tiempo real. Un grupo de jugadores asume el rol de **Ministros** encargados de repartir el presupuesto de una **Obra Pública Secreta** entre 4 partidas presupuestarias, mientras un infiltrado (**El Valijero**) no conoce cuál es la obra real, pero posee un **radar de licitación en vivo** y una **Cuenta Offshore** para desviar fondos sin ser descubierto.

### 1.2. Pilares de Diseño

* **Mecánica de 3 Fichas (Grises y Lavado de Dinero):** A diferencia de juegos de un solo clic, cada jugador reparte **3 fichas de presupuesto ($10M cada una)** entre 4 botones. Esto permite al Valijero camuflarse poniendo 1 o 2 fichas donde va la mayoría y desviar 1 o 2 hacia su cuenta offshore.

* **Anti-Repetitividad Estructural:** Mediante **Carpetazos** (objetivos secretos que obligan a Ministros inocentes a gastar en ítems sospechosos) y **Modificadores de Cadena Nacional** en cada ronda, nunca hay dos rondas iguales y siempre existe duda razonable en la mesa.

* **Cero Fricción:** Acceso inmediato con **Supabase Anonymous Auth** (nickname + avatar político caricaturesco), sin texto libre y con partidas de **3 rondas de 30 segundos** con ranking individual.

* **Estética "Noticiero / Boletín Oficial Caótico":** Interfaz estilo placa de última hora de TV / expediente judicial con sellos de *CONFIDENCIAL*, *ALLANADO* y *CAUSA PRESCRIPTA*, optimizada para celulares y proyección en vivo.

## 2. Flujo de Juego y Reglas (Game Loop)

### 2.1. Lobby y Creación de Sala

1. El jugador ingresa su **Nickname** (o genera uno automático, ej. *DiputadoFantasma*) y entra vía `signInAnonymously()`.

2. Crea una sala (código de 4 letras, ej. `VALI`) o se une a una existente.

3. Mínimo **3 jugadores** (ideal 4 a 8). Incluye botón **"Agregar Bot Ministro"** para testear o hacer demos en solitario.

4. Una partida consta de **3 rondas** de 30 segundos. Gana quien acumule más millones en su cuenta personal al finalizar las 3 rondas.

### 2.2. Estructura de una Ronda (30 Segundos)

#### **Fase 1: El Memo Secreto y Cadena Nacional (Segundos 0 a 3)**

* Se sortea una carta de licitación con:

  * `secret_project`: Nombre de la obra real (ej. *"Repavimentación de la Ruta 9"*).

  * `prompt`: Consigna (ej. *"Asigná los $30M del presupuesto"*).

  * `options`: 4 partidas presupuestarias ambivalentes (ej. `["Asfalto y maquinaria", "Señalización vial", "Consultoría en Miami", "Catering de inauguración"]`).

  * `offshore_option_index`: Índice (0 a 3) de la partida vinculada a la cuenta offshore del Valijero en esa ronda.

* Se sortea un **Modificador de Cadena Nacional** (ver sección 2.4).

* **Reparto de Roles:**

  * **Ministros (N - 1 jugadores):** Ven el `secret_project`, la consigna y los 4 botones. A **1 o 2 Ministros** se les asigna además un **Carpetazo** secreto (ej. *"Tenés un primo en el catering: poné al menos 1 ficha en [D] Catering o perdés puntos"*).

  * **El Valijero (1 jugador):** No ve el `secret_project` (ve `EXPEDIENTE CLASIFICADO #402`), pero ve un ícono discreto de **Valija 💰** sobre el botón correspondiente a `offshore_option_index`.

#### **Fase 2: Reparto de Presupuesto y Radar (Segundos 3 a 18 — 15s)**

* Cada jugador tiene **3 fichas ($10M c/u)** para distribuir tocando los 4 botones (puede poner las 3 en un mismo botón o repartirlas, salvo que un modificador lo impida) y luego confirma (o se bloquea automáticamente al segundo 18).

* **Indicadores en vivo para todos:** Se muestran los avatares arriba con cuántas fichas ya colocó cada jugador (`0/3`, `2/3`, `✅ Listo`) y su tiempo de cierre.

* **Superpoder del Valijero — "Radar de Licitación":**

  * Mientras los Ministros tocan botones, el Valijero ve barras de calor en tiempo real sobre los 4 botones (`Frío`, `Tibio`, `Caliente 🔥`) reflejando dónde está entrando el dinero de la sala.

  * *Dilema:* Si mete sus 3 fichas directo en su botón con Valija 💰, queda regalado en la auditoría. Debe "lavar" el gasto copiando parcialmente a la mayoría.

#### **Fase 3: Auditoría, Soborno y Allanamiento (Segundos 18 a 30 — 12s)**

1. **Apertura de Sobres:** Se revela el `secret_project` a toda la sala y se muestra una matriz clara de cuántas fichas puso cada jugador en cada uno de los 4 botones, junto con su velocidad de respuesta.

2. **Votación de Allanamiento (en vivo):**

   * Todos los jugadores tocan el avatar de quien creen que es **El Valijero** para allanarle el despacho.

   * Los votos de acusación se muestran en tiempo real (los jugadores pueden cambiar su voto hasta el segundo `00:00`).

3. **Poder Especial del Valijero — "Comprar Juez" (1 uso por partida):**

   * Durante los **primeros 6 segundos** de la Fase 3, el Valijero tiene disponible el botón `⚖️ COMPRAR JUEZ`.

   * Al activarlo, **anula 1 voto de acusación en su contra** (lo que puede forzar un empate y hacer que la causa prescriba), a cambio de perder `$15M` de su botín de esa ronda.

### 2.3. Sistema de Puntuación y Resolución

Al llegar a `00:00`, se resuelve la ronda:

* **Caso A: El Valijero escapa (no es el más votado, o hay EMPATE en el primer puesto → "Causa Prescripta"):**

  * **El Valijero gana:** `$20M` por cada ficha lograda en su botón Offshore + `$15M` de bonus por impunidad (menos `$15M` si usó *Comprar Juez*).

  * **Ministros:** `$0M` (excepto quienes hayan cumplido un **Carpetazo**, que cobran `$15M` de comisión).

* **Caso B: El Valijero es allanado (es el jugador más votado sin empate):**

  * **Cada Ministro que lo votó gana:** `$25M` + `$10M` si además cumplió su Carpetazo (si tenía uno).

  * **El Valijero:** `$0M` en esta ronda (conserva lo acumulado en rondas previas).

### 2.4. Modificadores de Cadena Nacional (Variedad en cada ronda)

En cada ronda se activa 1 de estos 4 modificadores globales:

1. **🚨 Auditoría del FMI (`fmi_audit`):** Máximo **1 ficha por botón** (obliga a todos a repartir sus 3 fichas en 3 opciones distintas, facilitando el camuflaje).

2. **📺 Cadena Nacional (`blackout`):** El radar del Valijero permanece apagado durante los primeros **9 segundos** de la Fase 2.

3. **💸 Inflación Galopante (`inflation`):** Las fichas colocadas en los **últimos 5 segundos** valen el doble de millones (premia el riesgo al límite del reloj).

4. **🤝 Pacto de Impunidad (`impunity_pact`):** Si al menos **1 Ministro** pone una ficha en el botón Offshore del Valijero, ambos reciben un bonus extra de `$20M` si el Valijero no es atrapado.

## 3. Stack Tecnológico

* **Frontend:** React + Vite + TypeScript + Tailwind CSS + Framer Motion (sellos judiciales animados, vibración de radar, intercambio de votos) + Lucide React.

* **Backend / BaaS:** **Supabase**

  * **Supabase Auth:** Anonymous Sign-Ins (`signInAnonymously()`).

  * **Postgres Database:** Salas, jugadores, mazo de obras, rondas, asignaciones de fichas y acusaciones.

  * **Row Level Security (RLS):** Bloqueo estricto de lectura directa sobre roles, `secret_project`, `offshore_option_index` y `carpetazos` para evitar trampas inspeccionando la red.

  * **Postgres Functions (RPCs):** Lógica autoritativa del servidor (`SECURITY DEFINER`).

  * **Supabase Realtime:**

    * **Presence:** Estado de conexión, contador de fichas puestas (`0/3` a `3/3`) y acusaciones en vivo.

    * **Broadcast:** Señal del Radar de Licitación hacia el Valijero y alerta visual global cuando se activa `COMPRAR JUEZ`.

## 4. Arquitectura de Base de Datos (Supabase / Postgres)

### 4.1. Esquema de Tablas (`schema.sql`)

```sql
-- 1. Mazo de obras públicas y partidas presupuestarias
CREATE TABLE public_works (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  secret_project TEXT NOT NULL,         -- Ej: "Hospital Modular de Emergencia"
  prompt TEXT NOT NULL,                 -- Ej: "Distribuí los $30M de presupuesto"
  options JSONB NOT NULL,               -- Array de 4 strings
  offshore_option_index INT NOT NULL CHECK (offshore_option_index BETWEEN 0 AND 3),
  category TEXT DEFAULT 'obra_publica',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Salas de juego
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(6) UNIQUE NOT NULL,
  host_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting', -- 'waiting' | 'playing' | 'finished'
  current_round INT NOT NULL DEFAULT 0,
  total_rounds INT NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Jugadores dentro de una sala
CREATE TABLE room_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  nickname TEXT NOT NULL,
  avatar_seed TEXT NOT NULL,
  score INT NOT NULL DEFAULT 0,          -- Millones acumulados ($M)
  has_bribed_judge BOOLEAN NOT NULL DEFAULT false, -- Controla uso único de "Comprar Juez"
  is_bot BOOLEAN NOT NULL DEFAULT false,
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(room_id, user_id)
);

-- 4. Rondas activas e históricas
CREATE TABLE rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  round_number INT NOT NULL,
  work_id UUID REFERENCES public_works(id),
  valijero_user_id UUID NOT NULL,      -- PROTEGIDO POR RLS
  modifier TEXT NOT NULL DEFAULT 'none', -- 'none' | 'fmi_audit' | 'blackout' | 'inflation' | 'impunity_pact'
  phase TEXT NOT NULL DEFAULT 'budgeting', -- 'budgeting' | 'auditing' | 'results'
  phase_ends_at TIMESTAMPTZ NOT NULL,
  judge_bribed_in_round BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Asignaciones privadas de rol y Carpetazos por jugador y ronda
CREATE TABLE round_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID REFERENCES rounds(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  is_valijero BOOLEAN NOT NULL DEFAULT false,
  carpetazo_option_index INT NULL CHECK (carpetazo_option_index BETWEEN 0 AND 3),
  carpetazo_text TEXT NULL,
  UNIQUE(round_id, user_id)
);

-- 6. Presupuesto asignado (3 fichas) y voto de allanamiento
CREATE TABLE round_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID REFERENCES rounds(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  chips JSONB NOT NULL DEFAULT '[0,0,0,0]', -- Array de 4 enteros cuya suma = 3 (ej. [2,1,0,0])
  response_time_ms INT NOT NULL DEFAULT 15000,
  placed_in_last_5s BOOLEAN NOT NULL DEFAULT false,
  accused_user_id UUID NULL,            -- A quién vota allanar en Fase 3
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(round_id, user_id)
);
```

### 4.2. Seguridad Anti-Trampas (RLS + RPC)

Para evitar que un jugador inspeccione el tráfico de red y descubra quién es el Valijero, cuál es la obra secreta o los carpetazos de los demás:

1. **Bloquear lectura directa** de `public_works`, `rounds` y `round_assignments` para `authenticated` mediante RLS (`USING (false)`).
2. Exponer una **Función RPC `get_round_state(p_round_id UUID)`** con `SECURITY DEFINER`:
   * Lee `auth.uid()` y consulta `round_assignments`.
   * Si `is_valijero = true`: devuelve `secret_project: null`, `offshore_option_index: work.offshore_option_index`, `carpetazo: null`.
   * Si `is_valijero = false`: devuelve `secret_project: work.secret_project`, `offshore_option_index: null`, y su `carpetazo` personal si le tocó uno.
   * Cuando `rounds.phase = 'results'`, revela `valijero_user_id`, `secret_project`, `offshore_option_index` y todos los `carpetazos` a la sala completa.

### 4.3. RPCs Principales a Implementar

1. `create_room(p_nickname TEXT, p_avatar TEXT) -> JSON`: Crea la sala, inserta al host en `room_players` y devuelve el código.
2. `join_room(p_code TEXT, p_nickname TEXT, p_avatar TEXT) -> JSON`: Valida sala en `'waiting'` y une al jugador.
3. `add_bot_player(p_room_id UUID) -> UUID`: Inserta un jugador bot en `room_players` con `is_bot = true` para demos rápidas.
4. `start_next_round(p_room_id UUID) -> UUID`:
   * Solo ejecutable por `host_id`.
   * Sortea una obra no jugada de `public_works` y un modificador aleatorio (`fmi_audit`, `blackout`, `inflation`, `impunity_pact`).
   * Elige aleatoriamente 1 `valijero_user_id` y asigna `carpetazo` a 1 o 2 Ministros (apuntando a opciones distintas a las obvias).
   * Crea la ronda con `phase = 'budgeting'` y `phase_ends_at = now() + interval '18 seconds'`.
   * Genera automáticamente las `round_allocations` coherentes para cualquier bot presente en la sala.
5. `submit_budget(p_round_id UUID, p_chips JSONB, p_response_time_ms INT)`:
   * Valida que la suma de `p_chips` sea `3` (y si `modifier = 'fmi_audit'`, que ningún elemento sea `> 1`).
   * Guarda en `round_allocations`. Si todos los jugadores ya enviaron su presupuesto, adelanta la ronda a `phase = 'auditing'` (`phase_ends_at = now() + interval '12 seconds'`).
6. `bribe_judge(p_round_id UUID)`:
   * Verifica `auth.uid() = valijero_user_id`, `has_bribed_judge = false` y `phase = 'auditing'`.
   * Marca `has_bribed_judge = true` en `room_players` y `judge_bribed_in_round = true` en `rounds`.
7. `submit_accusation(p_round_id UUID, p_accused_user_id UUID)`: Actualiza `accused_user_id` en `round_allocations`.
8. `resolve_round(p_round_id UUID)`:
   * Cuenta los votos de allanamiento; si `judge_bribed_in_round = true`, resta 1 voto al total recibido por el Valijero.
   * Evalúa si hay empate o si el Valijero escapa vs. es allanado.
   * Calcula los millones ganados (aplicando bonos de `inflation`, `impunity_pact` y cumplimiento de `carpetazos`), actualiza `room_players.score` y pasa la ronda a `phase = 'results'`.

## 5. Arquitectura de Tiempo Real (Supabase Realtime)

Se utiliza un único canal por sala: `room:${roomCode}`.

### 5.1. Realtime Presence (`channel.track`)

Sincroniza estado efímero de cada jugador en vivo:

```ts
interface PlayerPresence {
  user_id: string;
  nickname: string;
  avatar_seed: string;
  chips_placed: number;           // 0, 1, 2 o 3 (en vivo)
  is_locked: boolean;             // true cuando confirmó presupuesto
  lock_time_sec: number | null;
  accusing_user_id: string | null; // Para ver avatares de allanamiento moviéndose en Fase 3
}
```

### 5.2. Realtime Broadcast (`channel.send`)

Eventos de baja latencia sin sobrecargar escritura en base de datos:

* `BID_RADAR_PULSE`: Cada vez que un Ministro coloca o mueve una ficha en Fase 2 (y siempre que no esté activo el apagón de los primeros 9s de `blackout`), envía el vector acumulado de fichas actuales `[sum0, sum1, sum2, sum3]`. **Solo el cliente del Valijero renderiza este evento** como barras de temperatura en sus 4 botones.
* `JUDGE_BRIBED`: Disparado cuando `bribe_judge` tiene éxito. Todos los clientes muestran una animación de sello judicial `"¡UN JUEZ HA ANULADO UN VOTO!"` y vibración de pantalla.
* `PHASE_SYNC`: Notifica cambios de fase inmediatos (ej. cuando todos confirman presupuesto antes de los 18s) para que todos los clientes invoquen `get_round_state`.

## 6. Especificaciones de Interfaz (UI / UX)

### 6.1. Pantallas Principales

1. **Home / Landing (`/`)**:
   * Estética de escritorio ministerial con carpeta de expediente y sello rojo `CONFIDENCIAL`.
   * Selector rápido de Avatar (caricaturas políticas/ejecutivas) + input de Nickname.
   * Botones: **"Armar Ministerio (Crear Sala)"** y **"Entrar con Código"**.

2. **Lobby de Gabinete (`/room/:code`)**:
   * Código de sala estilo número de expediente con botón de copiar enlace.
   * Lista de miembros del gabinete conectados vía Presence.
   * Botón **"Agregar Bot Ministro"** (para demos de 1 solo jugador) y **"Convocar Licitación"** (solo host).

3. **Mesa de Licitación (`/room/:code/play`)**:
   * **Banner Superior de Cadena Nacional:** Muestra Ronda (`1/3`), Reloj de 30s con alerta roja en los últimos 5s, y el **Modificador Activo** (ej. `🚨 AUDITORÍA DEL FMI: Máx. 1 ficha por partida`).
   * **Tira de Gabinete (Presence):** Avatares con fichas colocadas (`🪙🪙⚪`) y tiempo de cierre (`4.2s`).
   * **Expediente Central:**
     * *Ministro:* Muestra `OBRA APROBADA: [Nombre de la Obra]`. Si tiene **Carpetazo**, muestra una nota adhesiva amarilla abajo: `📎 CARPETAZO: Poné al menos 1 ficha en [C] o perdés comisión`.
     * *Valijero:* Muestra `EXPEDIENTE CLASIFICADO #402 — Desviá fondos sin que te allanen`.
   * **Grilla de 4 Partidas Presupuestarias (Fase 2):**
     * Cada tarjeta muestra el nombre del ítem, botones `-` / `+` (o toque directo para apilar fichas `$10M`) y las fichas apiladas visualmente.
     * En la pantalla del Valijero: el botón offshore tiene un ícono discreto de `💼` y los 4 botones muestran un medidor térmico lateral en tiempo real (`Frío / Tibio / Caliente 🔥`).
     * Botón inferior: **"FIRMAR PRESUPUESTO"** (bloquea las 3 fichas y registra el tiempo).
   * **Tablero de Auditoría y Allanamiento (Fase 3):**
     * Tabla visual mostrando cuántas fichas puso cada jugador en cada partida presupuestaria y cuánto tardó en firmar.
     * Botón flotante `⚖️ COMPRAR JUEZ (-$15M)` (solo Valijero, primeros 6s).
     * Tocar el avatar de cualquier jugador coloca una orden de **ALLANAMIENTO 🚨** sobre él en vivo.

4. **Boletín Final / Ranking (`/room/:code/results`)**:
   * Podio con los 3 jugadores más ricos (`$M` acumulados) y títulos honoríficos:
     * *"Rey de las Offshore"* (Valijero que más dinero desvió sin caer).
     * *"Fiscal Implacable"* (Ministro con más allanamientos acertados).
   * Botón **"Nueva Gestión"** para volver al lobby y jugar otra partida.

## 7. Contenido Inicial (`seed.sql`)

```sql
INSERT INTO public_works (secret_project, prompt, options, offshore_option_index, category) VALUES
(
  'Repavimentación de la Ruta 9',
  'Distribuí los $30M del presupuesto oficial',
  '["Asfalto y maquinaria pesada", "Señalización y luminarias", "Consultoría externa en Miami", "Catering para la inauguración"]',
  2,
  'obra_publica'
),
(
  'Hospital Modular de Emergencia',
  'Distribuí los $30M del presupuesto oficial',
  '["Camillas y respiradores", "Obra civil y electricidad", "Asesoría de imagen del ministro", "Compra de ambulancias"]',
  2,
  'salud'
),
(
  'Festival Nacional de la Empanada',
  'Distribuí los $30M del presupuesto oficial',
  '["Escenario y sonido", "Insumos para cocineros", "Alquiler de yate protocolar", "Seguridad y vallado"]',
  2,
  'cultura'
),
(
  'Lanzamiento del Satélite Soberano',
  'Distribuí los $30M del presupuesto oficial',
  '["Componentes aeroespaciales", "Ingenieros y software", "Viáticos en paraíso fiscal", "Estación terrena de control"]',
  2,
  'tecnologia'
),
(
  'Plan Nacional Contra el Dengue',
  'Distribuí los $30M del presupuesto oficial',
  '["Fumigación en barrios", "Repelentes gratuitos", "Campaña de folletos en blanco", "Importación de autos de lujo"]',
  3,
  'salud'
),
(
  'Remodelación del Subte Línea B',
  'Distribuí los $30M del presupuesto oficial',
  '["Vías y sistemas de frenos", "Ventilación en estaciones", "Pintura artística invisible", "Accesibilidad y ascensores"]',
  2,
  'transporte'
),
(
  'Cumbre Internacional del Clima',
  'Distribuí los $30M del presupuesto oficial',
  '["Traducción simultánea", "Transporte eléctrico oficial", "Souvenirs de oro para invitados", "Seguridad diplomática"]',
  2,
  'diplomacia'
),
(
  'Digitalización de Trámites Estatales',
  'Distribuí los $30M del presupuesto oficial',
  '["Servidores en la nube", "Equipo de programación", "Licencia de software fantasma", "Soporte técnico ciudadano"]',
  2,
  'tecnologia'
),
(
  'Puente Peatonal sobre el Riachuelo',
  'Distribuí los $30M del presupuesto oficial',
  '["Estructura de acero y hormigón", "Iluminación LED nocturna", "Estudio de impacto astrológico", "Accesos y rampas"]',
  2,
  'obra_publica'
),
(
  'Operativo Verano en la Costa',
  'Distribuí los $30M del presupuesto oficial',
  '["Equipamiento para guardavidas", "Puestos sanitarios móviles", "Alquiler de carpas VIP privadas", "Patrullaje preventivo"]',
  2,
  'seguridad'
);
```

## 8. Plan de Implementación Paso a Paso (Checklist para VS Code)

* [ ] **Paso 1:** Crear proyecto con `npm create vite@latest el-valijero -- --template react-ts`, instalar `tailwindcss`, `framer-motion`, `lucide-react` y `@supabase/supabase-js`.
* [ ] **Paso 2:** Ejecutar `schema.sql`, políticas RLS, funciones RPC y `seed.sql` en el SQL Editor de Supabase.
* [ ] **Paso 3:** Crear hook `useAuth` con `supabase.auth.signInAnonymously()` y selector de perfil político local.
* [ ] **Paso 4:** Implementar `Home` y `Lobby` con creación/unión por código, `Realtime Presence` y botón **"Agregar Bot Ministro"**.
* [ ] **Paso 5:** Implementar motor de reloj sincronizado (`useRoundTimer`) calculado contra `phase_ends_at` del servidor.
* [ ] **Paso 6:** Construir `Arena de Licitación` (Fase 2 con reparto de 3 fichas, modificadores de Cadena Nacional y **Radar de Licitación** en vivo vía Broadcast).
* [ ] **Paso 7:** Construir `Auditoría y Allanamiento` (Fase 3 con matriz de gastos revelada, botón **Comprar Juez** y votación en vivo).
* [ ] **Paso 8:** Construir pantalla de `Podio Final` con estadísticas humorísticas y botón de revancha.