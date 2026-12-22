// Le CV A4 (cv.html), prêt à imprimer. La feuille est dans cvfeuille.ts : la même que dans le site.
import { feuille } from './cvfeuille'
import '@fontsource-variable/anybody/wdth-italic.css'
import '@fontsource/departure-mono/400.css'

document.getElementById('page')!.innerHTML = feuille()
document.getElementById('print')!.addEventListener('click', () => { try { window.print() } catch { /* bloqué dans certains cadres */ } })
