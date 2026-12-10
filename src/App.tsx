import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { configured, rpc, useRoom, type State, type Temp } from './game'

const AVATARS = ['🕴️', '👩‍💼', '👨‍⚖️', '🤵', '👵', '🧔', '😎', '🤑']
const NAMES = ['DiputadoNuevo', 'MinistraExpress', 'SenadorTurbo', 'ElInterventor']
const HEAT: Record<Temp, string> = { cold: '❄️ Frío', warm: '🌡️ Tibio', hot: '🔥 CALIENTE' }
const LETTERS = ['A', 'B', 'C', 'D']

// [ministro, valijero]
const HELP = {
  memo: ['Uno de ustedes no sabe cuál es la obra y se está llevando la plata.', 'Sos vos. Poné plata en la 💼 sin que se note.'],
  budgeting: ['Gastá como alguien que conoce la obra.', 'Cada ficha en la 💼 son $20M. Copiá al resto para disimular.'],
  auditing: ['Tocá a quien gastó raro. Si lo agarran, cobrás $25M.', 'Acusá a otro. Si hay empate, zafás.'],
}
const ROUNDS = 3

type Session = { room_id: string; code: string }
type Room = ReturnType<typeof useRoom>
type Props = { state: State; room: Room; roomId: string }

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const room = useRoom(session?.room_id ?? null, session?.code ?? null)

  return (
    <main className="screen">
      {!session ? (
        <Home onEnter={setSession} />
      ) : !room.state ? (
        <p className="panel">Abriendo el expediente…</p>
      ) : !room.state.round ? (
        <Lobby state={room.state} room={room} roomId={session.room_id} />
      ) : (
        <Table key={room.state.round.id} state={room.state} room={room} roomId={session.room_id} />
      )}
      {room.error && <p className="error">{room.error}</p>}
    </main>
  )
}

function Home({ onEnter }: { onEnter: (s: Session) => void }) {
  const [nick, setNick] = useState(
    () => localStorage.getItem('nick') ?? NAMES[Math.floor(Math.random() * NAMES.length)],
  )
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar') ?? AVATARS[0])
  const [code, setCode] = useState('')
  const [error, setError] = useState(
    configured ? '' : 'Falta el archivo .env con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY',
  )
  const [busy, setBusy] = useState(false)

  async function enter(fn: 'create_room' | 'join_room') {
    setBusy(true)
    localStorage.setItem('nick', nick)
    localStorage.setItem('avatar', avatar)
    try {
      const args = { p_nickname: nick.trim() || 'Anónimo', p_avatar: avatar }
      onEnter(await rpc<Session>(fn, fn === 'join_room' ? { ...args, p_code: code } : args))
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="m-auto flex w-full max-w-sm flex-col items-center gap-4 pt-8 text-center">
      <span className="stamp stamp-red">CONFIDENCIAL</span>
      <h1 className="logo">EL VALIJERO 💼</h1>
      <p>Uno de tu gabinete se está llevando la plata. Descubrilo en 30 segundos.</p>
      <div className="flex flex-wrap justify-center gap-1">
        {AVATARS.map((a) => (
          <button key={a} onClick={() => setAvatar(a)} className={`suspect text-2xl ${a === avatar ? 'selected' : ''}`}>{a}</button>
        ))}
      </div>
      <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} aria-label="Nickname" className="input w-full" />
      <button disabled={busy} onClick={() => enter('create_room')} className="btn btn-primary w-full">
        Armar Ministerio (Crear Sala)
      </button>
      <div className="flex w-full gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={4} placeholder="CÓDIGO" className="input w-0 flex-1" />
        <button disabled={busy || code.length < 4} onClick={() => enter('join_room')} className="btn btn-secondary">
          Entrar con Código
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  )
}

function Lobby({ state, room, roomId }: Props) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="ticker w-full">🔴 ÚLTIMO MOMENTO: se reúne el gabinete</div>
      <p>Expediente N°</p>
      <p className="code">{state.code}</p>
      <p>● {room.online} conectado(s) en vivo</p>
      <div className="grid w-full grid-cols-3 gap-2 sm:grid-cols-4">
        <AnimatePresence>
          {state.players.map((p) => (
            <motion.div key={p.user_id} initial={{ scale: 0 }} animate={{ scale: 1 }} className="panel">
              <div className="text-4xl">{p.avatar}</div>
              <div className="truncate text-sm font-bold">{p.nickname}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {state.is_host ? (
        <>
          <button onClick={() => room.act('add_bot', { p_room_id: roomId })} className="btn btn-secondary w-full">
            🤖 Agregar Bot Ministro
          </button>
          <StartButtons disabled={state.players.length < 3} room={room} roomId={roomId} label="Convocar Licitación" />
          {state.players.length < 3 && <p>Mínimo 3 jugadores</p>}
        </>
      ) : (
        <p>Esperando al anfitrión…</p>
      )}
    </div>
  )
}

function StartButtons({ disabled, room, roomId, label }: { disabled?: boolean; room: Room; roomId: string; label: string }) {
  const start = (p_role: string | null) => room.act('start_round', { p_room_id: roomId, p_role })
  return (
    <div className="flex w-full flex-col gap-2">
      <button disabled={disabled} onClick={() => start(null)} className="btn btn-primary">{label}</button>
      <div className="flex justify-center gap-4 text-xs opacity-60">
        <span>demo:</span>
        <button disabled={disabled} onClick={() => start('valijero')} className="underline">ser Valijero</button>
        <button disabled={disabled} onClick={() => start('ministro')} className="underline">ser Ministro</button>
      </div>
    </div>
  )
}

function Table({ state, room, roomId }: Props) {
  const round = state.round!
  const me = state.players.find((p) => p.user_id === state.me)!
  const [now, setNow] = useState(room.serverNow)
  useEffect(() => {
    const t = setInterval(() => setNow(room.serverNow()), 100)
    return () => clearInterval(t)
  }, [room.serverNow])

  // Las fichas se muestran al instante y se guardan en el servidor para alimentar el radar
  const [chips, setChips] = useState(round.my_chips)
  const [signed, setSigned] = useState(round.locked)
  const used = chips.reduce((a, b) => a + b, 0)

  const dealing = round.phase === 'budgeting' && now < Date.parse(round.starts_at)
  const total = dealing ? 3 : round.phase === 'budgeting' ? 15 : 12
  const target = Date.parse(dealing ? round.starts_at : round.ends_at)
  const left = round.phase === 'results' ? 0 : Math.max(0, (target - now) / 1000)
  const frozen = dealing || signed || round.locked

  function change(i: number, delta: number) {
    const next = chips.map((c, j) => (j === i ? c + delta : c))
    setChips(next)
    void room.act('submit_budget', { p_round_id: round.id, p_chips: next, p_lock: false })
  }

  return (
    <>
      <div className="ticker flex items-center justify-between">
        <span>Ronda {round.number}/{ROUNDS}</span>
        <span>{{ budgeting: dealing ? 'MEMO SECRETO' : 'REPARTÍ EL PRESUPUESTO', auditing: '🚨 ALLANAMIENTO', results: 'FALLO' }[round.phase]}</span>
        <span className={`clock ${left <= 5 ? 'clock-urgent' : ''}`}>{Math.ceil(left)}s</span>
      </div>
      <div className="bar"><div style={{ width: `${Math.min(100, (left / total) * 100)}%` }} /></div>

      <div className="flex flex-wrap justify-center gap-3">
        {state.players.map((p) => (
          <div key={p.user_id} className={`player ${p.lock_ms != null ? 'player-ready' : ''}`}>
            <div className="text-3xl">{p.avatar}</div>
            <div>{p.nickname}</div>
            <div>{p.lock_ms != null ? `✅ ${(p.lock_ms / 1000).toFixed(1)}s` : `${p.placed ?? 0}/3`}</div>
          </div>
        ))}
      </div>

      {round.is_valijero && round.phase === 'budgeting' ? (
        <section className="classified">
          <p className="text-2xl font-black">SOS EL VALIJERO 💼</p>
          <p>EXPEDIENTE CLASIFICADO #402. Desviá fondos a la valija sin que te allanen.</p>
        </section>
      ) : (
        <section className="memo">
          <p className="text-xs font-bold tracking-widest">OBRA APROBADA</p>
          <p className="text-2xl font-black">{round.project}</p>
        </section>
      )}

      {round.phase !== 'results' && (
        <p className="text-center font-bold">{HELP[dealing ? 'memo' : round.phase][round.is_valijero ? 1 : 0]}</p>
      )}

      {round.carpetazo != null && round.phase !== 'results' && (
        <p className="carpetazo">
          📎 CARPETAZO: poné al menos 1 ficha en [{LETTERS[round.carpetazo]}] {round.options[round.carpetazo]} y cobrá comisión.
        </p>
      )}

      {round.phase === 'budgeting' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {round.options.map((option, i) => {
              const temp = round.radar?.[i]
              return (
                <div key={option} className={`option ${temp ?? ''}`}>
                  <button disabled={frozen || used >= 3} onClick={() => change(i, 1)} className="w-full font-black">
                    [{LETTERS[i]}] {option} {round.offshore === i && <span className="briefcase">💼</span>}
                  </button>
                  <div className="min-h-7">
                    {Array.from({ length: chips[i] }, (_, k) => <span key={k} className="chip">$10M</span>)}
                  </div>
                  <div className="flex justify-center gap-2">
                    <button disabled={frozen || chips[i] === 0} onClick={() => change(i, -1)} className="btn btn-secondary">−</button>
                    <button disabled={frozen || used >= 3} onClick={() => change(i, 1)} className="btn btn-secondary">+</button>
                  </div>
                  {temp && <p className="font-bold">{HEAT[temp]}</p>}
                </div>
              )
            })}
          </div>
          <button disabled={frozen || used !== 3} className="btn btn-primary"
            onClick={() => {
              setSigned(true)
              void room.act('submit_budget', { p_round_id: round.id, p_chips: chips, p_lock: true })
            }}>
            {signed || round.locked ? '✅ PRESUPUESTO FIRMADO' : `FIRMAR PRESUPUESTO (${used}/3)`}
          </button>
        </>
      )}

      {round.phase !== 'budgeting' && (
        <table className="audit-table">
          <thead>
            <tr>
              <th>Gabinete</th>
              {round.options.map((o, i) => <th key={o}>{o} {round.offshore === i && '💼'}</th>)}
              <th>Firmó</th>
            </tr>
          </thead>
          <tbody>
            {state.players.map((p) => (
              <tr key={p.user_id}>
                <td>{p.avatar} {p.nickname}</td>
                {round.options.map((o, i) => <td key={o}>{'🪙'.repeat(p.chips?.[i] ?? 0)}</td>)}
                <td>{p.lock_ms != null ? `${(p.lock_ms / 1000).toFixed(1)}s` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {round.phase === 'auditing' && (
        <>
          <p className="text-center font-black">¿A quién le allanamos el despacho?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {state.players.map((p) => (
              <button key={p.user_id} disabled={p.user_id === state.me}
                onClick={() => room.act('submit_accusation', { p_round_id: round.id, p_accused: p.user_id })}
                className={`suspect ${me.accusing === p.user_id ? 'selected' : ''}`}>
                <div className="text-3xl">{p.avatar}</div>
                <div className="truncate text-sm font-bold">{p.nickname}</div>
                <div className="min-h-6">
                  {state.players.filter((v) => v.accusing === p.user_id).map((v) => (
                    <motion.span key={v.user_id} initial={{ scale: 3 }} animate={{ scale: 1 }} className="inline-block">🚨</motion.span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {round.phase === 'results' && <Results state={state} room={room} roomId={roomId} />}
    </>
  )
}

function Results({ state, room, roomId }: Props) {
  const round = state.round!
  const valijero = state.players.find((p) => p.user_id === round.valijero)!
  const ranking = [...state.players].sort((a, b) => b.score - a.score)
  const final = round.number >= ROUNDS
  function why(p: State['players'][number]) {
    const offshore = round.offshore ?? 0
    if (p.user_id === round.valijero)
      return round.caught ? 'Allanado: $0' : `Desvió ${p.chips?.[offshore] ?? 0} ficha(s) a la 💼 + impunidad`
    const folder = p.carpetazo != null && (p.chips?.[p.carpetazo - 1] ?? 0) > 0
    if (round.caught) return p.points ? (folder ? 'Lo cazó + carpetazo' : 'Lo cazó') : 'No lo vio venir'
    return folder ? 'Cobró su carpetazo' : 'Se la hicieron en la cara'
  }
  return (
    <section className="flex flex-col items-center gap-3 text-center">
      <motion.span initial={{ scale: 4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className={`stamp text-3xl ${round.caught ? 'stamp-red' : 'stamp-green'}`}>
        {round.caught ? 'ALLANADO' : 'CAUSA PRESCRIPTA'}
      </motion.span>
      <p className="text-xl font-black">{valijero.avatar} {valijero.nickname} era el Valijero</p>
      <p>La 💼 era: <b>{round.options[round.offshore ?? 0]}</b></p>
      {final && (
        <div className="panel w-full">
          <p className="font-black">BOLETÍN FINAL</p>
          <p className="text-5xl">{ranking[0].avatar}</p>
          <p className="text-2xl font-black">{ranking[0].nickname} se quedó con ${ranking[0].score}M</p>
        </div>
      )}
      <div className="flex w-full flex-col gap-1">
        {ranking.map((p, i) => (
          <div key={p.user_id} className="ranking-row">
            <span>{['🥇', '🥈', '🥉'][i] ?? '▫️'} {p.avatar} {p.nickname} {p.carpetazo != null && '📎'}<small className="block opacity-70">{why(p)}</small></span>
            <span>{p.points ? `+$${p.points}M · ` : ''}${p.score}M</span>
          </div>
        ))}
      </div>
      {state.is_host && <StartButtons room={room} roomId={roomId} label={final ? 'Nueva Gestión' : 'Siguiente ronda'} />}
    </section>
  )
}
