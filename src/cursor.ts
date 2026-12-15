// Curseur fin (règle DA : interface en traits de 1 px). Une croix exacte. Une étiquette seulement quand le clic fait
// quelque chose qu'on ne devine pas : « entrer » sur la carte du centre, « agrandir » sur une image de la galerie.
// Sur un bouton ou un lien ordinaire, pas d'étiquette : la croix se réduit à un point pour laisser voir le bouton
// (sa flèche, son survol). Ce qui est sous le pointeur est relu quand la page défile, quand une page s'ouvre ou se
// ferme, quand les cartes glissent : l'étiquette ne reste jamais d'une chose sur une autre.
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
  let x = -100, y = -100, lx = -100, ly = -100, label = '', shown = false, state = '', stale = true, lastCheck = 0
  const set = (t: string) => { if (t !== label) { label = t; lbl.textContent = t; el.classList.toggle('has-lbl', !!t) } }
  const mode = (m: string) => { if (m !== state) { state = m; el.classList.toggle('dot', m === 'dot') } }
  /** ce que fait un clic à cet endroit */
  function read(t: Element | null) {
    // pendant l'entrée dans une carte (ou la sortie), la toile de transition couvre tout : rien à annoncer
    if (!t || document.querySelector('.dive-ov.on')) { set(''); mode(''); return }
    const card = t.closest('.card'), gi = t.closest('.gi')
    if (card && card.classList.contains('center')) { set('entrer'); mode(''); return }
    if (gi) { set('agrandir'); mode(''); return }
    set('')
    mode(t.closest('a, button, [role=tab], .zero') ? 'dot' : '')
  }
  const probe = () => { stale = false; lastCheck = performance.now(); if (shown) read(document.elementFromPoint(x, y)) }
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    x = e.clientX; y = e.clientY
    if (!shown) { shown = true; lx = x; ly = y; el.classList.add('on') }
    read(e.target as Element)
    lastCheck = performance.now()
  }, { passive: true })
  // la page (ou une page projet, une galerie) défile sous un pointeur immobile : on relit ce qu'il y a dessous
  addEventListener('scroll', () => { stale = true }, { passive: true, capture: true })
  addEventListener('wheel', () => { stale = true }, { passive: true })
  addEventListener('act', () => { stale = true })
  addEventListener('popstate', () => { stale = true })
  addEventListener('pointerdown', () => { el.classList.add('down'); stale = true })
  addEventListener('pointerup', () => { el.classList.remove('down'); stale = true })
  addEventListener('keyup', () => { stale = true })
  document.addEventListener('pointerleave', () => { el.classList.remove('on'); shown = false })
  function tick(now: number) {
    requestAnimationFrame(tick)
    // relecture au besoin, et de toute façon cinq fois par seconde (une carte glisse, une page s'ouvre en fondu)
    if (stale || now - lastCheck > 200) probe()
    lx += (x - lx) * 0.3
    ly += (y - ly) * 0.3
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
    lbl.style.transform = `translate(${(lx - x + 14).toFixed(1)}px, ${(ly - y + 12).toFixed(1)}px)`
  }
  requestAnimationFrame(tick)
}
