// Section #ia : « L'IA avance, je garde la main ». Huit situations tirées de mes projets ; le visiteur tranche, puis
// découvre ma réponse et sa raison. Ce n'est ni un tableau de bord ni une redite des projets : c'est ma façon de décider.
// Derrière la situation, un champ de glyphes raconte la réponse : le serpent file seul, il avance à deux, ou il bute sur
// la grille (la même que celle de la porte). Un recruteur pressé ouvre les huit réponses d'un clic.
// Règles et sources : docs/SOURCES.md, « Ce que je confie à l'IA ».
import { esc } from './charts'
import { champ } from './champ'
import './partage.css'

type Who = 'seule' | 'avec' | 'jamais'
export const CASES: { t: string; a: Who; why: string; p: string; id: string }[] = [
  { t: 'Envoyer une relance à un client', a: 'avec', why: 'Elle écrit l’e-mail. Un commercial le relit, le corrige ou le jette. Rien ne part sans lui.', p: 'Écho', id: 'echo' },
  { t: 'Choisir les annonces qui vont t’intéresser', a: 'seule', why: 'Si elle se trompe, on rate une annonce. Le risque est petit, et un tri simple prend le relais en cas de panne.', p: 'Post-it campus', id: 'campus' },
  { t: 'Accorder une remise à un client qui insiste', a: 'jamais', why: 'Le refus est écrit dans le code. La demande n’arrive même pas jusqu’à l’IA.', p: 'Écho', id: 'echo' },
  { t: 'Corriger un bug en production', a: 'avec', why: 'Elle écrit d’abord un test qui échoue, puis la correction. Si le test ne passe pas, rien n’est mis en ligne.', p: 'Padel Snipe', id: 'snipe' },
  { t: 'Supprimer une annonce suspecte', a: 'jamais', why: 'Elle la masque et dit pourquoi. C’est une personne qui décide de la supprimer.', p: 'Post-it campus', id: 'campus' },
  { t: 'Faire parler un villageois', a: 'seule', why: 'C’est un jeu : elle peut improviser. Je fixe seulement ce qu’elle a le droit de dépenser par jour.', p: 'Village Vivant', id: 'village' },
  { t: 'Dire à un joueur pourquoi sa réservation a échoué', a: 'jamais', why: 'Une IA trouve toujours une explication. On n’affiche une cause que si on en a la preuve.', p: 'Padel Snipe', id: 'snipe' },
  { t: 'Préparer la synthèse du lundi', a: 'seule', why: 'Elle lit les chiffres et rédige. Le dirigeant lit, puis décide.', p: 'Nexta', id: 'nexta' },
]
const LAB: Record<Who, string> = { seule: 'Elle, seule', avec: 'Avec un humain', jamais: 'Jamais' }
const SAY: Record<Who, string> = { seule: 'je la laisse faire', avec: 'je veux un humain derrière elle', jamais: 'je dis jamais' }
const COL: Record<Who, [string, string]> = { seule: ['#48a868', '#c8ffb8'], avec: ['#a3b434', '#f4ff9a'], jamais: ['#b03a90', '#ffb0ee'] }

const MOTIF = /* glsl */ `
// un serpent : l'onde reste en place et le corps y glisse, les écailles en losanges, la tête en amande, un œil
vec2 snake(vec2 p, float head, float y0, float ph, float L, float w) {
  float s = head - p.x, t = clamp(s / L, 0.0, 1.0), y = y0 + 0.105 * sin(p.x * 6.2 + ph) * smoothstep(0.0, 0.16, s);
  float wid = w * (0.72 + 0.28 * smoothstep(0.02, 0.16, s)) * (1.0 - 0.82 * smoothstep(0.55, 1.0, t)), d = abs(p.y - y) / (1.0 + 0.35 * abs(cos(p.x * 6.2 + ph)));
  float on = step(0.0, s) * step(s, L) * (1.0 - smoothstep(wid * 0.82, wid, d)), sc = step(0.62, fract(p.x * 13.0 + (p.y - y) * 9.0)) * step(0.62, fract(p.x * 13.0 - (p.y - y) * 9.0));
  vec2 h = p - vec2(head + 0.035, y0 + 0.105 * sin(head * 6.2 + ph) * 0.0); float hd = 1.0 - smoothstep(0.9, 1.05, length(h / vec2(0.085, 0.056 * (1.0 - 0.35 * smoothstep(-0.02, 0.08, h.x)))));
  float eye = 1.0 - smoothstep(0.009, 0.014, length(h - vec2(0.018, 0.018))), body = on * (0.55 + 0.3 * (1.0 - d / max(wid, 0.001)));
  return vec2(max(body, hd * 0.8) * (1.0 - eye), max(on * sc * 0.8, hd * 0.42) * (1.0 - eye));
}
vec2 motif(vec2 p, float a) {
  float bg = 0.16 * smoothstep(0.35, 0.8, vn(vec2(p.x * 4.0 - uT * 0.1, p.y * 20.0))); // l'eau, calme
  float x0 = -0.06 * a, wall = 0.34 * a, ph = -uT * 1.1;
  float hf = x0 + mod(uT * 0.2 + 0.55, 0.62 * a + 1.3), hw = 0.27 * a + 0.03 * sin(uT * 0.8), hj = wall - 0.15 - 0.03 * abs(sin(uT * 1.6)), hq = 0.24 * a + 0.02 * sin(uT * 0.5);
  float head = mix(mix(mix(hq, hf, uSeule), hw, uAvec), hj, uJamais);
  vec2 m = snake(p, head, 0.1 * uAvec, ph, 1.12, 0.062);
  // avec un humain : une lanterne avance à côté d'elle
  vec2 q = p - vec2(hw - 0.02, -0.2 + 0.012 * sin(uT * 2.0)); float box1 = max(abs(q.x) - 0.045, abs(q.y) - 0.062), halo = exp(-dot(q, q) * 26.0);
  float lamp = step(box1, 0.0) * uAvec; m = max(m, vec2(max(lamp * 0.7, halo * 0.34 * uAvec), max(lamp * step(max(abs(q.x) - 0.024, abs(q.y) - 0.04), 0.0), 0.0)));
  m.x = max(m.x, (ring(length(q - vec2(0.0, 0.085)) - 0.026, 0.012)) * uAvec * 0.7);
  // jamais : la grille, la même qu'à la porte
  float in1 = step(wall - 0.02, p.x), bars = in1 * ring(fract((p.x - wall) * 8.5 + 0.5) - 0.5, 0.17), rails = in1 * max(ring(p.y - 0.33, 0.017), max(ring(p.y - 0.02, 0.017), ring(p.y + 0.3, 0.017)));
  m.x = max(m.x, max(bars, rails) * 0.8 * uJamais);
  return vec2(max(bg, m.x), m.y);
}`

export function initPartage(sec: HTMLElement, { typo }: { typo: (n: Node) => void }) {
  const root = sec.querySelector<HTMLElement>('#partage')!
  root.innerHTML = `
    <div class="pt-card">
      <p class="pt-n"></p><h3 class="pt-t"></h3>
      <div class="pt-q" role="group" aria-label="Ta réponse">${(Object.keys(LAB) as Who[]).map((k) => `<button type="button" data-a="${k}"><i aria-hidden="true"></i>${LAB[k]}</button>`).join('')}</div>
      <div class="pt-a" aria-live="polite"><p class="pt-v"></p><p class="pt-w"></p><p class="pt-go"><button type="button" class="pt-next"></button><a class="pt-p"></a></p></div>
    </div>
    <div class="pt-board">${(Object.keys(LAB) as Who[]).map((k) => `<section class="pt-l l-${k}"><h4>${LAB[k]}</h4><ul>${CASES.map((c, i) => (c.a === k ? `<li data-i="${i}"><button type="button">${esc(c.t)}</button></li>` : '')).join('')}</ul></section>`).join('')}</div>
    <div class="pt-end"><p>Ma règle : plus l’erreur coûte cher, plus un humain reste près.</p><button type="button" class="pt-all">Voir mes huit réponses</button></div>`
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!
  const card = $('.pt-card'), field = champ(card, MOTIF, ['uSeule', 'uAvec', 'uJamais'], { bg: '#100e26', ink: '#5a5498', hi: '#a9a3e0' })
  const seen = new Set<number>()
  let i = 0
  const text = (s: string, v: string) => { const e = $(s); e.textContent = v; typo(e) }
  const board = () => {
    root.querySelectorAll<HTMLElement>('.pt-l li').forEach((li) => { const k = +li.dataset.i!, on = seen.has(k); li.classList.toggle('on', on); li.classList.toggle('now', on && k === i); const b = li.querySelector('button')!; b.tabIndex = on ? 0 : -1; b.toggleAttribute('disabled', !on) })
    $('.pt-all').hidden = seen.size === CASES.length
  }
  const ask = (n: number) => {
    i = n; const c = CASES[i]
    card.dataset.a = ''
    text('.pt-n', `Situation ${i + 1} sur ${CASES.length}`); text('.pt-t', c.t)
    root.querySelectorAll<HTMLButtonElement>('.pt-q button').forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.classList.remove('mine') })
    field.to({ uSeule: 0, uAvec: 0, uJamais: 0 }, '#5a5498', '#a9a3e0'); board()
  }
  const answer = (a: Who | null) => {
    const c = CASES[i]; seen.add(i)
    card.dataset.a = c.a
    root.querySelectorAll<HTMLButtonElement>('.pt-q button').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.a === a)); b.classList.toggle('mine', b.dataset.a === c.a) })
    text('.pt-v', a === c.a ? 'On est d’accord.' : `Moi, ${SAY[c.a]}.`); text('.pt-w', c.why)
    const nx = CASES.findIndex((_, k) => !seen.has(k)), b = $<HTMLButtonElement>('.pt-next')
    b.hidden = nx < 0; b.textContent = 'Situation suivante'; b.dataset.n = String(nx)
    const l = $<HTMLAnchorElement>('.pt-p'); l.href = '#projet/' + c.id; l.textContent = 'Le projet : ' + c.p
    field.to({ uSeule: +(c.a === 'seule'), uAvec: +(c.a === 'avec'), uJamais: +(c.a === 'jamais') }, ...COL[c.a]); board()
  }
  $('.pt-q').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) answer(b.dataset.a as Who) })
  $('.pt-next').addEventListener('click', () => { ask(+$('.pt-next').dataset.n!); $('.pt-q button').focus({ preventScroll: true }) })
  $('.pt-board').addEventListener('click', (e) => { const li = (e.target as HTMLElement).closest('li'); if (li && seen.has(+li.dataset.i!)) { ask(+li.dataset.i!); answer(null) } })
  $('.pt-all').addEventListener('click', () => { CASES.forEach((_, k) => seen.add(k)); if (!card.dataset.a) answer(null); else { const b = $('.pt-next'); b.hidden = true; board() } })
  typo(root); ask(0)
}
