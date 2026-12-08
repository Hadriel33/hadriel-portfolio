// Curseur en glyphes (règle DA « le glyphe » : le HUD parle la langue du monde).
// Sur le monde, la croix s'aimante à la grille des cellules ASCII et affiche sa case (colonne, rangée),
// comme le curseur d'un jeu en glyphes. Ailleurs, une étiquette dit ce que fait un clic.
// Seulement avec une souris (pointer: fine) : au doigt, rien ne change.

export function initCursor(cellOf: () => { w: number; h: number }) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const el = document.createElement('div')
  el.className = 'cur'
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = '<i class="h"></i><i class="v"></i><span class="lbl"></span>'
  document.body.append(el)
  document.documentElement.classList.add('has-cur')
  const lbl = el.querySelector<HTMLElement>('.lbl')!

  let x = -100, y = -100, lx = -100, ly = -100, label = '', drag = false, shown = false
  const set = (t: string) => { if (t !== label) { label = t; lbl.textContent = t; el.classList.toggle('has-lbl', !!t) } }

  addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY
    if (!shown) { shown = true; lx = x; ly = y; el.classList.add('on') }
    const t = e.target as HTMLElement
    const zero = t.closest('.zero'), link = t.closest('a, button'), gl = t.closest('#gl'), cons = t.closest('.console')
    el.classList.toggle('snap', !!gl && !zero)
    el.classList.toggle('big', !!zero || !!link)
    if (zero) set(drag ? 'lancer' : 'attraper')
    else if (link) set((link as HTMLAnchorElement).target === '_blank' || /^https?:/.test((link as HTMLAnchorElement).getAttribute('href') || '') ? 'ouvrir ↗' : 'aller')
    else if (cons) set('agent : rejeu')
    else if (gl) {
      const c = cellOf()
      set(`c${String(Math.floor(x / c.w)).padStart(3, '0')} r${String(Math.floor(y / c.h)).padStart(3, '0')}`)
    } else set('')
  }, { passive: true })
  addEventListener('pointerdown', (e) => { drag = !!(e.target as HTMLElement).closest('.zero'); el.classList.add('down'); if (drag) set('lancer') })
  addEventListener('pointerup', () => { drag = false; el.classList.remove('down') })
  document.addEventListener('pointerleave', () => { el.classList.remove('on'); shown = false })

  function tick() {
    requestAnimationFrame(tick)
    let tx = x, ty = y
    if (el.classList.contains('snap')) {
      // aimantation au centre de la cellule ASCII sous le pointeur
      const c = cellOf()
      tx = (Math.floor(x / c.w) + 0.5) * c.w
      ty = (Math.floor(y / c.h) + 0.5) * c.h
    }
    // l'étiquette suit avec un léger retard (lecture plus calme), la croix est exacte
    lx += (tx - lx) * 0.35
    ly += (ty - ly) * 0.35
    el.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`
    lbl.style.transform = `translate(${(lx - tx + 14).toFixed(1)}px, ${(ly - ty + 12).toFixed(1)}px)`
  }
  tick()
}
