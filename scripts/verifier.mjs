// Contrôles automatiques du portfolio (docs/QUALITE.md).
// Usage : npx vite build && npx vite preview --port 4180 &   puis   node scripts/verifier.mjs [url] [bureau|mobile] [parcours|section|projet|essai]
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
  if (ordre !== 'snipe,rhinov,echo,smash,nexta,campus,village,oae,audit') faute('ordre des projets', ordre ?? 'ORDER introuvable')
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
  // chaque projet : sa chose à manipuler répond, la décision est là, les renvois mènent aux sources, rien ne déborde
  if (!ETAPE || ETAPE === 'essai') {
    const q = await b.newPage({ viewport: { width: QUOI === 'mobile' ? 390 : 1280, height: 900 }, reducedMotion: 'reduce' })
    q.on('pageerror', (e) => faute('Erreur dans une page projet', e.message))
    for (const id of ['snipe', 'smash', 'echo', 'campus', 'village', 'nexta', 'oae', 'rhinov', 'audit']) {
      await q.goto(url + '#projet/' + id, { waitUntil: 'load' }); await q.reload({ waitUntil: 'load' })
      await q.waitForSelector('#projet .ch-t p', { timeout: 20000 })
      await q.waitForSelector('#projet .es > *', { timeout: 20000 })
      if (id === 'echo' || id === 'snipe') await q.waitForSelector('#projet .bi-pick .bi-v', { timeout: 20000 })
      await q.waitForTimeout(400)
      const r = await q.evaluate(async (id) => {
        const pb = [], P = document.getElementById('projet'), $ = (s) => P.querySelector(s), t = (s) => $(s)?.textContent.trim().replace(/[\u00a0\u202f]/g, ' ') ?? '', attends = (ms) => new Promise((r) => setTimeout(r, ms))
        const regle = (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })) }
        if (id === 'snipe') { $('.es-b').click(); $('.co-s[data-c="1"]').click(); if (!/Trop tôt/.test(t('.es-p'))) pb.push('un faux départ n’est pas vu'); $('.es-b').click(); await attends(3900); const x = $('.co-s.on[data-c="1"]'); if (!x) pb.push('les terrains n’ouvrent pas'); else { x.click(); if (!/^Toi : /.test(t('.es-p'))) pb.push('pas de temps affiché') } }
        if (id === 'smash') { const c = $('.mu'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; if (!d.some((v, i) => i % 4 < 3 && v > 60)) pb.push('l’écran du jeu est vide') }
        if (id === 'campus') { [1, 3, 5, 7].forEach((i) => P.querySelectorAll('.po-n')[i].click()); $('.es-b').click(); if (!/toutes vues/.test(t('.es-p'))) pb.push('les quatre annonces à décoller ne sont pas reconnues') }
        if (id === 'village') { P.querySelectorAll('.hu-s input').forEach((e) => regle(e, 100)); if (!/^Radieux/.test(t('.hu-m'))) pb.push('tout va bien et il n’est pas radieux'); P.querySelectorAll('.hu-s input').forEach((e) => regle(e, 0)); if (!/^Déprimé/.test(t('.hu-m'))) pb.push('rien ne va et il n’est pas déprimé') }
        if (id === 'nexta') { $('.es-b').click(); if (!/Une page/.test(t('.es h3'))) pb.push('les sources ne se rangent pas') }
        if (id === 'oae') { regle($('.do-r'), 5); if (!/1 500 €/.test(t('.do-a')) || !/510 €/.test(t('.do-p'))) pb.push(`palier haut : ${t('.do-a')} ${t('.do-p')}`) }
        if (id === 'rhinov') {
          const n = [...P.querySelectorAll('.ad-l b')].map((e) => +e.textContent.replace(/\s/g, '')); if (n.join() !== '889,1141,78,1') pb.push(`les adresses comptées : ${n}`)
          const b = P.querySelectorAll('.pa button'), on = () => [...b].map((x) => x.getAttribute('aria-pressed') === 'true' ? 1 : 0).join('')
          b[0].click(); b[2].click(); if (on() !== '1010' || !/^337/.test(t('.pa-t b')) || t('.pa-r .on') !== 'Les options seules se cumulent.') pb.push(`panier, cumul : ${on()} ${t('.pa-t b')}`)
          b[3].click(); if (on() !== '0001' || !/^328/.test(t('.pa-t b'))) pb.push(`panier, pack : ${on()} ${t('.pa-t b')}`)
          b[1].click(); if (on() !== '0100' || !/^238/.test(t('.pa-t b')) || t('.pa-r .on') !== 'Reprendre une option seule retire le pack.') pb.push(`panier, option après pack : ${on()} ${t('.pa-t b')}`)
        }
        if (id === 'audit') { const i = $('.ph-s input'); if (!/floue/.test(t('.es-p'))) pb.push('400 px devrait être floue'); regle(i, 3000); if (!/nette/.test(t('.es-p'))) pb.push('3 000 px devrait être nette') }
        const l = $('.bi-line'); if (l && !l.hidden) { const i = l.querySelector('input'), a = t('.bi-read'); regle(i, i.min); if (t('.bi-read') === a) pb.push('le seuil ne change rien') }
        if (!['oae', 'audit'].includes(id) && !$('.dec-o.kept')) pb.push('pas de décision')
        // la route : chaque étape a son mot et sa pièce, dans l'ordre ; le rôle et l'état se lisent dès l'ouverture ; les clips existent
        const mots = [...P.querySelectorAll('.ch-t h2')].map((e) => e.textContent), ordre = ['Comprendre', 'Concevoir', 'Construire', 'Lancer', 'Améliorer']
        if (mots.length < 2 || mots.some((m, i) => !ordre.includes(m) || (i && ordre.indexOf(m) <= ordre.indexOf(mots[i - 1])))) pb.push(`les étapes : ${mots}`)
        // chaque page montre ce qui lui appartient (un copier-coller entre projets s'est déjà glissé)
        const sien = { snipe: 'course,graphe', rhinov: 'panier,adresses', echo: 'graphe', smash: 'mur', nexta: 'lundi', campus: 'annonces', village: 'humeur', oae: 'don', audit: 'photo' }[id], ici = [...P.querySelectorAll('[data-essai]')].map((e) => e.dataset.essai).join()
        if (ici !== sien) pb.push(`les choses à essayer ne sont pas les siennes : ${ici}`)
        for (const f of P.querySelectorAll('.fi video')) if (!f.getAttribute('src').split('/').pop().startsWith(id === 'smash' ? 'smash' : id)) pb.push(`clip d’un autre projet : ${f.getAttribute('src')}`)
        if ([...P.querySelectorAll('.pj-dl dd')].filter((e) => e.textContent.trim().length > 10).length !== 2) pb.push('le rôle ou l’état du projet manque')
        for (const f of [...P.querySelectorAll('.fi video'), ...P.querySelectorAll('.ch-i')]) for (const u of [f.getAttribute('src'), f.getAttribute('poster')].filter(Boolean)) if (!(await fetch(u, { method: 'HEAD' })).ok) pb.push(`fichier absent : ${u}`)
        const fi = $('.fi'); if (fi) { const a = fi.getAttribute('aria-label'); fi.click(); if (fi.getAttribute('aria-label') === a) pb.push('le clip ne s’arrête pas au clic') }
        // la mise en page : un seul écart sous chaque étape, deux bords, et des images qui ont assez de pixels pour un écran fin
        const R = (e) => e.getBoundingClientRect(), ec = [...P.querySelectorAll('.ch-t + *')].map((e) => Math.round(R(e).top - R(e.previousElementSibling).bottom))
        if (new Set(ec).size > 1) pb.push(`écarts différents sous les étapes : ${ec}`)
        const bord = (s) => [...new Set([...P.querySelectorAll(s)].filter((e) => e.offsetParent).map((e) => Math.round(R(e).left)))]
        const g = bord('.ch-t h2, .pj-dec .dec-h, .dec-o.cut'), d = bord('.ch-t p, .dec-s, .dec-o.kept')
        if (g.length > 1 || d.length > 1) pb.push(`bords non alignés : gauche ${g}, droite ${d}`)
        for (const i of P.querySelectorAll('.pj-im img')) { i.loading = 'eager'; await i.decode().catch(() => {}); if (R(i).width && i.naturalWidth < R(i).width * 1.5) pb.push(`image floue : ${i.getAttribute('src')} (${i.naturalWidth} px pour ${Math.round(R(i).width)})`) }
        for (const v of P.querySelectorAll('.fi video')) { const i = new Image(); i.src = v.getAttribute('poster'); await i.decode().catch(() => {}); if (R(v).width && i.naturalWidth < R(v).width * 1.2) pb.push(`clip flou : ${v.getAttribute('src')} (${i.naturalWidth} px pour ${Math.round(R(v).width)})`) }
        const ref = $('.ref'); if (ref) { ref.click(); if (!$('.pj-x').open || !$(`#src-${ref.dataset.ref}`)?.textContent.trim()) pb.push('un renvoi ne mène à aucune source') }
        const ch = $('.pj-x .ch'); if (ch) { await attends(500); if (!ch.classList.contains('in') || getComputedStyle(ch).opacity === '0') { ch.scrollIntoView(); await attends(900); if (!ch.classList.contains('in')) pb.push('les graphiques repliés restent invisibles') } }
        for (const e of P.querySelectorAll('h1, h2, h3, .es-b, .pj-bar > *, .po-n, .bi-v')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 2) pb.push(`« ${e.textContent.trim().slice(0, 40)} » déborde`)
        for (const e of P.querySelectorAll('.po-n')) if (e.scrollHeight > e.clientHeight + 2) pb.push(`l’annonce « ${e.textContent.slice(0, 24)} » est coupée`)
        return pb
      }, id)
      for (const x of r) faute('Page ' + id, x)
    }
    await q.close()
    // la carte s'ouvre, devient la page, et se referme : aucun reste
    const o = await b.newPage({ viewport: { width: QUOI === 'mobile' ? 390 : 1000, height: 700 } })
    await o.goto(url, { waitUntil: 'load' }); await o.waitForTimeout(1500); await o.evaluate(() => document.querySelector('[data-p="matrix"]').click()); await o.waitForSelector('.slot.center .card', { state: 'attached', timeout: 40000 }); await o.waitForTimeout(4000)
    await o.evaluate(() => document.querySelector('.slot.center .card').click()); await o.waitForFunction(() => document.documentElement.classList.contains('pj-open'), null, { timeout: 20000 }).catch(() => faute('Ouverture', 'la page ne finit pas de s’ouvrir'))
    await o.evaluate(() => document.querySelector('.pj-close').click()); await o.waitForFunction(() => document.getElementById('projet').hidden && !location.hash && !document.documentElement.classList.contains('pj-open'), null, { timeout: 20000 }).catch(() => faute('Fermeture', 'la page ne se referme pas'))
    await o.close()
  }
  // la section IA : trois colonnes, huit cas, une raison et un projet pour chacun ; un seul serpent ; la feuille du CV est remplie
  if (!ETAPE || ETAPE === 'section') {
    const q = await b.newPage({ viewport: { width: QUOI === 'mobile' ? 390 : 1280, height: 900 }, reducedMotion: 'reduce' })
    await q.goto(url, { waitUntil: 'load' }); await q.evaluate(() => document.querySelector('#nav a[href="#ia"]').click())
    await q.waitForSelector('.pt-l dt', { timeout: 20000 }); await q.waitForTimeout(1500)
    const r = await q.evaluate(() => {
      const pb = [], cas = [...document.querySelectorAll('.pt-l dl > div')]
      if (document.querySelectorAll('.pt-l').length !== 3 || cas.length !== 8) pb.push(`${cas.length} cas au lieu de 8`)
      for (const c of cas) if (c.querySelector('dd').textContent.length < 40 || !/^#projet\/\w+$/.test(c.querySelector('a')?.getAttribute('href') ?? '')) pb.push(`« ${c.querySelector('dt').textContent} » sans raison ou sans projet`)
      const z = document.querySelector('.zero'), zr = z?.getBoundingClientRect(), zs = z && getComputedStyle(z)
      if (zr && zr.width && zs.visibility !== 'hidden' && zs.display !== 'none' && +zs.opacity > 0.05 && zr.bottom > 0 && zr.top < innerHeight) pb.push('deux serpents à l’écran')
      if ((document.querySelector('.cvp-sheet > div')?.shadowRoot?.querySelectorAll('.job').length ?? 0) < 3) pb.push('la feuille du CV est vide')
      // (sur téléphone, la légende des petites tuiles est gardée pour les lecteurs d'écran : 1 px de large)
      for (const e of document.querySelectorAll('.pt-l h3, .tb-grid b, .tb-grid span')) if (e.offsetParent && e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1) pb.push(`« ${e.textContent} » déborde`)
      return pb
    })
    for (const x of r) faute('Section IA et sac', x)
    await q.close()
  }
  // la boucle : assis dans la nuit au départ ; debout, à l'aube, une fois la lanterne prise ; « Reprendre la route » ramène
  // au même feu, assis, de nuit ; aucun voile ne reste posé
  if (!ETAPE || ETAPE === 'boucle') {
    const q = await b.newPage({ viewport: { width: QUOI === 'mobile' ? 390 : 900, height: 640 } })
    q.on('pageerror', (e) => faute('Boucle', e.message))
    await q.goto(url, { waitUntil: 'load' })
    const etat = () => q.evaluate(() => (document.getElementById('gl').dataset.depart ?? '-1 -1').split(' ').map(Number))
    const attend = async (f, quoi) => { for (let i = 0; i < 90; i++) { if (f(...(await etat()))) return; await q.waitForTimeout(500) } faute('Boucle', `${quoi} : ${await etat()}`) }
    await attend((l, n) => l === 0 && n > 0.95, 'au départ il n’est pas assis dans la nuit')
    // le son : coupé au départ, il s'allume et se coupe au bouton, et s'efface hors du monde
    if (await q.evaluate(async () => { const b = document.getElementById('son'), p = () => b.getAttribute('aria-pressed'); const a = p(); b.click(); const c = p(); await new Promise((r) => setTimeout(r, 600)); b.click(); return b.hidden || a !== 'false' || c !== 'true' || p() !== 'false' })) faute('Son', 'le bouton ne répond pas')
    await q.evaluate(() => { const s = document.getElementById('stage'); scrollTo(0, 0.231 * (s.offsetHeight - innerHeight)) })
    await attend((l, n) => l === 1 && n < 0.3, 'à la lanterne il n’est pas debout, à l’aube')
    await q.evaluate(() => document.querySelector('#nav a[href="#contact"]').click()); await q.waitForTimeout(5000)
    await q.evaluate(() => document.querySelector('.again').click())
    // (machine chargée : le voile dure jusqu'à six secondes ici, moins de deux sur un vrai appareil)
    const revenu = await q.waitForFunction(() => scrollY <= 2 && !document.querySelector('.nuit'), null, { timeout: 20000 }).catch(() => null)
    if (!revenu) faute('Boucle', '« Reprendre la route » ne ramène pas au départ')
    await attend((l, n) => l === 0 && n > 0.9, 'de retour, il n’est pas assis dans la nuit')
    // insister au bas de la page fait la même chose ; un seul cran, non
    await q.evaluate(() => scrollTo(0, 1e7)); await q.waitForTimeout(4000); await q.evaluate(() => scrollTo(0, 1e7)); await q.waitForTimeout(1500); await q.mouse.move(300, 300)
    await q.mouse.wheel(0, 100); await q.waitForTimeout(700); await q.mouse.wheel(0, 100); await q.waitForTimeout(6000)
    if (await q.evaluate(() => scrollY < 100 || !!document.querySelector('.nuit'))) faute('Boucle', 'un petit geste au bas de la page ne se relâche pas')
    for (let i = 0; i < 12; i++) { await q.mouse.wheel(0, 120); await q.waitForTimeout(90) }
    if (!(await q.waitForFunction(() => scrollY <= 2 && !document.querySelector('.nuit'), null, { timeout: 20000 }).catch(() => null))) faute('Boucle', 'insister au bas de la page ne ramène pas au départ')
    await q.close()
  }
  // la feuille du CV en vol : on remonte d'un coup, elle ne reste pas collée à l'écran
  if (!ETAPE || ETAPE === 'section') {
    const q = await b.newPage({ viewport: { width: QUOI === 'mobile' ? 390 : 1000, height: 700 } })
    await q.goto(url, { waitUntil: 'load' }); await q.waitForTimeout(1500)
    const vol = () => q.evaluate(() => { const c = document.querySelector('.cvp-vol'); return c ? getComputedStyle(c).visibility : 'absente' })
    let vu = false
    for (const [k, ms] of [[0.6, 1500], [0.5, 900], [0.55, 400]]) {
      await q.evaluate((k) => { const e = document.querySelector('.cvp-sheet'); scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight * k) }, k)
      for (let i = 0; i < 40 && !vu; i++) { await q.waitForTimeout(250); vu = (await vol()) === 'visible' }
      await q.waitForTimeout(ms)
      await q.evaluate(() => scrollTo(0, 0)); await q.waitForTimeout(1800)
      if ((await vol()) === 'visible') faute('CV en vol', 'la feuille reste à l’écran quand on remonte vite')
      if (await q.evaluate(() => document.querySelector('.cvp-sheet').classList.contains('vole'))) faute('CV en vol', 'la feuille du document reste cachée')
    }
    if (!vu) faute('CV en vol', 'la feuille ne s’envole jamais')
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
