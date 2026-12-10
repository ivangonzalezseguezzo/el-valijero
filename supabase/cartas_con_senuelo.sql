-- Migración sobre la base en producción: pegar en Supabase > SQL Editor > Run. No borra datos.
alter table public_works add column if not exists active boolean not null default true;
alter table public_works drop constraint if exists public_works_offshore_check;
update public_works set active = false;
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

