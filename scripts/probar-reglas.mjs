// Prueba de reglas con cuentas reales: juega una ronda corta con tres personas y verifica que nadie
// ve ni toca lo que no le corresponde. Usa solo la clave publicable y el inicio de sesión anónimo.
//
// Correr (sin abrir el .env):  node --env-file=.env.local scripts/probar-reglas.mjs
// o con las variables a mano:  VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... node scripts/probar-reglas.mjs
//
// Deja una sala de prueba (apodos "prueba-reglas") y tres usuarios anónimos; al final imprime sus ids
// para borrarlos si hace falta. Sale con 1 si alguna regla falla.
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) {
  console.error('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (la clave publicable).')
  process.exit(2)
}

const TABLAS = ['rooms', 'room_players', 'rounds', 'round_players', 'public_works']
const nuevo = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

async function persona(nombre) {
  const c = nuevo()
  const { data, error } = await c.auth.signInAnonymously()
  if (error) throw new Error(`login anónimo: ${error.message}`)
  return { c, id: data.user.id, nombre }
}

/** Llama una función y devuelve { data, error } sin tirar excepción. */
const llamar = (quien, fn, args = {}) => quien.rpc(fn, args)
const estado = async (p, roomId) => {
  const { data, error } = await llamar(p.c, 'get_state', { p_room_id: roomId })
  if (error) throw new Error(`get_state de ${p.nombre}: ${error.message}`)
  return data
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
const leeAlgo = async (c, t) => {
  const { data, error } = await c.from(t).select('*').limit(1)
  return !error && (data ?? []).length > 0
}

const A = await persona('A (anfitrión)')
const B = await persona('B (jugador)')
const C = await persona('C (de afuera)')
const anon = nuevo()

const sala = await llamar(A.c, 'create_room', { p_nickname: 'prueba-reglas A', p_avatar: '🧪' })
if (sala.error) throw new Error(`create_room: ${sala.error.message}`)
const roomId = sala.data.room_id
const unirse = await llamar(B.c, 'join_room', { p_code: sala.data.code, p_nickname: 'prueba-reglas B', p_avatar: '🧪' })
if (unirse.error) throw new Error(`join_room: ${unirse.error.message}`)
const bot = await llamar(A.c, 'add_bot', { p_room_id: roomId })
if (bot.error) throw new Error(`add_bot: ${bot.error.message}`)

let roundId = null
const CHECKS = [
  ['Sin sesión no se lee ninguna tabla', async () => {
    for (const t of TABLAS) if (await leeAlgo(anon, t)) return `lee ${t}`
    return true
  }],
  ['Con sesión tampoco: las tablas solo se leen a través de las funciones', async () => {
    for (const t of TABLAS) if (await leeAlgo(A.c, t)) return `A lee ${t}`
    return true
  }],
  ['Sin sesión no se crea una sala', async () => !!(await llamar(anon, 'create_room', { p_nickname: 'x', p_avatar: 'x' })).error],
  ['Alguien de afuera no ve el estado de la sala', async () => !!(await llamar(C.c, 'get_state', { p_room_id: roomId })).error],
  ['Un jugador que no es anfitrión no agrega bots', async () => {
    const r = await llamar(B.c, 'add_bot', { p_room_id: roomId })
    return !!r.error && (await estado(A, roomId)).players.length === 3
  }],
  ['Un jugador que no es anfitrión no arranca la ronda', async () => !!(await llamar(B.c, 'start_round', { p_room_id: roomId })).error],
  ['El anfitrión arranca la ronda (A queda de Valijero)', async () => {
    const r = await llamar(A.c, 'start_round', { p_room_id: roomId, p_role: 'valijero' })
    if (r.error) return r.error.message
    const s = await estado(A, roomId)
    roundId = s.round?.id
    return s.round?.is_valijero === true
  }],
  ['El Valijero no ve la obra', async () => (await estado(A, roomId)).round.project == null],
  ['El Valijero recibe el radar solo como temperaturas', async () => {
    const radar = (await estado(A, roomId)).round.radar
    return Array.isArray(radar) && radar.length === 4 && radar.every((t) => ['cold', 'warm', 'hot'].includes(t))
  }],
  ['Un ministro ve la obra, pero no quién es el Valijero ni la 💼', async () => {
    const r = (await estado(B, roomId)).round
    return r.is_valijero === false && typeof r.project === 'string' && r.project.length > 0 &&
      r.valijero == null && r.offshore == null && r.radar == null
  }],
  ['Durante el reparto nadie ve las fichas de otro', async () =>
    (await estado(B, roomId)).players.every((p) => p.chips == null)],
  ['Nadie cambia el reparto de otro', async () => {
    const s = await estado(A, roomId)
    await esperar(Math.max(0, Date.parse(s.round.starts_at) - Date.parse(s.now)) + 400)
    const a = await llamar(A.c, 'submit_budget', { p_round_id: roundId, p_chips: [0, 1, 1, 1], p_lock: false })
    const b = await llamar(B.c, 'submit_budget', { p_round_id: roundId, p_chips: [3, 0, 0, 0], p_lock: false })
    if (a.error || b.error) return (a.error ?? b.error).message
    const mia = (await estado(A, roomId)).round.my_chips
    const deB = (await estado(B, roomId)).round.my_chips
    return JSON.stringify(mia) === '[0,1,1,1]' && JSON.stringify(deB) === '[3,0,0,0]'
  }],
  ['No se reparten más de 3 fichas ni fichas negativas', async () => {
    const mas = await llamar(B.c, 'submit_budget', { p_round_id: roundId, p_chips: [4, 0, 0, 0], p_lock: false })
    const neg = await llamar(B.c, 'submit_budget', { p_round_id: roundId, p_chips: [-1, 2, 1, 1], p_lock: false })
    return !!mas.error && !!neg.error
  }],
  ['No se allana durante el reparto', async () =>
    !!(await llamar(B.c, 'submit_accusation', { p_round_id: roundId, p_accused: A.id })).error],
  ['Alguien de afuera no cambia nada de la ronda', async () => {
    await llamar(C.c, 'submit_budget', { p_round_id: roundId, p_chips: [1, 1, 1, 0], p_lock: true })
    await llamar(C.c, 'submit_accusation', { p_round_id: roundId, p_accused: A.id })
    const s = await estado(A, roomId)
    return s.players.length === 3 && JSON.stringify(s.round.my_chips) === '[0,1,1,1]'
  }],
]

let fallas = 0
for (const [nombre, prueba] of CHECKS) {
  let r
  try { r = await prueba() } catch (e) { r = e.message }
  const ok = r === true
  if (!ok) fallas++
  console.log(`${ok ? 'PASA ' : 'FALLA'}  ${nombre}${ok ? '' : `: ${r === false ? 'no se cumple' : r}`}`)
}
console.log(`\n${CHECKS.length - fallas}/${CHECKS.length} reglas se cumplen.`)
console.log(`Datos de prueba: sala ${sala.data.code} (${roomId}); usuarios anónimos ${A.id}, ${B.id}, ${C.id}`)
process.exit(fallas ? 1 : 0)
