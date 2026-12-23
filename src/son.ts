// Le son du monde, fabriqué sur place (aucun fichier) : le feu qui craque, l'eau et le vent, les pas sur les dalles, une
// note quand il ramasse une pièce. Coupé au départ : rien ne joue tant qu'on ne l'a pas demandé.
export type Etat = { marche: number; feu: number; pieces: number; salle: number }

export function initSon(btn: HTMLButtonElement, lire: () => Etat) {
  let ctx: AudioContext | null = null, out: GainNode, feu: GainNode, eau: GainNode, bruit: AudioBuffer
  let on = false, tick = 0, pas = 0, pied = 0, pieces = 0, last = 0
  const NOTES = [392, 440, 523.25, 587.33, 783.99] // une par pièce, dans l'ordre de la route
  const start = () => {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination)
    bruit = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const d = bruit.getChannelData(0); let b = 0
    for (let i = 0; i < d.length; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5 }
    const nappe = (f: number, q: number) => { const s = ctx!.createBufferSource(), l = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = bruit; s.loop = true; s.loopEnd = 4; l.type = 'lowpass'; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(out); s.start(0, Math.random() * 3); return g }
    feu = nappe(420, 0.6); eau = nappe(900, 0.3)
  }
  /** un grain de bruit, court : une braise qui éclate, un talon sur la pierre */
  const grain = (f: number, q: number, v: number, t: number) => {
    const s = ctx!.createBufferSource(), l = ctx!.createBiquadFilter(), g = ctx!.createGain(), n = ctx!.currentTime
    s.buffer = bruit; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0001, n + t)
    s.connect(l).connect(g).connect(out); s.start(n, Math.random() * 3, t + 0.02)
  }
  const cloche = (f: number) => [1, 2.01, 3.02].forEach((m, i) => { const o = ctx!.createOscillator(), g = ctx!.createGain(), n = ctx!.currentTime; o.frequency.value = f * m; g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(0.09 / (i + 1) ** 1.6, n + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, n + 2.6 / (i + 1)); o.connect(g).connect(out); o.start(n); o.stop(n + 2.7) })
  const boucle = () => {
    const e = lire(), n = performance.now(), dt = Math.min(0.2, (n - last) / 1000); last = n
    const t = ctx!.currentTime
    feu.gain.setTargetAtTime(e.feu * 0.32, t, 0.4); eau.gain.setTargetAtTime(0.09 * (1 - e.salle * 0.8), t, 0.6)
    if (Math.random() < e.feu * 0.42) grain(1400 + Math.random() * 3200, 3, 0.5 * e.feu * Math.random(), 0.03 + Math.random() * 0.05)
    pas += dt * e.marche; if (pas > 0.52) { pas = 0; pied ^= 1; grain(pied ? 210 : 180, 1.2, 0.85, 0.11) }
    if (e.pieces > pieces) cloche(NOTES[Math.min(4, e.pieces - 1)])
    pieces = e.pieces
  }
  const set = (v: boolean) => {
    on = v; btn.setAttribute('aria-pressed', String(v))
    if (v && !ctx) start()
    if (!ctx) return
    if (v) { ctx.resume(); last = performance.now(); pieces = lire().pieces; clearInterval(tick); tick = window.setInterval(boucle, 50) } else clearInterval(tick)
    out.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.15)
    if (!v) setTimeout(() => { if (!on) ctx?.suspend() }, 700)
  }
  btn.hidden = false
  btn.addEventListener('click', () => set(!on))
  let avant = false
  const taire = (b: boolean) => { if (b && on) { avant = true; set(false) } else if (!b && avant) { avant = false; set(true) } }
  document.addEventListener('visibilitychange', () => taire(document.hidden))
  return { taire }
}
