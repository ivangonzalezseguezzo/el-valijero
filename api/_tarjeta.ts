// Lee una tarjeta pública por id. Compartido por /api/og y /api/s (los archivos con "_" no son funciones).
// La tabla tarjetas_publicas solo tiene lo que se ve en la tarjeta: ver supabase/tarjetas_publicas.sql.

declare const process: { env: Record<string, string | undefined> } // lo da el runtime de Vercel

// Misma URL y clave publicable que src/game.ts: públicas por diseño, la seguridad la dan RLS y los grants.
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://dmdadmldayrgvihxsmkq.supabase.co'
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_5vxxUPuEd1gmDV6pyJFCjA_dNtC9X9I'

export const ID = /^[0-9a-f]{10}$/

export type Tarjeta = {
  id: string
  rondas: number
  final: boolean
  podio: { apodo: string; avatar: string; monto: number }[]
  historial: { ronda: number; apodo: string | null; avatar: string | null; atrapado: boolean }[]
}

export async function leerTarjeta(id: string): Promise<Tarjeta | null> {
  if (!ID.test(id)) return null
  const r = await fetch(
    `${SUPABASE_URL}/rest/v1/tarjetas_publicas?id=eq.${id}&select=id,rondas,final,podio,historial`,
    { headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${SUPABASE_KEY}` } },
  )
  if (!r.ok) return null
  const filas = (await r.json()) as Tarjeta[]
  return filas[0] ?? null
}

const plata = (m: number) => `$${m}M`

/** Título y bajada de la tarjeta, en el tono del juego. */
export function textos(t: Tarjeta): { titulo: string; bajada: string } {
  const ganador = t.podio[0]
  const ultima = t.historial[t.historial.length - 1]
  const titulo = t.final && ganador
    ? `${ganador.apodo} se quedó con ${plata(ganador.monto)}`
    : ultima
      ? `${ultima.apodo ?? 'Alguien'} era el Valijero y ${ultima.atrapado ? 'lo allanaron' : 'se la llevó'}`
      : 'El Valijero'
  const rondas = t.historial
    .map((h) => `Ronda ${h.ronda}: ${h.apodo ?? '?'}, ${h.atrapado ? 'allanado' : 'causa prescripta'}`)
    .join(' · ')
  return { titulo, bajada: `${rondas}. Todos ven la obra, menos el que se la lleva. ¿Jugás?` }
}
