// Les domaines du CV (fiche et CV imprimable) et leurs couleurs. Les couleurs suivent les pièces du voyageur :
// lanterne ambre (Data), bottes de cuir (UX/UI), éclats lime de la lame (Tech), cape magenta (Marketing),
// serpent vert (IA). La carte de joueur qui vivait ici est retirée (demande d'Hadriel, 15 déc.).
export type DomainId = 'produit' | 'data' | 'ux' | 'tech' | 'marketing' | 'ia' | 'jeu'
export type Domain = { id: DomainId; k: string; glyph: string; col: string }

export const DOMAINS: Domain[] = [
  { id: 'produit', k: 'Produit', glyph: '+', col: '#efe6d2' },
  { id: 'data', k: 'Data', glyph: '%', col: '#ffb347' },
  { id: 'ux', k: 'UX/UI', glyph: 'o', col: '#d9a36e' },
  { id: 'tech', k: 'Tech', glyph: '>', col: '#d9ef3a' },
  { id: 'marketing', k: 'Marketing', glyph: '#', col: '#ff2bd6' },
  { id: 'ia', k: 'IA', glyph: '*', col: '#59c96b' },
  { id: 'jeu', k: 'Sport et gaming', glyph: '/', col: '#5affc8' },
]
export const domain = (id: string) => DOMAINS.find((d) => d.id === id) ?? DOMAINS[0]
