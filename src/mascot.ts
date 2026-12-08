// « Zéro » : la mascotte. Un petit sprite en pixels, sorti du monde en glyphes (grille de 1 pixel = 4 px,
// comme Departure Mono). On l'attrape, on la lance, elle rebondit sur les bords de l'écran, suit le curseur
// des yeux (au pixel près), marche en deux images et change d'accessoire selon la section.
// Dessin original : un bloc magenta (la couleur du signal dans la DA) avec une antenne citron (l'état « en direct »).

type Acc = 'none' | 'glasses' | 'racket' | 'pad' | 'pen'
type Face = { px: number; py: number; blink: boolean; mouth: 'flat' | 'open' | 'o'; step: number }

const LINES: Record<string, string[]> = {
  rise: ['Attrape-moi !', 'Lance-moi, pour voir.', 'Fais défiler, ça se démonte.'],
  travel: ['On part à droite. Accroche-toi.', 'Chaque monument, un projet.', matchMedia('(hover: hover)').matches ? 'Survole le monde : la loupe montre le vrai rendu.' : 'Chaque fiche, de vrais chiffres.'],
  zoom: ['On plonge !', 'Les glyphes deviennent nets.'],
  room: ['Salle de contrôle. Rien n’est inventé.', 'Regarde l’agent travailler.'],
  ia: ['L’IA, c’est un outil. Les tests, c’est la preuve.'],
  autres: ['Et il en reste !'],
  cv: ['Tout est vrai, promis.'],
  contact: ['Écris-lui, il répond vite.'],
  thrown: ['Wouhou !', 'Encore !', 'Doucement…', 'Je vole !'],
}

// Palette du sprite : contour nuit, corps magenta, lumière, ombre, antenne citron.
const PAL: Record<string, string> = { K: '#07060b', M: '#ff2bd6', L: '#ff9cec', S: '#b5139c', A: '#d9ef3a', W: '#ffffff', B: '#6edaff', R: '#013bda', Y: '#fff200', P: '#d7141a', G: '#efe6d2' }
// Corps sur 16 × 14 pixels (les yeux, la bouche et les pieds sont posés par-dessus).
const BODY = [
  '.......A........',
  '.......S........',
  '...KKKKKKKKKK...',
  '..KLLMMMMMMMMK..',
  '.KLMMMMMMMMMMMK.',
  '.KMMMMMMMMMMMMK.',
  '.KMMMMMMMMMMMMK.',
  '.KMMMMMMMMMMMMK.',
  'KKMMMMMMMMMMMMKK',
  'KMMMMMMMMMMMMMMK',
  'KKSMMMMMMMMMMSKK',
  '.KSSMMMMMMMMSSK.',
  '..KSSSSSSSSSSK..',
  '...KKKKKKKKKK...',
]

/** rectangles fusionnés par ligne : peu de nœuds SVG, bords nets */
function runs(rows: string[], ox = 0, oy = 0) {
  let out = ''
  rows.forEach((r, y) => {
    let x = 0
    while (x < r.length) {
      const c = r[x]
      if (c === '.' || c === ' ') { x++; continue }
      let w = 1
      while (r[x + w] === c) w++
      out += `<rect x="${x + ox}" y="${y + oy}" width="${w}" height="1" fill="${PAL[c]}"/>`
      x += w
    }
  })
  return out
}
const px = (x: number, y: number, c: string, w = 1, h = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PAL[c] ?? c}"/>`

function svg(acc: Acc, f: Face) {
  const O = 2 // marge à gauche pour les accessoires
  let s = runs(BODY, O, 1)
  // yeux : blanc 3 × 3, pupille 2 × 2 qui se déplace d'un pixel vers le curseur
  for (const ex of [4, 9]) {
    if (f.blink) s += px(O + ex, 1 + 6, 'K', 3, 1)
    else s += px(O + ex, 1 + 5, 'W', 3, 3) + px(O + ex + f.px, 1 + 5 + f.py, 'K', 2, 2)
  }
  // bouche
  if (f.mouth === 'flat') s += px(O + 6, 1 + 9, 'K', 4, 1)
  else if (f.mouth === 'open') s += px(O + 6, 1 + 9, 'K', 4, 2) + px(O + 7, 1 + 10, 'P', 2, 1)
  else s += px(O + 7, 1 + 9, 'K', 2, 2)
  // pieds : deux images de marche
  const lf = f.step ? 0 : 1, rf = f.step ? 1 : 0
  s += px(O + 3, 15, 'K', 3, 1 + lf) + px(O + 10, 15, 'K', 3, 1 + rf)
  if (acc === 'glasses') s += px(O + 3, 5, 'K', 5, 1) + px(O + 8, 5, 'K', 5, 1) + px(O + 3, 6, 'K', 1, 3) + px(O + 7, 6, 'K', 2, 1) + px(O + 12, 6, 'K', 1, 3) + px(O + 3, 9, 'K', 5, 1) + px(O + 8, 9, 'K', 5, 1) + `<rect x="${O + 4}" y="6" width="3" height="3" fill="${PAL.B}" opacity=".35"/><rect x="${O + 9}" y="6" width="3" height="3" fill="${PAL.B}" opacity=".35"/>`
  if (acc === 'pen') s += runs(['.K', 'KPK', 'KPK', 'KPK', 'KGK', '.K'], O + 15, 6)
  if (acc === 'racket') s += runs(['.KKK.', 'KRWRK', 'KWRWK', 'KRWRK', '.KKK.', '..K..', '..K..'], O + 14, 2)
  if (acc === 'pad') s += runs(['KKKKKKKK', 'KPPPPYPK', 'KPKPPPWK', 'KKKKKKKK'], O + 4, 11)
  return `<svg viewBox="0 0 21 18" shape-rendering="crispEdges" aria-hidden="true"><rect class="shadow" x="${O + 2}" y="17" width="12" height="1" fill="rgba(0,0,0,.4)"/>${s}</svg>`
}

export function initMascot(layer: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const el = document.createElement('div')
  el.className = 'zero'
  el.setAttribute('role', 'img')
  el.setAttribute('aria-label', 'Zéro, la mascotte')
  const bub = document.createElement('div')
  bub.className = 'bubble-z'
  layer.append(el, bub)

  let acc: Acc = 'none'
  const face: Face = { px: 1, py: 1, blink: false, mouth: 'flat', step: 0 }
  let drawn = ''
  const draw = () => { const k = `${acc}${face.px}${face.py}${face.blink}${face.mouth}${face.step}`; if (k !== drawn) { drawn = k; el.innerHTML = svg(acc, face) } }
  draw()

  const S = { w: 84, h: 72 }
  let W = innerWidth, H = innerHeight
  const p = { x: W - 140, y: -120, vx: -2, vy: 0, a: 0, va: 0, sq: 1 }
  let drag = false, gx = 0, gy = 0
  const hist: { x: number; y: number; t: number }[] = []
  let walkDir = -1, nextWalk = 0, talkUntil = 0
  const mouse = { x: W / 2, y: H / 2 }

  const measure = () => { W = innerWidth; H = innerHeight; S.w = el.offsetWidth || 84; S.h = el.offsetHeight || 72 }
  addEventListener('resize', measure)
  measure()
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY })

  function say(t: string, ms = 2200) {
    bub.textContent = t
    bub.classList.add('show')
    talkUntil = performance.now() + ms
  }

  el.addEventListener('pointerdown', (e) => {
    drag = true
    el.setPointerCapture(e.pointerId)
    gx = e.clientX - p.x
    gy = e.clientY - p.y
    hist.length = 0
    say('Hé !', 900)
  })
  el.addEventListener('pointermove', (e) => {
    if (!drag) return
    p.x = e.clientX - gx
    p.y = e.clientY - gy
    hist.push({ x: e.clientX, y: e.clientY, t: performance.now() })
    if (hist.length > 6) hist.shift()
  })
  const release = () => {
    if (!drag) return
    drag = false
    if (hist.length > 1) {
      const a = hist[0], b = hist[hist.length - 1]
      const dt = Math.max(16, b.t - a.t)
      p.vx = ((b.x - a.x) / dt) * 16
      p.vy = ((b.y - a.y) / dt) * 16
      p.va = p.vx * 0.9
      const speed = Math.hypot(p.vx, p.vy)
      if (speed > 12) say(LINES.thrown[Math.floor(Math.random() * LINES.thrown.length)], 1400)
    }
  }
  el.addEventListener('pointerup', release)
  el.addEventListener('pointercancel', release)
  el.addEventListener('dblclick', () => { p.vy = -16; p.va = 30 })

  // accessoire et réplique selon la section visible
  const map: Record<string, Acc> = { rise: 'none', travel: 'pen', zoom: 'glasses', room: 'glasses', ia: 'glasses', autres: 'pen', cv: 'glasses', contact: 'racket' }
  let current = 'rise'
  const setAct = (id: string) => {
    if (id === current) return
    current = id
    const next = map[id] ?? 'none'
    if (next !== acc) { acc = next; drawn = ''; draw() }
    const l = LINES[id]
    if (l) say(l[Math.floor(Math.random() * l.length)])
  }
  addEventListener('act', (e) => setAct((e as CustomEvent<string>).detail))
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) if (en.isIntersecting) setAct((en.target as HTMLElement).id)
  }, { threshold: 0.35 })
  document.querySelectorAll('#ia, #autres, #cv, #contact').forEach((s) => io.observe(s))
  setTimeout(() => say(LINES.rise[0], 2600), 2400)

  let blinkAt = performance.now() + 2500
  function tick(now: number) {
    requestAnimationFrame(tick)
    const floor = H - S.h - 8
    if (!drag) {
      p.vy += 0.6
      p.x += p.vx
      p.y += p.vy
      p.a += p.va
      p.va *= 0.96
      const onFloor = p.y >= floor
      if (onFloor) {
        p.y = floor
        if (Math.abs(p.vy) > 3) { p.sq = 1 - Math.min(0.35, Math.abs(p.vy) / 40); p.vy *= -0.45 } else p.vy = 0
        p.vx *= 0.86
        p.a *= 0.8
        // petite marche quand il s'ennuie
        if (!reduced && now > nextWalk) { walkDir = Math.random() < 0.5 ? -1 : 1; nextWalk = now + 2500 + Math.random() * 4000 }
        if (!reduced && now < nextWalk - 1600 && Math.abs(p.vx) < 1.4) p.vx += walkDir * 0.12
      }
      if (p.y < 60) { p.y = 60; p.vy = Math.abs(p.vy) * 0.5 }
      if (p.x < 6) { p.x = 6; p.vx = Math.abs(p.vx) * 0.7; p.va *= -1 }
      if (p.x > W - S.w - 6) { p.x = W - S.w - 6; p.vx = -Math.abs(p.vx) * 0.7; p.va *= -1 }
    } else {
      p.a *= 0.85
      p.sq = 1.08
    }
    p.sq += (1 - p.sq) * 0.18
    // au sol, il se redresse vers l'angle droit le plus proche (un sprite ne reste pas penché)
    if (!drag && p.y >= floor - 0.5) { const n = ((p.a % 360) + 540) % 360 - 180; p.a = n * 0.8 }
    const tilt = drag ? 0 : p.a
    el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg) scale(${(1 + (1 - p.sq) * 0.6).toFixed(3)}, ${p.sq.toFixed(3)})`
    // visage : regard au pixel près, clignement, bouche selon ce qu'il fait
    const cx = p.x + S.w / 2, cy = p.y + S.h * 0.4
    const dx = mouse.x - cx, dy = mouse.y - cy
    face.px = dx > 40 ? 1 : dx < -40 ? 0 : face.px
    face.py = dy > 40 ? 1 : dy < -40 ? 0 : face.py
    face.blink = now > blinkAt && now < blinkAt + 140
    if (now > blinkAt + 140) blinkAt = now + 2500 + Math.random() * 3500
    const flying = !drag && p.y < floor - 4
    face.mouth = drag || flying ? 'o' : now < talkUntil ? (((now / 140) | 0) % 2 ? 'open' : 'flat') : 'flat'
    face.step = !flying && Math.abs(p.vx) > 0.25 ? ((now / 130) | 0) % 2 : 0
    draw()
    // bulle
    const bx = Math.min(W - bub.offsetWidth - 8, Math.max(8, cx - bub.offsetWidth / 2))
    bub.style.transform = `translate(${bx}px, ${p.y - 44}px)`
    if (now > talkUntil) bub.classList.remove('show')
  }
  requestAnimationFrame(tick)
}
