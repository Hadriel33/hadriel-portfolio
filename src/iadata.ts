// Les données du rapport IA (section #ia). Rien n'est recopié à la main : les séries viennent de dossiers.ts, les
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
export type Who = 'ia' | 'outil' | 'humain'
export type System = { id: string; name: string; what: string; accent: string; views: View[]; facts: [string, string][]; steps: [Who, string, string][] }

const find = <T extends Chart['type']>(p: string, type: T, has: string) => {
  for (const t of DOSSIERS[p].tabs) for (const c of t.charts) if (c.type === type && c.title.includes(has)) return c as Extract<Chart, { type: T }>
  throw new Error(`série introuvable : ${p}, ${has}`)
}
const pct = (v: number) => `${v} %`
const PCT = { max: 100, ticks: [0, 50, 100], tick: pct }
const usd = (v: number) => `${v.toFixed(v % 1 ? 2 : 0).replace('.', ',')} $`

const echo = find('echo', 'line', 'Réussite')
const echoBars: Bar[] = echo.points.map((p) => ({ l: p.x, full: `Écho ${p.x}`, v: p.y, shown: pct(p.y), d: `${Math.round(p.y * 0.3)} cas réussis sur 30.${p.x === 'v12' ? ' Une régression, attrapée avant la mise en ligne.' : ''}` }))

const brave = find('snipe', 'line', 'Brave')
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const braveBars: Bar[] = brave.points.map((p, i, all) => {
  const [, m, d] = p.x.split('-').map(Number)
  const [a, b] = p.label!.split(' / ')
  return { l: i === 0 || all[i - 1].x.slice(5, 7) !== p.x.slice(5, 7) ? MOIS[m - 1] : '', full: `${d === 1 ? '1er' : d} ${MOIS[m - 1]} 2026`, v: p.y, shown: pct(p.y), d: `Le site sort dans ${a} recherche${+a > 1 ? 's' : ''} sur ${b}.` }
})

const fromBars = (title: string, word: [string, string], short: string[]): Bar[] => find('nexta', 'bars', title).items.map((x, i) => ({ l: short[i], full: x.label, v: x.v, shown: String(x.v), d: `${x.v} ${x.v > 1 ? word[1] : word[0]} sur ${find('nexta', 'bars', title).items.reduce((s, y) => s + y.v, 0)}.` }))
const NX = { kind: 'bars' as const, max: 12, ticks: [0, 6, 12], tick: String, sel: 0 }

const HOURS = 12
const spend = (cap: number): Bar[] => Array.from({ length: HOURS }, (_, i) => {
  const h = i + 1, v = Math.min(h * 0.5, cap)
  return { l: `${h} h`, full: `Après ${h} h de jeu`, v, shown: usd(v), d: h * 0.5 > cap ? 'Le plafond du jour a arrêté la dépense.' : 'Au plus, à 0,50 $ par heure.' }
})
const tri = find('campus', 'pair', 'Pour moi')

export const REPORT: System[] = [
  {
    id: 'echo', name: 'Écho', what: 'Agent de fidélisation, pour Biped', accent: '#59c96b',
    views: [{
      id: 'examen', title: 'Chaque version repasse le même examen', sub: 'Part des 30 cas réussis, version par version. Déplace le seuil de mise en ligne.',
      kind: 'bars', ...PCT, bars: echoBars, sel: echoBars.length - 1, src: echo.src, note: 'Le seuil est là pour explorer les résultats.',
      line: {
        label: 'Seuil', min: 70, max: 100, step: 1, def: 90, show: pct, ok: (b, _i, v) => b.v >= v,
        read: (v, bars) => {
          const out = bars.filter((b) => b.v < v)
          const n = bars.length - out.length
          return out.length === 0 ? `À ${v} %, les ${bars.length} versions passent.` : n === 0 ? `À ${v} %, aucune version ne passe.` : `À ${v} %, ${n} version${n > 1 ? 's' : ''} sur ${bars.length} pass${n > 1 ? 'ent' : 'e'}${out.length === 1 ? `, la ${out[0].l} reste à quai` : ''}.`
        },
      },
    }],
    facts: [['0', 'envoi sans validation humaine'], ['0,5 ct', 'coût de l’IA par tâche réussie']],
    steps: [['outil', 'Repérer', 'Un score classe les clients qui risquent de ne pas revenir.'], ['ia', 'Rédiger', 'Écho prépare l’e-mail ou la tâche HubSpot.'], ['humain', 'Valider', 'Un commercial relit, corrige ou refuse. Rien ne part sans lui.'], ['outil', 'Noter', 'Des contrôles écrits en code jugent chaque version.']],
  },
  {
    id: 'nexta', name: 'Nexta', what: 'Audit, plan et routines, livrés au DG', accent: '#ffb347',
    views: [
      { id: 'sources', tab: '27 sources', title: 'D’abord, croiser les sources', sub: 'Les 27 sources de l’audit, par origine', ...NX, bars: fromBars('27 sources', ['source', 'sources'], ['Shopify', 'GA4', 'Meta', 'Brief', 'Google', 'Enquête']), src: find('nexta', 'bars', '27 sources').src, note: 'La caisse Shopify sert de source de vérité, le reste se recoupe avec elle.' },
      { id: 'skills', tab: '12 Skills', title: 'Ensuite, automatiser ce qui revient', sub: 'Les 12 Skills Claude, par machine', ...NX, bars: fromBars('Skills', ['Skill', 'Skills'], ['Data', 'SEO', 'B2B']), src: find('nexta', 'bars', 'Skills').src, note: 'Chaque Skill garde son prompt et la mémoire de la marque.' },
      { id: 'actions', tab: '28 actions', title: 'Et sortir un plan qu’on peut suivre', sub: 'Les 28 actions du plan, sur 90 jours', ...NX, bars: fromBars('Actions', ['action', 'actions'], ['J0 à J30', 'J31 à J60', 'J61 à J90']), src: find('nexta', 'bars', 'Actions').src, note: 'Stopper les fuites, reconstruire sur ce qui marche, puis tester.' },
    ],
    facts: [['20 €', 'par mois pour tout faire tourner'], ['4 min', 'de lecture le lundi, pour le DG']],
    steps: [['humain', 'Lancer', 'Un clic dans le cockpit choisit l’action.'], ['ia', 'Exécuter', 'La routine Claude charge le Skill et la mémoire de la marque.'], ['outil', 'Ranger', 'Le résultat est un fichier versionné.'], ['humain', 'Décider', 'Le DG lit la synthèse du lundi.']],
  },
  {
    id: 'village', name: 'Village Vivant', what: 'Mod Minecraft, villageois écrits par Claude', accent: '#ff8a5c',
    views: [{
      id: 'plafond', title: 'La dépense a un plafond', sub: 'Dépense maximale au fil des heures de jeu. Déplace le plafond du jour.',
      kind: 'bars', max: 6, ticks: [0, 3, 6], tick: usd, bars: spend(3), at: spend, sel: 5, every: 1,
      src: 'Guide d’installation de Village Vivant, partie IA', note: 'Calcul à partir des deux plafonds du mod : 0,50 $ par heure et 3 $ par jour.',
      line: { label: 'Plafond', min: 1, max: 6, step: 0.5, def: 3, show: usd, ok: (_b, i, v) => (i + 1) * 0.5 <= v, read: (v) => `À ${usd(v)} par jour, le plafond est atteint après ${v / 0.5} h de jeu.${v === 3 ? ' C’est le réglage du mod.' : ''}` },
    }],
    facts: [['0,50 $', 'par heure, au plus'], ['0', 'appel quand personne n’est en ligne']],
    steps: [['humain', 'Parler', 'Le joueur s’adresse à un villageois.'], ['outil', 'Vérifier', 'Le mod regarde ce qui reste à dépenser.'], ['ia', 'Répondre', 'Claude écrit la réplique, avec la mémoire du villageois.'], ['outil', 'Se passer d’IA', 'Sans clé, des centaines de répliques écrites prennent le relais.']],
  },
  {
    id: 'campus', name: 'Post-it campus', what: 'Petites annonces entre étudiants', accent: '#ff5fd2',
    views: [{
      id: 'tri', title: 'L’IA doit battre une méthode simple', sub: 'Tri « Pour moi » juste, avec chaque méthode. Un carré vaut 1 %.', kind: 'waffle', ...PCT, sel: 1, src: tri.src, note: `${tri.b.v - tri.a.v} points d’écart : ici, l’IA mérite sa place.`,
      bars: [
        { l: `mots-clés, ${tri.a.v} %`, full: 'Tri par mots-clés', v: tri.a.v, shown: pct(tri.a.v), d: 'La méthode simple, qui sert de repère.' },
        { l: `IA, ${tri.b.v} %`, full: 'Tri par l’IA', v: tri.b.v, shown: pct(tri.b.v), d: `Contre ${tri.a.v} % avec des mots-clés.` },
      ],
    }],
    facts: [['94 %', 'bonnes décisions de modération'], ['10 / 10', 'arnaques bloquées en test']],
    steps: [['humain', 'Écrire', 'L’étudiant rédige son annonce, l’IA l’aide s’il veut.'], ['ia', 'Modérer', 'Une IA écarte les arnaques.'], ['ia', 'Trier', 'Une autre choisit les annonces de l’onglet « Pour moi ».'], ['outil', 'Comparer', 'Chaque IA est mesurée contre une méthode simple.']],
  },
  {
    id: 'snipe', name: 'Padel Snipe', what: 'Mon SaaS, codé avec Claude Code', accent: '#d9ef3a',
    views: [{
      id: 'geo', title: 'Être trouvé par les moteurs d’IA', sub: 'Part des recherches suivies où le site sort dans Brave Search, chaque semaine',
      kind: 'bars', ...PCT, bars: braveBars, sel: braveBars.length - 1, src: brave.src, note: brave.note,
    }],
    facts: [['2 992', 'commits depuis mars 2026, seul'], ['≈ 10 100', 'cas de test automatiques']],
    steps: [['humain', 'Cadrer', 'Je choisis quoi construire et dans quel ordre.'], ['ia', 'Coder', 'Claude Code écrit avec moi, fonction par fonction.'], ['outil', 'Tester', 'Les tests automatiques vérifient le résultat.'], ['humain', 'Mesurer', 'Je relève la visibilité chaque semaine et j’ajuste.']],
  },
]
