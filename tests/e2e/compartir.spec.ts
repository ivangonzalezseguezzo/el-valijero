// Camino feliz de punta a punta, como lo haría una persona: arma la sala, juega una ronda con bots,
// comparte el resultado y verifica que el link tenga su propia tarjeta (etiquetas + imagen 1200×630).
// Contra local:   npm run build && npx tsx scripts/servir-funciones.ts   (en otra terminal) y después
//                 npx playwright test
// Contra Vercel:  DEMO_URL=https://el-valijero.vercel.app npx playwright test
// Juega contra la base real: deja una sala de prueba con el apodo "E2E".
import { expect, test } from '@playwright/test'

test('jugar una ronda con bots y compartir el resultado', async ({ page, request }) => {
  test.setTimeout(120_000)
  // El menú nativo de compartir no se puede tocar desde un test: lo reemplazamos y miramos qué recibe.
  await page.addInitScript(() => {
    const w = window as unknown as { __compartido?: ShareData }
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { w.__compartido = d } })
  })

  await page.goto('/')
  await page.getByLabel('Firmá con tu nombre').fill('E2E')
  await page.getByRole('button', { name: 'Armar ministerio' }).click()
  await page.getByRole('button', { name: /Jugar con bots/ }).click()
  await expect(page.getByRole('button', { name: 'Convocar Licitación' })).toBeEnabled({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Convocar Licitación' }).click()

  // Reparto: 3 fichas en la primera partida y firmar.
  const mas = page.getByRole('button', { name: '+', exact: true }).first()
  for (let i = 0; i < 3; i++) await mas.click({ timeout: 15_000 })
  await page.getByRole('button', { name: /FIRMAR PRESUPUESTO \(3\/3\)/ }).click()

  // Allanamiento: acusar al primero que no sea uno mismo.
  await expect(page.getByText('¿A quién le allanamos el despacho?')).toBeVisible({ timeout: 30_000 })
  await page.locator('button.suspect:not([disabled])').first().click()

  // Fallo y compartir.
  const compartir = page.getByRole('button', { name: /Compartir resultado/ })
  await expect(compartir).toBeVisible({ timeout: 30_000 })
  await compartir.click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { __compartido?: ShareData }).__compartido?.url ?? ''),
    { timeout: 15_000 }).toMatch(/\/s\/[0-9a-f]{10}$/)
  const link = await page.evaluate(() => (window as unknown as { __compartido: ShareData }).__compartido.url!)

  // Lo que ve WhatsApp al recibir el link: etiquetas de ESTE resultado y una imagen 1200×630.
  const html = await (await request.get(link, { maxRedirects: 0 })).text()
  expect(html).toMatch(/<meta property="og:title" content="[^"]*(Valijero|quedó)[^"]*">/)
  const imagen = html.match(/<meta property="og:image" content="([^"]+)">/)?.[1]
  expect(imagen).toBeTruthy()
  const png = await request.get(imagen!)
  expect(png.status()).toBe(200)
  expect(png.headers()['content-type']).toBe('image/png')
  const cuerpo = await png.body()
  expect([cuerpo.readUInt32BE(16), cuerpo.readUInt32BE(20)]).toEqual([1200, 630]) // ancho y alto del PNG
})
