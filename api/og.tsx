/** @jsxRuntime automatic */
/** @jsxImportSource react */
// /api/og?id=<id>: imagen de vista previa (1200×630) del resultado de una gestión.
// Solo dibuja lo que está en tarjetas_publicas; nunca texto que venga en la URL.
import { ImageResponse } from '@vercel/og'
import { leerTarjeta, type Tarjeta } from './_tarjeta'

export const config = { runtime: 'edge' }

const ORO = '#f0c93a'
const CREMA = '#f1e9d0'
const ROJO = '#a3140c'
const VERDE = '#7fdc9f'
const FONDO = 'radial-gradient(ellipse 80% 75% at 50% 35%, #1f5a42 0%, #0e2a20 58%, #07170f 100%)'

let anton: Promise<ArrayBuffer | null> | null = null
function fuente(origen: string) {
  // La fuente se sirve desde public/fonts del mismo deploy. Si no llega (por ejemplo, un preview con
  // protección), la imagen sale igual con la letra por defecto.
  anton ??= fetch(`${origen}/fonts/Anton-Regular.ttf`)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null)
  return anton
}

function Sello({ atrapado }: { atrapado: boolean }) {
  // Satori no dibuja `border: double`: el doble borde son dos bordes simples anidados.
  const tinta = atrapado ? ROJO : '#1c5b3a'
  return (
    <div style={{ display: 'flex', padding: 4, background: CREMA, border: `4px solid ${tinta}`, borderRadius: 6, transform: 'rotate(-4deg)' }}>
      <div style={{ display: 'flex', padding: '4px 24px', fontSize: 64, color: tinta, border: `2px solid ${tinta}`, borderRadius: 3 }}>
        {atrapado ? 'ALLANADO' : 'CAUSA PRESCRIPTA'}
      </div>
    </div>
  )
}

function Centro({ t }: { t: Tarjeta }) {
  const ganador = t.podio[0]
  const ultima = t.historial[t.historial.length - 1]
  if (t.final && ganador) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ fontSize: 120, lineHeight: 1 }}>{ganador.avatar}</div>
        <div style={{ fontSize: 92, color: ORO, lineHeight: 1.05, marginTop: 10, textShadow: '0 5px 0 #8a6d14' }}>{ganador.apodo}</div>
        <div style={{ fontSize: 48, color: CREMA, marginTop: 6 }}>{`SE QUEDÓ CON $${ganador.monto}M`}</div>
      </div>
    )
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ fontSize: 110, lineHeight: 1 }}>{ultima?.avatar ?? '💼'}</div>
      <div style={{ fontSize: 80, color: ORO, lineHeight: 1.05, marginTop: 10, textShadow: '0 5px 0 #8a6d14' }}>{ultima?.apodo ?? 'EL VALIJERO'}</div>
      <div style={{ display: 'flex', fontSize: 40, color: CREMA, margin: '4px 0 18px' }}>ERA EL VALIJERO</div>
      {ultima ? <Sello atrapado={ultima.atrapado} /> : null}
    </div>
  )
}

function Imagen({ t }: { t: Tarjeta | null }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center', padding: '36px 48px', backgroundImage: FONDO, color: CREMA, fontFamily: 'Anton' }}>
      <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', fontSize: 38, color: ORO, letterSpacing: 2 }}>💼 EL VALIJERO</div>
        <div style={{ display: 'flex', fontSize: 30, background: ROJO, color: '#fff', padding: '4px 16px', borderRadius: 4 }}>
          {t ? (t.final ? 'BOLETÍN FINAL' : `RONDA ${t.rondas} DE 3`) : 'JUEGO DE SALA'}
        </div>
      </div>
      {t ? <Centro t={t} /> : <div style={{ display: 'flex', fontSize: 110, color: ORO }}>EL VALIJERO</div>}
      <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 24, color: VERDE }}>
          {(t?.historial ?? []).map((h) => (
            <div key={h.ronda} style={{ display: 'flex', alignItems: 'center' }}>
              {`R${h.ronda} · ${h.avatar ?? ''} ${h.apodo ?? '?'} · `}
              <span style={{ color: h.atrapado ? '#ff8a7a' : VERDE, marginLeft: 6 }}>{h.atrapado ? 'ALLANADO' : 'SE LA LLEVÓ'}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', fontSize: 26, opacity: 0.85 }}>el-valijero.vercel.app</div>
      </div>
    </div>
  )
}

export default async function handler(req: Request) {
  const url = new URL(req.url)
  const [t, anton] = await Promise.all([leerTarjeta(url.searchParams.get('id') ?? ''), fuente(url.origin)])
  return new ImageResponse(<Imagen t={t} />, {
    width: 1200,
    height: 630,
    fonts: anton ? [{ name: 'Anton', data: anton, weight: 400, style: 'normal' }] : undefined,
    headers: {
      // Una tarjeta no cambia nunca; la genérica (id inválido o inexistente) se cachea poco.
      'cache-control': t ? 'public, max-age=86400, immutable' : 'public, max-age=300',
    },
  })
}
