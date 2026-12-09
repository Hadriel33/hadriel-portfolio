// La carte de joueur (fiche CV, onglet « Carte ») et les domaines de la fiche.
// Les statistiques ne sont pas des notes : chacune compte les projets du site qui citent le domaine dans leurs
// étiquettes (champ `skills` de dossiers.ts). La liste des projets est lue dans PROJECTS à chaque chargement :
// un projet ajouté, retiré ou réétiqueté change la carte sans autre retouche. La méthode est écrite sous la carte et
// dans docs/SOURCES.md. Le visage de la carte est un canvas : le même dessin sert à l'écran et à l'export PNG.
// Zéro y est dessiné en caractères par src/zero.ts (drawZero), la seule source de son dessin.
import { PROJECTS, PERSON } from './content'
import { DOSSIERS } from './dossiers'
import { ORDER } from './project'
import { esc } from './charts'
import { drawZero, zeroGrid, type ZeroPose } from './zero'

export type DomainId = 'produit' | 'data' | 'ux' | 'tech' | 'marketing' | 'ia' | 'jeu'
export type Domain = { id: DomainId; k: string; glyph: string; col: string; tags: string[] }

// Domaine → étiquettes qui le comptent. Comparaison sans casse, sans accents et sans espaces autour de « / »
// (« UX / UI » et « UX/UI » sont la même étiquette). Une étiquette absente de la table n'est comptée nulle part
// (aujourd'hui : « Stratégie »).
export const DOMAINS: Domain[] = [
  { id: 'produit', k: 'Produit', glyph: '+', col: '#efe6d2', tags: ['produit', 'product', 'roadmap'] },
  { id: 'data', k: 'Data', glyph: '%', col: '#6edaff', tags: ['data', 'analytics', 'bi', 'sql', 'dashboard', 'dashboards', 'scoring'] },
  { id: 'ux', k: 'UX/UI', glyph: 'o', col: '#ff9cec', tags: ['ux/ui', 'ux', 'ui', 'da', 'design', 'figma'] },
  { id: 'tech', k: 'Tech', glyph: '>', col: '#d9ef3a', tags: ['tech', 'code', 'dev'] },
  { id: 'marketing', k: 'Marketing', glyph: '#', col: '#ffb800', tags: ['marketing', 'seo', 'geo', 'ads', 'crm', 'growth', 'acquisition'] },
  { id: 'ia', k: 'IA', glyph: '*', col: '#ff2bd6', tags: ['ia', 'ai', 'llm', 'agent'] },
  { id: 'jeu', k: 'Sport et gaming', glyph: '/', col: '#5affc8', tags: ['sport', 'gaming', 'game design', 'jeu', 'jeu video', 'padel'] },
]
export const domain = (id: string) => DOMAINS.find((d) => d.id === id) ?? DOMAINS[0]
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s*\/\s*/g, '/').trim()

/** Nom court d'un projet (« Écho pour Biped » → « Écho »). */
const short = (t: string) => t.replace(/ pour .*$/, '')

export type Stats = { total: number; stats: { id: DomainId; k: string; glyph: string; col: string; n: number; hits: string[] }[] }
export function playerStats(): Stats {
  const rank = (id: string) => { const i = ORDER.indexOf(id); return i < 0 ? 1e3 : i }
  const works = PROJECTS.filter((p) => DOSSIERS[p.id])
    .sort((a, b) => rank(a.id) - rank(b.id))
    .map((p) => ({ name: short(p.title), tags: DOSSIERS[p.id].skills.map(norm) }))
  return {
    total: works.length,
    stats: DOMAINS.map((d) => {
      const hits = works.filter((w) => w.tags.some((t) => d.tags.includes(t))).map((w) => w.name)
      return { id: d.id, k: d.k, glyph: d.glyph, col: d.col, n: hits.length, hits }
    }),
  }
}

const MONO = '"Departure Mono", ui-monospace, monospace'
const DISPLAY = '"Mona Sans Variable", "Arial Narrow", sans-serif'
export const CARD_W = 320, CARD_H = 448

/** Dessine le visage de la carte, en unités CSS (le contexte est déjà mis à l'échelle). */
function drawCard(g: CanvasRenderingContext2D, st: Stats) {
  const W = CARD_W, H = CARD_H, P = 16
  g.save()
  g.beginPath(); g.roundRect(0, 0, W, H, 14); g.clip()
  g.fillStyle = '#07060b'; g.fillRect(0, 0, W, H)
  // lumière neutre venue d'en haut, comme sur la fiche
  const lt = g.createRadialGradient(W * 0.5, 120, 10, W * 0.5, 120, 260)
  lt.addColorStop(0, 'rgba(255,240,215,.10)'); lt.addColorStop(1, 'rgba(255,240,215,0)')
  g.fillStyle = lt; g.fillRect(0, 0, W, H)
  // cadre de 1 px, double, comme la fenêtre de la fiche
  g.strokeStyle = 'rgba(242,239,232,.55)'; g.lineWidth = 1
  g.strokeRect(8.5, 8.5, W - 17, H - 17)
  g.strokeStyle = 'rgba(242,239,232,.16)'
  g.strokeRect(4.5, 4.5, W - 9, H - 9)
  g.font = `11px ${MONO}`; g.textBaseline = 'top'
  // barre de titre
  g.fillStyle = '#f2efe8'; g.fillText('Carte de joueur', P + 4, P + 2)
  g.textAlign = 'right'; g.fillStyle = '#8d8a99'; g.fillText('HD-26', W - P - 4, P + 2); g.textAlign = 'left'
  g.strokeStyle = 'rgba(242,239,232,.55)'; g.beginPath(); g.moveTo(9, P + 20.5); g.lineTo(W - 9, P + 20.5); g.stroke()
  // nom et rôle
  g.fillStyle = '#f2efe8'
  g.font = `850 expanded 28px ${DISPLAY}`
  g.fillText(PERSON.name, P + 4, P + 34)
  g.font = `11px ${MONO}`; g.fillStyle = '#c9c5d3'
  g.fillText('Produit · Data · UX/UI · Tech · IA', P + 4, P + 68)
  // vitrine : Zéro en caractères, sur un champ de 0 et de 1
  const ax = P + 4, ay = P + 90, aw = W - 2 * P - 8, ah = 128
  g.save()
  g.beginPath(); g.rect(ax, ay, aw, ah); g.clip()
  g.fillStyle = '#0c0a12'; g.fillRect(ax, ay, aw, ah)
  g.font = `11px ${MONO}`
  let seed = 11
  for (let y = ay + 3; y < ay + ah; y += 13) {
    let row = ''
    for (let i = 0; i < 44; i++) { seed = (seed * 16807) % 2147483647; row += seed % 5 === 0 ? '1' : seed % 5 === 1 ? '0' : seed % 5 === 2 ? '.' : ' ' }
    const d = Math.abs(y - (ay + ah / 2)) / (ah / 2)
    g.fillStyle = `rgba(141,138,153,${(0.28 - d * 0.18).toFixed(3)})`
    g.fillText(row, ax + 3, y)
  }
  const fl = g.createRadialGradient(W / 2, ay + ah - 16, 2, W / 2, ay + ah - 16, 110)
  fl.addColorStop(0, 'rgba(255,240,215,.16)'); fl.addColorStop(1, 'rgba(255,240,215,0)')
  g.fillStyle = fl; g.fillRect(ax, ay, aw, ah)
  const pose: ZeroPose = { acc: 'racket', look: [1, 0], mouth: 'open' }
  const zg = zeroGrid(pose) // ses dimensions viennent du dessin lui-même (zero.ts peut évoluer)
  const cell = 9, zw = Math.max(...zg.map((r) => r.length)) * cell, zh = zg.length * cell * 1.9
  const zx = Math.round(W / 2 - zw / 2), zy = Math.round(ay + ah - zh - 10)
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(zx + cell * 2, ay + ah - 12, zw - cell * 4, 3)
  drawZero(g, zx, zy, cell, pose)
  g.restore()
  g.strokeStyle = 'rgba(242,239,232,.3)'; g.strokeRect(ax + 0.5, ay + 0.5, aw - 1, ah - 1)
  // statistiques : une case par projet, un glyphe plein s'il cite le domaine
  let y = ay + ah + 14
  const step = 21
  const cellW = 11, bx = W - P - 4 - 26 - st.total * cellW
  g.font = `11px ${MONO}`
  for (const s of st.stats) {
    g.fillStyle = s.col; g.fillText(s.glyph, P + 4, y)
    g.fillStyle = '#f2efe8'; g.fillText(s.k, P + 20, y)
    for (let i = 0; i < st.total; i++) {
      const on = i < s.n
      g.fillStyle = on ? s.col : 'rgba(242,239,232,.16)'
      g.fillRect(bx + i * cellW + 1, y + 2, cellW - 3, 8)
    }
    g.fillStyle = '#f2efe8'; g.textAlign = 'right'; g.fillText(`${s.n}/${st.total}`, W - P - 4, y); g.textAlign = 'left'
    y += step
  }
  // pied : l'unité, écrite en clair
  g.fillStyle = '#8d8a99'
  g.fillText(`projets du site qui citent le domaine`, P + 4, H - P - 28)
  g.fillText(`${PERSON.city} · M2 Data Marketing · 2026`, P + 4, H - P - 13)
  g.restore()
}

export function initPlayerCard(root: HTMLElement, button: HTMLButtonElement) {
  const st = playerStats()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const live = !reduced && matchMedia('(hover: hover) and (pointer: fine)').matches
  const label = `Carte de joueur d’Hadriel Dié. ${st.stats.map((s) => `${s.k} : ${s.n} projets sur ${st.total}`).join(', ')}.`
  root.innerHTML = `<div class="pc-tilt"><div class="pc-card" role="img" aria-label="${esc(label)}">
      <canvas class="pc-cv" width="${CARD_W}" height="${CARD_H}"></canvas>
      <span class="pc-sheen" aria-hidden="true"></span>
    </div></div>
    <div class="pc-side">
      <p class="pc-how">Une case par projet du site : ${st.total} au total. Un domaine compte un projet quand il figure dans ses étiquettes.</p>
      <ul class="pc-list">${st.stats.map((s) => `<li style="--c:${s.col}"><b><i aria-hidden="true">${esc(s.glyph)}</i>${esc(s.k)} · ${s.n}</b><span>${s.hits.length ? s.hits.map(esc).join(', ') : 'aucun projet pour l’instant'}</span></li>`).join('')}</ul>
    </div>`
  const cv = root.querySelector<HTMLCanvasElement>('.pc-cv')!
  const card = root.querySelector<HTMLElement>('.pc-card')!
  // la face se redessine à la taille affichée de la carte
  let ready = false, painted = 0
  const paint = () => {
    if (!card.clientWidth) return
    const k = Math.min(2, devicePixelRatio || 1) * Math.max(1, card.clientWidth / CARD_W)
    if (!ready || Math.abs(k - painted) < 0.01) return
    painted = k
    cv.width = Math.round(CARD_W * k); cv.height = Math.round(CARD_H * k)
    const g = cv.getContext('2d')!
    g.setTransform(k, 0, 0, k, 0, 0)
    drawCard(g, st)
  }
  Promise.all([document.fonts.load(`850 expanded 28px ${DISPLAY}`), document.fonts.load(`11px ${MONO}`)]).catch(() => null).then(() => { ready = true; paint() })
  new ResizeObserver(paint).observe(card)

  // inclinaison et reflet au pointeur (souris seulement, hors mouvement réduit)
  if (live) {
    const tilt = root.querySelector<HTMLElement>('.pc-tilt')!
    tilt.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect()
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
      card.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg')
      card.style.setProperty('--ry', ((x - 0.5) * 18).toFixed(2) + 'deg')
      card.style.setProperty('--hx', x.toFixed(3)); card.style.setProperty('--hy', y.toFixed(3))
      card.classList.add('on')
    })
    tilt.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg')
      card.style.setProperty('--hx', '.5'); card.style.setProperty('--hy', '.35')
      card.classList.remove('on')
    })
  }

  // export PNG, à trois fois la taille de l'écran, avec le reflet recomposé en 2D (neutre, sans couleur criarde)
  button.addEventListener('click', () => {
    const k = 3, c = document.createElement('canvas')
    c.width = CARD_W * k; c.height = CARD_H * k
    const g = c.getContext('2d')!
    g.scale(k, k)
    drawCard(g, st)
    g.save()
    g.beginPath(); g.roundRect(0, 0, CARD_W, CARD_H, 14); g.clip()
    const sh = g.createLinearGradient(0, 0, CARD_W, CARD_H)
    sh.addColorStop(0.3, 'rgba(255,255,255,0)'); sh.addColorStop(0.42, 'rgba(255,246,230,.10)'); sh.addColorStop(0.47, 'rgba(255,255,255,.16)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)')
    g.globalCompositeOperation = 'screen'; g.fillStyle = sh; g.fillRect(0, 0, CARD_W, CARD_H)
    g.restore()
    c.toBlob((b) => {
      if (!b) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b); a.download = 'hadriel-die-carte-de-joueur.png'
      document.body.append(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    }, 'image/png')
  })
}
