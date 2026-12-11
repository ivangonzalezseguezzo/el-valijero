-- Migración sobre la base en producción: pegar en Supabase > SQL Editor > Run. No borra datos.
--
-- Defensa en profundidad. La app siempre llama a las funciones con sesión (el inicio de sesión anónimo
-- tiene rol `authenticated`), nunca como `anon`. Hoy cada función ya rechaza o ignora a quien no tiene
-- sesión, pero Supabase da EXECUTE a `anon` por defecto: una función futura sin ese chequeo quedaría
-- abierta. Esto lo cierra para las actuales y para las que vengan.
-- Resuelve los 7 avisos "Public Can Execute SECURITY DEFINER Function" del Security Advisor.
-- Para volver atrás: grant execute on function <cada una> to anon;

revoke execute on function
  create_room(text, text), join_room(text, text, text), add_bot(uuid), start_round(uuid, text),
  get_state(uuid), submit_budget(uuid, int[], boolean), submit_accusation(uuid, uuid)
  from public, anon;
grant execute on function
  create_room(text, text), join_room(text, text, text), add_bot(uuid), start_round(uuid, text),
  get_state(uuid), submit_budget(uuid, int[], boolean), submit_accusation(uuid, uuid)
  to authenticated;

-- Las funciones que se creen de acá en adelante no nacen ejecutables por anon.
alter default privileges in schema public revoke execute on functions from public, anon;
