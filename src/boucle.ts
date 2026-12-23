// La boucle : au bout de la page, si on continue à défiler, la nuit se referme en caractères autour du feu, puis se
// rouvre sur le feu du départ. Le geste se retient (rien ne se déclenche par élan ni par accident) et se relâche.
// « Reprendre la route » joue le même passage.
import type Lenis from 'lenis'

const CW = 11, CH = 16, BORD = 150, RAMPE = '·:-=+*%'
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const doux = (k: number) => k * k * (3 - 2 * k)
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }

export function initBoucle(o: { lenis: Lenis | null; reduced: boolean; libre: () => boolean; avant: () => void }) {
  let cv: HTMLCanvasElement | null = null, g: CanvasRenderingContext2D | null = null, W = 0, H = 0
  let pousse = 0, vise = 0, passe = false, raf = 0, dernier = 0
  const auFond = () => document.documentElement.scrollHeight - innerHeight - scrollY <= 2

  function ouvrir() {
    if (cv) return
    cv = document.createElement('canvas'); cv.className = 'nuit'; cv.setAttribute('aria-hidden', 'true')
    const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); g = cv.getContext('2d')!; g.scale(d, d)
    g.font = '11px "Departure Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'
    document.body.append(cv)
  }
  const fermer = () => { cv?.remove(); cv = g = null }

  /** l'ouverture : tout est nuit au-delà du rayon ; au bord, des caractères que le feu éclaire encore */
  function trace(x: number, y: number, r: number) {
    if (!g) return
    g.clearRect(0, 0, W, H)
    for (let j = 0; j * CH < H; j++) {
      let plein = -1
      for (let i = 0; i <= Math.ceil(W / CW); i++) {
        const px = i * CW, py = j * CH, k = i * CW >= W ? 0 : (Math.hypot(px + CW / 2 - x, py + CH / 2 - y) + (hash(i, j) - 0.5) * 90 - r) / BORD
        if (k >= 1) { if (plein < 0) plein = px; continue }
        if (plein >= 0) { g.fillStyle = '#0b0a1a'; g.fillRect(plein, py, px - plein, CH); plein = -1 }
        if (k <= 0) continue
        g.fillStyle = `rgba(11, 10, 26, ${k})`; g.fillRect(px, py, CW, CH)
        const c = 1 - k; g.fillStyle = `rgba(255, ${Math.round(150 + 70 * c)}, ${Math.round(80 + 70 * c)}, ${(0.75 * Math.sin(Math.PI * k)).toFixed(3)})`
        g.fillText(RAMPE[Math.min(RAMPE.length - 1, Math.floor(c * RAMPE.length))], px + CW / 2, py + CH / 2)
      }
    }
  }
  const loin = (x: number, y: number) => Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 50
  /** le feu de la fin, là où il est à l'écran ; celui du départ */
  const feuFin = () => { const b = document.querySelector('#contact .cf')?.getBoundingClientRect(); return b?.width ? [b.left + b.width * 0.5, clamp(b.top + b.height * 0.66, H * 0.2, H * 0.8)] : [W / 2, H / 2] }
  const feuDepart = () => [W * (W < 760 ? 0.14 : 0.5), H * 0.7]
  const anime = (ms: number, f: (k: number) => void) => new Promise<void>((ok) => { const t0 = performance.now(), pas = () => { const k = clamp((performance.now() - t0) / ms); f(k); k < 1 ? requestAnimationFrame(pas) : ok() }; pas() })
  const attend = (ms: number) => new Promise((ok) => setTimeout(ok, ms))
  const rayon = (p: number, R: number) => R * (1 - 0.62 * p)

  /** debout ou assis, nuit, distance restante de la caméra (src/journey.ts) */
  const pret = (d = '0 1 0') => { const [l, n, e = 0] = d.split(' ').map(Number); return l < 0.05 && n > 0.9 && e < 0.12 }

  async function repartir() {
    if (passe) return
    passe = true; cancelAnimationFrame(raf); raf = 0; o.avant()
    if (o.reduced) { scrollTo(0, 0); passe = false; return }
    ouvrir(); o.lenis?.stop()
    const [x, y] = feuFin(), r0 = rayon(pousse, loin(x, y))
    await anime(650, (k) => trace(x, y, r0 + (-BORD - 60 - r0) * doux(k)))
    if (o.lenis) o.lenis.scrollTo(0, { immediate: true, force: true }); else scrollTo(0, 0)
    // on ne rouvre que sur la bonne image : lui, assis, dans la nuit
    const t0 = performance.now(), gl = document.getElementById('gl')
    for (let i = 0; i < 3; i++) { await attend(100); dispatchEvent(new Event('voyage:depart')) }
    while (performance.now() - t0 < 4000 && !pret(gl?.dataset.depart)) await attend(50)
    const [a, b] = feuDepart(), R = loin(a, b)
    await anime(1300, (k) => trace(a, b, -BORD + (R + BORD) * k * k * (2 - k)))
    fermer(); pousse = vise = 0
    // l'élan du pavé tactile est fini avant de rendre la main
    while (performance.now() - dernier < 140 && performance.now() - t0 < 5000) await attend(50)
    o.lenis?.start(); passe = false
  }

  if (!o.reduced) {
    let depuis = 0, arme = false, tactile = -1, avant = 0, acquis = false
    const suit = () => {
      raf = 0; if (passe) return
      const t = performance.now(), brut = avant ? t - avant : 16, dt = Math.min(0.1, brut / 1000); avant = t
      if (vise >= 1) acquis = true // allé au bout du geste : le passage se fait, même sur un appareil lent
      if (acquis) vise = 1; else if (tactile < 0 && t - dernier > Math.max(260, brut * 3)) vise = Math.max(0, vise - 1.8 * dt)
      pousse += (vise - pousse) * (1 - Math.exp(-10 * dt))
      if (acquis && pousse >= 0.95) { acquis = false; avant = 0; void repartir(); return }
      if (vise <= 0 && pousse < 0.004) { pousse = avant = 0; fermer(); return }
      ouvrir(); const [x, y] = feuFin(); trace(x, y, rayon(pousse, loin(x, y)))
      raf = requestAnimationFrame(suit)
    }
    const ajoute = (d: number) => { vise = clamp(vise + d); if (vise >= 1) acquis = true; if (!raf && vise > 0) raf = requestAnimationFrame(suit) }
    addEventListener('wheel', (e) => {
      const t = performance.now(), pause = t - dernier; dernier = t
      if (passe || e.ctrlKey || !o.libre()) return
      if (!auFond()) { depuis = 0; arme = false; if (vise) vise = 0; return }
      if (!depuis) depuis = t
      // l'élan qui amène au bas de la page ne compte pas : il faut un nouveau geste, ou insister
      if (!arme) arme = t - depuis > 60 && (pause > 160 || t - depuis > 900)
      const d = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1)
      if (arme) ajoute(clamp(d, -140, 140) / 640)
    }, { passive: true })
    addEventListener('touchstart', (e) => { tactile = !passe && e.touches.length === 1 && o.libre() && auFond() ? e.touches[0].clientY : -1 }, { passive: true })
    addEventListener('touchmove', (e) => { if (tactile < 0 || passe) return; dernier = performance.now(); if (!auFond()) { vise = 0; return } vise = clamp((tactile - e.touches[0].clientY - 24) / (innerHeight * 0.36)); ajoute(0) }, { passive: true })
    for (const n of ['touchend', 'touchcancel'] as const) addEventListener(n, () => { tactile = -1; dernier = performance.now() - 300 }, { passive: true })
    addEventListener('keydown', (e) => { if (passe || !o.libre() || !auFond() || (e.target as HTMLElement).closest?.('a, button, input')) return; if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.repeat) { dernier = performance.now() + 500; ajoute(0.36) } })
    addEventListener('resize', () => { if (!passe) { vise = pousse = 0; acquis = false; fermer() } })
  }
  return repartir
}
