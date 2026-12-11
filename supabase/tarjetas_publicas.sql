-- Migración sobre la base en producción: pegar en Supabase > SQL Editor > Run. No borra ni cambia datos.
--
-- Tarjetas para compartir el resultado de una gestión: el link /s/<id> muestra en WhatsApp o X una
-- imagen propia con el podio y quién fue el Valijero en cada ronda.
--
-- Tabla aparte y pública a propósito: guarda solo lo que se ve en la tarjeta (apodos, avatares, montos
-- y cómo terminó cada ronda), nunca ids de usuarios ni el código de la sala, y se llena únicamente
-- desde publicar_tarjeta(), cuando la ronda ya terminó y todo eso es público para la mesa.
--
-- Para volver atrás: drop function publicar_tarjeta(uuid); drop table tarjetas_publicas;

create table if not exists tarjetas_publicas (
  id text primary key,                  -- 10 caracteres al azar: va en el link
  ronda_origen uuid not null unique,    -- la ronda que la generó; no se expone (ver grants)
  creada timestamptz not null default now(),
  rondas int not null,                  -- rondas jugadas hasta ese momento
  final boolean not null,               -- true si fue la última ronda de la gestión
  podio jsonb not null,                 -- [{apodo, avatar, monto}] hasta 3
  historial jsonb not null              -- [{ronda, apodo, avatar, atrapado}] el Valijero de cada ronda
);
alter table tarjetas_publicas enable row level security;
drop policy if exists "tarjetas: lectura pública" on tarjetas_publicas;
create policy "tarjetas: lectura pública" on tarjetas_publicas for select to anon, authenticated using (true);
-- Sin políticas de escritura: solo escribe la función. Y solo estas columnas se pueden leer.
revoke all on tarjetas_publicas from anon, authenticated;
grant select (id, creada, rondas, final, podio, historial) on tarjetas_publicas to anon, authenticated;

create or replace function publicar_tarjeta(p_room_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare r rounds; v_id text; v_podio jsonb; v_hist jsonb;
begin
  if not exists (select 1 from room_players where room_id = p_room_id and user_id = auth.uid()) then
    raise exception 'No estás en esta sala';
  end if;
  select * into r from rounds where room_id = p_room_id order by round_number desc limit 1;
  if r.id is null or r.phase <> 'results' then raise exception 'Todavía no hay un resultado para compartir'; end if;

  -- Una tarjeta por ronda: si alguien de la mesa ya la publicó, se devuelve la misma.
  select id into v_id from tarjetas_publicas where ronda_origen = r.id;
  if v_id is not null then return v_id; end if;

  select coalesce(jsonb_agg(jsonb_build_object('apodo', nickname, 'avatar', avatar, 'monto', score)
                            order by score desc, joined_at), '[]')
    into v_podio
    from (select nickname, avatar, score, joined_at from room_players
          where room_id = p_room_id order by score desc, joined_at limit 3) t;

  select coalesce(jsonb_agg(jsonb_build_object('ronda', x.round_number, 'apodo', m.nickname,
                                               'avatar', m.avatar, 'atrapado', coalesce(x.caught, false))
                            order by x.round_number), '[]')
    into v_hist
    from rounds x left join room_players m on m.room_id = x.room_id and m.user_id = x.valijero
    where x.room_id = p_room_id and x.phase = 'results';

  v_id := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
  insert into tarjetas_publicas (id, ronda_origen, rondas, final, podio, historial)
    values (v_id, r.id, jsonb_array_length(v_hist), r.round_number >= 3, v_podio, v_hist)
    on conflict (ronda_origen) do nothing;
  return (select id from tarjetas_publicas where ronda_origen = r.id);
end $$;

revoke execute on function publicar_tarjeta(uuid) from public, anon;
grant execute on function publicar_tarjeta(uuid) to authenticated;
