import { useState } from 'react'
import { rpc } from './game'
import { compartir, linkWhatsApp } from './lib/compartir'

/**
 * Botón "Compartir resultado": publica la tarjeta de esta ronda (una sola por ronda, la misma para toda
 * la mesa) y abre el menú de compartir del celu; en compu copia el link.
 */
export default function CompartirResultado({ roomId, texto }: { roomId: string; texto: string }) {
  const [link, setLink] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function alTocar() {
    setOcupado(true)
    setAviso('')
    try {
      const url = link ?? `${location.origin}/s/${await rpc<string>('publicar_tarjeta', { p_room_id: roomId })}`
      setLink(url)
      const r = await compartir({ titulo: 'El Valijero', texto, url })
      // Si el navegador no dejó compartir ni copiar (pasa cuando la publicación tardó), queda el link a mano.
      setAviso(r === 'copiado' ? 'Link copiado' : r === 'error' ? 'Copiá el link o mandalo por WhatsApp' : '')
    } catch {
      setAviso('No se pudo armar la tarjeta. Probá de nuevo.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <button onClick={() => void alTocar()} disabled={ocupado} className="btn btn-secondary w-full">
        {ocupado ? 'Armando la tarjeta…' : '📤 Compartir resultado'}
      </button>
      {aviso && <p role="status" className="text-sm">{aviso}</p>}
      {link && aviso && aviso !== 'Link copiado' && (
        <div className="flex w-full items-center gap-2 text-sm">
          <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Link del resultado" className="h-input min-w-0 flex-1" />
          <a href={linkWhatsApp(texto, link)} target="_blank" rel="noreferrer" className="underline">WhatsApp</a>
        </div>
      )}
    </div>
  )
}
