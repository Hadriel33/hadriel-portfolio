// « Zéro » : la mascotte. Elle est dessinée en caractères par zero.ts (la seule source du dessin), dans un canvas.
// On l'attrape, on la lance, elle rebondit, suit le curseur des yeux (les « 0 » glissent dans leurs orbites), marche
// en deux images et change d'accessoire selon la section. Elle vit sur des perchoirs que main.ts lui donne : jamais
// sur un texte.
import { drawZero, zeroSize, type ZeroAcc, type ZeroPose } from './zero'

type Acc = ZeroAcc

// Répliques : courtes, sans consigne de touche (Hadriel n'aime pas les indications de clavier).
const LINES: Record<string, string[]> = {
  rise: ['Attrape-moi, pour voir.', 'Je suis fait de 0 et de 1.', 'Lance-moi !'],
  dive: ['On plonge dans la base !', 'Ces tables, ce sont ses vrais projets.'],
  matrix: ['Celle du milieu, on entre dedans.', 'Chaque carte est un vrai projet.'],
  projet: ['Ici, chaque chiffre a sa source.', 'Le tableau de bord, c’est en dessous.'],
  ia: ['Tu vois les influx ? C’est Écho qui travaille.', 'L’IA propose, un humain valide.'],
  cv: ['Tout est vrai, promis.'],
  contact: ['Un e-mail suffit.', 'Écris-lui !'],
  thrown: ['Wouhou !', 'Encore !', 'Doucement…', 'Je vole !'],
}

/** largeur d'une colonne de Zéro selon l'écran (sa taille suit) */
function cellFor(pj: boolean) {
  const W = innerWidth, H = innerHeight
  if (pj) return W <= 600 ? 2.2 : 2.6
  if (W <= 600) return 3.6
  if (H <= 800) return 4
  return 4.6
}
export function initMascot(layer: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  // Zéro vit dans la scène : une ombre portée au sol (plus petite et plus floue quand il saute), et une lumière
  // de la couleur du projet au centre, au sol sous lui. Le halo et la lueur des glyphes viennent de zero.ts.
  const shadow = document.createElement('div')
  shadow.className = 'zero-shadow'
  const el = document.createElement('div')
  el.className = 'zero'
  el.setAttribute('role', 'img')
  el.setAttribute('aria-label', 'Zéro, la mascotte')
  // le canvas déborde de la boîte de Zéro pour le halo ; la boîte, elle, colle au dessin (perchoirs, contrôles)
  const cv = document.createElement('canvas')
  el.append(cv)
  const g = cv.getContext('2d')!
  const bub = document.createElement('div')
  bub.className = 'bubble-z'
  layer.append(shadow, el, bub)

  let acc: Acc = 'none'
  const pose: ZeroPose & { look: [number, number] } = { look: [0, 0], blink: false, mouth: 'flat', step: 0, acc: 'none' }
  const S = { w: 84, h: 72, cell: 4.6, pad: 20, dpr: 1 }
  let drawn = ''
  const draw = () => {
    const k = `${acc}${pose.look[0]}${pose.look[1]}${pose.blink}${pose.mouth}${pose.step}${S.cell}`
    if (k === drawn) return
    drawn = k
    pose.acc = acc
    g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0)
    g.clearRect(0, 0, S.w + S.pad * 2, S.h + S.pad * 2)
    drawZero(g, S.pad, S.pad, S.cell, pose, true)
  }

  let W = innerWidth, H = innerHeight
  const p = { x: W - 140, y: -120, vx: -2, vy: 0, a: 0, va: 0, sq: 1 }
  let drag = false, gx = 0, gy = 0
  const hist: { x: number; y: number; t: number }[] = []
  let walkDir = -1, nextWalk = 0, talkUntil = 0
  const mouse = { x: W / 2, y: H / 2 }

  const measure = () => {
    W = innerWidth; H = innerHeight
    const cell = cellFor(document.documentElement.classList.contains('pj-open'))
    const dpr = Math.min(3, devicePixelRatio || 1)
    if (cell === S.cell && dpr === S.dpr && drawn) return
    const z = zeroSize(cell)
    S.cell = cell; S.dpr = dpr; S.w = Math.round(z.w); S.h = Math.round(z.h); S.pad = Math.round(cell * 6)
    el.style.width = S.w + 'px'; el.style.height = S.h + 'px'
    const cw = S.w + S.pad * 2, ch = S.h + S.pad * 2
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr)
    cv.style.cssText = `position:absolute;left:${-S.pad}px;top:${-S.pad}px;width:${cw}px;height:${ch}px;pointer-events:none`
    shadow.style.width = Math.round(S.w * 0.72) + 'px'
    drawn = ''
    draw()
  }
  addEventListener('resize', measure)
  document.fonts.load('22px "Departure Mono"').catch(() => null).then(() => { drawn = ''; draw() })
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
  // accessoire selon la section, et selon le projet ouvert (raquette pour le padel, manette pour le jeu…)
  const map: Record<string, Acc> = { rise: 'none', dive: 'glasses', matrix: 'pen', ia: 'glasses', cv: 'glasses', contact: 'racket',
    'projet:snipe': 'racket', 'projet:smash': 'pad', 'projet:echo': 'glasses', 'projet:campus': 'pen', 'projet:rhinov': 'pen', 'projet:audit': 'glasses' }
  let current = 'rise'
  const setAct = (id: string) => {
    if (id === current) return
    current = id
    const next = map[id] ?? 'none'
    if (id.startsWith('projet:')) id = 'projet'
    if (next !== acc) { acc = next; drawn = ''; draw() }
    const l = LINES[id]
    if (l) say(l[Math.floor(Math.random() * l.length)])
  }
  addEventListener('act', (e) => setAct((e as CustomEvent<string>).detail))
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) if (en.isIntersecting) setAct((en.target as HTMLElement).id)
  }, { threshold: 0.35 })
  document.querySelectorAll('#ia, #cv, #contact').forEach((s) => io.observe(s))
  setTimeout(() => say(LINES.rise[0], 2600), 2400)

  // Zéro ne passe jamais sur du texte : il vit sur un « perchoir », une zone libre que main.ts lui donne à chaque
  // image (en coordonnées écran) : le haut de la carte du centre, la barre d'une page projet, la marge basse
  // ou haute d'une section… Le perchoir défile avec la page et Zéro est porté avec lui. Sans perchoir visible,
  // Zéro se cache. Sa bulle ne s'affiche que si elle tient dans la zone libre (au-dessus de lui, ou à côté).
  let dock: Dock | null = null, dockId = '', sizedFor = '', lastX = NaN, lastY = NaN
  let shown = 0 // 0 caché, 1 visible (fondu)
  let lastT = 0
  let blinkAt = performance.now() + 2500
  function enter(d: Dock) {
    measure()
    p.x = Math.max(d.x1, Math.min(d.x2 - S.w, d.x2 - S.w - (d.x2 - d.x1 - S.w) * 0.25))
    p.y = d.y - S.h - (reduced ? 0 : 26) // il arrive d'un petit saut
    p.vx = 0; p.vy = 0; p.a = 0; p.va = 0
  }
  function tick(now: number) {
    requestAnimationFrame(tick)
    const d = dock
    // la taille de Zéro dépend du contexte (plus petit dans la barre d'une page projet) : on la relit à chaque perchoir
    if (d && d.id !== sizedFor) { sizedFor = d.id; measure() }
    const vis = !!d && d.x2 - d.x1 >= S.w && d.y - S.h >= d.top && d.y <= H
    if (vis && d!.id !== dockId) { dockId = d!.id; enter(d!); lastX = NaN }
    if (!vis) dockId = ''
    // fondu réglé sur le temps, pas sur les images : sur une machine lente, Zéro ne traîne pas à un ancien perchoir
    const dtf = lastT ? Math.min(20, (now - lastT) / 16.7) : 1
    lastT = now
    shown += ((vis ? 1 : 0) - shown) * (reduced ? 1 : 1 - Math.pow(0.75, dtf))
    const o = shown.toFixed(3)
    if (el.style.opacity !== o) { el.style.opacity = o; shadow.style.opacity = o; el.style.pointerEvents = vis ? 'auto' : 'none' }
    if (!vis) { bub.classList.remove('show'); bub.style.visibility = 'hidden'; lastX = NaN; return }
    // porté par son perchoir quand la page défile ou que la carte glisse
    if (lastX === lastX && !drag) { p.x += d!.x1 - lastX; p.y += d!.y - lastY }
    lastX = d!.x1; lastY = d!.y
    const floor = d!.y - S.h
    if (!drag) {
      p.vy += 0.6
      p.x += p.vx
      p.y += p.vy
      p.a += p.va
      p.va *= 0.96
      if (p.y >= floor) {
        p.y = floor
        if (Math.abs(p.vy) > 3) { p.sq = 1 - Math.min(0.35, Math.abs(p.vy) / 40); p.vy *= -0.45 } else p.vy = 0
        p.vx *= 0.86
        p.a *= 0.8
        // petite marche quand il s'ennuie, sans jamais quitter le perchoir
        if (!reduced && now > nextWalk) { walkDir = Math.random() < 0.5 ? -1 : 1; nextWalk = now + 2500 + Math.random() * 4000 }
        if (!reduced && now < nextWalk - 1600 && Math.abs(p.vx) < 1.2) p.vx += walkDir * 0.1
      }
      if (p.x < d!.x1) { p.x = d!.x1; p.vx = Math.abs(p.vx) * 0.6; walkDir = 1 }
      if (p.x > d!.x2 - S.w) { p.x = d!.x2 - S.w; p.vx = -Math.abs(p.vx) * 0.6; walkDir = -1 }
      if (p.y < 4) { p.y = 4; p.vy = Math.abs(p.vy) * 0.5 }
    } else {
      p.a *= 0.85
      p.sq = 1.08
    }
    p.sq += (1 - p.sq) * 0.18
    if (!drag && p.y >= floor - 0.5) { const n = ((p.a % 360) + 540) % 360 - 180; p.a = n * 0.8 }
    const tilt = drag ? 0 : p.a
    el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg) scale(${(1 + (1 - p.sq) * 0.6).toFixed(3)}, ${p.sq.toFixed(3)})`
    const cx = p.x + S.w / 2, cy = p.y + S.h * 0.4
    const dx = mouse.x - cx, dy = mouse.y - cy
    // regard continu (par quarts de case : on ne redessine que si la pupille bouge vraiment)
    const q4 = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 4) / 4
    pose.look[0] = q4(dx / 240); pose.look[1] = q4(dy / 180)
    pose.blink = now > blinkAt && now < blinkAt + 140
    if (now > blinkAt + 140) blinkAt = now + 2500 + Math.random() * 3500
    const flying = !drag && p.y < floor - 4
    pose.mouth = drag || flying ? 'o' : now < talkUntil ? (((now / 140) | 0) % 2 ? 'open' : 'smile') : 'flat'
    pose.step = !flying && Math.abs(p.vx) > 0.25 ? (((now / 130) | 0) % 2 as 0 | 1) : 0
    draw()
    const lift = clamp01((floor - p.y) / 260)
    shadow.style.transform = `translate(${(p.x + S.w * 0.14).toFixed(1)}px, ${(d!.y - 9).toFixed(1)}px) scale(${(1 - lift * 0.55).toFixed(3)}, ${(1 - lift * 0.4).toFixed(3)})`
    // bulle : seulement si elle tient dans la zone libre
    const bw = bub.offsetWidth, bh = bub.offsetHeight || 34
    let bx = 0, by = 0, fits = false
    if (d!.bubble === 'above') {
      bx = Math.min(Math.min(W, d!.bx2 ?? W) - bw - 8, Math.max(Math.max(8, d!.bx1 ?? 8), cx - bw / 2))
      by = p.y - bh - 6
      fits = by >= d!.top && bx >= (d!.bx1 ?? 0) - 0.5 && bx + bw <= (d!.bx2 ?? W) + 0.5
    } else if (d!.bubble === 'side') {
      bx = p.x + S.w + 8; by = p.y + S.h / 2 - bh / 2
      fits = bx + bw <= (d!.bx2 ?? d!.x2)
    }
    bub.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px)`
    bub.style.visibility = fits ? '' : 'hidden'
    if (now > talkUntil) bub.classList.remove('show')
  }
  requestAnimationFrame(tick)
  return {
    /** perchoir : x1-x2 la zone où il marche, y le sol, top la limite haute de la zone libre (lui et sa bulle),
     *  bx1-bx2 la largeur libre pour la bulle (par défaut x1-x2 si 'side', l'écran si 'above'). */
    setDock: (d: Dock | null) => { dock = d },
    setTint: (c: string | null) => { const v = c ?? 'transparent'; if (el.style.getPropertyValue('--light') !== v) { el.style.setProperty('--light', v); shadow.style.setProperty('--light', v) } },
    say,
    /** hauteur de Zéro (px), pour les perchoirs */
    h: () => S.h,
  }
}
export type Dock = { id: string; x1: number; x2: number; y: number; top: number; bubble: 'above' | 'side' | 'none'; bx1?: number; bx2?: number }
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
