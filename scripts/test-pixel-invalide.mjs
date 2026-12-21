// Non-régression de l'écran noir du 17 déc. : on injecte des pixels invalides (NaN) sur le voyageur et on vérifie que
// la passe de lueur ne les étale pas en rectangle noir. Usage : node scripts/test-pixel-invalide.mjs http://localhost:4180/
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 1302, height: 923 } })
let injecte = 0
await p.route(/assets\/main-.*\.js/, async (r) => {
  const res = await r.fetch(), t = await res.text()
  const n = t.replace(/spec \+= uHRimCol \* hr \* 0\.45;/, (m) => { injecte++; return m + ' float z0 = uHRim - uHRim; if (dot(Ng, V) > 0.985) spec += vec3(z0 / z0);' })
  await r.fulfill({ response: res, body: n })
})
await p.goto(process.argv[2] || 'http://localhost:4180/', { waitUntil: 'load' })
await p.waitForTimeout(12000)
const png = (await p.screenshot({ clip: { x: 560, y: 90, width: 400, height: 240 } })).toString('base64') // le ciel, entre le titre et le voyageur
const lum = await p.evaluate(async (d) => {
  const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode()
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height
  const g = c.getContext('2d'); g.drawImage(i, 0, 0)
  const a = g.getImageData(0, 0, c.width, c.height).data; let s = 0
  for (let k = 0; k < a.length; k += 4) s += (a[k] + a[k + 1] + a[k + 2]) / 3
  return s / (a.length / 4)
}, png)
await b.close()
if (!injecte) { console.log('Le point d’injection a disparu du shader : test à mettre à jour.'); process.exit(1) }
console.log(`luminosité du ciel ${lum.toFixed(1)}`)
if (lum < 20) { console.log('Écran noir : un pixel invalide contamine la lueur.'); process.exit(1) }
console.log('Aucune contamination.')
