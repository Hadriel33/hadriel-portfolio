// « Zéro » : la mascotte. Un 0 vivant, avec son tampon.
// On l'attrape, on la lance, elle rebondit sur les bords de l'écran,
// suit le curseur des yeux et change d'accessoire selon la section.

type Acc = 'none' | 'glasses' | 'racket' | 'pad' | 'pen'

const LINES: Record<string, string[]> = {
  hero: ['Attrape-moi !', 'Lance-moi, pour voir.', 'Fais défiler, ça se démonte.'],
  projets: ['Six objets. Ouvre-les.', 'Survole un objet, il bouge.'],
  donnees: ['1 = ça compte. 0 = le reste.', 'AUC 0,84, je suis fier.'],
  arcade: ['Vise la vitre du fond.', 'Smash !'],
  cv: ['Tout est vrai, promis.'],
  contact: ['Écris-lui, il répond vite.'],
  thrown: ['Wouhou !', 'Encore !', 'Doucement…', 'Je vole !'],
}

function svg(acc: Acc) {
  const glasses = acc === 'glasses' ? `<g stroke="#111" stroke-width="3" fill="rgba(110,218,255,.35)"><rect x="14" y="34" width="20" height="14" rx="4"/><rect x="42" y="34" width="20" height="14" rx="4"/><path d="M34 40h8" fill="none"/></g>` : ''
  const racket = acc === 'racket' ? `<g transform="translate(64 30) rotate(25)"><ellipse cx="0" cy="0" rx="13" ry="16" fill="#013bda" stroke="#111" stroke-width="3"/><g fill="#fff">${[[-5, -6], [3, -6], [-5, 2], [3, 2], [-1, 9]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g><rect x="-3" y="15" width="6" height="16" rx="2" fill="#111"/></g>` : ''
  const pad = acc === 'pad' ? `<g transform="translate(18 66)"><rect x="0" y="0" width="40" height="18" rx="9" fill="#e43b44" stroke="#111" stroke-width="3"/><path d="M9 9h8M13 5v8" stroke="#fff" stroke-width="3"/><circle cx="29" cy="7" r="2.5" fill="#fff200"/><circle cx="33" cy="11" r="2.5" fill="#fff"/></g>` : ''
  const pen = acc === 'pen' ? `<g transform="translate(62 46) rotate(-30)"><rect x="-3" y="-20" width="6" height="30" fill="#d7141a" stroke="#111" stroke-width="2.5"/><path d="M-3 10 0 17 3 10z" fill="#111"/></g>` : ''
  return `<svg viewBox="0 0 76 92" aria-hidden="true">
    <ellipse class="shadow" cx="38" cy="90" rx="22" ry="3" fill="rgba(0,0,0,.35)"/>
    <g class="body">
      <path d="M38 4c19 0 31 17 31 40S57 84 38 84 7 67 7 44 19 4 38 4z" fill="#f2efe8" stroke="#111" stroke-width="3.5"/>
      <path d="M38 20c9 0 14 9 14 22s-5 24-14 24-14-11-14-24 5-22 14-22z" fill="none" stroke="#111" stroke-width="2" stroke-dasharray="2 4" opacity=".35"/>
      <g class="eyes"><circle class="e" cx="27" cy="40" r="4.2" fill="#111"/><circle class="e" cx="49" cy="40" r="4.2" fill="#111"/></g>
      <path class="mouth" d="M32 52q6 5 12 0" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/>
      <circle cx="20" cy="50" r="3.5" fill="#ff2bd6" opacity=".45"/><circle cx="56" cy="50" r="3.5" fill="#ff2bd6" opacity=".45"/>
      <g transform="translate(30 62)"><rect width="16" height="16" rx="3" fill="#d7141a"/><text x="8" y="12.5" font-size="11" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-weight="700">0</text></g>
      ${glasses}${pen}
    </g>
    <g class="feet"><ellipse cx="27" cy="85" rx="7" ry="4" fill="#111"/><ellipse cx="49" cy="85" rx="7" ry="4" fill="#111"/></g>
    ${racket}${pad}
  </svg>`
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
  const draw = () => { el.innerHTML = svg(acc) }
  draw()

  const S = { w: 76, h: 92 }
  let W = innerWidth, H = innerHeight
  const p = { x: W - 140, y: -120, vx: -2, vy: 0, a: 0, va: 0, sq: 1 }
  let drag = false, gx = 0, gy = 0
  const hist: { x: number; y: number; t: number }[] = []
  let walkDir = -1, nextWalk = 0, talkUntil = 0
  const mouse = { x: W / 2, y: H / 2 }

  const measure = () => { W = innerWidth; H = innerHeight; S.w = el.offsetWidth || 76; S.h = el.offsetHeight || 92 }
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
  const map: Record<string, Acc> = { hero: 'none', projets: 'pen', projects: 'pen', autres: 'pen', donnees: 'glasses', arcade: 'pad', cv: 'glasses', contact: 'racket' }
  let current = 'hero'
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) {
      if (!en.isIntersecting) continue
      const id = (en.target as HTMLElement).id
      if (id === current) continue
      current = id
      const next = map[id] ?? 'none'
      if (next !== acc) { acc = next; draw() }
      const key = id === 'projects' || id === 'autres' ? 'projets' : id
      const l = LINES[key]
      if (l) say(l[Math.floor(Math.random() * l.length)])
    }
  }, { threshold: 0.35 })
  document.querySelectorAll('#hero, #projets, #donnees, #arcade, #cv, #contact').forEach((s) => io.observe(s))
  setTimeout(() => say(LINES.hero[0], 2600), 2200)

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
    const tilt = drag ? 0 : p.a % 360
    el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${tilt}deg) scale(${2 - p.sq}, ${p.sq})`
    // yeux
    const cx = p.x + S.w / 2, cy = p.y + S.h * 0.43
    const dx = Math.max(-1, Math.min(1, (mouse.x - cx) / 300)), dy = Math.max(-1, Math.min(1, (mouse.y - cy) / 300))
    const blink = now > blinkAt && now < blinkAt + 130
    if (now > blinkAt + 130) blinkAt = now + 2500 + Math.random() * 3500
    el.querySelectorAll<SVGCircleElement>('.e').forEach((e, i) => {
      e.setAttribute('cx', String((i ? 49 : 27) + dx * 3))
      e.setAttribute('cy', String(40 + dy * 3))
      e.setAttribute('r', blink ? '0.8' : '4.2')
    })
    // bulle
    const bx = Math.min(W - bub.offsetWidth - 8, Math.max(8, cx - bub.offsetWidth / 2))
    bub.style.transform = `translate(${bx}px, ${p.y - 44}px)`
    if (now > talkUntil) bub.classList.remove('show')
  }
  requestAnimationFrame(tick)
}
