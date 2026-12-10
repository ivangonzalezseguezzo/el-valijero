-- El Valijero: pegar TODO en Supabase > SQL Editor > Run. Se puede re-ejecutar (borra los datos).
drop table if exists round_players, rounds, room_players, rooms, public_works cascade;

create table public_works (
  id uuid primary key default gen_random_uuid(),
  secret_project text not null,
  -- [1],[2] son de la obra real; [3],[4] de otra obra creíble (señuelo), así el Valijero no la deduce
  options text[] not null,
  offshore int not null check (offshore between 3 and 4),  -- la 💼 siempre está en el señuelo
  active boolean not null default true
);

create table rooms (
  id uuid primary key default gen_random_uuid(),
  code varchar(6) unique not null,
  host_id uuid not null,
  created_at timestamptz default now()
);

create table room_players (
  room_id uuid not null references rooms(id) on delete cascade,
  user_id uuid not null,
  nickname text not null,
  avatar text not null,
  score int not null default 0,
  is_bot boolean not null default false,
  joined_at timestamptz default clock_timestamp(),
  primary key (room_id, user_id)
);

create table rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  round_number int not null,
  work_id uuid not null references public_works(id),
  options text[] not null,        -- mezcladas en cada ronda
  offshore int not null,          -- posición (base 1) ya mezclada
  valijero uuid not null,
  phase text not null default 'budgeting',  -- budgeting | auditing | results
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  caught boolean
);

create table round_players (
  round_id uuid not null references rounds(id) on delete cascade,
  user_id uuid not null,
  chips int[] not null default '{0,0,0,0}',
  locked_at timestamptz,          -- en bots puede estar en el futuro
  carpetazo int,                  -- posición (base 1) en la que está obligado a poner 1 ficha
  accused uuid,
  accused_at timestamptz,
  points int not null default 0,
  primary key (round_id, user_id)
);

-- Anti-trampas: RLS sin policies = el cliente no puede leer ni escribir tablas. Todo pasa por RPCs.
alter table public_works enable row level security;
alter table rooms enable row level security;
alter table room_players enable row level security;
alter table rounds enable row level security;
alter table round_players enable row level security;

create or replace function create_room(p_nickname text, p_avatar text) returns json
language plpgsql security definer set search_path = public as $$
declare v_code text; v_room uuid;
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  loop
    select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '')
      into v_code from generate_series(1, 4);
    exit when not exists (select 1 from rooms where code = v_code);
  end loop;
  insert into rooms (code, host_id) values (v_code, auth.uid()) returning id into v_room;
  insert into room_players (room_id, user_id, nickname, avatar)
    values (v_room, auth.uid(), left(p_nickname, 20), left(p_avatar, 8));
  return json_build_object('room_id', v_room, 'code', v_code);
end $$;

create or replace function join_room(p_code text, p_nickname text, p_avatar text) returns json
language plpgsql security definer set search_path = public as $$
declare v_room rooms;
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  select * into v_room from rooms where code = upper(trim(p_code));
  if v_room.id is null then raise exception 'No existe esa sala'; end if;
  if (select count(*) from room_players where room_id = v_room.id) >= 8 then raise exception 'Sala llena'; end if;
  insert into room_players (room_id, user_id, nickname, avatar)
    values (v_room.id, auth.uid(), left(p_nickname, 20), left(p_avatar, 8))
    on conflict do nothing;
  return json_build_object('room_id', v_room.id, 'code', v_room.code);
end $$;

create or replace function add_bot(p_room_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_names text[] := array['DiputadoFantasma','LaSenadora','ElAsesor','DoñaCoima','ElSubsecretario','LaTesorera','ElCuñado'];
  v_avatars text[] := array['👻','👩‍💼','🕴️','👵','🤓','💅','😎'];
  v_i int;
begin
  if not exists (select 1 from rooms where id = p_room_id and host_id = auth.uid()) then raise exception 'Solo el anfitrión'; end if;
  select count(*) into v_i from room_players where room_id = p_room_id and is_bot;
  if v_i >= 7 or (select count(*) from room_players where room_id = p_room_id) >= 8 then raise exception 'Sala llena'; end if;
  insert into room_players (room_id, user_id, nickname, avatar, is_bot)
    values (p_room_id, gen_random_uuid(), v_names[v_i + 1], v_avatars[v_i + 1], true);
end $$;

-- p_role (modo demo): 'valijero' | 'ministro' | null (al azar)
create or replace function start_round(p_room_id uuid, p_role text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_work public_works; v_val uuid; v_round uuid; v_order int[]; v_options text[]; v_off int;
  v_start timestamptz := now() + interval '3 seconds';
  v_n int; p record; v_chips int[]; v_pick int; v_k int; v_guess int;
begin
  perform 1 from rooms where id = p_room_id and host_id = auth.uid() for update;
  if not found then raise exception 'Solo el anfitrión'; end if;
  select count(*) into v_n from room_players where room_id = p_room_id;
  if v_n < 3 then raise exception 'Faltan jugadores (mínimo 3)'; end if;
  if exists (select 1 from rounds where room_id = p_room_id and phase <> 'results') then raise exception 'Ya hay una ronda en curso'; end if;

  -- partida de 3 rondas: al empezar otra gestión se reinician los puntajes
  if (select count(*) from rounds where room_id = p_room_id) >= 3 then
    delete from rounds where room_id = p_room_id;
    update room_players set score = 0 where room_id = p_room_id;
  end if;

  select w.* into v_work from public_works w where w.active
    order by (select count(*) from rounds r where r.room_id = p_room_id and r.work_id = w.id), random() limit 1;
  -- se mezclan las partidas para que la posición no delate la offshore
  select array_agg(i order by random()) into v_order from generate_series(1, 4) i;
  select array_agg(v_work.options[v_order[i]] order by i) into v_options from generate_series(1, 4) i;
  v_off := array_position(v_order, v_work.offshore);

  select user_id into v_val from room_players
    where room_id = p_room_id
      and (p_role is distinct from 'ministro' or user_id <> auth.uid())
      and (p_role is distinct from 'valijero' or user_id = auth.uid())
    order by random() limit 1;

  insert into rounds (room_id, round_number, work_id, options, offshore, valijero, starts_at, ends_at)
    values (p_room_id, (select count(*) + 1 from rounds where room_id = p_room_id), v_work.id, v_options, v_off, v_val,
            v_start, v_start + interval '15 seconds')
    returning id into v_round;

  insert into round_players (round_id, user_id) select v_round, user_id from room_players where room_id = p_room_id;

  -- Carpetazos: 1 ministro (2 si son 5 o más)
  -- apuntan al señuelo (la mitad de las veces, a la 💼): son la coartada del Valijero
  update round_players set carpetazo = array_position(v_order,
      case when random() < 0.5 then v_work.offshore else 7 - v_work.offshore end)
    where round_id = v_round and user_id in (
      select user_id from round_players where round_id = v_round and user_id <> v_val
      order by random() limit case when v_n >= 5 then 2 else 1 end);

  -- Bots: reparten sus fichas y firman en un momento al azar
  for p in select rp.user_id, rp.carpetazo from round_players rp
           join room_players m on m.room_id = p_room_id and m.user_id = rp.user_id and m.is_bot
           where rp.round_id = v_round loop
    v_chips := '{0,0,0,0}';
    v_guess := case when random() < 0.5 then 1 else 3 end;  -- el bot Valijero adivina qué par es la obra
    for v_k in 1..3 loop
      if p.user_id = v_val then
        v_pick := case when v_k = 1 or random() < 0.25 then v_off
          else array_position(v_order, v_guess + floor(random() * 2)::int) end;
      elsif v_k = 1 and p.carpetazo is not null then
        v_pick := p.carpetazo;
      else
        v_pick := array_position(v_order, 1 + floor(random() * 2)::int);
      end if;
      v_chips[v_pick] := v_chips[v_pick] + 1;
    end loop;
    update round_players set chips = v_chips,
      locked_at = v_start + (case when p.user_id = v_val then 7 + random() * 3 else 1 + random() * 7 end) * interval '1 second'
      where round_id = v_round and user_id = p.user_id;
  end loop;
end $$;

-- Avanza de fase según el reloj del servidor. Interna: el cliente no puede llamarla.
create or replace function advance_round(p_round_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r rounds; v_off_chips int; v_suspicion float; v_val_votes int; v_other_max int; v_caught boolean;
begin
  select * into r from rounds where id = p_round_id for update;

  if r.phase = 'budgeting' and (now() >= r.ends_at or not exists (
       select 1 from round_players where round_id = r.id and (locked_at is null or locked_at > now()))) then
    -- los bots sospechan más cuanto más puso el Valijero en la offshore
    select chips[r.offshore] into v_off_chips from round_players where round_id = r.id and user_id = r.valijero;
    v_suspicion := 0.2 + 0.25 * coalesce(v_off_chips, 0);

    update round_players rp set
      accused = case when rp.user_id <> r.valijero and random() < v_suspicion then r.valijero
        else (select o.user_id from round_players o
              where o.round_id = r.id and o.user_id <> rp.user_id and o.user_id <> r.valijero
              order by random() limit 1) end,
      accused_at = now() + (1.5 + random() * 6) * interval '1 second'
      where rp.round_id = r.id and rp.user_id in (select user_id from room_players where room_id = r.room_id and is_bot);

    update rounds set phase = 'auditing', ends_at = now() + interval '12 seconds' where id = r.id;

  elsif r.phase = 'auditing' and now() >= r.ends_at then
    select count(*) into v_val_votes from round_players where round_id = r.id and accused = r.valijero;
    select coalesce(max(n), 0) into v_other_max from (
      select count(*) as n from round_players
      where round_id = r.id and accused is not null and accused <> r.valijero group by accused) t;
    v_caught := v_val_votes > v_other_max;

    if v_caught then
      update round_players set points = 25 + case when carpetazo is not null and chips[carpetazo] > 0 then 10 else 0 end
        where round_id = r.id and accused = r.valijero and user_id <> r.valijero;
    else
      update round_players set points = case
          when user_id = r.valijero then 20 * chips[r.offshore] + 15
          when carpetazo is not null and chips[carpetazo] > 0 then 15
          else 0 end
        where round_id = r.id;
    end if;

    update room_players m set score = m.score + rp.points
      from round_players rp where rp.round_id = r.id and m.room_id = r.room_id and m.user_id = rp.user_id;
    update rounds set phase = 'results', caught = v_caught where id = r.id;
  end if;
end $$;

-- Única fuente de verdad. Filtra los secretos según quién pregunta.
create or replace function get_state(p_room_id uuid) returns json
language plpgsql security definer set search_path = public as $$
declare r rounds; v_room rooms; mine round_players; v_is_val boolean; v_players json; v_round json; v_radar json; v_project text; v_fit json;
begin
  if not exists (select 1 from room_players where room_id = p_room_id and user_id = auth.uid()) then
    raise exception 'No estás en esta sala';
  end if;
  select * into v_room from rooms where id = p_room_id;
  select * into r from rounds where room_id = p_room_id order by round_number desc limit 1;
  if r.id is not null and r.phase <> 'results' then
    perform advance_round(r.id);
    select * into r from rounds where id = r.id;
  end if;

  select json_agg(json_build_object(
      'user_id', m.user_id, 'nickname', m.nickname, 'avatar', m.avatar, 'score', m.score,
      'placed', case when not m.is_bot or rp.locked_at <= now() then (select sum(c) from unnest(rp.chips) c) else 0 end,
      'lock_ms', case when rp.locked_at <= now() then (extract(epoch from (rp.locked_at - r.starts_at)) * 1000)::int end,
      'chips', case when r.phase <> 'budgeting' then rp.chips end,
      'accusing', case when rp.accused_at <= now() then rp.accused end,
      'carpetazo', case when r.phase = 'results' then rp.carpetazo end,
      'points', case when r.phase = 'results' then rp.points end
    ) order by m.joined_at)
    into v_players
    from room_players m
    left join round_players rp on rp.round_id = r.id and rp.user_id = m.user_id
    where m.room_id = p_room_id;

  if r.id is not null then
    select * into mine from round_players where round_id = r.id and user_id = auth.uid();
    select secret_project into v_project from public_works where id = r.work_id;
    v_is_val := r.valijero = auth.uid();

    -- Terminado el reparto, se revela qué partidas eran de la obra: es la pista para el allanamiento
    if r.phase <> 'budgeting' then
      select json_agg(r.options[i] = any(w.options[1:2]) order by i) into v_fit
        from generate_series(1, 4) i, public_works w where w.id = r.work_id;
    end if;

    -- Radar: solo lo recibe el Valijero, y solo como temperaturas
    if v_is_val and r.phase = 'budgeting' then
      with heat as (
        select i, coalesce(sum(rp.chips[i]), 0) as n
        from generate_series(1, 4) i
        left join round_players rp on rp.round_id = r.id and rp.user_id <> r.valijero
          and (rp.locked_at <= now() or rp.user_id not in (select user_id from room_players where room_id = r.room_id and is_bot))
        group by i)
      select json_agg(case when n = 0 then 'cold' when n = (select max(n) from heat) then 'hot' else 'warm' end order by i)
        into v_radar from heat;
    end if;

    v_round := json_build_object(
      'id', r.id, 'number', r.round_number, 'phase', r.phase, 'starts_at', r.starts_at, 'ends_at', r.ends_at,
      'options', r.options,
      'is_valijero', v_is_val,
      'project', case when not v_is_val or r.phase <> 'budgeting' then v_project end,
      'offshore', case when v_is_val or r.phase = 'results' then r.offshore - 1 end,
      'carpetazo', mine.carpetazo - 1,
      'my_chips', mine.chips,
      'locked', mine.locked_at is not null,
      'valijero', case when r.phase = 'results' then r.valijero end,
      'caught', r.caught,
      'radar', v_radar,
      'fits', v_fit);
  end if;

  return json_build_object('now', now(), 'me', auth.uid(), 'code', v_room.code,
    'is_host', v_room.host_id = auth.uid(), 'players', v_players, 'round', v_round);
end $$;

-- Guarda el reparto en vivo (alimenta el radar). Con p_lock = true se firma y queda bloqueado.
create or replace function submit_budget(p_round_id uuid, p_chips int[], p_lock boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r rounds; v_sum int;
begin
  select * into r from rounds where id = p_round_id;
  if r.phase is distinct from 'budgeting' or now() < r.starts_at or now() > r.ends_at then raise exception 'Fuera de tiempo'; end if;
  if cardinality(p_chips) <> 4 or array_position(p_chips, null) is not null or exists (select 1 from unnest(p_chips) c where c < 0) then
    raise exception 'Reparto inválido';
  end if;
  select sum(c) into v_sum from unnest(p_chips) c;
  if v_sum > 3 or (p_lock and v_sum <> 3) then raise exception 'Tenés que repartir 3 fichas'; end if;
  update round_players set chips = p_chips, locked_at = case when p_lock then now() end
    where round_id = r.id and user_id = auth.uid() and locked_at is null;
end $$;

create or replace function submit_accusation(p_round_id uuid, p_accused uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r rounds;
begin
  select * into r from rounds where id = p_round_id;
  if r.phase is distinct from 'auditing' or now() > r.ends_at then raise exception 'Fuera de tiempo'; end if;
  if p_accused = auth.uid() or not exists (select 1 from round_players where round_id = r.id and user_id = p_accused) then
    raise exception 'Allanamiento inválido';
  end if;
  update round_players set accused = p_accused, accused_at = now() where round_id = r.id and user_id = auth.uid();
end $$;

revoke execute on function advance_round(uuid) from public, anon, authenticated;

-- Cartas: 2 partidas de la obra real + 2 de una obra señuelo; la última (4) es la 💼
insert into public_works (secret_project, options, offshore) values
('Repavimentación de la Ruta 9', '{"Asfalto y maquinaria pesada","Señalización vial","Escenario y sonido","Catering para 5.000 invitados"}', 4),
('Hospital Modular de Emergencia', '{"Camillas y respiradores","Ambulancias equipadas","Césped sintético","Palcos VIP con jacuzzi"}', 4),
('Festival Nacional de la Empanada', '{"Hornos de barro","Puestos para cocineros","Asfalto premium","Peaje temporal"}', 4),
('Lanzamiento del Satélite Soberano', '{"Componentes aeroespaciales","Estación terrena de control","Tomógrafo de última generación","Consultoría médica en Suiza"}', 4),
('Plan Nacional Contra el Dengue', '{"Fumigación en barrios","Repelentes gratuitos","Carpas en la costa","Yate de inspección sanitaria"}', 4),
('Remodelación del Subte Línea B', '{"Vías y sistemas de frenos","Ventilación en estaciones","Restauración de cuadros","Obra de arte conceptual"}', 4),
('Cumbre Internacional del Clima', '{"Traducción simultánea","Seguridad diplomática","Ampliación de la pista","Jet privado de prueba"}', 4),
('Digitalización de Trámites Estatales', '{"Servidores en la nube","Soporte técnico ciudadano","Antena parabólica gigante","Licencias de software a medida"}', 4),
('Puente Peatonal sobre el Riachuelo', '{"Estructura de acero y hormigón","Rampas de acceso","Telescopio profesional","Estudio de impacto astrológico"}', 4),
('Operativo Verano en la Costa', '{"Equipamiento para guardavidas","Puestos sanitarios móviles","Máquinas de nieve artificial","Cabañas de descanso en Bariloche"}', 4);
