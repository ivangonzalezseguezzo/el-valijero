// /s/<id> → esta función (rewrite en vercel.json). Los lectores de links (WhatsApp, X, LinkedIn) no
// ejecutan JavaScript: acá reciben las etiquetas de ESTE resultado; las personas siguen al juego.
import { leerTarjeta, textos } from './_tarjeta'

export const config = { runtime: 'edge' }

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)

export default async function handler(req: Request) {
  const url = new URL(req.url)
  const t = await leerTarjeta(url.searchParams.get('id') ?? '')
  if (!t) return new Response(null, { status: 302, headers: { location: `${url.origin}/`, 'cache-control': 'no-store' } })

  const { titulo, bajada } = textos(t)
  const destino = `${url.origin}/`
  const html = `<!doctype html><html lang="es-AR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)} · El Valijero</title>
<meta name="description" content="${esc(bajada)}">
<meta property="og:site_name" content="El Valijero">
<meta property="og:type" content="website">
<meta property="og:url" content="${url.origin}/s/${t.id}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(bajada)}">
<meta property="og:image" content="${url.origin}/api/og?id=${t.id}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(titulo)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#0e2a20">
<meta http-equiv="refresh" content="0;url=${destino}">
</head><body style="background:#0e2a20;color:#f1e9d0;font-family:sans-serif">
<p><a href="${destino}" style="color:#f0c93a">${esc(titulo)}. Jugar a El Valijero</a></p>
<script>location.replace(${JSON.stringify(destino)})</script></body></html>`
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=86400' },
  })
}
