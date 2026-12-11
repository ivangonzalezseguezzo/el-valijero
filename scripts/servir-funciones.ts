// Prueba local de las funciones de api/ sin `vercel dev`: sirve dist/ (correr antes `npm run build`)
// y pasa /api/og, /api/s y el rewrite /s/:id a los mismos handlers que corren en Vercel.
// Uso: npx tsx scripts/servir-funciones.ts [puerto]   → http://localhost:4173/s/<id>
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, extname, join, normalize } from 'node:path'

// La versión para Node de @vercel/og 1.0.3 usa require y __dirname desde un módulo ESM: se los damos.
// En Vercel corre la versión edge, que no los usa.
const requerir = createRequire(import.meta.url)
const og_js = requerir.resolve('@vercel/og')
Object.assign(globalThis, { require: requerir, __dirname: dirname(og_js), __filename: og_js })
const { default: og } = await import('../api/og')
const { default: s } = await import('../api/s')

const PUERTO = Number(process.argv[2] ?? 4173)
const DIST = join(import.meta.dirname, '..', 'dist')
const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PUERTO}`)
  const rewrite = url.pathname.match(/^\/s\/([^/]+)$/)
  const handler = url.pathname === '/api/og' ? og : url.pathname === '/api/s' || rewrite ? s : null
  if (handler) {
    if (rewrite) url.searchParams.set('id', decodeURIComponent(rewrite[1]))
    try {
      const r = await handler(new Request(url, { headers: req.headers as HeadersInit }))
      const cuerpo = Buffer.from(await r.arrayBuffer())
      res.writeHead(r.status, Object.fromEntries(r.headers)).end(cuerpo)
    } catch (e) {
      // En Vercel esto sería un 500: acá se muestra el motivo y el servidor sigue.
      console.error(e)
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(String(e))
    }
    return
  }
  const ruta = normalize(join(DIST, url.pathname === '/' ? 'index.html' : url.pathname))
  if (!ruta.startsWith(DIST)) return void res.writeHead(403).end()
  try {
    const cuerpo = await readFile(ruta)
    res.writeHead(200, { 'content-type': TIPOS[extname(ruta)] ?? 'application/octet-stream' }).end(cuerpo)
  } catch {
    res.writeHead(404).end('no encontrado')
  }
}).listen(PUERTO, () => console.log(`listo: http://localhost:${PUERTO}`))
