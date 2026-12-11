// compartir.ts — the share button: native share sheet on phones, copy-link fallback elsewhere.
// Call it from a click (browsers only allow share() from a user gesture).
export type Resultado = 'compartido' | 'copiado' | 'cancelado' | 'error'

export async function compartir(d: { titulo: string; texto?: string; url: string }): Promise<Resultado> {
  const datos: ShareData = { title: d.titulo, text: d.texto, url: d.url }
  if (typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(datos))) {
    try {
      await navigator.share(datos)
      return 'compartido'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelado'
    }
  }
  try {
    await navigator.clipboard.writeText(d.url)
    return 'copiado' // show a toast: "Link copiado"
  } catch {
    return 'error' // last resort: show the URL selected in a text field
  }
}

// Direct WhatsApp link (desktop and phone): text + URL in one message.
export const linkWhatsApp = (texto: string, url: string) =>
  `https://wa.me/?text=${encodeURIComponent(`${texto} ${url}`)}`
