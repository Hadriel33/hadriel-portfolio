// Les données du graphique à manipuler, un par projet (page projet, src/ia.ts). Rien n'est recopié à la main : les séries viennent de dossiers.ts, les
// chiffres isolés y figurent aussi (méthode dans docs/SOURCES.md, « Section IA »). Une seule série est un calcul, et
// elle le dit : la dépense maximale de Village Vivant, déduite de ses deux plafonds.
import { DOSSIERS, type Chart } from './dossiers'

/** l : étiquette sous la barre ; full : son nom entier ; v : la valeur ; shown : la valeur écrite ; d : le fait derrière */
export type Bar = { l: string; full: string; v: number; shown: string; d: string }
export type Line = { label: string; min: number; max: number; step: number; def: number; show: (v: number) => string; ok: (b: Bar, i: number, v: number) => boolean; read: (v: number, bars: Bar[]) => string }
export type View = {
  id: string; tab?: string; title: string; sub: string
  kind: 'bars' | 'waffle'; max: number; ticks: number[]; tick: (v: number) => string
  bars: Bar[]; every?: number // une étiquette sur `every`
  sel: number; line?: Line; at?: (v: number) => Bar[] // `at` : les barres recalculées selon le réglage
  src: string; note?: string
}
export type System = { id: string; name: string; views: View[] }

const find = <T extends Chart['type']>(p: string, type: T, has: string) => {
  for (const t of DOSSIERS[p].tabs) for (const c of t.charts) if (c.type === type && c.title.includes(has)) return c as Extract<Chart, { type: T }>
  throw new Error(`série introuvable : ${p}, ${has}`)
}
const pct = (v: number) => `${v} %`
const PCT = { max: 100, ticks: [0, 50, 100], tick: pct }

const echo = find('echo', 'line', 'Réussite')
const echoBars: Bar[] = echo.points.map((p) => ({ l: p.x, full: `Écho ${p.x}`, v: p.y, shown: pct(p.y), d: `${Math.round(p.y * 0.3)} cas réussis sur 30.${p.x === 'v12' ? ' Une régression, attrapée avant la mise en ligne.' : ''}` }))

const brave = find('snipe', 'line', 'Brave')
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const braveBars: Bar[] = brave.points.map((p, i, all) => {
  const [, m, d] = p.x.split('-').map(Number)
  const [a, b] = p.label!.split(' / ')
  return { l: i === 0 || all[i - 1].x.slice(5, 7) !== p.x.slice(5, 7) ? MOIS[m - 1] : '', full: `${d === 1 ? '1er' : d} ${MOIS[m - 1]} 2026`, v: p.y, shown: pct(p.y), d: `Le site sort dans ${a} recherche${+a > 1 ? 's' : ''} sur ${b}.` }
})

/** Les séries déjà montrées ici : retirées des volets du tableau de bord (pas de redite dans la page). */
export const HIDDEN = [echo.title, brave.title]

export const REPORT: System[] = [
  {
    id: 'echo', name: 'Écho',
    views: [{
      id: 'examen', title: 'La note de chaque version', sub: 'Une barre par version. Monte la note exigée : laquelle passe encore ?',
      kind: 'bars', ...PCT, bars: echoBars, sel: echoBars.length - 1, src: echo.src, note: 'Le seuil est là pour explorer les résultats.',
      line: {
        label: 'Note exigée', min: 70, max: 100, step: 1, def: 90, show: pct, ok: (b, _i, v) => b.v >= v,
        read: (v, bars) => {
          const out = bars.filter((b) => b.v < v)
          const n = bars.length - out.length
          return out.length === 0 ? `À ${v} %, les ${bars.length} versions passent.` : n === 0 ? `À ${v} %, aucune version ne passe.` : `À ${v} %, ${n} version${n > 1 ? 's' : ''} sur ${bars.length} pass${n > 1 ? 'ent' : 'e'}${out.length === 1 ? `, la ${out[0].l} reste à quai` : ''}.`
        },
      },
    }],
  },
  {
    id: 'snipe', name: 'Padel Snipe',
    views: [{
      id: 'geo', title: 'Présent dans 16 recherches sur 18', sub: 'Chaque semaine, je pose les mêmes questions à Brave, un moteur que des IA consultent. Une barre par semaine.',
      kind: 'bars', ...PCT, bars: braveBars, sel: braveBars.length - 1, src: brave.src, note: 'Douze questions suivies jusqu’à fin juillet, dix-huit ensuite.',
    }],
  },
]
