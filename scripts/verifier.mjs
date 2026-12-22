// Contrôles automatiques du portfolio (docs/QUALITE.md).
// Usage : npx vite build && npx vite preview --port 4180 &   puis   node scripts/verifier.mjs [url] [bureau|mobile] [parcours|section|projet]
// Les deux filtres servent à lancer plusieurs parties en même temps (voir scripts/tout-verifier.sh).
// Sans url : contrôles statiques seulement. Code de sortie 1 si une règle casse.
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const [, , url, QUOI, ETAPE] = process.argv
const fautes = []
const faute = (regle, detail) => fautes.push(`[${regle}] ${detail}`)

// 1. Contrôles statiques sur index.html, cv.html et src/
const fichiers = ['index.html', 'cv.html', ...readdirSync('src').filter(f => /\.(ts|css|html)$/.test(f)).map(f => join('src', f))]
for (const f of fichiers) {
  const lignes = readFileSync(f, 'utf8').split('\n')
  lignes.forEach((l, i) => {
    const ou = `${f}:${i + 1}`
    if (l.includes('—')) faute('tiret cadratin', ou)
    if (/[\u{1F300}-\u{1FAFF}\u{1F600}-\u{1F64F}]/u.test(l)) faute('emoji', ou)
    if (/[぀-ヿ一-鿿]/.test(l)) faute('kanji', ou)
    if (/(?:\+33\s?|\b0)[67](?:[\s.]?\d{2}){4}\b/.test(l)) faute('téléphone', ou)
    if (/__(hd|w)\b/.test(l)) faute('outil de débogage', ou)
    if (/98\s?%/.test(l) && /Écho|fiabilit|réponses justes/i.test(l)) faute('Écho à 98 % (jeu de mise au point) : citer 93 %, jeu de test séparé', ou)
    if (/\b(01|1)\s*\/\s*0?[1-9]\b/.test(l) && /class|<|`/.test(l) && !/\d{2}\/\d{2}\/\d{4}/.test(l)) faute('numéro « 01 / 06 » ?', ou)
  })
}

// Retours v5 (docs/BRIEF_V5.md) : plus de gluant, plus de section « Et aussi », plus de consignes clavier ni de
// phrase sous la matrice, neuf projets dans l'ordre voulu, Padel Snipe en premier
{
  const html = readFileSync('index.html', 'utf8')
  if (fichiers.includes(join('src', 'goo.ts'))) faute('gluant', 'src/goo.ts existe encore')
  if (/goo-(under|over)/.test(html)) faute('gluant', 'canvas #goo-under ou #goo-over dans index.html')
  if (/id="autres"|href="#autres"/.test(html)) faute('section « Et aussi »', 'index.html')
  if (/mx-keys|mx-sub/.test(html)) faute('consignes clavier ou phrase sous la matrice', 'index.html')
  const ordre = readFileSync('src/project.ts', 'utf8').match(/export const ORDER = \[([^\]]*)\]/)?.[1].replace(/[\s']/g, '')
  if (ordre !== 'snipe,smash,echo,campus,village,nexta,oae,rhinov,audit') faute('ordre des projets', ordre ?? 'ORDER introuvable')
}

// 2. Contrôles dans le navigateur, à chaque étape du parcours, bureau et mobile
if (url) {
  const { chromium } = require('playwright')
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ecrans = [['bureau', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844, isMobile: true, hasTouch: true }]]
  for (const [nom, vp] of ecrans) {
    if (QUOI && QUOI !== nom) continue
    const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch })
    const p = await ctx.newPage()
    const erreurs = []
    p.on('pageerror', e => erreurs.push(String(e)))
    p.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()) })
    p.on('response', r => { if (r.status() >= 400) erreurs.push(`${r.status()} ${r.url()}`) })
    await p.goto(url, { waitUntil: 'networkidle' })
    await p.waitForTimeout(3500)

    // la matrice : neuf cartes, Padel Snipe en premier, aucune lueur de couleur autour des cartes
    const mx = await p.evaluate(() => {
      const ids = [...document.querySelectorAll('#mx-stage .card')].map(c => c.dataset.id)
      const halo = []
      for (const el of document.querySelectorAll('#mx-stage .card, #mx-stage .c3d, #mx-stage .slot')) {
        for (const part of getComputedStyle(el).boxShadow.split(/,(?![^(]*\))/)) {
          if (part === 'none' || /inset/.test(part)) continue
          const m = part.match(/rgba?\(([^)]*)\)/)
          if (!m) continue
          const [r, g, b] = m[1].split(',').map(Number)
          if (Math.max(r, g, b) - Math.min(r, g, b) > 24) halo.push(`${el.className} : ${part.trim()}`)
        }
      }
      return { ids, halo }
    })
    if (mx.ids.length !== 9 || mx.ids[0] !== 'snipe') faute('matrice', `${nom} : ${mx.ids.join(', ')}`)
    for (const h of new Set(mx.halo)) faute('halo coloré sur une carte', `${nom} : ${h}`)

    // les liens du menu arrivent au bon endroit, même quand les sections du bas ne sont pas encore construites
    if (!ETAPE || ETAPE === 'section') for (const id of ['contact', 'cv', 'outils', 'ia']) {
      const q = await ctx.newPage()
      await q.goto(url, { waitUntil: 'load' }); await q.waitForTimeout(800)
      await q.evaluate(id => document.querySelector(`#nav a[href="#${id}"]`).click(), id); 
      let ecart = 1e9
      for (let k = 0; k < 20 && Math.abs(ecart) > 8; k++) { await q.waitForTimeout(1000); ecart = await q.evaluate(id => Math.round(document.getElementById(id).getBoundingClientRect().top), id) }
      if (Math.abs(ecart) > 8) faute('lien du menu', `${nom} : « ${id} » s'arrête à ${ecart} px de la section`)
      await q.close()
    }

    const etapes = []
    for (const k of [0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95]) etapes.push(['parcours ' + k, async () => {
      await p.evaluate(k => { const s = document.getElementById('stage'); if (s) window.scrollTo(0, s.offsetTop + k * (s.offsetHeight - innerHeight)) }, k)
    }])
    const sections = await p.evaluate(() => [...document.querySelectorAll('body > main section[id], body section[id]')].map(s => s.id).filter(id => id !== 'projet'))
    for (const id of sections) etapes.push(['section ' + id, async () => {
      await p.evaluate(id => { const e = document.getElementById(id); window.scrollTo(0, e.getBoundingClientRect().top + scrollY) }, id)
    }])
    const projets = [...readFileSync('src/dossiers.ts', 'utf8').matchAll(/^  (\w+): \{\s*\n\s*id:/gm)].map(m => m[1])
    for (const id of projets) etapes.push(['projet ' + id, async () => {
      await p.evaluate(id => { location.hash = '#projet/' + id }, id)
    }, true])

    for (const [etape, aller, projet] of etapes) {
      if (ETAPE && !etape.startsWith(ETAPE)) continue
      await aller()
      await p.waitForTimeout(projet ? 2600 : 1500)
      const scrolls = projet ? [0, 0.33, 0.66, 1] : [null]
      for (const f of scrolls) {
        if (f !== null) { await p.evaluate(f => { const pj = document.getElementById('projet'); if (pj) pj.scrollTo(0, f * (pj.scrollHeight - pj.clientHeight)) }, f); await p.waitForTimeout(900) }
        const r = await p.evaluate(() => {
          const out = { zero: [], mono: [], coupe: [] }
          const vu = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05 }
          // Zéro et sa bulle ne passent jamais sur un texte
          const zs = [...document.querySelectorAll('.zero, .bubble-z')].filter(z => vu(z) && z.getBoundingClientRect().width > 0)
          if (zs.length) {
            const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
            let n
            while ((n = w.nextNode())) {
              const t = n.textContent.trim()
              const el = n.parentElement
              if (!t || !el || el.closest('.zero, .bubble-z, #mascot-layer, [aria-hidden="true"], canvas, svg')) continue
              if (!vu(el)) continue
              const range = document.createRange(); range.selectNodeContents(n)
              for (const rt of range.getClientRects()) {
                if (rt.width < 2 || rt.bottom < 0 || rt.top > innerHeight) continue
                for (const z of zs) {
                  const zr = z.getBoundingClientRect()
                  const ix = Math.min(rt.right, zr.right) - Math.max(rt.left, zr.left)
                  const iy = Math.min(rt.bottom, zr.bottom) - Math.max(rt.top, zr.top)
                  if (ix > 3 && iy > 3) {
                    // le texte doit être réellement visible à cet endroit (pas caché sous une page projet)
                    const cx = Math.max(rt.left, zr.left) + ix / 2, cy = Math.max(rt.top, zr.top) + iy / 2
                    const pile = document.elementsFromPoint(cx, cy).filter(e => !e.closest('.zero, .bubble-z, #mascot-layer'))
                    if (pile[0] && (pile[0] === el || el.contains(pile[0]) || pile[0].contains(el))) out.zero.push(`${z.className} sur « ${t.slice(0, 40)} »`)
                  }
                }
              }
            }
          }
          // Departure Mono à 11 ou 22 px seulement
          for (const el of document.querySelectorAll('body *')) {
            if (!el.firstChild || ![...el.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())) continue
            const s = getComputedStyle(el)
            if (!/Departure/i.test(s.fontFamily) || !vu(el)) continue
            const r = el.getBoundingClientRect()
            if (r.bottom < 0 || r.top > innerHeight) continue
            if (!['11px', '22px'].includes(s.fontSize)) out.mono.push(`${s.fontSize} « ${el.textContent.trim().slice(0, 30)} »`)
          }
          // Texte coupé à droite de l'écran
          for (const el of document.querySelectorAll('h1, h2, h3, p, li, a, button')) {
            const r = el.getBoundingClientRect()
            if (!vu(el) || r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue
            if (el.closest('[data-hors-ecran], .slot, #mx-stage, canvas')) continue
            let a = el.parentElement, defile = false
            while (a) { const ox = getComputedStyle(a).overflowX; if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') { defile = true; break } a = a.parentElement }
            if (defile) continue
            if (r.right > innerWidth + 1 && getComputedStyle(el).position !== 'fixed') out.coupe.push(`« ${el.textContent.trim().slice(0, 30)} » dépasse de ${Math.round(r.right - innerWidth)} px`)
          }
          out.debord = document.documentElement.scrollWidth - innerWidth
          return out
        })
        const ou = `${nom} · ${etape}${f !== null ? ' · ' + Math.round(f * 100) + ' %' : ''}`
        for (const z of new Set(r.zero)) faute('Zéro sur un texte', `${ou} : ${z}`)
        for (const m of new Set(r.mono)) faute('Departure Mono hors 11/22 px', `${ou} : ${m}`)
        for (const c of new Set(r.coupe)) faute('texte coupé', `${ou} : ${c}`)
        if (r.debord > 0) faute('débordement horizontal', `${ou} : ${r.debord} px`)
      }
      if (projet) { await p.keyboard.press('Escape'); await p.waitForTimeout(1800) }
    }
    for (const e of new Set(erreurs)) faute('erreur console', `${nom} : ${e.slice(0, 160)}`)
    await ctx.close()
  }
  // le graphique à manipuler des projets : chaque vue remplit sa fiche, rien ne déborde, le réglage agit, pas de série en double
  if (!ETAPE || ETAPE === 'projet') {
    const q = await b.newPage({ viewport: { width: QUOI === 'mobile' ? 390 : 1280, height: 900 }, reducedMotion: 'reduce' })
    for (const id of ['echo', 'nexta', 'village', 'campus', 'snipe']) {
      await q.goto(url + '#projet/' + id, { waitUntil: 'load' }); await q.reload({ waitUntil: 'load' })
      await q.waitForSelector('#projet .bi .bi-pick .bi-v', { timeout: 20000 }); await q.waitForTimeout(700)
      const r = await q.evaluate(() => {
        const pb = [], root = document.querySelector('#projet .bi'), t = (s) => root.querySelector(s).textContent.trim()
        const vs = [...root.querySelectorAll('.bi-views button')]
        for (const v of vs.length > 1 ? vs.map((x) => x.dataset.v) : [null]) {
          if (v) root.querySelector(`.bi-views [data-v="${v}"]`).click()
          for (const s of ['.bi-h', '.bi-pick .bi-v', '.bi-read', '.bi-src']) if (!t(s)) pb.push(`${v ?? ''} ${s} vide`)
          for (const e of root.querySelectorAll('.bi-v, .bi-h, .bi-w, .bi-views button')) if (e.scrollWidth > e.clientWidth + 1) pb.push(`« ${e.textContent} » déborde`)
          if (!root.querySelectorAll('.bi-bars button').length) pb.push('aucune barre')
        }
        const l = root.querySelector('.bi-line')
        if (!l.hidden) { const i = l.querySelector('input'), a = t('.bi-read'); i.value = i.min; i.dispatchEvent(new Event('input')); if (t('.bi-read') === a) pb.push('le réglage ne change rien') }
        if (!document.querySelector('#projet .dec .kept')) pb.push('pas de décision')
        return pb
      })
      for (const x of r) faute('Graphique de ' + id, x)
    }
    await q.close()
  }
  // la section IA : les huit situations se répondent, chacune se range dans sa colonne, chaque projet cité existe
  if (!ETAPE || ETAPE === 'section') {
    const q = await b.newPage({ viewport: { width: QUOI === 'mobile' ? 390 : 1280, height: 900 }, reducedMotion: 'reduce' })
    await q.goto(url, { waitUntil: 'load' }); await q.evaluate(() => document.querySelector('#nav a[href="#ia"]').click())
    await q.waitForSelector('.pt-q button', { timeout: 20000 }); await q.waitForTimeout(600)
    const r = await q.evaluate(() => {
      const pb = [], $ = (s) => document.querySelector(s), t = (s) => $(s).textContent.trim()
      for (let i = 0; i < 8; i++) {
        const c = t('.pt-t'); $('.pt-q button').click()
        if (!t('.pt-v') || t('.pt-w').length < 40) pb.push(`« ${c} » sans raison`)
        if (document.querySelectorAll('.pt-l li.on').length !== i + 1) pb.push(`« ${c} » ne se range pas`)
        if (i < 7) $('.pt-next').click()
      }
      if (!$('.pt-next').hidden || !$('.pt-all').hidden) pb.push('la fin ne se ferme pas')
      if ($('.cvp-sheet > div')?.shadowRoot?.querySelectorAll('.job').length < 3) pb.push('la feuille du CV est vide')
      for (const e of document.querySelectorAll('.pt-q button, .pt-t, .tb-grid b, .tb-grid span')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) pb.push(`« ${e.textContent} » déborde`)
      return pb
    })
    for (const x of r) faute('Section IA et sac', x)
    await q.close()
  }
  // le CV A4 : une seule page, rien ne dépasse, aucune ligne de date cassée
  if (!ETAPE || ETAPE === 'section') {
    const q = await b.newPage({ viewport: { width: 900, height: 1200 } })
    await q.goto(new URL('cv.html', url).href, { waitUntil: 'networkidle' }); await q.emulateMedia({ media: 'print' }); await q.waitForTimeout(500)
    const r = await q.evaluate(() => { const p = document.querySelector('.page'); return { trop: p.scrollHeight - p.clientHeight, dates: [...document.querySelectorAll('.meta span, .minor span, .minor b')].filter(x => x.getClientRects().length > 1 || x.offsetHeight > 22).map(x => x.textContent) } })
    if (r.trop > 1) faute('CV A4', `dépasse la page de ${r.trop} px`)
    for (const d of r.dates) faute('CV A4', `« ${d} » passe à la ligne`)
    await q.close()
  }
  await b.close()
}

if (fautes.length) {
  console.log(`${fautes.length} faute(s) :`)
  for (const f of fautes) console.log(' - ' + f)
  process.exit(1)
}
console.log('Tous les contrôles passent' + (url ? ' (statiques et navigateur, bureau et mobile).' : ' (statiques ; donner une url pour le navigateur).'))
