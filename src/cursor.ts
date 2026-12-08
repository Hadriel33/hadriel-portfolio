// Curseur fin (règle DA : interface en traits de 1 px). Une croix exacte, et une étiquette qui dit ce que fait
// un clic : « entrer » sur la carte du centre, « au centre » sur une carte de côté, « attraper » sur Zéro.
// Seulement avec une souris (pointer: fine) : au doigt, rien ne change.
export function initCursor() {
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
    const zero = t.closest('.zero'), card = t.closest('.card'), link = t.closest('a, button'), cons = t.closest('.console'), gi = t.closest('.gi')
    el.classList.toggle('big', !!zero || !!link)
    if (zero) set(drag ? 'lancer' : 'attraper')
    else if (card) set(card.classList.contains('center') ? 'entrer' : 'au centre')
    else if (gi) set('plein écran')
    else if (link) set((link as HTMLAnchorElement).target === '_blank' ? 'ouvrir ↗' : link.tagName === 'BUTTON' ? 'cliquer' : 'aller')
    else if (cons) set('agent : rejeu')
    else set('')
  }, { passive: true })
  addEventListener('pointerdown', (e) => { drag = !!(e.target as HTMLElement).closest('.zero'); el.classList.add('down'); if (drag) set('lancer') })
  addEventListener('pointerup', () => { drag = false; el.classList.remove('down') })
  document.addEventListener('pointerleave', () => { el.classList.remove('on'); shown = false })
  function tick() {
    requestAnimationFrame(tick)
    lx += (x - lx) * 0.3
    ly += (y - ly) * 0.3
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
    lbl.style.transform = `translate(${(lx - x + 14).toFixed(1)}px, ${(ly - y + 12).toFixed(1)}px)`
  }
  tick()
}
