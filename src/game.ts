import { createClient, type RealtimeChannel } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'

const url = import.meta.env.VITE_SUPABASE_URL || 'https://dmdadmldayrgvihxsmkq.supabase.co'
// clave publishable: pública por diseño, la seguridad la dan RLS y las RPCs
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_5vxxUPuEd1gmDV6pyJFCjA_dNtC9X9I'
export const configured = Boolean(url && key)
export const supabase = createClient(url || 'http://localhost', key || 'missing')

export type Temp = 'cold' | 'warm' | 'hot'
export interface Player {
  user_id: string
  nickname: string
  avatar: string
  score: number
  placed: number | null
  lock_ms: number | null
  chips: number[] | null
  accusing: string | null
  carpetazo: number | null
  points: number | null
}
export interface Round {
  id: string
  number: number
  phase: 'budgeting' | 'auditing' | 'results'
  starts_at: string
  ends_at: string
  options: string[]
  is_valijero: boolean
  project: string | null
  offshore: number | null
  carpetazo: number | null
  my_chips: number[]
  locked: boolean
  valijero: string | null
  caught: boolean | null
  radar: Temp[] | null
}
export interface State {
  now: string
  me: string
  code: string
  is_host: boolean
  players: Player[]
  round: Round | null
}

export async function rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) {
    const { error } = await supabase.auth.signInAnonymously()
    if (error) throw error
  }
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw error
  return data as T
}

/** Estado de la sala: Broadcast avisa al instante y un sondeo corto hace de red de seguridad. */
export function useRoom(roomId: string | null, code: string | null) {
  const [state, setState] = useState<State | null>(null)
  const [error, setError] = useState('')
  const [online, setOnline] = useState(0)
  const offset = useRef(0)
  const channel = useRef<RealtimeChannel | null>(null)

  const refresh = useCallback(async () => {
    if (!roomId) return
    try {
      const sent = Date.now()
      const s = await rpc<State>('get_state', { p_room_id: roomId })
      offset.current = Date.parse(s.now) - (sent + Date.now()) / 2
      setState(s)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [roomId])

  useEffect(() => {
    if (!roomId || !code) return
    const ch = supabase.channel(`room:${code}`)
    ch.on('broadcast', { event: 'SYNC' }, () => void refresh())
      .on('presence', { event: 'sync' }, () => setOnline(Object.keys(ch.presenceState()).length))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void ch.track({ at: Date.now() })
      })
    channel.current = ch
    void refresh()
    const poll = setInterval(refresh, 700)
    return () => {
      clearInterval(poll)
      void supabase.removeChannel(ch)
    }
  }, [roomId, code, refresh])

  /** Ejecuta una acción y avisa a todos. El aviso no lleva datos: nadie deduce roles mirando la red. */
  const act = useCallback(
    async (fn: string, args: Record<string, unknown>) => {
      try {
        setError('')
        await rpc(fn, args)
        void channel.current?.send({ type: 'broadcast', event: 'SYNC', payload: {} })
        await refresh()
      } catch (e) {
        setError((e as Error).message)
      }
    },
    [refresh],
  )

  const serverNow = useCallback(() => Date.now() + offset.current, [])

  return { state, error, online, act, serverNow }
}
