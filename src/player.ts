// La carte de joueur (section CV) : une carte holographique au nom d'Hadriel, avec Zéro en pixels.
// Les statistiques ne sont pas des notes : chacune compte les travaux du site (les 6 projets de la matrice et les
// 6 « autres travaux ») où la compétence est citée dans leurs étiquettes (dossiers.ts, champ skills ; content.ts,
// champ tag). Tout est recalculé ici à partir de ces deux fichiers ; la méthode est écrite sous la carte et dans
// docs/SOURCES.md. Le visage de la carte est un canvas : le même dessin sert à l'écran et à l'export PNG.
import { PROJECTS, MORE, PERSON } from './content'
import { DOSSIERS } from './dossiers'
import { ORDER } from './project'
import { esc } from './charts'

// compétence de la carte → étiquettes qui la comptent (écrites telles qu'elles figurent dans les fichiers)
export const STAT_TAGS: [string, string[]][] = [
  ['Data', ['Data']],
  ['UX/UI', ['UX/UI', 'UX / UI', 'UX', 'DA']],
  ['Tech', ['Tech']],
  ['Marketing', ['Marketing', 'SEO', 'GEO', 'Ads', 'CRM']],
  ['IA', ['IA']],
  ['Sport et gaming', ['Sport', 'Gaming', 'Game design']],
]

export function playerStats() {
  const works = [
    ...ORDER.map((id) => ({ name: PROJECTS.find((p) => p.id === id)!.title.replace(' pour Biped', ''), tags: DOSSIERS[id].skills })),
    ...MORE.map((m) => ({ name: m.title, tags: m.tag.split(' · ').map((t) => t.trim()) })),
  ]
  return {
    total: works.length,
    stats: STAT_TAGS.map(([k, tags]) => {
      const hits = works.filter((w) => w.tags.some((t) => tags.includes(t))).map((w) => w.name)
      return { k, n: hits.length, hits }
    }),
  }
}

// ---------- Zéro debout, raquette en main (même dessin que mascot.ts) ----------
const PAL: Record<string, string> = { K: '#07060b', M: '#ff2bd6', L: '#ff9cec', S: '#b5139c', A: '#d9ef3a', W: '#ffffff', B: '#6edaff', R: '#013bda', P: '#d7141a' }
const BODY = [
  '.......A........', '.......S........', '...KKKKKKKKKK...', '..KLLMMMMMMMMK..', '.KLMMMMMMMMMMMK.', '.KMMMMMMMMMMMMK.', '.KMMMMMMMMMMMMK.',
  '.KMMMMMMMMMMMMK.', 'KKMMMMMMMMMMMMKK', 'KMMMMMMMMMMMMMMK', 'KKSMMMMMMMMMMSKK', '.KSSMMMMMMMMSSK.', '..KSSSSSSSSSSK..', '...KKKKKKKKKK...',
]
function zeroGrid(): string[] {
  const W = 22, H = 17
  const g = Array.from({ length: H }, () => Array<string>(W).fill('.'))
  const put = (x: number, y: number, c: string) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c }
  BODY.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && put(x + 2, y + 1, c)))
  for (const ex of [4, 9]) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) put(2 + ex + x, 6 + y, 'W')
  for (const ex of [4, 9]) for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) put(2 + ex + 1 + x, 6 + 1 + y, 'K')
  for (let x = 0; x < 4; x++) put(8 + x, 10, 'K')
  put(9, 11, 'K'); put(10, 11, 'K'); put(8, 11, 'K'); put(11, 11, 'K'); put(9, 11, 'P'); put(10, 11, 'P')
  for (let x = 0; x < 3; x++) { put(5 + x, 15, 'K'); put(12 + x, 15, 'K'); put(12 + x, 16, 'K') }
  ;['.KKK.', 'KRWRK', 'KWRWK', 'KRWRK', '.KKK.', '..K..', '..K..'].forEach((r, y) => [...r].forEach((c, x) => c !== '.' && put(16 + x, 2 + y, c)))
  return g.map((r) => r.join(''))
}
const ZERO = zeroGrid()

const MONO = '"Departure Mono", ui-monospace, monospace'
const DISPLAY = '"Mona Sans Variable", "Arial Narrow", sans-serif'
export const CARD_W = 320, CARD_H = 448

/** Dessine le visage de la carte, en unités CSS (le contexte est déjà mis à l'échelle). */
function drawCard(g: CanvasRenderingContext2D, st: ReturnType<typeof playerStats>) {
  const W = CARD_W, H = CARD_H, P = 16
  g.save()
  g.beginPath(); g.roundRect(0, 0, W, H, 18); g.clip()
  // fond : nuit, un voile magenta, et une pluie de 0 et de 1 très légère
  g.fillStyle = '#0e0c15'; g.fillRect(0, 0, W, H)
  const bg = g.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, 'rgba(255,43,214,.16)'); bg.addColorStop(0.55, 'rgba(110,218,255,.05)'); bg.addColorStop(1, 'rgba(217,239,58,.10)')
  g.fillStyle = bg; g.fillRect(0, 0, W, H)
  g.font = `11px ${MONO}`; g.textBaseline = 'top'
  // en-tête
  g.fillStyle = '#d9ef3a'; g.fillText('HD-26', P, P)
  g.textAlign = 'right'; g.fillStyle = '#8d8a99'; g.fillText('carte de joueur', W - P, P); g.textAlign = 'left'
  g.fillStyle = '#f2efe8'
  g.font = `850 expanded 30px ${DISPLAY}`
  g.fillText(PERSON.name, P, P + 22)
  g.font = `11px ${MONO}`; g.fillStyle = '#c9c5d3'
  g.fillText('Data · UX/UI · Tech · Marketing · IA', P, P + 58)
  // fenêtre de l'illustration : Zéro sur fond de glyphes
  const ax = P, ay = P + 80, aw = W - 2 * P, ah = 150
  g.save()
  g.beginPath(); g.roundRect(ax, ay, aw, ah, 10); g.clip()
  const ag = g.createLinearGradient(0, ay, 0, ay + ah)
  ag.addColorStop(0, '#2a0f2a'); ag.addColorStop(1, '#130a1f')
  g.fillStyle = ag; g.fillRect(ax, ay, aw, ah)
  g.font = `11px ${MONO}`; g.fillStyle = 'rgba(255,43,214,.22)'
  let seed = 7
  for (let y = ay + 4; y < ay + ah; y += 13) { let row = ''; for (let i = 0; i < 44; i++) { seed = (seed * 16807) % 2147483647; row += seed % 3 === 0 ? '1' : seed % 3 === 1 ? '0' : ' ' } g.fillText(row, ax + 4, y) }
  // lumière au sol et ombre
  const fl = g.createRadialGradient(W / 2, ay + ah - 18, 4, W / 2, ay + ah - 18, 120)
  fl.addColorStop(0, 'rgba(255,43,214,.45)'); fl.addColorStop(1, 'rgba(255,43,214,0)')
  g.fillStyle = fl; g.fillRect(ax, ay, aw, ah)
  const u = 6, zx = Math.round(W / 2 - 11 * u + u), zy = ay + ah - 17 * u - 14
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(zx + 4 * u, ay + ah - 16, 11 * u, 5)
  ZERO.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { g.fillStyle = PAL[c]; g.fillRect(zx + x * u, zy + y * u, u, u) } }))
  g.restore()
  g.strokeStyle = 'rgba(242,239,232,.18)'; g.lineWidth = 1; g.beginPath(); g.roundRect(ax + 0.5, ay + 0.5, aw - 1, ah - 1, 10); g.stroke()
  // statistiques : une case par travail, remplie s'il cite la compétence
  let y = ay + ah + 18
  const cell = 9, gap = 3, bx = W - P - st.total * (cell + gap) + gap
  for (const s of st.stats) {
    g.fillStyle = '#f2efe8'; g.font = `11px ${MONO}`
    g.fillText(s.k, P, y)
    for (let i = 0; i < st.total; i++) {
      g.fillStyle = i < s.n ? '#ff2bd6' : 'rgba(242,239,232,.14)'
      g.fillRect(bx + i * (cell + gap), y + 1, cell, cell)
    }
    g.fillStyle = '#d9ef3a'; g.textAlign = 'right'; g.fillText(String(s.n), bx - 10, y); g.textAlign = 'left'
    y += 24
  }
  // pied : l'unité, écrite en clair
  g.fillStyle = '#8d8a99'; g.font = `11px ${MONO}`
  g.fillText(`travaux qui citent la compétence, sur ${st.total}`, P, H - P - 26)
  g.fillText(`${PERSON.city} · M2 Data Marketing · 2026`, P, H - P - 11)
  g.restore()
}

export function initPlayerCard(root: HTMLElement, button: HTMLButtonElement) {
  const st = playerStats()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const live = !reduced && matchMedia('(hover: hover) and (pointer: fine)').matches
  const label = `Carte de joueur d’Hadriel Dié. ${st.stats.map((s) => `${s.k} : ${s.n} travaux sur ${st.total}`).join(', ')}.`
  root.innerHTML = `<div class="pc-tilt"><div class="pc-card" role="img" aria-label="${esc(label)}">
      <canvas class="pc-cv" width="${CARD_W}" height="${CARD_H}"></canvas>
      <span class="holo" data-mat="prisme" aria-hidden="true"></span><span class="holo-frame" aria-hidden="true"></span>
    </div></div>
    <p class="pc-how">Une case par travail du site : ${st.total} au total, les 6 projets et les 6 autres.</p>
    <ul class="pc-list">${st.stats.map((s) => `<li><b>${esc(s.k)} · ${s.n}</b><span>${s.hits.map(esc).join(', ')}</span></li>`).join('')}</ul>`
  const cv = root.querySelector<HTMLCanvasElement>('.pc-cv')!
  const card = root.querySelector<HTMLElement>('.pc-card')!
  // la face se redessine à la taille affichée de la carte (nette de 340 px sur bureau à toute la largeur sur mobile)
  let ready = false, painted = 0
  const paint = () => {
    const k = Math.min(2, devicePixelRatio || 1) * Math.max(1, card.clientWidth / CARD_W)
    if (!ready || Math.abs(k - painted) < 0.01) return
    painted = k
    cv.width = Math.round(CARD_W * k); cv.height = Math.round(CARD_H * k)
    const g = cv.getContext('2d')!
    g.setTransform(k, 0, 0, k, 0, 0)
    drawCard(g, st)
  }
  Promise.all([document.fonts.load(`850 expanded 30px ${DISPLAY}`), document.fonts.load(`11px ${MONO}`)]).catch(() => null).then(() => { ready = true; paint() })
  new ResizeObserver(paint).observe(card)

  // inclinaison et reflet au pointeur (souris seulement, hors mouvement réduit)
  if (live) {
    const tilt = root.querySelector<HTMLElement>('.pc-tilt')!
    tilt.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect()
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
      card.style.setProperty('--rx', ((0.5 - y) * 16).toFixed(2) + 'deg')
      card.style.setProperty('--ry', ((x - 0.5) * 20).toFixed(2) + 'deg')
      card.style.setProperty('--hx', x.toFixed(3)); card.style.setProperty('--hy', y.toFixed(3))
      card.classList.add('on')
    })
    tilt.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg')
      card.style.setProperty('--hx', '.5'); card.style.setProperty('--hy', '.35')
      card.classList.remove('on')
    })
  }

  // export PNG, à trois fois la taille de l'écran
  button.addEventListener('click', () => {
    const k = 3, c = document.createElement('canvas')
    c.width = CARD_W * k; c.height = CARD_H * k
    const g = c.getContext('2d')!
    g.scale(k, k)
    drawCard(g, st)
    // la matière holo, recomposée en 2D : un reflet arc-en-ciel en « color-dodge », une lueur en « overlay »
    g.save()
    g.beginPath(); g.roundRect(0, 0, CARD_W, CARD_H, 18); g.clip()
    const sh = g.createLinearGradient(0, 0, CARD_W, CARD_H)
    ;[[0.22, 'rgba(255,43,214,0)'], [0.32, 'rgba(255,43,214,.35)'], [0.4, 'rgba(255,184,0,.3)'], [0.47, 'rgba(217,239,58,.3)'], [0.54, 'rgba(43,255,136,.28)'], [0.61, 'rgba(34,211,255,.32)'], [0.68, 'rgba(157,59,255,.3)'], [0.78, 'rgba(157,59,255,0)']].forEach(([o, c]) => sh.addColorStop(o as number, c as string))
    g.globalCompositeOperation = 'color-dodge'; g.fillStyle = sh; g.fillRect(0, 0, CARD_W, CARD_H)
    const gl = g.createRadialGradient(CARD_W * 0.3, CARD_H * 0.2, 10, CARD_W * 0.3, CARD_H * 0.2, CARD_W)
    gl.addColorStop(0, 'rgba(255,255,255,.35)'); gl.addColorStop(1, 'rgba(255,255,255,0)')
    g.globalCompositeOperation = 'overlay'; g.fillStyle = gl; g.fillRect(0, 0, CARD_W, CARD_H)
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
