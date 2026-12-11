import { MotionConfig, motion } from 'framer-motion'
import { useState } from 'react'
import { configured, rpc } from './game'
import './home.css'

const AVATARS = ['🕴️', '👩‍💼', '👨‍⚖️', '🤵', '👵', '🧔', '😎', '🤑']
const NAMES = ['DiputadoNuevo', 'MinistraExpress', 'SenadorTurbo', 'ElInterventor']
const NEWS = '¡Desaparecieron $30M! ● Un ministro asegura que "estaban ahí recién" ● El catering de la Ruta 9 costó más que la ruta ● Allanan despacho y encuentran 14 valijas vacías ● '
const HOW_TO = [
  ['carpeta', 'Armá una sala y sumá amigos o bots.'],
  ['fichas', 'Todos ven la obra y reparten 3 fichas.'],
  ['valija', 'Uno es el Valijero: no la ve y desvía plata.'],
  ['sirena', 'Voten a quién allanar. En 3 rondas, gana el más rico.'],
] as const

export type Session = { room_id: string; code: string }

export default function Home({ onEnter }: { onEnter: (s: Session) => void }) {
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
    setError('')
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
    <MotionConfig reducedMotion="user">
      <div className="h-home">
        <div className="h-news">
          <b>ÚLTIMO MOMENTO</b>
          <div aria-hidden="true"><span>{NEWS}</span><span>{NEWS}</span></div>
        </div>

        <div className="h-cols">
          <header className="h-hero">
            <motion.div className="h-art" initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.5 }}>
              {/* golpe: cuando el sello cae (0,7 s) la valija acusa el impacto */}
              <motion.div animate={{ rotate: [0, -3, 2.5, -1, 0], y: [0, 4, 0] }} transition={{ delay: 0.68, duration: 0.32, ease: 'easeOut' }}>
                <Briefcase />
              </motion.div>
              <motion.span className="h-stamp" initial={{ scale: 3, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ delay: 0.5, duration: 0.2 }}>
                CONFIDENCIAL
              </motion.span>
            </motion.div>
            <h1 className="h-title"><small>EL</small> VALIJERO</h1>
            <p className="h-lead">¡Escándalo! Alguien de tu gabinete <mark>se está llevando la plata.</mark></p>
          </header>

          <section className="h-howto" aria-labelledby="h-howto">
            <h2 id="h-howto">Cómo se juega</h2>
            <ol>
              {HOW_TO.map(([icon, text], i) => (
                <motion.li key={text} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 + i * 0.1 }}>
                  <Icono nombre={icon} /> {text}
                </motion.li>
              ))}
            </ol>
          </section>

          <section className="h-file" aria-label="Ficha de ingreso">
            <p className="h-tab">Expediente N° 402</p>
            <p className="h-label" id="h-face">Elegí tu cara de funcionario</p>
            <div className="h-faces" role="group" aria-labelledby="h-face">
              {AVATARS.map((a) => (
                <button key={a} onClick={() => setAvatar(a)} aria-pressed={a === avatar} className="h-face">{a}</button>
              ))}
            </div>
            <label className="h-label" htmlFor="h-nick">Firmá con tu nombre</label>
            <input id="h-nick" value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} className="h-input" />
            <button disabled={busy} onClick={() => enter('create_room')} className="h-go">
              {busy ? 'Abriendo expediente…' : 'Armar ministerio'}
            </button>
            <p className="h-or">¿Ya tenés código?</p>
            <form className="h-join" onSubmit={(e) => { e.preventDefault(); if (code.length === 4 && !busy) void enter('join_room') }}>
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={4} placeholder="ABCD" aria-label="Código de sala" autoCapitalize="characters" className="h-input h-code" />
              <button disabled={busy || code.length < 4} className="h-enter">Entrar</button>
            </form>
            {error && <p className="error" role="alert">{error}</p>}
          </section>
        </div>
      </div>
    </MotionConfig>
  )
}

// Íconos de una sola familia: trazo de 2 px, puntas redondas, color del acento.
function Icono({ nombre }: { nombre: (typeof HOW_TO)[number][0] }) {
  const trazos = {
    carpeta: <><path d="M3 7.5V18a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 18V9a1.5 1.5 0 0 0-1.5-1.5H12l-2-3H4.5A1.5 1.5 0 0 0 3 6z" /><path d="M8 13h8" /></>,
    fichas: <><ellipse cx="12" cy="6.5" rx="7" ry="2.8" /><path d="M5 6.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5" /><path d="M5 11.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5" /></>,
    valija: <><rect x="3" y="7.5" width="18" height="12" rx="2" /><path d="M9 7.5V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /><path d="M3 12.5h18" /><path d="M11 12.5v2h2v-2" /></>,
    sirena: <><path d="M7 17v-5a5 5 0 0 1 10 0v5" /><path d="M5 20.5h14" /><path d="M5 17h14v3.5H5z" /><path d="M12 3v2M4.2 6.2l1.4 1.4M19.8 6.2l-1.4 1.4" /></>,
  }
  return (
    <svg className="h-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {trazos[nombre]}
    </svg>
  )
}

function Briefcase() {
  return (
    <svg viewBox="0 0 240 180" width="240" height="180" aria-hidden="true">
      <g stroke="#06140e" strokeWidth="5" strokeLinejoin="round">
        {[[-16, 48], [-2, 90], [15, 134]].map(([deg, x]) => (
          <g key={x} transform={`rotate(${deg} ${x + 28} 80)`}>
            <rect x={x} y="24" width="56" height="80" rx="5" fill="#7fdc9f" />
            <circle cx={x + 28} cy="50" r="13" fill="#4fae72" />
            <text x={x + 28} y="57" textAnchor="middle" fontSize="20" fontWeight="900" fill="#06140e" stroke="none">$</text>
          </g>
        ))}
        <path d="M90 74V60q0-10 10-10h40q10 0 10 10v14" fill="none" stroke="#c9a227" strokeWidth="11" />
        <rect x="22" y="72" width="196" height="100" rx="16" fill="#8a5a2b" />
        <path d="M22 108h196" fill="none" />
        <rect x="52" y="72" width="16" height="100" fill="#6b431d" />
        <rect x="172" y="72" width="16" height="100" fill="#6b431d" />
        <rect x="102" y="94" width="36" height="30" rx="6" fill="#c9a227" />
        <circle cx="120" cy="109" r="4" fill="#06140e" stroke="none" />
      </g>
    </svg>
  )
}
