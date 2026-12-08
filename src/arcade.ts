// Mini-jeu : un point de padel en ASCII, vue de dessus.
// La balle peut rebondir une fois sur la vitre du fond : on peut encore la reprendre.

const PTS = ['0', '15', '30', '40']

export function initArcade(cv: HTMLCanvasElement, scoreEl: HTMLElement, msgEl: HTMLElement, btn: HTMLButtonElement) {
  const g = cv.getContext('2d')!
  const W = cv.width, H = cv.height
  const CW = 16, CH = 18
  const COLS = Math.floor(W / CW), ROWS = Math.floor(H / CH)
  const top = CH * 2, bot = H - CH * 2, left = CW * 2, right = W - CW * 2
  const PW = 96

  const me = { x: W / 2, tx: W / 2, y: bot - CH * 3 }
  const ai = { x: W / 2, y: top + CH * 3 }
  const ball = { x: W / 2, y: me.y - 30, vx: 0, vy: 0, live: false, glassMe: 0, glassAi: 0 }
  const trail: { x: number; y: number }[] = []
  let sMe = 0, sAi = 0, over = false, serveBy: 'me' | 'ai' = 'me'
  let visible = false
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(cv)

  function label(a: number, b: number) {
    if (a >= 3 && b >= 3) return a === b ? 'Égalité' : a > b ? 'Avantage toi' : 'Avantage IA'
    return `${PTS[Math.min(a, 3)]} — ${PTS[Math.min(b, 3)]}`
  }
  function updateScore() { scoreEl.textContent = label(sMe, sAi) }

  function serve() {
    if (over) { sMe = sAi = 0; over = false; updateScore() }
    if (ball.live) return
    ball.live = true
    ball.glassMe = ball.glassAi = 0
    if (serveBy === 'me') { ball.x = me.x; ball.y = me.y - 20; ball.vx = (Math.random() - 0.5) * 4; ball.vy = -6.2 }
    else { ball.x = ai.x; ball.y = ai.y + 20; ball.vx = (Math.random() - 0.5) * 4; ball.vy = 6.2 }
    msgEl.textContent = 'Jeu ! Garde la balle en vie.'
    btn.textContent = 'En jeu'
  }
  function point(win: 'me' | 'ai', why: string) {
    ball.live = false
    if (win === 'me') sMe++; else sAi++
    serveBy = win
    const done = (sMe >= 4 || sAi >= 4) && Math.abs(sMe - sAi) >= 2
    if (done) {
      over = true
      scoreEl.textContent = sMe > sAi ? 'Jeu, toi' : 'Jeu, IA'
      msgEl.textContent = sMe > sAi ? 'Bien joué. Rejoue pour la revanche.' : 'L’IA prend le jeu. Revanche ?'
      btn.textContent = 'Rejouer'
    } else {
      updateScore()
      msgEl.textContent = `${win === 'me' ? 'Point pour toi' : 'Point IA'} : ${why}. ${serveBy === 'me' ? 'À toi de servir.' : 'L’IA sert.'}`
      btn.textContent = serveBy === 'me' ? 'Servir' : 'Laisser servir'
    }
  }

  // contrôles
  const toLocal = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W }
  cv.addEventListener('pointermove', (e) => { me.tx = toLocal(e) })
  cv.addEventListener('pointerdown', (e) => { me.tx = toLocal(e); serve() })
  btn.addEventListener('click', serve)
  const keys = new Set<string>()
  addEventListener('keydown', (e) => {
    if (!visible) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { keys.add(e.key); e.preventDefault() }
    if (e.key === ' ') { serve(); e.preventDefault() }
  })
  addEventListener('keyup', (e) => keys.delete(e.key))

  function hit(p: { x: number; y: number }, dir: 1 | -1) {
    const off = (ball.x - p.x) / (PW / 2)
    const sp = Math.min(11, Math.hypot(ball.vx, ball.vy) * 1.05 + 0.2)
    ball.vx = off * 6.5
    ball.vy = dir * Math.sqrt(Math.max(16, sp * sp - ball.vx * ball.vx))
    ball.glassMe = ball.glassAi = 0
  }

  function step() {
    if (keys.has('ArrowLeft')) me.tx -= 9
    if (keys.has('ArrowRight')) me.tx += 9
    me.tx = Math.max(left + PW / 2, Math.min(right - PW / 2, me.tx))
    me.x += (me.tx - me.x) * 0.35
    const aim = ball.live ? ball.x + (ball.vy < 0 ? 0 : (W / 2 - ball.x) * 0.5) : W / 2
    ai.x += Math.max(-5.2, Math.min(5.2, (aim - ai.x) * 0.12))
    if (!ball.live) {
      if (serveBy === 'me') { ball.x = me.x; ball.y = me.y - 20 } else { ball.x = ai.x; ball.y = ai.y + 20 }
      if (serveBy === 'ai' && !over && Math.random() < 0.012) serve()
      return
    }
    ball.x += ball.vx
    ball.y += ball.vy
    trail.unshift({ x: ball.x, y: ball.y })
    if (trail.length > 10) trail.pop()
    if (ball.x < left + 6 || ball.x > right - 6) { ball.vx *= -1; ball.x = Math.max(left + 6, Math.min(right - 6, ball.x)) }
    // raquettes
    if (ball.vy > 0 && Math.abs(ball.y - me.y) < 10 && Math.abs(ball.x - me.x) < PW / 2 + 6) hit(me, -1)
    else if (ball.vy < 0 && Math.abs(ball.y - me.y) < 10 && ball.glassMe && Math.abs(ball.x - me.x) < PW / 2 + 6) hit(me, -1)
    if (ball.vy < 0 && Math.abs(ball.y - ai.y) < 10 && Math.abs(ball.x - ai.x) < PW / 2 + 6) hit(ai, 1)
    else if (ball.vy > 0 && Math.abs(ball.y - ai.y) < 10 && ball.glassAi && Math.abs(ball.x - ai.x) < PW / 2 + 6) hit(ai, 1)
    // vitres du fond
    if (ball.y > bot - 6) {
      if (ball.glassMe) return point('ai', 'deuxième passage dans ton camp')
      ball.glassMe = 1; ball.vy = -Math.abs(ball.vy) * 0.62; ball.y = bot - 6
    }
    if (ball.y < top + 6) {
      if (ball.glassAi) return point('me', 'l’IA n’a pas repris après la vitre')
      ball.glassAi = 1; ball.vy = Math.abs(ball.vy) * 0.62; ball.y = top + 6
    }
    // balle trop lente après la vitre et repassée devant : faute
    if (ball.glassMe && ball.vy < 0 && ball.y < me.y - 14 && Math.abs(ball.vy) < 6) return point('ai', 'pas de reprise')
    if (ball.glassAi && ball.vy > 0 && ball.y > ai.y + 14 && Math.abs(ball.vy) < 6) return point('me', 'l’IA a raté la reprise')
  }

  const cell = (x: number, y: number) => [Math.floor(x / CW) * CW + CW / 2, Math.floor(y / CH) * CH + CH / 2]
  function txt(s: string, x: number, y: number, c: string) { g.fillStyle = c; g.fillText(s, x, y) }

  function draw(t: number) {
    g.fillStyle = '#070d22'
    g.fillRect(0, 0, W, H)
    g.font = '600 15px "JetBrains Mono", monospace'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = c * CW + CW / 2, y = r * CH + CH / 2
      const edgeX = c === 1 || c === COLS - 2, edgeY = r === 1 || r === ROWS - 2
      if (edgeY && c >= 1 && c <= COLS - 2) txt('═', x, y, '#6edaff')
      else if (edgeX && r >= 1 && r <= ROWS - 2) txt('║', x, y, '#2a4bd8')
      else if (r === Math.floor(ROWS / 2) && c > 1 && c < COLS - 2) txt(c % 2 ? '┼' : '─', x, y, '#f5f0e8')
      else if (c === Math.floor(COLS / 2) && r > 1 && r < ROWS - 2 && Math.abs(r - ROWS / 2) > ROWS * 0.22) txt('│', x, y, '#1d2c6b')
      else if (c > 1 && c < COLS - 2 && r > 1 && r < ROWS - 2) txt((r * 7 + c * 3) % 11 === 0 ? '·' : ' ', x, y, '#1d2c6b')
    }
    const paddle = (p: { x: number; y: number }, col: string) => {
      const n = Math.round(PW / CW)
      const [x0, y0] = cell(p.x - PW / 2, p.y)
      for (let i = 0; i < n; i++) txt(i === 0 ? '[' : i === n - 1 ? ']' : '█', x0 + i * CW, y0, col)
    }
    paddle(ai, '#e43b44')
    paddle(me, '#fff200')
    trail.forEach((q, i) => { const [x, y] = cell(q.x, q.y); txt(i % 2 ? '1' : '0', x, y, `rgba(255,242,0,${0.5 - i * 0.05})`) })
    const [bx, by] = cell(ball.x, ball.y)
    g.font = '800 18px "JetBrains Mono", monospace'
    txt('●', bx, by, '#fff200')
    g.font = '600 13px "JetBrains Mono", monospace'
    g.textAlign = 'left'
    txt(`IA  ${ball.glassAi ? 'vitre ✓' : ''}`, CW * 2.4, CH * 0.6, '#e43b44')
    txt(`TOI ${ball.glassMe ? 'vitre ✓' : ''}`, CW * 2.4, H - CH * 0.6, '#fff200')
    if (!ball.live && !over && Math.floor(t / 500) % 2) { g.textAlign = 'center'; txt(serveBy === 'me' ? '— service —' : '— l’IA sert —', W / 2, H / 2 + CH * 2, '#f5f0e8') }
  }

  updateScore()
  function loop(t: number) {
    requestAnimationFrame(loop)
    if (!visible) return
    step()
    draw(t)
  }
  draw(0)
  requestAnimationFrame(loop)
}
