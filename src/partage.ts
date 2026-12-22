// Section #ia : ce que je confie à l'IA. Une seule image et trois colonnes, qui se lisent sans rien cliquer : le serpent
// nage librement, puis à côté d'une lanterne, puis il bute sur la grille (celle de la porte). Sous chaque lieu, ce que l'IA
// y fait dans mes projets, avec la raison. Avant : un quiz en huit étapes (« pas sûr du jeu interactif », Hadriel, 22 déc.),
// et le serpent du site par-dessus celui de l'image. Ici, il n'y a qu'un serpent.
// Règles et sources : docs/SOURCES.md, « Ce que je confie à l'IA ».
import { esc } from './charts'
import { champ } from './champ'
import './partage.css'

type Lieu = { k: string; h: string; x: number; l: { t: string; why: string; p: string; id: string }[] }
export const LIEUX: Lieu[] = [
  { k: 'seule', h: 'Elle le fait seule', x: -0.3, l: [
    { t: 'Trier les annonces', why: 'Si elle se trompe, on rate une annonce. Un tri simple prend le relais en cas de panne.', p: 'Post-it campus', id: 'campus' },
    { t: 'Faire parler un villageois', why: 'C’est un jeu, elle peut improviser. Je fixe ce qu’elle a le droit de dépenser par jour.', p: 'Village Vivant', id: 'village' },
    { t: 'Écrire la synthèse du lundi', why: 'Elle lit les chiffres et rédige. Le dirigeant lit et décide.', p: 'Nexta', id: 'nexta' },
  ] },
  { k: 'avec', h: 'Elle prépare, quelqu’un valide', x: 0.06, l: [
    { t: 'Relancer un client', why: 'Elle écrit l’e-mail. Un commercial le relit, le corrige ou le jette.', p: 'Écho', id: 'echo' },
    { t: 'Corriger un bug en ligne', why: 'Elle écrit d’abord un test qui échoue, puis la correction. Si le test ne passe pas, rien ne sort.', p: 'Padel Snipe', id: 'snipe' },
  ] },
  { k: 'jamais', h: 'Elle n’y touche pas', x: 0.62, l: [
    { t: 'Accorder une remise', why: 'Le refus est écrit dans le code. La demande n’arrive pas jusqu’à elle.', p: 'Écho', id: 'echo' },
    { t: 'Supprimer une annonce', why: 'Elle la masque et dit pourquoi. Une personne décide.', p: 'Post-it campus', id: 'campus' },
    { t: 'Expliquer un échec de réservation', why: 'Elle trouverait toujours une explication. On n’affiche une cause que si on en a la preuve.', p: 'Padel Snipe', id: 'snipe' },
  ] },
]

const MOTIF = /* glsl */ `
// un serpent : l'onde reste en place et le corps y glisse, les écailles en losanges, la tête en amande, un œil
vec2 snake(vec2 p, float head, float y0, float ph, float L, float w) {
  float s = head - p.x, t = clamp(s / L, 0.0, 1.0), y = y0 + 0.105 * sin(p.x * 6.2 + ph) * smoothstep(0.0, 0.16, s);
  float wid = w * (0.72 + 0.28 * smoothstep(0.02, 0.16, s)) * (1.0 - 0.82 * smoothstep(0.55, 1.0, t)), d = abs(p.y - y) / (1.0 + 0.35 * abs(cos(p.x * 6.2 + ph)));
  float on = step(0.0, s) * step(s, L) * (1.0 - smoothstep(wid * 0.82, wid, d)), sc = step(0.62, fract(p.x * 13.0 + (p.y - y) * 9.0)) * step(0.62, fract(p.x * 13.0 - (p.y - y) * 9.0));
  vec2 h = p - vec2(head + 0.035, y0); float hd = 1.0 - smoothstep(0.9, 1.05, length(h / vec2(0.085, 0.056 * (1.0 - 0.35 * smoothstep(-0.02, 0.08, h.x)))));
  float eye = 1.0 - smoothstep(0.009, 0.014, length(h - vec2(0.018, 0.018))), body = on * (0.55 + 0.3 * (1.0 - d / max(wid, 0.001)));
  return vec2(max(body, hd * 0.8) * (1.0 - eye), max(on * sc * 0.8, hd * 0.42) * (1.0 - eye));
}
// le serpent fait la traversée, tranquille ; quand on lit une colonne, il va à cet endroit (uMain, uX)
vec2 motif(vec2 p, float a) {
  float h = 0.5 * a, wall = h * 0.69, lx = h * 0.2, T = mod(uT, 30.0);
  // l'eau : de longues risées, plus serrées vers le bas
  float bg = 0.2 * smoothstep(0.42, 0.85, vn(vec2(p.x * 2.6 - uT * 0.09, p.y * 17.0))) * smoothstep(0.5, -0.3, p.y);
  float x = mix(-1.25, -0.3, smoothstep(0.0, 8.0, T)) + 0.36 * smoothstep(9.0, 14.0, T) + 0.5 * smoothstep(17.0, 23.0, T);
  float head = mix(x * h, uX * h, uMain), top = wall - 0.13; head = min(head, top) - 0.022 * abs(sin(uT * 2.2)) * smoothstep(top - 0.12, top, head);
  // au bout de la traversée il plonge, et revient par la gauche
  float dive = (smoothstep(27.0, 28.6, T) + 1.0 - smoothstep(0.0, 0.5, T)) * (1.0 - uMain);
  vec2 m = snake(p, head, 0.04, -uT * 1.05, 1.5, 0.074) * (1.0 - clamp(dive, 0.0, 1.0));
  if (m.x > 0.02) { gTint = mix(vec3(0.4, 0.9, 0.52), vec3(0.88, 1.0, 0.72), m.y); gT = 1.0; }
  // la lanterne, posée sur l'eau, et son reflet
  vec2 q = p - vec2(lx, -0.2 + 0.01 * sin(uT * 1.7)); float b = max(abs(q.x) - 0.05, abs(q.y) - 0.075), hal = exp(-dot(q * vec2(1.0, 1.25), q * vec2(1.0, 1.25)) * 13.0) * (0.92 + 0.08 * sin(uT * 9.0));
  float l = step(b, 0.0), core = step(max(abs(q.x) - 0.026, abs(q.y) - 0.045), 0.0), hook = ring(length(q - vec2(0.0, 0.105)) - 0.03, 0.013), refl = step(abs(q.x + 0.012 * sin(p.y * 60.0 + uT * 3.0)), 0.034) * step(p.y, -0.31) * 0.5;
  float w = max(max(l * 0.62, hook * 0.6), max(hal * 0.46, refl)); if (w > m.x) { m = vec2(w, core); gTint = mix(vec3(0.95, 0.56, 0.2), vec3(1.0, 0.9, 0.62), max(core, hal * 0.5)); gT = 1.0; }
  // la grille, celle de la porte
  float in1 = step(wall, p.x), bars = in1 * ring(fract((p.x - wall) * 6.4 + 0.5) - 0.5, 0.15), rails = in1 * max(ring(p.y - 0.36, 0.022), max(ring(p.y - 0.04, 0.022), ring(p.y + 0.3, 0.022))), g = max(bars, rails) * 0.8;
  if (g > m.x) { m = vec2(g, g * 0.5); gTint = vec3(0.62, 0.68, 0.86); gT = 1.0; }
  return vec2(max(bg, m.x), m.y);
}`

export function initPartage(sec: HTMLElement, { typo }: { typo: (n: Node) => void }) {
  const root = sec.querySelector<HTMLElement>('#partage')!
  root.innerHTML = `<div class="pt-im"></div>
    <div class="pt-c">${LIEUX.map((c) => `<section class="pt-l l-${c.k}"><h3>${esc(c.h)}</h3><dl>${c.l.map((x) => `<div><dt>${esc(x.t)}</dt><dd>${esc(x.why)} <a href="#projet/${x.id}">${esc(x.p)}</a></dd></div>`).join('')}</dl></section>`).join('')}</div>`
  typo(root)
  const f = champ(root.querySelector<HTMLElement>('.pt-im')!, MOTIF, ['uX', 'uMain'], { bg: '#100e26', ink: '#4a4684', hi: '#8f89c8' })
  root.querySelectorAll<HTMLElement>('.pt-l').forEach((el, i) => {
    const go = () => f.to({ uX: LIEUX[i].x, uMain: 1 })
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') go() }); el.addEventListener('focusin', go)
  })
  const free = () => f.to({ uMain: 0 })
  root.querySelector('.pt-c')!.addEventListener('pointerleave', free); root.addEventListener('focusout', free)
}
